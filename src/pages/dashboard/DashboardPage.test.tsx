import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { RootStore } from "@/app/model/RootStore";
import { DiscardGuardProvider } from "@/app/providers/DiscardGuard";
import { StoreProvider } from "@/app/providers/StoreProvider";
import { ConfigStore } from "@/entities/config";
import { ReportsStore } from "@/entities/report/model/ReportsStore";
import { StatsStore } from "@/entities/stats/model/StatsStore";
import type { StatsData } from "@/entities/stats/model/types";
import { PropertiesStore } from "@/entities/workspace";
import { I18nProvider, LOCALES, translate } from "@/shared/i18n";
import { RunStore } from "@/shared/run/model/RunStore";
import { FeedbackProvider } from "@/shared/ui/Feedback";
import { DashboardPage } from "./DashboardPage";

const CONFIG_PATH = "C:\\ws\\seo.toml";

const DATA: StatsData = {
  period: { start: "2026-12-08", end: "2026-12-14" },
  previous_period: { start: "2026-12-01", end: "2026-12-07" },
  generated_at: "2026-12-15T09:30:00Z",
  coverage: {
    configured: 2,
    returned: 1,
    failed: 1,
    missing: 0,
    complete: false,
  },
  services: [
    {
      provider: "gsc",
      configured: true,
      ready: true,
      status: "ok",
      metrics: { clicks: 120 },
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
    },
  ],
  limitations: ["Provider lag is applied."],
  warnings: ["Weekly snapshot is partial."],
};

function renderPage(options: {
  configPath?: string | null;
  offline?: boolean;
  loading?: boolean;
  statsLoading?: boolean;
  statsData?: StatsData | null;
  statsError?: { code: string; message: string; retryable: boolean } | null;
} = {}) {
  const stats = new StatsStore();
  if (options.statsLoading) {
    stats.state = "loading";
  }
  if (options.statsData !== undefined) {
    stats.data = options.statsData;
    stats.state = options.statsData ? "ready" : "idle";
  }
  if (options.statsError) {
    stats.error = options.statsError;
    stats.state = "error";
  }
  const configPath = options.configPath === undefined ? null : options.configPath;
  const store = {
    engine: {
      status: configPath
        ? {
            configPath,
            configExists: true,
            engine: { found: true, compatible: true, version: "0.18.2" },
          }
        : null,
      loading: options.loading ?? false,
      offline: options.offline ?? false,
      load: vi.fn(),
    },
    stats,
    reports: new ReportsStore(),
    runs: new RunStore(),
    properties: new PropertiesStore(),
    config: new ConfigStore(),
    workspace: { activatingPath: null },
  } as unknown as RootStore;

  const html = renderToStaticMarkup(
    <StoreProvider store={store}>
      <I18nProvider locale="en" onLocaleChange={() => {}}>
        <FeedbackProvider>
          <DiscardGuardProvider>
            <MemoryRouter>
              <DashboardPage />
            </MemoryRouter>
          </DiscardGuardProvider>
        </FeedbackProvider>
      </I18nProvider>
    </StoreProvider>,
  );
  return html;
}

describe("DashboardPage", () => {
  it("renders the no-workspace empty state with creation and settings actions", () => {
    const html = renderPage();
    expect(html).toContain("Workspace overview");
    expect(html).toContain("No workspace configuration");
    expect(html).toContain("Create project");
    expect(html).toContain("Choose existing seo.toml");
    expect(html).toContain("Open settings");
  });

  it("renders loading and offline states without stale statistics", () => {
    const loading = renderPage({
      configPath: CONFIG_PATH,
      statsLoading: true,
    });
    expect(loading).toContain("Loading provider statistics");
    expect(loading).not.toContain("Provider performance");

    const offline = renderPage({ offline: true });
    expect(offline).toContain("Engine offline");
    expect(offline).toContain("Retry");
  });

  it("renders the statistics error state with retry", () => {
    const html = renderPage({
      configPath: CONFIG_PATH,
      statsError: {
        code: "CLI_FAILED",
        message: "engine failed",
        retryable: true,
      },
    });
    expect(html).toContain("Could not load provider statistics.");
    expect(html).toContain("engine failed");
    expect(html).toContain("Retry");
  });

  it("renders coverage KPIs, provider metrics and notes from actual data", () => {
    const html = renderPage({
      configPath: CONFIG_PATH,
      statsData: DATA,
    });
    expect(html).toContain("Provider coverage");
    expect(html).toContain("Incomplete");
    expect(html).toContain("Provider performance");
    expect(html).toContain("120");
    expect(html).toContain("+20%");
    expect(html).toContain("Period 2026-12-08 – 2026-12-14");
    expect(html).toContain("Provider lag is applied.");
    expect(html).toContain("Weekly snapshot is partial.");
  });

  it("renders the empty statistics state when no run has data", () => {
    const html = renderPage({ configPath: CONFIG_PATH });
    expect(html).toContain("No statistics yet");
    expect(html).toContain("Refresh stats");
  });

  it("keeps every dashboard redesign key translated in all locales", () => {
    for (const locale of LOCALES) {
      expect(translate(locale, "dashboard.eyebrow").trim()).not.toBe("");
      expect(translate(locale, "dashboard.snapshotTitle").trim()).not.toBe("");
      expect(translate(locale, "dashboard.providersTitle").trim()).not.toBe("");
      expect(translate(locale, "dashboard.column.metrics").trim()).not.toBe("");
    }
  });
});
