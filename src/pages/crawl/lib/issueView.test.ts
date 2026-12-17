import { describe, expect, it } from "vitest";
import type { CrawlIssue } from "@/entities/crawl";
import {
  crawlIssueDetailEntries,
  crawlIssueDistribution,
  crawlRuleGroups,
  sortCrawlRuleGroups,
  type CrawlRuleGroup,
} from "./issueView";

function issue(
  rule_id: string,
  severity: CrawlIssue["severity"],
  url: string,
  detail: Record<string, unknown> = {},
): CrawlIssue {
  return { rule_id, severity, url, detail };
}

describe("crawlIssueDistribution", () => {
  it("counts only returned rows and flags a mismatch with the engine total", () => {
    const rows = [
      issue("broken-link", "high", "https://example.com/a"),
      issue("broken-link", "medium", "https://example.com/b"),
      issue("title-missing", "high", "https://example.com/a"),
    ];
    const distribution = crawlIssueDistribution(rows, 10);
    expect(distribution.rowCount).toBe(3);
    expect(distribution.reportedTotal).toBe(10);
    expect(distribution.partial).toBe(true);
    expect(distribution.severities).toEqual([
      { severity: "high", count: 2 },
      { severity: "medium", count: 1 },
    ]);
  });

  it("does not mark a distribution partial when the engine total is missing", () => {
    const distribution = crawlIssueDistribution(
      [issue("x", "low", "https://example.com")],
      null,
    );
    expect(distribution.partial).toBe(false);
    expect(distribution.reportedTotal).toBeNull();
  });
});

describe("crawlRuleGroups", () => {
  it("groups by rule, keeps the highest observed severity and counts unique URLs", () => {
    const groups = crawlRuleGroups([
      issue("mixed", "low", "https://example.com/a", { b: 2, a: 1 }),
      issue("mixed", "critical", "https://example.com/a"),
      issue("mixed", "medium", "https://example.com/b"),
      issue("other", "high", "https://example.com/c"),
    ]);

    expect(groups.map((group) => group.ruleId)).toEqual(["mixed", "other"]);
    const mixed = groups[0];
    expect(mixed.severity).toBe("critical");
    expect(mixed.issueCount).toBe(3);
    expect(mixed.urlCount).toBe(2);
    expect(mixed.severities).toEqual([
      { severity: "critical", count: 1 },
      { severity: "medium", count: 1 },
      { severity: "low", count: 1 },
    ]);
    expect(mixed.sampleUrl).toBe("https://example.com/a");
  });

  it("sorts groups by affected URLs or rule id without mutating the input", () => {
    const groups = crawlRuleGroups(
      [
        issue("b-rule", "high", "https://example.com/1"),
        issue("a-rule", "low", "https://example.com/1"),
        issue("a-rule", "low", "https://example.com/2"),
      ],
      "affected",
    );
    expect(groups.map((group) => group.ruleId)).toEqual(["a-rule", "b-rule"]);
    const original = [...groups];
    expect(sortCrawlRuleGroups(groups, "rule").map((g) => g.ruleId)).toEqual([
      "a-rule",
      "b-rule",
    ]);
    expect(groups.map((g) => g.ruleId)).toEqual(["a-rule", "b-rule"]);
    expect(original.map((g) => g.ruleId)).toEqual(["a-rule", "b-rule"]);
  });

  it("supports affected sorting with severity tie-breaks", () => {
    const group = (
      ruleId: string,
      severity: CrawlRuleGroup["severity"],
      urlCount: number,
    ): CrawlRuleGroup => ({
      ruleId,
      severity,
      severities: [{ severity, count: urlCount }],
      issues: [],
      issueCount: urlCount,
      urlCount,
      sampleUrl: "",
      sampleDetail: {},
    });
    const sorted = sortCrawlRuleGroups(
      [
        group("one", "critical", 1),
        group("two", "low", 3),
        group("three", "high", 3),
      ],
      "affected",
    );
    expect(sorted.map((item) => item.ruleId)).toEqual([
      "three",
      "two",
      "one",
    ]);
  });
});

describe("crawlIssueDetailEntries", () => {
  it("keeps every detail key sorted and stringifies only for display", () => {
    expect(
      crawlIssueDetailEntries({ z: null, a: "text", n: 2, nested: { x: 1 } }),
    ).toEqual([
      { key: "a", value: "text" },
      { key: "n", value: "2" },
      { key: "nested", value: '{"x":1}' },
      { key: "z", value: "null" },
    ]);
  });
});
