import { samePath } from "@/entities/workspace";
import type { PortfolioSite } from "@/entities/portfolio";
import { useI18n } from "@/shared/i18n";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Table } from "@/shared/ui/Table";

export interface PortfolioSitesTableProps {
  sites: readonly PortfolioSite[];
  activePath: string | null;
  busyPath: string | null;
  onOpen: (site: PortfolioSite) => void;
}

/**
 * Compact portfolio table. A broken project keeps its row and shows its own
 * error next to healthy sites, while unknown counters stay unknown.
 */
export function PortfolioSitesTable({
  sites,
  activePath,
  busyPath,
  onOpen,
}: PortfolioSitesTableProps) {
  const { t, locale } = useI18n();

  return (
    <Table caption={t("portfolio.sitesTitle")} className="portfolio-table pf-table">
      <thead>
        <tr>
          <th scope="col">{t("portfolio.column.site")}</th>
          <th scope="col">{t("portfolio.column.lastActivity")}</th>
          <th scope="col">{t("portfolio.column.issues")}</th>
          <th scope="col">{t("portfolio.column.status")}</th>
          <th scope="col">{t("portfolio.column.action")}</th>
        </tr>
      </thead>
      <tbody>
        {sites.map((site) => {
          const active = samePath(site.configPath, activePath);
          const busy = samePath(site.configPath, busyPath);
          const total = site.issues.total;
          return (
            <tr
              key={site.configPath}
              aria-current={active ? "true" : undefined}
              className={site.error ? "pf-row-error" : undefined}
            >
              <td data-label={t("portfolio.column.site")}>
                <div className="pf-site">
                  <strong className="pf-site-name">{site.name}</strong>
                  {site.property ? (
                    <code className="pf-property">{site.property}</code>
                  ) : (
                    <span className="muted small">
                      {t("portfolio.noProperty")}
                    </span>
                  )}
                  <span
                    className="muted small pf-path"
                    title={site.configPath}
                  >
                    {site.configPath}
                  </span>
                </div>
              </td>
              <td
                data-label={t("portfolio.column.lastActivity")}
                className="pf-activity"
              >
                {site.lastActivity ? (
                  formatDateTime(site.lastActivity, locale)
                ) : (
                  <span className="muted small">{t("portfolio.noActivity")}</span>
                )}
              </td>
              <td data-label={t("portfolio.column.issues")}>
                {total === null ? (
                  <span className="muted small">
                    {t("portfolio.issuesUnknown")}
                  </span>
                ) : total === 0 ? (
                  <span className="muted small">{t("portfolio.noIssues")}</span>
                ) : (
                  <div className="pf-issues">
                    <strong className="pf-issue-total">
                      {formatNumber(total, locale)}
                    </strong>
                    <div className="pf-issue-meta">
                      {site.issues.critical ? (
                        <Badge tone="danger">
                          {t("portfolio.issueCritical", {
                            count: site.issues.critical,
                          })}
                        </Badge>
                      ) : null}
                      {site.issues.all !== null &&
                      site.issues.all > total ? (
                        <span className="muted small">
                          {t("portfolio.issueAll", {
                            count: site.issues.all,
                          })}
                        </span>
                      ) : null}
                    </div>
                  </div>
                )}
              </td>
              <td data-label={t("portfolio.column.status")}>
                {site.error ? (
                  <div className="pf-site-error">
                    <Badge tone="danger">{t("portfolio.siteError")}</Badge>
                    <span className="pf-error-text">{site.error}</span>
                  </div>
                ) : active ? (
                  <Badge tone="success">{t("workspace.active")}</Badge>
                ) : (
                  <span className="muted small">
                    {t("common.notAvailable")}
                  </span>
                )}
              </td>
              <td data-label={t("portfolio.column.action")}>
                <Button
                  variant="secondary"
                  loading={busy}
                  disabled={busyPath !== null && !busy}
                  onClick={() => onOpen(site)}
                >
                  {busy
                    ? t("workspace.activating")
                    : t("portfolio.openWorkspace")}
                </Button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
