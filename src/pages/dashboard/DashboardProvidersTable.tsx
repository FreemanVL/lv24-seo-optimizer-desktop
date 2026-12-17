import { Fragment } from "react";
import { useI18n, type MessageKey } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { Table } from "@/shared/ui/Table";
import {
  formatDelta,
  formatMetricValue,
  metricLabelKey,
  metricUnit,
} from "@/entities/stats/lib/metrics";
import {
  STATS_PROVIDERS,
  serviceLabel,
  type ServiceStatus,
  type StatsProvider,
  type StatsService,
} from "@/entities/stats/model/types";

type CardStatus = ServiceStatus | "not_returned";

const STATUS_KEYS: Record<CardStatus, MessageKey> = {
  ok: "status.ok",
  no_data: "status.no_data",
  missing_token: "status.missing_token",
  not_configured: "status.not_configured",
  error: "status.error",
  not_returned: "status.not_returned",
};

const DIRECTION_KEYS = {
  up: "delta.up",
  down: "delta.down",
  flat: "delta.flat",
} as const;

const ARROWS = { up: "↑", down: "↓", flat: "→" } as const;

function statusTone(status: CardStatus) {
  if (status === "ok") {
    return "success" as const;
  }
  if (status === "error") {
    return "danger" as const;
  }
  if (status === "no_data" || status === "missing_token") {
    return "warning" as const;
  }
  return "neutral" as const;
}

function deltaText(
  delta: NonNullable<ReturnType<typeof formatDelta>>,
  t: (key: MessageKey, params?: Record<string, string | number>) => string,
): string {
  if (delta.unit === "percentage_points") {
    return t("delta.percentPoints", { value: delta.text });
  }
  if (delta.unit === "percent") {
    return `${delta.text}%`;
  }
  return delta.text;
}

/**
 * Dense provider matrix for the dashboard. Only engine-reported values are
 * rendered: absent services stay visible as `not_returned`, and a missing
 * baseline stays missing instead of becoming a zero delta.
 */
export function DashboardProvidersTable({
  services,
}: {
  services: readonly StatsService[];
}) {
  const { t, locale } = useI18n();
  const serviceByProvider = new Map(
    services.map((service) => [service.provider, service]),
  );

  return (
    <Table caption={t("dashboard.providersTitle")} className="dash-table">
      <thead>
        <tr>
          <th scope="col">{t("dashboard.column.provider")}</th>
          <th scope="col">{t("dashboard.column.status")}</th>
          <th scope="col">{t("dashboard.column.metrics")}</th>
          <th scope="col">{t("dashboard.column.data")}</th>
        </tr>
      </thead>
      <tbody>
        {STATS_PROVIDERS.map((provider: StatsProvider) => {
          const service = serviceByProvider.get(provider);
          const status: CardStatus = service?.status ?? "not_returned";
          const entries = Object.entries(service?.metrics ?? {});
          const previous = service?.previous ?? null;
          const hasNotes = Boolean(
            service?.error ||
              service?.limitations?.length ||
              service?.warnings?.length,
          );

          return (
            <Fragment key={provider}>
              <tr className={status === "error" ? "dash-row-error" : undefined}>
                <td data-label={t("dashboard.column.provider")}>
                  <div className="dash-provider-cell">
                    <div className="dash-provider-name">
                      <strong>{serviceLabel(service, provider)}</strong>
                      <code>{provider}</code>
                    </div>
                    {service ? (
                      <div className="dash-provider-flags">
                        <Badge tone={service.configured ? "success" : "neutral"}>
                          {service.configured
                            ? t("service.configured")
                            : t("service.notConfigured")}
                        </Badge>
                        <Badge tone={service.ready ? "success" : "warning"}>
                          {service.ready
                            ? t("service.ready")
                            : t("service.notReady")}
                        </Badge>
                        {service.truncated ? (
                          <Badge tone="warning">{t("service.truncated")}</Badge>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </td>
                <td data-label={t("dashboard.column.status")}>
                  <Badge tone={statusTone(status)}>
                    {t(STATUS_KEYS[status])}
                  </Badge>
                </td>
                <td data-label={t("dashboard.column.metrics")}>
                  {entries.length > 0 ? (
                    <dl className="dash-metric-grid">
                      {entries.map(([metric, value]) => {
                        const labelKey = metricLabelKey(metric);
                        const label =
                          metric === "position"
                            ? t("metric.positionLower")
                            : labelKey
                              ? t(labelKey)
                              : metric;
                        const delta = formatDelta(
                          metric,
                          value,
                          previous?.[metric],
                          locale,
                        );
                        return (
                          <div className="dash-metric" key={metric}>
                            <dt>{label}</dt>
                            <dd>
                              {formatMetricValue(
                                metric,
                                value,
                                locale,
                                metricUnit(
                                  service?.provider ?? provider,
                                  metric,
                                  service?.units,
                                ),
                              )}
                            </dd>
                            {delta ? (
                              <div
                                className={`metric-delta ${delta.tone}`}
                                aria-label={`${t(DIRECTION_KEYS[delta.direction])} ${deltaText(delta, t)} ${t("delta.vsPrevious")}`}
                              >
                                <span className="arrow" aria-hidden="true">
                                  {ARROWS[delta.direction]}
                                </span>
                                <span>{deltaText(delta, t)}</span>
                                <span className="sr-only">
                                  {t("delta.vsPrevious")}
                                </span>
                              </div>
                            ) : previous && value != null ? (
                              <div className="metric-delta neutral">
                                {t("delta.noBaseline")}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </dl>
                  ) : (
                    <span className="muted small">{t("service.noMetrics")}</span>
                  )}
                </td>
                <td data-label={t("dashboard.column.data")}>
                  {service ? (
                    <div className="dash-data-cell">
                      <span>
                        <span className="muted">{t("service.rows")}</span>{" "}
                        <strong>{formatNumber(service.rows, locale)}</strong>
                      </span>
                      {typeof service.data_age_days === "number" ? (
                        <span className="muted small">
                          {t("service.dataAge", {
                            days: service.data_age_days,
                          })}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <span className="muted small">
                      {t("common.notAvailable")}
                    </span>
                  )}
                </td>
              </tr>
              {hasNotes ? (
                <tr className="dash-notes-row">
                  <td colSpan={4}>
                    <div className="dash-row-notes">
                      {service?.error ? (
                        <p className="inline-error">
                          {service.error.code}: {service.error.message}
                        </p>
                      ) : null}
                      {service?.limitations?.length ? (
                        <div>
                          <h4>{t("service.limitations")}</h4>
                          <ul className="service-list">
                            {service.limitations.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {service?.warnings?.length ? (
                        <div>
                          <h4>{t("service.warnings")}</h4>
                          <ul className="service-list">
                            {service.warnings.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : null}
            </Fragment>
          );
        })}
      </tbody>
    </Table>
  );
}
