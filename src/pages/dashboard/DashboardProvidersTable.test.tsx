import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/shared/i18n";
import type { StatsService } from "@/entities/stats/model/types";
import { DashboardProvidersTable } from "./DashboardProvidersTable";

const SERVICES: StatsService[] = [
  {
    provider: "gsc",
    configured: true,
    ready: true,
    status: "ok",
    metrics: { clicks: 120, position: 7.5 },
    previous: { clicks: 100 },
    rows: 42,
    data_age_days: 2,
  },
  {
    provider: "psi",
    configured: true,
    ready: true,
    status: "error",
    rows: 0,
    error: { code: "PSI_TIMEOUT", message: "upstream timeout" },
    limitations: ["Lab data only"],
    warnings: ["Slow endpoint"],
  },
];

function render(services: readonly StatsService[], locale: "en" | "ru" | "zh" = "en") {
  return renderToStaticMarkup(
    <I18nProvider locale={locale} onLocaleChange={() => {}}>
      <DashboardProvidersTable services={services} />
    </I18nProvider>,
  );
}

describe("DashboardProvidersTable", () => {
  it("renders only engine-reported metrics and deltas with an actual baseline", () => {
    const html = render(SERVICES);
    expect(html).toContain("Google Search Console");
    expect(html).toContain("Clicks");
    expect(html).toContain("120");
    expect(html).toContain("+20%");
    expect(html).toContain("Average position (lower is better)");
    expect(html).toContain("7.5");
    expect(html).toContain("No baseline");
    expect(html).toContain("Rows");
    expect(html).toContain("42");
    expect(html).toContain("Data age 2 d");
  });

  it("keeps missing services visible instead of inventing metrics or zeros", () => {
    const html = render(SERVICES);
    expect(html).toContain("Yandex Webmaster");
    expect(html).toContain("Not returned");
    expect(html).toContain("No metrics reported");
    expect(html).toContain("Not available");
  });

  it("renders per-provider errors, limitations and warnings in the table", () => {
    const html = render(SERVICES);
    expect(html).toContain("PSI_TIMEOUT: upstream timeout");
    expect(html).toContain("Lab data only");
    expect(html).toContain("Slow endpoint");
    expect(html).toContain("Error");
  });

  it("translates the provider matrix in every locale", () => {
    for (const locale of ["en", "ru", "zh"] as const) {
      const html = render(SERVICES, locale);
      expect(html).toContain("gsc");
      expect(html).toContain("psi");
      expect(html).not.toContain('dashboard.column.provider');
    }
  });
});
