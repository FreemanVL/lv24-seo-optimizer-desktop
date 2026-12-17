import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PortfolioSite } from "@/entities/portfolio";
import { I18nProvider } from "@/shared/i18n";
import { PortfolioSitesTable } from "./PortfolioSitesTable";

const SITES: PortfolioSite[] = [
  {
    configPath: "C:\\sites\\shop\\seo.toml",
    name: "shop",
    property: "https://shop.example/",
    lastActivity: "2026-12-10T09:30:00Z",
    issues: { total: 5, critical: 2, all: 9 },
    error: null,
  },
  {
    configPath: "C:\\sites\\broken\\seo.toml",
    name: "broken",
    property: null,
    lastActivity: null,
    issues: { total: null, critical: null, all: null },
    error: "seo.toml is not valid TOML",
  },
];

function render(
  activePath: string | null,
  busyPath: string | null = null,
  locale: "en" | "ru" | "zh" = "en",
) {
  return renderToStaticMarkup(
    <I18nProvider locale={locale} onLocaleChange={() => {}}>
      <PortfolioSitesTable
        sites={SITES}
        activePath={activePath}
        busyPath={busyPath}
        onOpen={() => {}}
      />
    </I18nProvider>,
  );
}

describe("PortfolioSitesTable", () => {
  it("renders compact rows with site metadata, issues, active status and action", () => {
    const html = render("C:\\sites\\shop\\seo.toml");
    expect(html).toContain("shop");
    expect(html).toContain("https://shop.example/");
    expect(html).toContain("2 critical");
    expect(html).toContain("9 stored in total");
    expect(html).toContain("Active");
    expect(html).toContain("Open workspace");
    expect(html).toContain("2026");
  });

  it("keeps a per-site error visible in its own row", () => {
    const html = render(null);
    expect(html).toContain("broken");
    expect(html).toContain("seo.toml is not valid TOML");
    expect(html).toContain("No activity yet");
    expect(html).toContain("No property reported");
    expect(html).toContain("Not reported");
  });

  it("marks the row busy only for the activating workspace", () => {
    const html = render(null, "C:\\sites\\shop\\seo.toml");
    expect(html).toContain("Opening…");
    expect(html).toContain("disabled");
  });

  it("renders in every locale without raw keys", () => {
    for (const locale of ["en", "ru", "zh"] as const) {
      const html = render(null, null, locale);
      expect(html).not.toContain("portfolio.column.site");
      expect(html).not.toContain("portfolio.openWorkspace");
    }
  });
});
