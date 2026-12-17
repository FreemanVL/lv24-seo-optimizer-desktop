import type { CrawlSeverity } from "@/entities/crawl";

export type BadgeTone = "danger" | "warning" | "info" | "neutral";

export function crawlSeverityTone(severity: CrawlSeverity): BadgeTone {
  if (severity === "critical" || severity === "high") {
    return "danger";
  }
  if (severity === "medium") {
    return "warning";
  }
  if (severity === "low") {
    return "info";
  }
  return "neutral";
}
