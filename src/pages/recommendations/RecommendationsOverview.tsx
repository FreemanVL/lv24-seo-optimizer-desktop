import { useMemo } from "react";
import type { Recommendation } from "@/entities/recommendation/model/types";
import { useRecommendationCopy } from "@/entities/recommendation/model/useRecommendationCopy";
import { formatNumber } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import {
  fillRecommendationsCopy,
  type RecommendationsPageCopy,
} from "./copy";
import { recommendationFacets } from "./lib/filter";

function severityTone(
  severity: Recommendation["severity"],
): "danger" | "warning" | "info" | "neutral" {
  if (severity === "critical") return "danger";
  if (severity === "high") return "warning";
  if (severity === "medium") return "info";
  return "neutral";
}

export function RecommendationsOverview({
  recommendations,
  pageCopy,
  locale,
}: {
  recommendations: readonly Recommendation[];
  pageCopy: RecommendationsPageCopy;
  locale: string;
}) {
  const copy = useRecommendationCopy();
  const facets = useMemo(
    () => recommendationFacets(recommendations),
    [recommendations],
  );
  const criticalHigh = facets.severities
    .filter((item) => item.value === "critical" || item.value === "high")
    .reduce((sum, item) => sum + item.count, 0);
  const sources = new Set(recommendations.map((item) => item.source)).size;
  const top = facets.severities[0]?.value ?? null;

  return (
    <Card className="rec-overview" data-testid="recommendations-overview">
      <div className="card-header">
        <div>
          <p className="eyebrow">{copy.title}</p>
          <h2>{pageCopy.focusTitle}</h2>
          <p className="muted small">{pageCopy.focusHint}</p>
        </div>
        <Badge tone="neutral">
          {formatNumber(recommendations.length, locale)}
        </Badge>
      </div>

      <div className="rec-focus-grid">
        <div className="rec-focus-item">
          <span className="muted small">{pageCopy.focusCriticalHigh}</span>
          <strong>
            {fillRecommendationsCopy(pageCopy.focusCriticalHighValue, {
              count: formatNumber(criticalHigh, locale),
              total: formatNumber(recommendations.length, locale),
            })}
          </strong>
        </div>
        <div className="rec-focus-item">
          <span className="muted small">{pageCopy.focusCategories}</span>
          <strong>{formatNumber(facets.categories.length, locale)}</strong>
        </div>
        <div className="rec-focus-item">
          <span className="muted small">{pageCopy.focusSources}</span>
          <strong>{formatNumber(sources, locale)}</strong>
        </div>
        <div className="rec-focus-item">
          <span className="muted small">{pageCopy.focusTopSeverity}</span>
          <span>
            {top ? (
              <Badge tone={severityTone(top)}>{copy.severity[top]}</Badge>
            ) : (
              <span className="muted small">{pageCopy.focusNoPriority}</span>
            )}
          </span>
        </div>
      </div>
    </Card>
  );
}
