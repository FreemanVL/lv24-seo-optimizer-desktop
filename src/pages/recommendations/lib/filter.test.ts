import { describe, expect, it } from "vitest";
import type { Recommendation } from "@/entities/recommendation/model/types";
import {
  filterRecommendations,
  matchesSearch,
  recommendationFacets,
  recommendationSearchText,
  sortRecommendations,
} from "./filter";

function recommendation(
  overrides: Partial<Recommendation> & Pick<Recommendation, "id">,
): Recommendation {
  return {
    category: "opportunity",
    severity: "medium",
    source: "gsc",
    title: `Title ${overrides.id}`,
    action: `Action ${overrides.id}`,
    verification: `Verify ${overrides.id}`,
    evidence: [{ key: "clicks", value: "12" }],
    ...overrides,
  };
}

const taskText = (item: Recommendation, field: "title" | "action" | "verification") =>
  `${field}:${item.id}`;
const sourceLabel = (source: string) => source.toUpperCase();

describe("matchesSearch", () => {
  it("requires every whitespace-separated term, case-insensitively", () => {
    expect(matchesSearch("decay queue clicks", "DECAY clicks")).toBe(true);
    expect(matchesSearch("decay queue clicks", "decay impressions")).toBe(false);
    expect(matchesSearch("anything", "   ")).toBe(true);
  });
});

describe("recommendationSearchText", () => {
  it("indexes the localised copy, the English brief, evidence and page", () => {
    const item = recommendation({
      id: "r1",
      page: "https://example.com/pricing",
      query: "seo tools",
      rule_ids: ["decay-title"],
    });
    const text = recommendationSearchText(item, taskText, sourceLabel, {
      severity: "Критично",
      category: "Возможность",
    });

    expect(text).toContain("title:r1");
    expect(text).toContain("action:r1");
    expect(text).toContain("https://example.com/pricing");
    expect(text).toContain("seo tools");
    expect(text).toContain("decay-title");
    expect(text).toContain("clicks 12");
    expect(text).toContain("gsc");
    expect(text).toContain("критично");
    expect(text).toContain("возможность");
  });
});

describe("sortRecommendations", () => {
  const items = [
    recommendation({ id: "low", severity: "low" }),
    recommendation({ id: "critical", severity: "critical" }),
    recommendation({ id: "medium", severity: "medium" }),
    recommendation({ id: "critical-2", severity: "critical" }),
  ];

  it("keeps report order by default", () => {
    expect(sortRecommendations(items, "report").map((item) => item.id)).toEqual([
      "low",
      "critical",
      "medium",
      "critical-2",
    ]);
  });

  it("sorts critical first and stays stable for ties", () => {
    expect(
      sortRecommendations(items, "severity-desc").map((item) => item.id),
    ).toEqual(["critical", "critical-2", "medium", "low"]);
  });

  it("sorts low first without mutating the input", () => {
    const sorted = sortRecommendations(items, "severity-asc");
    expect(sorted.map((item) => item.id)).toEqual([
      "low",
      "medium",
      "critical",
      "critical-2",
    ]);
    expect(items.map((item) => item.id)).toEqual([
      "low",
      "critical",
      "medium",
      "critical-2",
    ]);
  });

  it("sorts by expected clicks with missing values last and stable ties", () => {
    const items = [
      recommendation({ id: "none" }),
      recommendation({ id: "ten", expected_clicks: 10 }),
      recommendation({ id: "thirty", expected_clicks: 30 }),
      recommendation({ id: "ten-2", expected_clicks: 10 }),
    ];
    expect(
      sortRecommendations(items, "impact-desc").map((item) => item.id),
    ).toEqual(["thirty", "ten", "ten-2", "none"]);
    expect(items.map((item) => item.id)).toEqual([
      "none",
      "ten",
      "thirty",
      "ten-2",
    ]);
  });
});

describe("recommendationFacets", () => {
  it("counts only present severities and categories in canonical order", () => {
    const facets = recommendationFacets([
      recommendation({ id: "a", severity: "low", category: "crawl" }),
      recommendation({ id: "b", severity: "high", category: "crawl" }),
      recommendation({ id: "c", severity: "high", category: "opportunity" }),
    ]);
    expect(facets.severities).toEqual([
      { value: "high", count: 2 },
      { value: "low", count: 1 },
    ]);
    expect(facets.categories).toEqual([
      { value: "opportunity", count: 1 },
      { value: "crawl", count: 2 },
    ]);
  });
});

describe("filterRecommendations", () => {
  const items = [
    recommendation({ id: "a", severity: "high", category: "crawl", source: "crawl" }),
    recommendation({ id: "b", severity: "low", category: "opportunity", source: "gsc" }),
    recommendation({ id: "c", severity: "high", category: "crawl", source: "report", expected_clicks: 12 }),
  ];
  const searchText = (item: Recommendation) =>
    `${item.id} ${item.category} ${item.source}`.toLowerCase();

  it("combines category, severity, source and query filters, then sorts", () => {
    const result = filterRecommendations(
      items,
      {
        source: "all",
        severity: "high",
        category: "crawl",
        query: "crawl",
        sort: "impact-desc",
      },
      searchText,
    );
    expect(result.map((item) => item.id)).toEqual(["c", "a"]);
  });

  it("returns nothing when a category filter excludes every item", () => {
    expect(
      filterRecommendations(
        items,
        {
          source: "all",
          severity: "all",
          category: "configuration",
          query: "",
          sort: "report",
        },
        searchText,
      ),
    ).toEqual([]);
  });
});
