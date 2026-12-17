import { useState } from "react";
import { useI18n } from "@/shared/i18n";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Field } from "@/shared/ui/Field";
import { Input } from "@/shared/ui/Input";
import { Select } from "@/shared/ui/Select";
import { Table } from "@/shared/ui/Table";
import {
  formatDelta,
  formatMetricValue,
  metricLabelKey,
} from "@/entities/stats/lib/metrics";
import {
  displayEvidenceUrl,
  parseDigest,
  safeEvidenceUrl,
  type DigestEvidence,
  type DigestItem,
} from "@/entities/report/model/digest";
import type { ReportSection } from "@/entities/report/model/types";
import {
  DIGEST_FILTERS_DEFAULT,
  digestFacets,
  filterDigestItems,
  type DigestFilters,
} from "./lib/reportWorkflow";
import { fillReportsCopy, reportsPageCopy } from "./copy";
import {
  CAUSE_TONES,
  CONFIDENCE_TONES,
  causeLabel,
  confidenceLabel,
} from "./labels";
import "./reportDigest.css";

function evidenceLabel(evidence: DigestEvidence): string {
  if (evidence.kind === "crawl_issue") {
    return evidence.ruleId ?? evidence.kind;
  }
  if (evidence.kind === "indexing_event") {
    return evidence.reason ?? evidence.kind;
  }
  if (evidence.kind === "page_state") {
    return evidence.field
      ? `${evidence.field}${evidence.value ? ` = ${evidence.value}` : ""}`
      : evidence.kind;
  }
  return evidence.kind ?? evidence.ruleId ?? evidence.reason ?? "evidence";
}

function EvidenceRow({ evidence }: { evidence: DigestEvidence }) {
  const { t } = useI18n();
  const href = safeEvidenceUrl(evidence.url);
  const displayUrl = displayEvidenceUrl(evidence.url);
  const details = [evidence.severity, evidence.change, evidence.date].filter(
    (item): item is string => typeof item === "string" && item.trim() !== "",
  );
  return (
    <li>
      <strong>{evidenceLabel(evidence)}</strong>
      {evidence.url ? (
        <>
          {" "}
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              title={t("reports.digest.openEvidence")}
            >
              {evidence.url}
            </a>
          ) : (
            <code>{displayUrl}</code>
          )}
        </>
      ) : null}
      {details.length ? (
        <span className="muted small"> · {details.join(" · ")}</span>
      ) : null}
      {Object.keys(evidence.extra).length ? (
        <code className="muted small">
          {" "}
          {JSON.stringify(evidence.extra)}
        </code>
      ) : null}
    </li>
  );
}

function DigestItemRow({ item }: { item: DigestItem }) {
  const { t, locale } = useI18n();
  const pageCopy = reportsPageCopy(locale);
  const labelKey = metricLabelKey(item.metric);
  const label = labelKey ? t(labelKey) : item.metric;
  const delta = formatDelta(
    item.metric,
    item.change.current,
    item.change.previous,
    locale,
  );
  return (
    <tr data-testid="report-digest-row">
      <td data-label={t("reports.table.metric")}>
        <strong>{label}</strong>
      </td>
      <td data-label={t("reports.digest.change")}>
        <div className="report-digest-change">
          <span className="muted small">
            {t("reports.digest.current")}:{" "}
            {formatMetricValue(item.metric, item.change.current, locale)} ·{" "}
            {t("reports.digest.previous")}:{" "}
            {formatMetricValue(item.metric, item.change.previous, locale)}
          </span>
          {delta ? (
            <span className={`metric-delta ${delta.tone}`}>
              {delta.unit === "percentage_points"
                ? t("delta.percentPoints", { value: delta.text })
                : delta.unit === "percent"
                  ? `${delta.text}%`
                  : delta.text}
            </span>
          ) : (
            <span className="muted small">{t("delta.noBaseline")}</span>
          )}
        </div>
      </td>
      <td data-label={pageCopy.digestCauseColumn}>
        <Badge tone={CAUSE_TONES[item.cause] ?? "neutral"}>
          {causeLabel(item.cause, t)}
        </Badge>
      </td>
      <td data-label={pageCopy.digestConfidenceColumn}>
        <Badge tone={CONFIDENCE_TONES[item.confidence]}>
          {confidenceLabel(item.confidence, t)}
        </Badge>
      </td>
      <td data-label={t("reports.digest.nextAction")}>
        {item.nextAction ?? (
          <span className="muted small">{t("common.notAvailable")}</span>
        )}
      </td>
      <td data-label={t("reports.digest.evidence")}>
        {item.evidence.length ? (
          <details className="report-cell-details">
            <summary>
              {t("reports.digest.evidence")} ({item.evidence.length})
            </summary>
            <ul className="report-digest-evidence">
              {item.evidence.map((evidence, index) => (
                <EvidenceRow
                  key={`${evidence.kind ?? "evidence"}-${index}`}
                  evidence={evidence}
                />
              ))}
            </ul>
          </details>
        ) : (
          <span className="muted small">{t("reports.digest.evidenceNone")}</span>
        )}
      </td>
    </tr>
  );
}

/**
 * Compact attributed-change table. A report without a `kind: "digest"` section
 * renders nothing; a digest section with no material changes renders its own
 * honest empty state instead of an error. Filters only narrow rows and never
 * recompute the engine's changes.
 */
