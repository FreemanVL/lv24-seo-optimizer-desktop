import type { ReactNode } from "react";
import { useI18n } from "@/shared/i18n";
import { formatMetricValue, metricLabelKey } from "@/entities/stats/lib/metrics";
import {
  displayEvidenceUrl,
  parseDigest,
  safeEvidenceUrl,
  type DigestItem,
} from "@/entities/report/model/digest";
import {
  formatCwvDelta,
  formatCwvP75,
  parseCwv,
  type CwvRow,
} from "@/entities/report/model/cwv";
import type {
  ReportMeta,
  ReportSection,
} from "@/entities/report/model/types";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Table } from "@/shared/ui/Table";
import {
  actionableDigestItems,
  cwvRegressionRows,
  reportSourceGaps,
} from "./lib/reportWorkflow";
import {
  CAUSE_TONES,
  CONFIDENCE_TONES,
  causeLabel,
  confidenceLabel,
  cwvMetricLabel,
  deviceLabel,
} from "./labels";
import { reportsPageCopy } from "./copy";
import "./reports.css";

function severityTone(
  severity: string,
): "danger" | "warning" | "info" | "neutral" {
  const normalized = severity.trim().toLowerCase();
  if (normalized === "critical" || normalized === "high") return "danger";
  if (normalized === "medium") return "warning";
  if (normalized === "low") return "info";
  return "neutral";
}

interface ActionRow {
  key: string;
  type: ReactNode;
  signal: ReactNode;
  next: ReactNode;
  evidence: ReactNode;
}

function digestSignal(item: DigestItem, locale: string, t: ReturnType<typeof useI18n>["t"]): ReactNode {
  const metricKey = metricLabelKey(item.metric);
  const label = metricKey ? t(metricKey) : item.metric;
  return (
    <div className="report-action-signal">
      <strong>{label}</strong>
      <span className="muted small">
        {t("reports.digest.current")}:{" "}
        {formatMetricValue(item.metric, item.change.current, locale)} ·{" "}
        {t("reports.digest.previous")}:{" "}
        {formatMetricValue(item.metric, item.change.previous, locale)}
      </span>
    </div>
  );
}

function digestEvidence(
  item: DigestItem,
  t: ReturnType<typeof useI18n>["t"],
): ReactNode {
  const rows = item.evidence.map((evidence, index) => {
    const href = safeEvidenceUrl(evidence.url);
    const displayUrl = displayEvidenceUrl(evidence.url);
    const label =
      evidence.ruleId ??
      evidence.reason ??
      evidence.field ??
      evidence.kind ??
      "evidence";
    return (
      <li key={`${evidence.kind ?? "ev"}-${index}`}>
        {evidence.severity ? (
          <Badge tone={severityTone(evidence.severity)}>
            {evidence.severity}
          </Badge>
        ) : null}{" "}
        <strong>{label}</strong>
        {evidence.url ? (
          <>
            {" "}
            {href ? (
              <a href={href} target="_blank" rel="noreferrer">
                {evidence.url}
              </a>
            ) : (
              <code>{displayUrl}</code>
            )}
          </>
        ) : null}
        {evidence.value ? (
          <span className="muted small"> · {evidence.value}</span>
        ) : null}
      </li>
    );
  });
  return (
    <div className="report-action-evidence">
      <Badge tone={CAUSE_TONES[item.cause] ?? "neutral"}>
        {causeLabel(item.cause, t)}
      </Badge>{" "}
      <Badge tone={CONFIDENCE_TONES[item.confidence]}>
        {confidenceLabel(item.confidence, t)}
      </Badge>
      {rows.length ? (
        <ul className="report-action-evidence-list">{rows}</ul>
      ) : (
        <span className="muted small"> · {t("reports.digest.evidenceNone")}</span>
      )}
    </div>
  );
}

