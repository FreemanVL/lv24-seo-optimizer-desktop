import { useEffect, useState, type ReactNode } from "react";
import { useI18n, type MessageKey } from "@/shared/i18n";
import { formatNumber, isRecord, numberValue } from "@/shared/lib/format";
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
import type { ReportRow, ReportSection } from "@/entities/report/model/types";
import {
  filterReportRows,
  reportRowDetailEntries,
} from "./lib/reportWorkflow";
import {
  fillReportsCopy,
  reportsPageCopy,
  type ReportsPageCopy,
} from "./copy";
import "./reports.css";

const PAGE_SIZE = 20;

const SECTION_KEYS: Record<string, MessageKey> = {
  headline: "reports.section.headline",
  traffic: "reports.section.traffic",
  opportunities: "reports.section.opportunities",
  issues: "reports.section.issues",
  sources: "reports.section.sources",
};

const SEVERITY_KEYS: Record<string, MessageKey> = {
  critical: "severity.critical",
  high: "severity.high",
  medium: "severity.medium",
  low: "severity.low",
  unknown: "severity.unknown",
};

const SEVERITY_TONES: Record<
  string,
  "danger" | "warning" | "info" | "neutral"
> = {
  critical: "danger",
  high: "danger",
  medium: "warning",
  low: "info",
  unknown: "neutral",
};

const ARROWS = { up: "↑", down: "↓", flat: "→" } as const;

function sectionTitle(
  section: ReportSection,
  t: (key: MessageKey) => string,
): string {
  const key = SECTION_KEYS[section.key];
  return key ? t(key) : section.title;
}