export function ReportDigestCard({
  section,
}: {
  section: ReportSection | null;
}) {
  const { t, locale } = useI18n();
  const pageCopy = reportsPageCopy(locale);
  const digest = parseDigest(section);
  const [filters, setFilters] = useState<DigestFilters>({
    ...DIGEST_FILTERS_DEFAULT,
  });
  if (!digest) {
    return null;
  }

  const facets = digestFacets(digest.items);
  const filtered = filterDigestItems(digest.items, filters, (item) => {
    const metricKey = metricLabelKey(item.metric);
    return [
      metricKey ? t(metricKey) : item.metric,
      causeLabel(item.cause, t),
      confidenceLabel(item.confidence, t),
    ].join(" ");
  });
  const filtersChanged =
    filters.confidence !== "all" ||
    filters.cause !== "all" ||
    filters.query !== "" ||
    filters.actionableOnly ||
    filters.sort !== "engine";

  const resetFilters = () => setFilters({ ...DIGEST_FILTERS_DEFAULT });

  return (
    <Card className="report-digest" data-testid="report-digest">
      <div className="card-header">
        <div>
          <p className="eyebrow">{t("reports.digest.title")}</p>
          <h3>{digest.section.summary || t("reports.digest.title")}</h3>
          <p className="muted small">{t("reports.digest.hint")}</p>
        </div>
        <div className="badge-row">
          {digest.truncated ? (
            <Badge tone="warning">
              {t("reports.digest.truncated", {
                shown: digest.items.length,
                total: digest.total,
              })}
            </Badge>
          ) : null}
          {digest.dataAge ? (
            <Badge tone="neutral">
              {t("reports.digest.dataAge", { date: digest.dataAge })}
            </Badge>
          ) : null}
          {digest.skipped > 0 ? (
            <Badge tone="warning">
              {t("reports.digest.skipped", { count: digest.skipped })}
            </Badge>
          ) : null}
          {facets.actionable > 0 ? (
            <Badge tone="info">
              {pageCopy.navActions}: {facets.actionable}
            </Badge>
          ) : null}
        </div>
      </div>

      {digest.items.length > 0 ? (
        <>
          <div
            className="report-digest-filters"
            role="group"
            aria-label={pageCopy.digestSearch}
          >
            <Field id="digest-search" label={pageCopy.digestSearch}>
              <Input
                id="digest-search"
                type="search"
                value={filters.query}
                placeholder={pageCopy.digestSearchPlaceholder}
                onChange={(event) =>
                  setFilters({ ...filters, query: event.target.value })
                }
              />
            </Field>
            <Field
              id="digest-confidence"
              label={pageCopy.digestConfidence}
            >
              <Select
                id="digest-confidence"
                value={filters.confidence}
                onChange={(event) =>
                  setFilters({
                    ...filters,
                    confidence: event.target
                      .value as DigestFilters["confidence"],
                  })
                }
              >
                <option value="all">{pageCopy.digestAllConfidences}</option>
                {facets.confidences.map((item) => (
                  <option key={item.value} value={item.value}>
                    {confidenceLabel(item.value, t)} ({item.count})
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="digest-cause" label={pageCopy.digestCause}>
              <Select
                id="digest-cause"
                value={filters.cause}
                onChange={(event) =>
                  setFilters({ ...filters, cause: event.target.value })
                }
              >
                <option value="all">{pageCopy.digestAllCauses}</option>
                {facets.causes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {causeLabel(item.value, t)} ({item.count})
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="digest-sort" label={pageCopy.digestSort}>
              <Select
                id="digest-sort"
                value={filters.sort}
                onChange={(event) =>
                  setFilters({
                    ...filters,
                    sort: event.target.value as DigestFilters["sort"],
                  })
                }
              >
                <option value="engine">{pageCopy.digestSortEngine}</option>
                <option value="confidence">
                  {pageCopy.digestSortConfidence}
                </option>
              </Select>
            </Field>
            <label className="report-filter-check">
              <input
                type="checkbox"
                checked={filters.actionableOnly}
                onChange={(event) =>
                  setFilters({
                    ...filters,
                    actionableOnly: event.target.checked,
                  })
                }
              />
              <span>{pageCopy.digestActionableOnly}</span>
            </label>
            <Button
              variant="ghost"
              className="btn-small report-filter-reset"
              disabled={!filtersChanged}
              onClick={resetFilters}
            >
              {pageCopy.digestReset}
            </Button>
          </div>

          {filtered.length > 0 ? (
            <>
              <p className="muted small report-filter-status" role="status">
                {fillReportsCopy(pageCopy.digestFiltered, {
                  shown: filtered.length,
                  total: digest.items.length,
                })}
              </p>
              <Table
                caption={t("reports.digest.title")}
                className="report-compact-table report-digest-table"
              >
                <thead>
                  <tr>
                    <th scope="col">{t("reports.table.metric")}</th>
                    <th scope="col">{t("reports.digest.change")}</th>
                    <th scope="col">{pageCopy.digestCauseColumn}</th>
                    <th scope="col">{pageCopy.digestConfidenceColumn}</th>
                    <th scope="col">{t("reports.digest.nextAction")}</th>
                    <th scope="col">{t("reports.digest.evidence")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item, index) => (
                    <DigestItemRow
                      key={`${item.metric}-${index}`}
                      item={item}
                    />
                  ))}
                </tbody>
              </Table>
            </>
          ) : (
            <div className="report-filter-empty" data-testid="digest-filtered-empty">
              <p className="muted">{pageCopy.digestFilteredEmpty}</p>
              <p className="muted small">{pageCopy.digestFilteredEmptyHint}</p>
              <Button
                variant="secondary"
                className="btn-small"
                onClick={resetFilters}
              >
                {pageCopy.digestReset}
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className="muted">{t("reports.digest.empty")}</p>
      )}

      {digest.limitations.length ? (
        <div className="report-digest-limitations">
          <h4>{t("reports.digest.limitations")}</h4>
          <ul className="report-notes">
            {digest.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