export function ReportActionQueue({
  meta,
  digestSection,
  cwvSection,
  cwvLimitations,
}: {
  meta: ReportMeta;
  digestSection: ReportSection | null;
  cwvSection: ReportSection | null;
  cwvLimitations: readonly string[];
}) {
  const { t, locale } = useI18n();
  const pageCopy = reportsPageCopy(locale);
  const digest = parseDigest(digestSection);
  const cwv = parseCwv(cwvSection, cwvLimitations);
  const digestActions = digest ? actionableDigestItems(digest.items) : [];
  const cwvRegressions: CwvRow[] = cwv ? cwvRegressionRows(cwv.rows) : [];
  const gaps = reportSourceGaps(meta);
  const total = digestActions.length + cwvRegressions.length + gaps.length;

  const rows: ActionRow[] = [
    ...digestActions.map((item, index) => ({
      key: `digest-${item.metric}-${index}`,
      type: <Badge tone="info">{pageCopy.actionsDigest}</Badge>,
      signal: digestSignal(item, locale, t),
      next: item.nextAction ?? pageCopy.actionsNoNext,
      evidence: digestEvidence(item, t),
    })),
    ...cwvRegressions.map((row, index) => ({
      key: `cwv-${row.template}-${row.device}-${index}`,
      type: <Badge tone="warning">{pageCopy.actionsCwv}</Badge>,
      signal: (
        <div className="report-action-signal">
          <strong>
            <code>{row.template}</code>
          </strong>
          <span className="muted small">
            {deviceLabel(row.device, t)} ·{" "}
            {cwvMetricLabel(row.metric, t) ?? t("common.notAvailable")} ·{" "}
            {formatCwvP75(row, locale)}
          </span>
        </div>
      ),
      next: (
        <a href="#report-cwv" className="text-link">
          {pageCopy.actionsOpenCwv}
        </a>
      ),
      evidence: (
        <div className="report-action-evidence">
          <Badge tone="warning">{t("reports.cwv.regressionYes")}</Badge>
          {formatCwvDelta(row, locale) ? (
            <span className="muted small">
              {" "}
              {formatCwvDelta(row, locale)}
            </span>
          ) : null}
        </div>
      ),
    })),
    ...gaps.map((gap) => ({
      key: `source-${gap.state}-${gap.source}`,
      type: <Badge tone="warning">{pageCopy.actionsSource}</Badge>,
      signal: (
        <div className="report-action-signal">
          <strong>
            <code>{gap.source}</code>
          </strong>
          <span className="muted small">{pageCopy.sourcesTitle}</span>
        </div>
      ),
      next: (
        <span className="muted small">
          {gap.state === "failed"
            ? pageCopy.actionsSourceFailed
            : gap.state === "missing"
              ? pageCopy.actionsSourceMissing
              : pageCopy.actionsSourceIncomplete}
        </span>
      ),
      evidence: <span className="muted small">—</span>,
    })),
  ];

  return (
    <Card
      className="report-actions-card"
      data-testid="report-action-queue"
    >
      <div className="card-header">
        <div>
          <p className="eyebrow">{pageCopy.actionsTitle}</p>
          <h3>{pageCopy.actionsTitle}</h3>
          <p className="muted small">{pageCopy.actionsHint}</p>
        </div>
        <Badge tone={total > 0 ? "warning" : "neutral"}>{total}</Badge>
      </div>

      {rows.length ? (
        <Table
          caption={pageCopy.actionsTitle}
          className="report-compact-table report-actions-table"
        >
          <thead>
            <tr>
              <th scope="col">{pageCopy.actionsType}</th>
              <th scope="col">{pageCopy.actionsSignal}</th>
              <th scope="col">{pageCopy.actionsNext}</th>
              <th scope="col">{pageCopy.actionsEvidence}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} data-testid="report-action-row">
                <td data-label={pageCopy.actionsType}>{row.type}</td>
                <td data-label={pageCopy.actionsSignal}>{row.signal}</td>
                <td data-label={pageCopy.actionsNext}>{row.next}</td>
                <td data-label={pageCopy.actionsEvidence}>{row.evidence}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <p className="muted">{pageCopy.actionsEmpty}</p>
      )}

      <p className="muted small report-action-note">{pageCopy.actionsNote}</p>
    </Card>
  );
}
