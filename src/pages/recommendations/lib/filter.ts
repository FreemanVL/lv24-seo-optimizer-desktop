import {
  RECOMMENDATION_CATEGORIES,
  RECOMMENDATION_SEVERITIES,
  type Recommendation,
  type RecommendationCategory,
  type RecommendationSeverity,
  type RecommendationTextField,
} from "@/entities/recommendation/model/types";

export type RecommendationSort =
  | "report"
  | "severity-desc"
  | "severity-asc"
  | "impact-desc";

export interface RecommendationFilterState {
  source: string;
  severity: string;
  category: string;
  query: string;
  sort: RecommendationSort;
}

export interface RecommendationFacets {
  severities: { value: RecommendationSeverity; count: number }[];
  categories: { value: RecommendationCategory; count: number }[];
}

export function recommendationFacets(
  items: readonly Recommendation[],
): RecommendationFacets {
  const severityCounts = new Map<RecommendationSeverity, number>();
  const categoryCounts = new Map<RecommendationCategory, number>();
  for (const item of items) {
    severityCounts.set(
      item.severity,
      (severityCounts.get(item.severity) ?? 0) + 1,
    );
    categoryCounts.set(
      item.category,
      (categoryCounts.get(item.category) ?? 0) + 1,
    );
  }
  return {
    severities: RECOMMENDATION_SEVERITIES.filter((value) =>
      severityCounts.has(value),
    ).map((value) => ({ value, count: severityCounts.get(value) ?? 0 })),
    categories: RECOMMENDATION_CATEGORIES.filter((value) =>
      categoryCounts.has(value),
    ).map((value) => ({ value, count: categoryCounts.get(value) ?? 0 })),
  };
}

/**
 * Filter and sort one immutable recommendation list. `searchText` returns the
 * already localised searchable haystack for each item.
 */
export function filterRecommendations(
  items: readonly Recommendation[],
  filters: RecommendationFilterState,
  searchText: (item: Recommendation) => string,
): Recommendation[] {
  const matched = items.filter(
    (item) =>
      (filters.source === "all" || item.source === filters.source) &&
      (filters.severity === "all" || item.severity === filters.severity) &&
      (filters.category === "all" || item.category === filters.category) &&
      matchesSearch(searchText(item), filters.query),
  );
  return sortRecommendations(matched, filters.sort);
}

const SEVERITY_RANK: Record<RecommendationSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export type TaskTextResolver = (
  recommendation: Recommendation,
  field: RecommendationTextField,
) => string;

export type SourceTextResolver = (
  source: string,
  provider?: string | null,
) => string;

/**
 * Searchable text for one recommendation: the localised task copy plus the
 * English brief fields, the evidence and the provider label. Lower-cased once
 * per item so a query of several words can be matched without re-walking the
 * object for every keystroke.
 */
export function recommendationSearchText(
  recommendation: Recommendation,
  taskText: TaskTextResolver,
  sourceLabel: SourceTextResolver,
  labels: { severity?: string; category?: string } = {},
): string {
  return [
    taskText(recommendation, "title"),
    taskText(recommendation, "action"),
    taskText(recommendation, "verification"),
    recommendation.title,
    recommendation.action,
    recommendation.verification,
    recommendation.query ?? "",
    recommendation.page ?? "",
    sourceLabel(recommendation.source, recommendation.provider),
    recommendation.category,
    recommendation.severity,
    labels.severity ?? "",
    labels.category ?? "",
    ...(recommendation.rule_ids ?? []),
    ...recommendation.evidence.map((row) => `${row.key} ${row.value}`),
  ]
    .join("\n")
    .toLowerCase();
}

/** Every whitespace-separated term must be present; an empty query matches. */
export function matchesSearch(text: string, query: string): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return terms.every((term) => text.includes(term));
}

/** Stable severity sort; ties keep the report order. */
export function sortRecommendations(
  items: readonly Recommendation[],
  sort: RecommendationSort,
): Recommendation[] {
  if (sort === "report") {
    return [...items];
  }
  if (sort === "impact-desc") {
    return items
      .map((item, index) => ({ item, index }))
      .sort((left, right) => {
        const leftClicks = left.item.expected_clicks;
        const rightClicks = right.item.expected_clicks;
        if (leftClicks === undefined && rightClicks === undefined) {
          return left.index - right.index;
        }
        if (leftClicks === undefined) {
          return 1;
        }
        if (rightClicks === undefined) {
          return -1;
        }
        return rightClicks - leftClicks || left.index - right.index;
      })
      .map((entry) => entry.item);
  }
  const direction = sort === "severity-desc" ? 1 : -1;
  return items
    .map((item, index) => ({ item, index }))
    .sort((left, right) => {
      const bySeverity =
        (SEVERITY_RANK[left.item.severity] -
          SEVERITY_RANK[right.item.severity]) *
        direction;
      return bySeverity !== 0 ? bySeverity : left.index - right.index;
    })
    .map((entry) => entry.item);
}
