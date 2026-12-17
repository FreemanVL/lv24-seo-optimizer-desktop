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
  formatCwvDelta,
  formatCwvP75,
  parseCwv,
} from "@/entities/report/model/cwv";
import type { ReportSection } from "@/entities/report/model/types";
import {
  CWV_FILTERS_DEFAULT,
  cwvFacets,
  filterCwvRows,
  type CwvFilters,
} from "./lib/reportWorkflow";
import { fillReportsCopy, reportsPageCopy } from "./copy";
import {
  cwvMetricLabel,
  deviceLabel,
  limitationText,
} from "./labels";
import "./reportCwv.css";

/**
 * Compact Core Web Vitals table with device/regression/search filters. A report
 * without a `kind: "cwv"` section renders nothing; a section with no trustworthy
 * rows renders its own honest empty state instead of an error.
 */
export function ReportCwvCard({
  section,
  limitations = [],
}: {
  section: ReportSection | null;
  limitations?: readonly string[];
}) {
  const { t, locale } = useI18n();
  const pageCopy = reportsPageCopy(locale);
  const [filters, setFilters] = useState<CwvFilters>({
    ...CWV_FILTERS_DEFAULT,
  });
  const cwv = parseCwv(section, limitations);
  if (!cwv) {
    return null;
  }
  const facets = cwvFacets(cwv.rows);
  const filtered = filterCwvRows(cwv.rows, filters, (row) =>
    [
      deviceLabel(row.device, t),
      cwvMetricLabel(row.metric, t) ?? "",
    ].join(" "),
  );
  const filtersChanged =
    filters.device !== "all" ||
    filters.regression !== "all" ||
    filters.query !== "";
  const hasMetric = filtered.some((row) => row.metric !== null);
  const resetFilters = () => setFilters({ ...CWV_FILTERS_DEFAULT });

  return (
    <Card className="report-cwv" data-testid="report-cwv">
      <div className="card-header">
        <div>
          <p className="eyebrow">{t("reports.cwv.title")}</p>
          <h3>{cwv.section.summary || t("reports.cwv.title")}</h3>
          <p className="muted small">{t("reports.cwv.hint")}</p>
        </div>
        <div className="badge-row">
          {cwv.truncated ? (
            <Badge tone="warning">
              {t("reports.cwv.truncated", {
                shown: cwv.templates,
                total: cwv.total,
              })}
            </Badge>
          ) : null}
          {cwv.dataAge ? (
            <Badge tone="neutral">
              {t("reports.cwv.dataAge", { date: cwv.dataAge })}
            </Badge>
          ) : null}
          {cwv.skipped > 0 ? (
            <Badge tone="warning">
              {t("reports.cwv.skipped", { count: cwv.skipped })}
            </Badge>
          ) : null}
          {facets.regressed > 0 ? (
            <Badge tone="warning">
              {t("reports.cwv.regressionYes")}: {facets.regressed}
            </Badge>
          ) : null}
        </div>
      </div>

      {cwv.rows.length > 0 ? (
        <>
          <div
            className="report-cwv-filters"
            role="group"
            aria-label={pageCopy.cwvSearch}
          >
            <Field id="cwv-search" label={pageCopy.cwvSearch}>
              <Input
                id="cwv-search"
                type="search"
                value={filters.query}
                placeholder={pageCopy.cwvSearchPlaceholder}
                onChange={(event) =>
                  setFilters({ ...filters, query: event.target.value })
                }
              />
            </Field>
            <Field id="cwv-device" label={pageCopy.cwvDeviceFilter}>
              <Select
                id="cwv-device"
                value={filters.device}
                onChange={(event) =>
                  setFilters({ ...filters, device: event.target.value })
                }
              >
                <option value="all">{pageCopy.cwvAllDevices}</option>
                {facets.devices.map((item) => (
                  <option key={item.value} value={item.value}>
                    {deviceLabel(item.value, t)} ({item.count})
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="cwv-regression" label={pageCopy.cwvRegressionFilter}>
              <Select
                id="cwv-regression"
                value={filters.regression}
                onChange={(event) =>
                  setFilters({
                    ...filters,
                    regression: event.target
                      .value as CwvFilters["regression"],
                  })
                }
              >
                <option value="all">{pageCopy.cwvAllRegressions}</option>
                <option value="regressed">
                  {pageCopy.cwvRegressedOnly} ({facets.regressed})
                </option>
                <option value="not_regressed">
                  {pageCopy.cwvNoRegressionOnly} ({facets.notRegressed})
                </option>
                <option value="unclassified">
                  {pageCopy.cwvUnclassifiedOnly} ({facets.unclassified})
                </option>
              </Select>
            </Field>
            <Button
              variant="ghost"
              className="btn-small report-filter-reset"
              disabled={!filtersChanged}
              onClick={resetFilters}
            >
              {pageCopy.cwvReset}
            </Button>
          </div>

          {filtered.length > 0 ? (
            <>
              <p className="muted small report-filter-status" role="status">
                {fillReportsCopy(pageCopy.cwvFiltered, {
                  shown: filtered.length,
                  total: cwv.rows.length,
                })}
              </p>
              <Table
                caption={t("reports.cwv.title")}
                className="report-compact-table report-cwv-table"
              >
                <thead>
                  <tr>
                    <th scope="col">{t("reports.cwv.template")}</th>
                    <th scope="col">{t("reports.cwv.device")}</th>
                    {hasMetric ? (
                      <th scope="col">{t("reports.cwv.metric")}</th>
                    ) : null}
                    <th scope="col">{t("reports.cwv.p75")}</th>
                    <th scope="col">{t("reports.cwv.regression")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row, index) => {
                    const delta = formatCwvDelta(row, locale);
                    const metric = cwvMetricLabel(row.metric, t);
                    return (
                      <tr
                        key={`${row.template}-${row.device}-${index}`}
                        data-testid="report-cwv-row"
                      >
                        <td data-label={t("reports.cwv.template")}>
                          <code>{row.template}</code>
                        </td>
                        <td data-label={t("reports.cwv.device")}>
                          {deviceLabel(row.device, t)}
                        </td>
                        {hasMetric ? (
                          <td data-label={t("reports.cwv.metric")}>
                            {metric ?? t("common.notAvailable")}
                          </td>
                        ) : null}
                        <td data-label={t("reports.cwv.p75")}>
                          {formatCwvP75(row, locale)}
                        </td>
                        <td data-label={t("reports.cwv.regression")}>
                          {row.regression === true ? (
                            <div className="report-cwv-regression">
                              <Badge tone="warning">
                                {t("reports.cwv.regressionYes")}
                              </Badge>
                              {delta ? (
                                <span className="muted small">{delta}</span>
                              ) : null}
                            </div>
                          ) : row.regression === false ? (
                            <Badge tone="success">
                              {t("reports.cwv.regressionNo")}
                            </Badge>
                          ) : (
                            <span className="muted small">
                              {t("reports.cwv.regressionUnknown")}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </>
          ) : (
            <div className="report-filter-empty" data-testid="cwv-filtered-empty">
              <p className="muted">{pageCopy.cwvFilteredEmpty}</p>
              <p className="muted small">{pageCopy.cwvFilteredEmptyHint}</p>
              <Button
                variant="secondary"
                className="btn-small"
                onClick={resetFilters}
              >
                {pageCopy.cwvReset}
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className="muted">{t("reports.cwv.empty")}</p>
      )}

      {cwv.limitations.length ? (
        <div className="report-cwv-limitations">
          <h4>{t("reports.cwv.limitations")}</h4>
          <ul className="report-notes">
            {cwv.limitations.map((item) => (
              <li key={item}>{limitationText(item, t)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
