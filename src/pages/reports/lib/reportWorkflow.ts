import type {
  DigestConfidence,
  DigestItem,
} from "@/entities/report/model/digest";
import type { CwvRow } from "@/entities/report/model/cwv";
import type { ReportMeta, ReportRow } from "@/entities/report/model/types";
import { isRecord } from "@/shared/lib/format";

export type DigestConfidenceFilter = "all" | DigestConfidence;
export type DigestSort = "engine" | "confidence";

export interface DigestFilters {
  confidence: DigestConfidenceFilter;
  cause: "all" | string;
  query: string;
  actionableOnly: boolean;
  sort: DigestSort;
}

export const DIGEST_FILTERS_DEFAULT: DigestFilters = {
  confidence: "all",
  cause: "all",
  query: "",
  actionableOnly: false,
  sort: "engine",
};

const CONFIDENCE_RANK: Record<DigestConfidence, number> = {
  high: 0,
  medium: 1,
  low: 2,
  unknown: 3,
};

const CONFIDENCE_ORDER: readonly DigestConfidence[] = [
  "high",
  "medium",
  "low",
  "unknown",
];

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function matchesQueryTerms(text: string, query: string): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return true;
  }
  const haystack = text.toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

function rawDigestHaystack(item: DigestItem): string {
  return [
    item.metric,
    item.cause,
    item.confidence,
    item.nextAction ?? "",
    ...item.evidence.flatMap((evidence) => [
      evidence.kind ?? "",
      evidence.url ?? "",
      evidence.ruleId ?? "",
      evidence.severity ?? "",
      evidence.change ?? "",
      evidence.reason ?? "",
      evidence.field ?? "",
      evidence.value ?? "",
      evidence.date ?? "",
    ]),
  ].join("\n");
}

export interface DigestFacets {
  confidences: { value: DigestConfidence; count: number }[];
  causes: { value: string; count: number }[];
  actionable: number;
}

export function digestFacets(items: readonly DigestItem[]): DigestFacets {
  const confidenceCounts = new Map<DigestConfidence, number>();
  const causeCounts = new Map<string, number>();
  let actionable = 0;
  for (const item of items) {
    confidenceCounts.set(
      item.confidence,
      (confidenceCounts.get(item.confidence) ?? 0) + 1,
    );
    causeCounts.set(item.cause, (causeCounts.get(item.cause) ?? 0) + 1);
    if (item.nextAction) {
      actionable += 1;
    }
  }
  return {
    confidences: CONFIDENCE_ORDER.filter((value) =>
      confidenceCounts.has(value),
    ).map((value) => ({ value, count: confidenceCounts.get(value) ?? 0 })),
    causes: [...causeCounts.keys()]
      .sort(compareText)
      .map((value) => ({ value, count: causeCounts.get(value) ?? 0 })),
    actionable,
  };
}

/**
 * Filter the parsed digest without changing any engine value. `extraText`
 * lets the view add localised labels to the search haystack.
 */
export function filterDigestItems(
  items: readonly DigestItem[],
  filters: DigestFilters,
  extraText?: (item: DigestItem) => string,
): DigestItem[] {
  const matched = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      if (
        filters.confidence !== "all" &&
        item.confidence !== filters.confidence
      ) {
        return false;
      }
      if (filters.cause !== "all" && item.cause !== filters.cause) {
        return false;
      }
      if (filters.actionableOnly && !item.nextAction) {
        return false;
      }
      return matchesQueryTerms(
        `${rawDigestHaystack(item)}\n${extraText?.(item) ?? ""}`,
        filters.query,
      );
    });

  if (filters.sort === "confidence") {
    matched.sort(
      (left, right) =>
        CONFIDENCE_RANK[left.item.confidence] -
          CONFIDENCE_RANK[right.item.confidence] ||
        left.index - right.index,
    );
  }
  return matched.map((entry) => entry.item);
}

export function actionableDigestItems(
  items: readonly DigestItem[],
): DigestItem[] {
  return items.filter((item) => Boolean(item.nextAction));
}

export type CwvRegressionFilter =
  | "all"
  | "regressed"
  | "not_regressed"
  | "unclassified";

export interface CwvFilters {
  device: "all" | string;
  regression: CwvRegressionFilter;
  query: string;
}

export const CWV_FILTERS_DEFAULT: CwvFilters = {
  device: "all",
  regression: "all",
  query: "",
};

export interface CwvFacets {
  devices: { value: string; count: number }[];
  regressed: number;
  notRegressed: number;
  unclassified: number;
}

const DEVICE_RANK: Record<string, number> = {
  phone: 0,
  desktop: 1,
  tablet: 2,
  unknown: 3,
};

function compareDevice(a: string, b: string): number {
  const left = DEVICE_RANK[a] ?? 99;
  const right = DEVICE_RANK[b] ?? 99;
  return left - right || compareText(a, b);
}

