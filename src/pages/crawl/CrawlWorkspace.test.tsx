import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CRAWL_FILTERS_DEFAULT,
  crawlIssueFacets,
  type CrawlIssue,
} from "@/entities/crawl";
import { crawlPageCopy } from "./copy";
import { CrawlWorkspace } from "./CrawlWorkspace";
import { crawlRuleGroups } from "./lib/issueView";

const ISSUES: CrawlIssue[] = [
  {
    rule_id: "broken-link",
    severity: "high",
    url: "https://example.com/a",
    detail: { status: 404, target: "/missing" },
  },
  {
    rule_id: "broken-link",
    severity: "medium",
    url: "https://example.com/b",
    detail: { status: 410 },
  },
];

function render(
  overrides: Partial<Parameters<typeof CrawlWorkspace>[0]> = {},
) {
  const copy = crawlPageCopy("en");
  const facets = crawlIssueFacets(ISSUES);
  const groups = crawlRuleGroups(ISSUES);
  const noop = () => {};
  return renderToStaticMarkup(
    <CrawlWorkspace
      copy={copy}
      locale="en"
      issues={ISSUES}
      visibleIssues={ISSUES}
      groups={groups}
      facets={facets}
      filters={CRAWL_FILTERS_DEFAULT}
      view="rules"
      sort="priority"
      selectedRule={null}
      onFiltersChange={noop}
      onResetFilters={noop}
      onViewChange={noop}
      onSortChange={noop}
      onSelectRule={noop}
      onOpenRuleIssues={noop}
      {...overrides}
    />,
  );
}

describe("CrawlWorkspace", () => {
  it("renders severity chips, grouped rule table and rule drilldown", () => {
    const html = render({ selectedRule: "broken-link" });
    expect(html).toContain("By rule");
    expect(html).toContain("broken-link");
    expect(html).toContain("Rule drilldown");
    expect(html).toContain("https://example.com/a");
    expect(html).toContain("target");
    expect(html).toContain("/missing");
    expect(html).toContain("Severity");
  });

  it("keeps the flat URL view compact and offers raw evidence", () => {
    const html = render({ view: "issues" });
    expect(html).toContain("https://example.com/b");
    expect(html).toContain("Details");
    expect(html).toContain("All URLs");
  });

  it("keeps an honest empty state when filters hide every issue", () => {
    const html = render({ visibleIssues: [], groups: [] });
    expect(html).toContain("No issues match these filters");
  });
});
