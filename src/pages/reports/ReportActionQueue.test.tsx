import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/shared/i18n";
import type { ReportMeta, ReportSection } from "@/entities/report/model/types";
import { ReportActionQueue } from "./ReportActionQueue";

const DIGEST: ReportSection = {
  key: "digest",
  kind: "digest",
  title: "Attributed change digest",
  summary: "1 change",
  rows: [
    {
      metric: "clicks",
      change: {
        current: 120,
        previous: 100,
        abs_delta: 20,
        pct_delta: 20,
        direction: "up",
        good: true,
      },
      cause: "new_crawl_issue",
      confidence: "high",
      evidence: [
        {
          kind: "crawl_issue",
          rule_id: "server-error",
          url: "https://example.com/a",
          severity: "high",
        },
      ],
      next_action: "Fix the server error, then re-crawl.",
    },
  ],
  notes: [],
};

const CWV: ReportSection = {
  key: "cwv",
  kind: "cwv",
  title: "Core Web Vitals by template",
  summary: "1 template",
  rows: [
    {
      template: "/product/*",
      device: "phone",
      metric: "lcp",
      p75: 2800,
      unit: "ms",
      regression: true,
      delta: 300,
    },
  ],
  notes: [],
};

const META: ReportMeta = {
  sources_missing: ["metrika"],
};

function render(overrides: {
  meta?: ReportMeta;
  digest?: ReportSection | null;
  cwv?: ReportSection | null;
} = {}) {
  return renderToStaticMarkup(
    <I18nProvider locale="en" onLocaleChange={() => {}}>
      <ReportActionQueue
        meta={overrides.meta ?? META}
        digestSection={overrides.digest === undefined ? DIGEST : overrides.digest}
        cwvSection={overrides.cwv === undefined ? CWV : overrides.cwv}
        cwvLimitations={[]}
      />
    </I18nProvider>,
  );
}

describe("ReportActionQueue", () => {
  it("collects only engine next actions, CWV regressions and explicit source gaps", () => {
    const html = render();
    expect(html).toContain("Action queue");
    expect(html).toContain("Digest next action");
    expect(html).toContain("Fix the server error, then re-crawl.");
    expect(html).toContain("server-error");
    expect(html).toContain('href="https://example.com/a"');
    expect(html).toContain("CWV regression");
    expect(html).toContain("/product/*");
    expect(html).toContain("Source gap");
    expect(html).toContain("metrika");
    expect(html).toContain("does not rank or invent fixes");
  });

  it("shows an honest empty state when nothing actionable is in the report", () => {
    const html = render({ meta: {}, digest: null, cwv: null });
    expect(html).toContain("no next_action, CWV regression or source-gap");
    expect(html).not.toContain("report-action-row");
  });
});