export function cwvFacets(rows: readonly CwvRow[]): CwvFacets {
  const deviceCounts = new Map<string, number>();
  let regressed = 0;
  let notRegressed = 0;
  let unclassified = 0;
  for (const row of rows) {
    deviceCounts.set(row.device, (deviceCounts.get(row.device) ?? 0) + 1);
    if (row.regression === true) {
      regressed += 1;
    } else if (row.regression === false) {
      notRegressed += 1;
    } else {
      unclassified += 1;
    }
  }
  return {
    devices: [...deviceCounts.keys()]
      .sort(compareDevice)
      .map((value) => ({ value, count: deviceCounts.get(value) ?? 0 })),
    regressed,
    notRegressed,
    unclassified,
  };
}

function cwvHaystack(row: CwvRow): string {
  return [
    row.template,
    row.device,
    row.metric ?? "",
    String(row.p75),
    row.regression === true
      ? "regression regressed"
      : row.regression === false
        ? "no regression not regressed"
        : "unclassified",
  ].join("\n");
}

export function filterCwvRows(
  rows: readonly CwvRow[],
  filters: CwvFilters,
  extraText?: (row: CwvRow) => string,
): CwvRow[] {
  return rows.filter((row) => {
    if (filters.device !== "all" && row.device !== filters.device) {
      return false;
    }
    if (filters.regression === "regressed" && row.regression !== true) {
      return false;
    }
    if (
      filters.regression === "not_regressed" &&
      row.regression !== false
    ) {
      return false;
    }
    if (
      filters.regression === "unclassified" &&
      row.regression !== null
    ) {
      return false;
    }
    return matchesQueryTerms(
      `${cwvHaystack(row)}\n${extraText?.(row) ?? ""}`,
      filters.query,
    );
  });
}

export function cwvRegressionRows(rows: readonly CwvRow[]): CwvRow[] {
  return rows.filter((row) => row.regression === true);
}

export type SourceGapState = "failed" | "missing" | "incomplete";

export interface SourceGap {
  state: SourceGapState;
  source: string;
}

const SOURCE_STATE_ORDER: readonly SourceGapState[] = [
  "failed",
  "missing",
  "incomplete",
];

/**
 * Source gaps exactly as listed by report metadata. No gap is inferred from a
 * missing array; an absent list contributes nothing.
 */
export function reportSourceGaps(
  meta: Pick<
    ReportMeta,
    "sources_failed" | "sources_missing" | "sources_incomplete"
  >,
): SourceGap[] {
  const lists: Record<SourceGapState, readonly string[] | undefined> = {
    failed: meta.sources_failed,
    missing: meta.sources_missing,
    incomplete: meta.sources_incomplete,
  };
  const seen = new Set<string>();
  const gaps: SourceGap[] = [];
  for (const state of SOURCE_STATE_ORDER) {
    const list = lists[state];
    if (!Array.isArray(list)) {
      continue;
    }
    for (const raw of list) {
      const source = typeof raw === "string" ? raw.trim() : "";
      if (!source) {
        continue;
      }
      const key = `${state}\u0000${source}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      gaps.push({ state, source });
    }
  }
  return gaps;
}

const SECRET_KEY_RE =
  /(?:^|[_-])(token|secret|password|api[_-]?key|authorization)$/i;
const REDACTED = "[redacted]";
const MAX_DEPTH = 8;
const MAX_DETAIL_LENGTH = 2000;

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) {
    return "[truncated]";
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1));
  }
  if (!isRecord(value)) {
    return value;
  }
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    result[key] = SECRET_KEY_RE.test(key)
      ? REDACTED
      : redactValue(item, depth + 1);
  }
  return result;
}

export function displayReportValue(
  value: unknown,
  maxLength = MAX_DETAIL_LENGTH,
): string {
  let text: string;
  if (typeof value === "string") {
    text = value;
  } else if (value === null || value === undefined) {
    text = String(value);
  } else if (typeof value === "number" || typeof value === "boolean") {
    text = String(value);
  } else {
    try {
      text = JSON.stringify(redactValue(value)) ?? "";
    } catch {
      text = "";
    }
  }
  return text.length > maxLength
    ? `${text.slice(0, maxLength - 1)}…`
    : text;
}

export interface ReportDetailEntry {
  key: string;
  value: string;
}

/** Raw engine row fields for the drilldown; secret-named keys are redacted. */
export function reportRowDetailEntries(
  row: ReportRow,
): ReportDetailEntry[] {
  return Object.entries(row)
    .sort(([a], [b]) => compareText(a, b))
    .map(([key, value]) => ({
      key,
      value: SECRET_KEY_RE.test(key)
        ? REDACTED
        : displayReportValue(value),
    }));
}

export function reportRowHaystack(row: ReportRow): string {
  try {
    return JSON.stringify(row)?.toLowerCase() ?? "";
  } catch {
    return "";
  }
}

export function filterReportRows(
  rows: readonly ReportRow[],
  query: string,
): ReportRow[] {
  if (!query.trim()) {
    return [...rows];
  }
  return rows.filter((row) => matchesQueryTerms(reportRowHaystack(row), query));
}
