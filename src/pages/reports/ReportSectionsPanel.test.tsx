import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/shared/i18n";
import type { ReportSection } from "@/entities/report/model/types";
import { ReportSectionsPanel } from "./ReportSectionsPanel";

const SECTIONS: ReportSection[] = [
  {
    key: "issues",
    title: "Issues by severity",
    summary: "2 severities",
    rows: [
      { severity: "critical", count: 2, rule_ids: ["server-error"] },
      { severity: "low", count: 4, rule_ids: ["alt-missing", "title-long"] },
    ],
    notes: ["Counts come from the stored crawl."],
  },
  {
    key: "opportunities",
    title: "Opportunities",
    summary: "",
    rows: [{ kind: "striking_distance", query: "seo tools", page: "/tools", expected_clicks: 12.5 }],
    notes: [],
  },
];

function render(sections: ReportSection[] = SECTIONS) {
  return renderToStaticMarkup(
    <I18nProvider locale="en" onLocaleChange={() => {}}>
      <ReportSectionsPanel sections={sections} />
    </I18nProvider>,
  );
}

describe("ReportSectionsPanel", () => {
  it("renders compact section tables with filters and row counts", () => {
    const html = render();
    expect(html).toContain("Report sections");
    expect(html).toContain("All sections");
    expect(html).toContain("Issues by severity");
    expect(html).toContain("server-error");
    expect(html).toContain("seo tools");
    expect(html).toContain("12.5");
    expect(html).toContain("Showing 2 of 2 rows");
    expect(html).toContain("Counts come from the stored crawl.");
  });

  it("keeps an unknown section type honest instead of inventing a table", () => {
    const html = render([
      { key: "mystery", title: "Mystery", summary: "", rows: [{ x: 1 }], notes: [] },
    ]);
    expect(html).toContain("Mystery");
    expect(html).toContain("not rendered yet");
    expect(html).not.toContain("report-section-mystery");
  });
});
