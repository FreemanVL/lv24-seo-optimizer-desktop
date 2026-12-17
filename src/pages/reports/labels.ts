import type { MessageKey } from "@/shared/i18n";
import type { DigestConfidence } from "@/entities/report/model/digest";

export const CAUSE_KEYS: Record<string, MessageKey> = {
  new_crawl_issue: "reports.digest.cause.new_crawl_issue",
  resolved_crawl_issue: "reports.digest.cause.resolved_crawl_issue",
  indexing_event: "reports.digest.cause.indexing_event",
  page_state: "reports.digest.cause.page_state",
  unexplained: "reports.digest.cause.unexplained",
};

export const CAUSE_TONES: Record<
  string,
  "neutral" | "success" | "warning" | "info"
> = {
  new_crawl_issue: "warning",
  resolved_crawl_issue: "success",
  indexing_event: "info",
  page_state: "info",
  unexplained: "neutral",
};

export const CONFIDENCE_KEYS: Record<DigestConfidence, MessageKey> = {
  high: "reports.digest.confidence.high",
  medium: "reports.digest.confidence.medium",
  low: "reports.digest.confidence.low",
  unknown: "reports.digest.confidence.unknown",
};

export const CONFIDENCE_TONES: Record<
  DigestConfidence,
  "neutral" | "success" | "warning"
> = {
  high: "success",
  medium: "warning",
  low: "neutral",
  unknown: "neutral",
};

export const DEVICE_KEYS: Record<string, MessageKey> = {
  phone: "reports.cwv.device.phone",
  desktop: "reports.cwv.device.desktop",
  tablet: "reports.cwv.device.tablet",
  unknown: "reports.cwv.device.unknown",
};

export const METRIC_KEYS: Record<string, MessageKey> = {
  largest_contentful_paint: "reports.cwv.metric.lcp",
  interaction_to_next_paint: "reports.cwv.metric.inp",
  cumulative_layout_shift: "reports.cwv.metric.cls",
  first_contentful_paint: "reports.cwv.metric.fcp",
  experimental_time_to_first_byte: "reports.cwv.metric.ttfb",
  first_input_delay: "reports.cwv.metric.fid",
  lcp: "reports.cwv.metric.lcp",
  inp: "reports.cwv.metric.inp",
  cls: "reports.cwv.metric.cls",
  fcp: "reports.cwv.metric.fcp",
  ttfb: "reports.cwv.metric.ttfb",
  fid: "reports.cwv.metric.fid",
};

export const LIMITATION_KEYS: Record<string, MessageKey> = {
  cwv_no_rows: "reports.cwv.limitation.cwv_no_rows",
  cwv_template_missing: "reports.cwv.limitation.cwv_template_missing",
  cwv_device_missing: "reports.cwv.limitation.cwv_device_missing",
  cwv_lab_ignored: "reports.cwv.limitation.cwv_lab_ignored",
  cwv_values_ignored: "reports.cwv.limitation.cwv_values_ignored",
  cwv_p75_worst_page: "reports.cwv.limitation.cwv_p75_worst_page",
  cwv_no_comparison: "reports.cwv.limitation.cwv_no_comparison",
};

export function causeLabel(
  cause: string,
  t: (key: MessageKey) => string,
): string {
  const key = CAUSE_KEYS[cause];
  return key ? t(key) : t("reports.digest.cause.unknown");
}

export function confidenceLabel(
  confidence: DigestConfidence,
  t: (key: MessageKey) => string,
): string {
  return t(CONFIDENCE_KEYS[confidence]);
}

export function deviceLabel(
  device: string,
  t: (key: MessageKey) => string,
): string {
  const key = DEVICE_KEYS[device];
  return key ? t(key) : device;
}

export function cwvMetricLabel(
  metric: string | null,
  t: (key: MessageKey) => string,
): string | null {
  if (!metric) {
    return null;
  }
  const key = METRIC_KEYS[metric];
  return key ? t(key) : metric;
}

export function limitationText(
  code: string,
  t: (key: MessageKey) => string,
): string {
  const key = LIMITATION_KEYS[code];
  return key ? t(key) : code;
}
