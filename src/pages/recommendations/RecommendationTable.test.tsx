import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/shared/i18n";
import type { Recommendation } from "@/entities/recommendation/model/types";
import { AgentTaskStore } from "@/features/agent-task/model/AgentTaskStore";
import { recommendationsPageCopy } from "./copy";
import { RecommendationTable } from "./RecommendationTable";

const ITEM: Recommendation = {
  id: "opportunity:gsc:test-1",
  category: "opportunity",
  severity: "high",
  source: "gsc",
  provider: "gsc",
  title: 'Win more clicks for "seo tools"',
  action: "Strengthen the title and H1.",
  verification: "Rebuild the weekly report.",
  evidence: [
    { key: "position", value: "8.2" },
    { key: "impressions", value: "400" },
  ],
  query: "seo tools",
  page: "https://example.com/tools",
  expected_clicks: 14.5,
};

function render(selectedId: string | null = ITEM.id) {
  const queue = new AgentTaskStore(null);
  const noop = () => {};
  return renderToStaticMarkup(
    <I18nProvider locale="en" onLocaleChange={() => {}}>
      <RecommendationTable
        pageItems={[ITEM]}
        pageCopy={recommendationsPageCopy("en")}
        queue={queue}
        selectedId={selectedId}
        onSelect={noop}
        onCopy={noop}
        onAdd={noop}
        onExport={noop}
      />
    </I18nProvider>,
  );
}

describe("RecommendationTable", () => {
  it("renders a compact row with severity, target and impact", () => {
    const html = render(null);
    expect(html).toContain("Win more clicks for &quot;seo tools&quot;");
    expect(html).toContain("seo tools");
    expect(html).toContain("https://example.com/tools");
    expect(html).toContain("14.5");
    expect(html).toContain("High");
    expect(html).toContain("Not queued");
    expect(html).not.toContain("Recommendation details");
  });

  it("opens the drilldown with evidence and agent actions", () => {
    const html = render();
    expect(html).toContain("Recommendation details");
    expect(html).toContain("Strengthen the title and H1.");
    expect(html).toContain("Rebuild the weekly report.");
    expect(html).toContain("Position");
    expect(html).toContain("8.2");
    expect(html).toContain("Copy prompt");
    expect(html).toContain("Add to queue");
    expect(html).toContain("Export .md");
  });
});
