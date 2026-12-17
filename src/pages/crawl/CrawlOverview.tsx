import { Link } from "react-router-dom";
import type { CrawlResult } from "@/entities/crawl";
import { formatNumber } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import type { CrawlIssueDistribution } from "./lib/issueView";
import { fillCrawlCopy, type CrawlPageCopy } from "./copy";
import { crawlSeverityTone } from "./ui";

export function CrawlOverview({
  result,
  copy,
  locale,
  distribution,
  requestText,
}: {
  result: CrawlResult;
  copy: CrawlPageCopy;
  locale: string;
  distribution: CrawlIssueDistribution;
  requestText: string;
}) {
  const reportedTotal =
    distribution.reportedTotal === null
      ? "—"
      : formatNumber(distribution.reportedTotal, locale);
  const rows = formatNumber(distribution.rowCount, locale);
  const summary = result.summary;

  return (
    <Card className="crawl-overview" data-testid="crawl-overview">
      <div className="card-header">
        <div>
          <p className="eyebrow">{copy.overviewTitle}</p>
          <h2>{copy.summaryTitle}</h2>
          <p className="muted small">{copy.summaryHint}</p>
        </div>
        <div className="badge-row">
          {summary.truncated === true ? (
            <Badge tone="warning">{copy.truncated}</Badge>
          ) : summary.truncated === false ? (
            <Badge tone="success">{copy.notTruncated}</Badge>
          ) : null}
        </div>
      </div>

      <div className="crawl-facts">
        <div className="crawl-fact">
          <span className="muted small">{copy.statUrls}</span>
          <strong>{formatNumber(summary.urls, locale)}</strong>
        </div>
        <div className="crawl-fact">
          <span className="muted small">{copy.statFetched}</span>
          <strong>{formatNumber(summary.fetched, locale)}</strong>
        </div>
        <div className="crawl-fact">
          <span className="muted small">{copy.statErrors}</span>
          <strong>{formatNumber(summary.errors, locale)}</strong>
        </div>
        <div className="crawl-fact">
          <span className="muted small">{copy.statBlocked}</span>
          <strong>{formatNumber(summary.blocked, locale)}</strong>
        </div>
        <div className="crawl-fact">
          <span className="muted small">{copy.statIssues}</span>
          <strong>{formatNumber(summary.issues, locale)}</strong>
        </div>
        <div className="crawl-fact">
          <span className="muted small">{copy.statSitemap}</span>
          <strong>{formatNumber(summary.sitemap_urls, locale)}</strong>
        </div>
        <div className="crawl-fact">
          <span className="muted small">{copy.statRequests}</span>
          <strong>{requestText}</strong>
        </div>
      </div>

      {summary.start_url || summary.site_url ? (
        <p className="muted small crawl-source">
          {summary.start_url ? (
            <span>
              {copy.startLabel}: <code>{summary.start_url}</code>
            </span>
          ) : null}
          {summary.site_url ? (
            <span>
              {copy.siteLabel}: <code>{summary.site_url}</code>
            </span>
          ) : null}
        </p>
      ) : null}

      <section
        className="crawl-pulse"
        aria-label={copy.issuePulseTitle}
        data-testid="crawl-severity-overview"
      >
        <div className="crawl-section-heading">
          <div>
            <h3>{copy.issuePulseTitle}</h3>
            <p className="muted small">{copy.overviewHint}</p>
          </div>
          <Badge tone="neutral">
            {fillCrawlCopy(copy.distributionRows, { count: rows })}
          </Badge>
        </div>
        {distribution.rowCount > 0 ? (
          <>
            <ul className="crawl-pulse-list">
              {distribution.severities.map((item) => (
                <li
                  key={item.severity}
                  className={`crawl-pulse-item crawl-pulse-${item.severity}`}
                >
                  <Badge tone={crawlSeverityTone(item.severity)}>
                    {copy.severityLabel[item.severity]}
                  </Badge>
                  <strong>{formatNumber(item.count, locale)}</strong>
                </li>
              ))}
            </ul>
            <p className="muted small crawl-pulse-note">
              {distribution.partial
                ? fillCrawlCopy(copy.distributionPartial, {
                    rows,
                    total: reportedTotal,
                  })
                : fillCrawlCopy(copy.distributionExact, { rows })}
            </p>
          </>
        ) : (
          <p className="muted small crawl-pulse-note">
            {fillCrawlCopy(copy.distributionUnknown, { total: reportedTotal })}
          </p>
        )}
      </section>

      <div className="crawl-next-actions">
        <span className="muted small">{copy.nextStepTitle}</span>
        <Link className="btn btn-secondary btn-small" to="/recommendations">
          {copy.openRecommendations}
        </Link>
        <Link className="btn btn-secondary btn-small" to="/reports">
          {copy.openReports}
        </Link>
      </div>
    </Card>
  );
}