function cellText(value: unknown): string {
  if (typeof value === "string" && value.trim()) {
    return value;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return "—";
}

function listText(value: unknown): string {
  if (!Array.isArray(value)) {
    return "—";
  }
  const items = value.filter(
    (item): item is string => typeof item === "string" && item.trim() !== "",
  );
  return items.length ? items.join("; ") : "—";
}

function metricName(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

interface Column {
  key: string;
  label: string;
  render: (row: ReportRow) => ReactNode;
}

function SectionCard({
  section,
  query,
  pageCopy,
}: {
  section: ReportSection;
  query: string;
  pageCopy: ReportsPageCopy;
}) {
  const { t, locale } = useI18n();
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const rows = Array.isArray(section.rows)
    ? section.rows.filter((row): row is ReportRow => isRecord(row))
    : [];
  const notes = Array.isArray(section.notes)
    ? section.notes.filter(
        (note): note is string => typeof note === "string" && note.trim() !== "",
      )
    : [];
  const filtered = filterReportRows(rows, query);
  const signature = `${section.key}|${query}|${rows.length}`;

  useEffect(() => {
    setPage(1);
    setExpanded(null);
  }, [signature]);

  const title = sectionTitle(section, t);
  const known = section.key in SECTION_KEYS;
  const columns: Column[] =
    section.key === "headline"
      ? [
          {
            key: "metric",
            label: t("reports.table.metric"),
            render: (row) => {
              const metric = metricName(row.metric);
              const labelKey = metric ? metricLabelKey(metric) : null;
              return metric ? (labelKey ? t(labelKey) : metric) : "—";
            },
          },
          {
            key: "current",
            label: t("reports.table.current"),
            render: (row) => {
              const metric = metricName(row.metric);
              return metric
                ? formatMetricValue(
                    metric,
                    numberValue(row.current),
                    locale,
                  )
                : "—";
            },
          },
          {
            key: "previous",
            label: t("reports.table.previous"),
            render: (row) => {
              const metric = metricName(row.metric);
              return metric
                ? formatMetricValue(
                    metric,
                    numberValue(row.previous),
                    locale,
                  )
                : "—";
            },
          },
          {
            key: "change",
            label: t("reports.table.change"),
            render: (row) => {
              const metric = metricName(row.metric);
              const delta = metric
                ? formatDelta(
                    metric,
                    numberValue(row.current),
                    numberValue(row.previous),
                    locale,
                  )
                : null;
              return delta ? (
                <span className={`metric-delta ${delta.tone}`}>
                  <span aria-hidden="true">{ARROWS[delta.direction]}</span>
                  {delta.unit === "percentage_points"
                    ? t("delta.percentPoints", { value: delta.text })
                    : delta.unit === "percent"
                      ? `${delta.text}%`
                      : delta.text}
                </span>
              ) : (
                <span className="muted small">{t("delta.noBaseline")}</span>
              );
            },
          },
        ]
      : section.key === "traffic"
        ? [
            {
              key: "engine",
              label: t("reports.table.engine"),
              render: (row) => cellText(row.engine),
            },
            {
              key: "rows",
              label: t("reports.table.rows"),
              render: (row) => formatNumber(numberValue(row.rows), locale),
            },
            {
              key: "clicks",
              label: t("reports.table.clicks"),
              render: (row) => formatNumber(numberValue(row.clicks), locale),
            },
            {
              key: "impressions",
              label: t("reports.table.impressions"),
              render: (row) =>
                formatNumber(numberValue(row.impressions), locale),
            },
            {
              key: "ctr",
              label: t("reports.table.ctr"),
              render: (row) =>
                formatMetricValue("ctr", numberValue(row.ctr), locale),
            },
            {
              key: "position",
              label: t("reports.table.position"),
              render: (row) =>
                formatMetricValue("position", numberValue(row.position), locale),
            },
            {
              key: "limitations",
              label: t("reports.table.limitations"),
              render: (row) => listText(row.limitations),
            },
          ]
        : section.key === "opportunities"
          ? [
              {
                key: "kind",
                label: t("reports.table.kind"),
                render: (row) => cellText(row.kind),
              },
              {
                key: "query",
                label: t("reports.table.query"),
                render: (row) => cellText(row.query),
              },
              {
                key: "page",
                label: t("reports.table.page"),
                render: (row) => cellText(row.page),
              },
              {
                key: "clicks",
                label: t("reports.table.clicks"),
                render: (row) => formatNumber(numberValue(row.clicks), locale),
              },
              {
                key: "impressions",
                label: t("reports.table.impressions"),
                render: (row) =>
                  formatNumber(numberValue(row.impressions), locale),
              },
              {
                key: "ctr",
                label: t("reports.table.ctr"),
                render: (row) =>
                  formatMetricValue("ctr", numberValue(row.ctr), locale),
              },
              {
                key: "position",
                label: t("reports.table.position"),
                render: (row) =>
                  formatMetricValue(
                    "position",
                    numberValue(row.position),
                    locale,
                  ),
              },
              {
                key: "expected_clicks",
                label: t("reports.table.expectedClicks"),
                render: (row) =>
                  formatNumber(numberValue(row.expected_clicks), locale, 1),
              },
            ]
          : section.key === "issues"
            ? [
                {
                  key: "severity",
                  label: t("reports.table.severity"),
                  render: (row) => {
                    const severity = cellText(row.severity);
                    const key = SEVERITY_KEYS[severity];
                    return (
                      <Badge tone={SEVERITY_TONES[severity] ?? "neutral"}>
                        {key ? t(key) : severity}
                      </Badge>
                    );
                  },
                },
                {
                  key: "count",
                  label: t("reports.table.count"),
                  render: (row) => cellText(row.count),
                },
                {
                  key: "rule_ids",
                  label: t("reports.table.ruleIds"),
                  render: (row) => listText(row.rule_ids),
                },
              ]
            : section.key === "sources"
              ? [
                  {
                    key: "source",
                    label: t("reports.table.source"),
                    render: (row) => cellText(row.source),
                  },
                  {
                    key: "status",
                    label: t("reports.table.status"),
                    render: (row) => cellText(row.status),
                  },
                  {
                    key: "rows",
                    label: t("reports.table.rows"),
                    render: (row) => cellText(row.rows),
                  },
                  {
                    key: "kind",
                    label: t("reports.table.kind"),
                    render: (row) => cellText(row.kind),
                  },
                  {
                    key: "limitations",
                    label: t("reports.table.limitations"),
                    render: (row) => listText(row.limitations),
                  },
                ]
              : [];

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <Card
      className="report-section-card"
      data-testid="report-section-card"
      data-section-key={section.key}
    >
      <div className="card-header">
        <div>
          <h3>{title}</h3>
          {section.summary ? (
            <p className="report-section-summary">{section.summary}</p>
          ) : null}
        </div>
        {known && rows.length > 0 ? (
          <span className="muted small" role="status">
            {fillReportsCopy(pageCopy.sectionRows, {
              shown: filtered.length,
              total: rows.length,
            })}
          </span>
        ) : null}
      </div>

      {!known ? (
        <p className="muted small">{t("reports.unknownSection")}</p>
      ) : rows.length === 0 ? (
        <p className="muted small">{t("common.none")}</p>
      ) : filtered.length === 0 ? (
        <div className="report-filter-empty" data-testid="section-filtered-empty">
          <p className="muted">{pageCopy.sectionsFilteredEmpty}</p>
          <p className="muted small">{pageCopy.sectionsFilteredEmptyHint}</p>
        </div>
      ) : (
        <>
          <Table
            caption={title}
            className={`report-compact-table report-section-table report-section-${section.key}`}
          >
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key} scope="col">
                    {column.label}
                  </th>
                ))}
                <th scope="col">{pageCopy.sectionDetails}</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row, index) => {
                const rowKey = `${section.key}|${query}|${(safePage - 1) * PAGE_SIZE + index}`;
                const open = expanded === rowKey;
                const details = reportRowDetailEntries(row);
                return (
                  <SectionRow
                    key={rowKey}
                    columns={columns}
                    row={row}
                    open={open}
                    pageCopy={pageCopy}
                    details={details}
                    onToggle={() => setExpanded(open ? null : rowKey)}
                  />
                );
              })}
            </tbody>
          </Table>
          {pages > 1 ? (
            <div className="report-pager" data-testid="report-section-pager">
              <span className="muted small" role="status">
                {fillReportsCopy(pageCopy.sectionPageRange, {
                  from: formatNumber((safePage - 1) * PAGE_SIZE + 1, locale),
                  to: formatNumber(
                    Math.min(filtered.length, safePage * PAGE_SIZE),
                    locale,
                  ),
                  total: formatNumber(filtered.length, locale),
                })}
              </span>
              <div className="row-actions">
                <Button
                  variant="secondary"
                  className="btn-small"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage(safePage - 1);
                    setExpanded(null);
                  }}
                >
                  {pageCopy.sectionPrev}
                </Button>
                <Button
                  variant="secondary"
                  className="btn-small"
                  disabled={safePage >= pages}
                  onClick={() => {
                    setPage(safePage + 1);
                    setExpanded(null);
                  }}
                >
                  {pageCopy.sectionNext}
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      {notes.length ? (
        <ul className="report-notes">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}

function SectionRow({
  columns,
  row,
  open,
  pageCopy,
  details,
  onToggle,
}: {
  columns: Column[];
  row: ReportRow;
  open: boolean;
  pageCopy: ReportsPageCopy;
  details: { key: string; value: string }[];
  onToggle: () => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <tr
        className={open ? "report-row-selected" : undefined}
        data-testid="report-section-row"
      >
        {columns.map((column) => (
          <td key={column.key} data-label={column.label}>
            {column.render(row)}
          </td>
        ))}
        <td data-label={pageCopy.sectionDetails}>
          <Button
            variant="secondary"
            className="btn-small"
            aria-expanded={open}
            onClick={onToggle}
          >
            {open ? pageCopy.sectionHideDetails : pageCopy.sectionDetails}
          </Button>
        </td>
      </tr>
      {open ? (
        <tr className="report-detail-row">
          <td colSpan={columns.length + 1}>
            <div
              className="report-row-evidence"
              data-testid="report-row-evidence"
            >
              <h4>{pageCopy.sectionRowDetails}</h4>
              {details.length ? (
                <dl className="report-row-details">
                  {details.map((entry) => (
                    <div className="report-row-detail-pair" key={entry.key}>
                      <dt>{entry.key}</dt>
                      <dd>{entry.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="muted small">{t("common.none")}</p>
              )}
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}

export function ReportSectionsPanel({
  sections,
}: {
  sections: readonly ReportSection[];
}) {
  const { t, locale } = useI18n();
  const pageCopy = reportsPageCopy(locale);
  const [activeKey, setActiveKey] = useState("all");
  const [query, setQuery] = useState("");
  const effectiveKey =
    activeKey === "all" || sections.some((section) => section.key === activeKey)
      ? activeKey
      : "all";
  const visibleSections = sections.filter(
    (section) => effectiveKey === "all" || section.key === effectiveKey,
  );
  const changed = effectiveKey !== "all" || query !== "";

  return (
    <div className="report-sections-panel" data-testid="report-sections-panel">
      <div className="report-sections-toolbar" role="group" aria-label={pageCopy.sectionsTitle}>
        <Field id="report-section-search" label={pageCopy.sectionsSearch}>
          <Input
            id="report-section-search"
            type="search"
            value={query}
            placeholder={pageCopy.sectionsSearchPlaceholder}
            onChange={(event) => setQuery(event.target.value)}
          />
        </Field>
        <Field id="report-section-filter" label={pageCopy.sectionsFilter}>
          <Select
            id="report-section-filter"
            value={effectiveKey}
            onChange={(event) => setActiveKey(event.target.value)}
          >
            <option value="all">{pageCopy.sectionsAll}</option>
            {sections.map((section) => (
              <option key={section.key} value={section.key}>
                {sectionTitle(section, t)}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          variant="ghost"
          className="btn-small report-filter-reset"
          disabled={!changed}
          onClick={() => {
            setActiveKey("all");
            setQuery("");
          }}
        >
          {pageCopy.sectionsReset}
        </Button>
      </div>

      {visibleSections.map((section) => (
        <SectionCard
          key={section.key}
          section={section}
          query={query}
          pageCopy={pageCopy}
        />
      ))}
    </div>
  );
}
