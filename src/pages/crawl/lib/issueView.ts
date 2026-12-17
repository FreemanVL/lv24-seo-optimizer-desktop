import {
  CRAWL_SEVERITIES,
  type CrawlIssue,
  type CrawlSeverity,
} from "@/entities/crawl";

/** Priority order shared by the issue summary, grouping and sorting. */
export const CRAWL_SEVERITY_RANK: Record<CrawlSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  unknown: 4,
};

export type CrawlSort = "priority" | "affected" | "rule";

export interface CrawlSeverityFacet {
  severity: CrawlSeverity;
  count: number;
}

/**
 * Severity distribution of the issue rows returned in this payload. It is
 * explicitly row-based: `reportedTotal` keeps the engine summary beside it so
 * the page can say when rows and summary disagree instead of extrapolating.
 */
export interface CrawlIssueDistribution {
  severities: CrawlSeverityFacet[];
  rowCount: number;
  reportedTotal: number | null;
  partial: boolean;
}

export interface CrawlRuleGroup {
  ruleId: string;
  /** Highest severity actually observed among this rule's rows. */
  severity: CrawlSeverity;
  severities: CrawlSeverityFacet[];
  issues: CrawlIssue[];
  issueCount: number;
  urlCount: number;
  sampleUrl: string;
  sampleDetail: Record<string, unknown>;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function crawlIssueDistribution(
  issues: readonly CrawlIssue[],
  reportedTotal: number | null,
): CrawlIssueDistribution {
  const counts = new Map<CrawlSeverity, number>();
  for (const issue of issues) {
    counts.set(issue.severity, (counts.get(issue.severity) ?? 0) + 1);
  }
  return {
    severities: CRAWL_SEVERITIES.filter((severity) => counts.has(severity)).map(
      (severity) => ({ severity, count: counts.get(severity) ?? 0 }),
    ),
    rowCount: issues.length,
    reportedTotal,
    partial: reportedTotal !== null && reportedTotal !== issues.length,
  };
}

function highestObservedSeverity(issues: readonly CrawlIssue[]): CrawlSeverity {
  let best: CrawlSeverity = "unknown";
  for (const issue of issues) {
    if (CRAWL_SEVERITY_RANK[issue.severity] < CRAWL_SEVERITY_RANK[best]) {
      best = issue.severity;
    }
  }
  return best;
}

function groupSeverityFacets(
  issues: readonly CrawlIssue[],
): CrawlSeverityFacet[] {
  const counts = new Map<CrawlSeverity, number>();
  for (const issue of issues) {
    counts.set(issue.severity, (counts.get(issue.severity) ?? 0) + 1);
  }
  return CRAWL_SEVERITIES.filter((severity) => counts.has(severity)).map(
    (severity) => ({ severity, count: counts.get(severity) ?? 0 }),
  );
}

/** Group filtered issues by rule; every count comes from the passed rows. */
export function crawlRuleGroups(
  issues: readonly CrawlIssue[],
  sort: CrawlSort = "priority",
): CrawlRuleGroup[] {
  const grouped = new Map<string, CrawlIssue[]>();
  for (const issue of issues) {
    const current = grouped.get(issue.rule_id);
    if (current) {
      current.push(issue);
    } else {
      grouped.set(issue.rule_id, [issue]);
    }
  }

  const groups: CrawlRuleGroup[] = [];
  for (const [ruleId, rows] of grouped) {
    const sortedRows = [...rows].sort(
      (a, b) =>
        CRAWL_SEVERITY_RANK[a.severity] - CRAWL_SEVERITY_RANK[b.severity] ||
        compareText(a.url, b.url),
    );
    const sample = sortedRows[0];
    groups.push({
      ruleId,
      severity: highestObservedSeverity(rows),
      severities: groupSeverityFacets(rows),
      issues: sortedRows,
      issueCount: rows.length,
      urlCount: new Set(rows.map((row) => row.url)).size,
      sampleUrl: sample?.url ?? "",
      sampleDetail: sample?.detail ?? {},
    });
  }
  return sortCrawlRuleGroups(groups, sort);
}

export function sortCrawlRuleGroups(
  groups: readonly CrawlRuleGroup[],
  sort: CrawlSort,
): CrawlRuleGroup[] {
  const comparePriority = (a: CrawlRuleGroup, b: CrawlRuleGroup): number =>
    CRAWL_SEVERITY_RANK[a.severity] - CRAWL_SEVERITY_RANK[b.severity] ||
    b.issueCount - a.issueCount ||
    compareText(a.ruleId, b.ruleId);

  if (sort === "rule") {
    return [...groups].sort(
      (a, b) =>
        compareText(a.ruleId, b.ruleId) ||
        CRAWL_SEVERITY_RANK[a.severity] - CRAWL_SEVERITY_RANK[b.severity],
    );
  }
  if (sort === "affected") {
    return [...groups].sort(
      (a, b) =>
        b.urlCount - a.urlCount ||
        b.issueCount - a.issueCount ||
        comparePriority(a, b),
    );
  }
  return [...groups].sort(comparePriority);
}

export interface CrawlDetailEntry {
  key: string;
  value: string;
}

function detailValueText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (value === null || value === undefined) {
    return String(value);
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value) ?? "";
  } catch {
    return "";
  }
}

/**
 * Ordered key/value pairs from the engine detail payload for the drilldown.
 * Nothing is renamed, summarised or inferred.
 */
export function crawlIssueDetailEntries(
  detail: Record<string, unknown>,
): CrawlDetailEntry[] {
  return Object.entries(detail)
    .sort(([a], [b]) => compareText(a, b))
    .map(([key, value]) => ({ key, value: detailValueText(value) }));
}
