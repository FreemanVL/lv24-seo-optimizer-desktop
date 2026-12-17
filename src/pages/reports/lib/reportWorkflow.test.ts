import { describe, expect, it } from "vitest";
import type { DigestItem } from "@/entities/report/model/digest";
import type { CwvRow } from "@/entities/report/model/cwv";
import {
  CWV_FILTERS_DEFAULT,
  DIGEST_FILTERS_DEFAULT,
  actionableDigestItems,
  cwvFacets,
  cwvRegressionRows,
  digestFacets,
  displayReportValue,
  filterCwvRows,
  filterDigestItems,
  filterReportRows,
  reportRowDetailEntries,
  reportSourceGaps,
} from "./reportWorkflow";

function digestItem(
  overrides: Partial<DigestItem> & Pick<DigestItem, "metric">,
): DigestItem {
  return {
    change: {
      current: null,
      previous: null,
      absDelta: null,
      pctDelta: null,
      direction: null,
      good: null,
    },
    cause: "unexplained",
    confidence: "unknown",
    evidence: [],
    nextAction: null,
    ...overrides,
  };
}

function cwvRow(
  overrides: Partial<CwvRow> & Pick<CwvRow, "template" | "device">,
): CwvRow {
  return {
    metric: "lcp",
    p75: 2500,
    unit: "ms",
    regression: null,
    delta: null,
    deltaPct: null,
    ...overrides,
  };
}

describe("digest filters and facets", () => {
  const items = [
    digestItem({
      metric: "clicks",
      cause: "new_crawl_issue",
      confidence: "high",
      nextAction: "Fix the server error.",
      evidence: [{ kind: "crawl_issue", ruleId: "server-error", url: "https://example.com/a", severity: "high", change: null, reason: null, field: null, value: null, date: null, extra: {} }],
    }),
    digestItem({ metric: "ctr", cause: "unexplained", confidence: "low" }),
    digestItem({
      metric: "impressions",
      cause: "indexing_event",
      confidence: "medium",
      nextAction: "Request indexing.",
    }),
  ];

  it("counts facets and actionable items from actual rows only", () => {
    const facets = digestFacets(items);
    expect(facets.confidences).toEqual([
      { value: "high", count: 1 },
      { value: "medium", count: 1 },
      { value: "low", count: 1 },
    ]);
    expect(facets.causes.map((item) => item.value)).toEqual([
      "indexing_event",
      "new_crawl_issue",
      "unexplained",
    ]);
    expect(facets.actionable).toBe(2);
    expect(actionableDigestItems(items).map((item) => item.metric)).toEqual([
      "clicks",
      "impressions",
    ]);
  });

  it("filters by confidence, cause, action and query, then sorts by confidence", () => {
    expect(
      filterDigestItems(items, {
        ...DIGEST_FILTERS_DEFAULT,
        confidence: "high",
      }).map((item) => item.metric),
    ).toEqual(["clicks"]);
    expect(
      filterDigestItems(items, {
        ...DIGEST_FILTERS_DEFAULT,
        cause: "unexplained",
      }).map((item) => item.metric),
    ).toEqual(["ctr"]);
    expect(
      filterDigestItems(items, {
        ...DIGEST_FILTERS_DEFAULT,
        actionableOnly: true,
        sort: "confidence",
      }).map((item) => item.metric),
    ).toEqual(["clicks", "impressions"]);
    expect(
      filterDigestItems(items, {
        ...DIGEST_FILTERS_DEFAULT,
        query: "server error",
      }).map((item) => item.metric),
    ).toEqual(["clicks"]);
  });
});

describe("cwv filters and facets", () => {
  const rows = [
    cwvRow({ template: "/product/*", device: "phone", regression: true }),
    cwvRow({ template: "/blog/*", device: "desktop", regression: false }),
    cwvRow({ template: "/home/*", device: "phone", regression: null }),
  ];

  it("counts devices and regression classifications", () => {
    expect(cwvFacets(rows)).toEqual({
      devices: [
        { value: "phone", count: 2 },
        { value: "desktop", count: 1 },
      ],
      regressed: 1,
      notRegressed: 1,
      unclassified: 1,
    });
    expect(cwvRegressionRows(rows).map((row) => row.template)).toEqual([
      "/product/*",
    ]);
  });

  it("filters by device, regression state and query without mutating rows", () => {
    expect(
      filterCwvRows(rows, {
        ...CWV_FILTERS_DEFAULT,
        device: "phone",
        regression: "regressed",
      }).map((row) => row.template),
    ).toEqual(["/product/*"]);
    expect(
      filterCwvRows(rows, {
        ...CWV_FILTERS_DEFAULT,
        regression: "unclassified",
      }).map((row) => row.template),
    ).toEqual(["/home/*"]);
    expect(
      filterCwvRows(rows, {
        ...CWV_FILTERS_DEFAULT,
        query: "blog",
      }).map((row) => row.template),
    ).toEqual(["/blog/*"]);
    expect(rows).toHaveLength(3);
  });
});

describe("report source gaps", () => {
  it("returns only explicitly listed gaps in a deterministic order", () => {
    expect(
      reportSourceGaps({
        sources_incomplete: ["gsc", "gsc"],
        sources_missing: ["metrika"],
        sources_failed: ["crux"],
      }),
    ).toEqual([
      { state: "failed", source: "crux" },
      { state: "missing", source: "metrika" },
      { state: "incomplete", source: "gsc" },
    ]);
  });

  it("does not infer gaps when arrays are absent", () => {
    expect(reportSourceGaps({})).toEqual([]);
  });
});

describe("report row drilldown helpers", () => {
  it("redacts secret-shaped keys, sorts keys and truncates long values", () => {
    const entries = reportRowDetailEntries({
      z: "last",
      api_key: "super-secret",
      nested: { token: "abc", ok: true },
      long: "x".repeat(20),
    });
    expect(entries.map((entry) => entry.key)).toEqual([
      "api_key",
      "long",
      "nested",
      "z",
    ]);
    expect(entries[0].value).toBe("[redacted]");
    expect(entries[2].value).toBe('{"token":"[redacted]","ok":true}');
    expect(displayReportValue("x".repeat(20), 6)).toBe("xxxxx…");
  });

  it("filters rows by every query term and keeps non-matching text honest", () => {
    const rows = [{ query: "seo tools", clicks: 10 }, { query: "pricing" }];
    expect(filterReportRows(rows, "SEO 10")).toEqual([rows[0]]);
    expect(filterReportRows(rows, "seo pricing")).toEqual([]);
    expect(filterReportRows(rows, "   ")).toEqual(rows);
  });
});
