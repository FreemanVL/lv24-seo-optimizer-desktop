/**
 * Synthetic, offline QA fixtures for the browser visual/E2E harness.
 *
 * Safety contract:
 * - no real credentials, tokens, cookies, customer data or provider payloads;
 * - every URL uses the reserved `.example` domain;
 * - every filesystem path is under `C:\QA\`;
 * - every timestamp is fixed so screenshots and reports are deterministic;
 * - nothing here performs I/O or network calls.
 */

export const QA_WORKSPACE = "C:\\QA\\demo-site\\seo.toml";
export const QA_PORTFOLIO_ROOT = "C:\\QA\\portfolio";
export const QA_LOG_FILE = "C:\\QA\\logs\\access.log";
export const QA_EXPORT_DIR = "C:\\QA\\exports";

export const ENGINE_FEATURES = [
  "crawl.adaptive_batches.v1",
  "crawl.isolated_snapshot_replay.v1",
  "crawl.parallel_batches.v1",
  "job.durable_run_link.v1",
  "job.foreground_crawl.v1",
  "job.progress.v1",
  "job.recovery_guard.v1",
  "job.recovery_inspection.v1",
  "report.action_plan.v1",
  "report.adaptive_anomaly.v1",
  "report.agent_cloud_adapters.v1",
  "report.agent_consensus.v1",
  "report.agent_mistral.v1",
  "report.agent_snapshot_bound.v1",
  "report.agent_top_tier.v1",
  "report.agent_typed_context.v1",
  "report.ctr_pooled_history.v1",
  "report.evidence_graph.v1",
  "report.experiment_archive.v1",
  "report.experiment_decision.v1",
  "report.experiment_power.v1",
  "report.experiment_result_binding.v1",
  "report.experiment_status.v1",
  "report.isolated_crawl_bound_replay.v1",
  "report.isolated_offline_replay.v1",
  "report.isolated_render_replay.v1",
  "report.knowledge_index.v1",
  "report.knowledge_search.v1",
  "report.knowledge_vector_scale.v1",
  "report.knowledge_vectors.v1",
  "report.multi_graph_ann.v1",
  "report.multi_graph_ann_artifact.v1",
  "report.multi_graph_cache.v1",
  "report.multi_graph_lexical.v1",
  "report.multi_graph_semantic.v1",
  "report.render_parity.v1",
  "report.weekly_anomaly.v1",
];

/** Mirrors `CLI_COMMAND_IDS` in `src/shared/cli/types.ts`. */
export const CLI_COMMAND_IDS = [
  "version",
  "stats",
  "config_show",
  "doctor",
  "properties",
  "auth_status",
  "auth_login",
  "report_weekly",
  "report_diff",
  "content_decay",
  "robust_anomalies",
  "evidence_graph",
  "action_catalogue",
  "agent_consilium",
  "experiment_status",
  "experiment_decision_preview",
  "experiment_decision_record",
  "experiment_register_preview",
  "experiment_register_record",
  "experiment_power",
  "experiment_evaluation_preview",
  "experiment_evaluation_archive",
  "knowledge_search",
  "knowledge_ann_preview",
  "knowledge_ann_create",
  "crawl",
  "job_list",
  "job_status",
  "job_recover_inspect",
  "job_recover_failed",
  "job_start",
  "job_run",
  "job_cancel",
  "geo_content",
  "geo_policy",
  "geo_topics",
  "geo_regression",
  "geo_schema_regression",
  "init",
  "schedule_print",
  "logs_analyze",
  "tasks_list",
  "tasks_add",
  "tasks_update",
  "backup_create",
  "backup_restore",
  "portfolio_list",
  "schedule_install",
  "sitemap_submit",
  "indexnow_submit",
  "bing_submit",
  "bing_sitemaps",
  "bing_issues",
  "bing_quota",
  "gsc_inspect",
  "gsc_sitemaps",
  "yandex_indexing",
  "yandex_sitemaps",
  "yandex_queue",
  "bing_pages",
  "bing_traffic",
  "bing_crawl",
  "bing_urlinfo",
  "bing_joins",
  "metrika_pages",
  "metrika_goals",
  "metrika_devices",
  "metrika_countries",
  "metrika_engagement",
  "metrika_bytime",
  "cwv_audits",
  "cwv_history",
  "indexing_status",
  "indexing_history",
  "indexing_write_attempts",
  "report_delivery_attempts",
  "schedule_status",
];

function envelope(data, meta = {}, warnings = []) {
  return { ok: true, data, meta, warnings };
}

function cliResult(command, value) {
  return {
    command,
    exitCode: value.warnings.length > 0 ? 5 : 0,
    envelope: value,
    stderr: "",
    durationMs: 1,
    truncated: false,
  };
}

function configModel() {
  return {
    project: {
      name: "Demo Site",
      base_url: "https://demo.example/",
      default_property: "sc-domain:demo.example",
    },
    providers: {
      gsc: {
        present: true,
        property: "sc-domain:demo.example",
        auth: "keychain",
      },
      yandex_webmaster: {
        present: true,
        host_id: "https:demo.example:443",
      },
      yandex_metrika: {
        present: true,
        counter: "10000001",
        goals: [1001, 1002],
      },
      bing: {
        present: true,
        site: "https://demo.example/",
      },
      crux: {
        present: true,
        origin: "https://demo.example",
      },
      psi: {
        present: true,
        strategy: "mobile",
        urls: ["https://demo.example/", "https://demo.example/blog/"],
      },
    },
    report: {
      locale: "en",
      timezone: "Europe/Minsk",
      week_start: "monday",
      thresholds: {
        clicks_pct: 10,
        impressions_pct: 15,
        position_abs: 1.5,
      },
      email: {
        enabled: false,
        to: ["owner@demo.example"],
        from: "",
        only_on_change: true,
        smtp_host: "",
        smtp_port: 587,
        smtp_user: "",
      },
      telegram: {
        enabled: false,
        chat_id: "",
        severity: "critical",
      },
    },
    crawl: {
      max_urls: 500,
      concurrency: 4,
      respect_robots: true,
      user_agent: "lv24-seo/0.1",
    },
    storage: {
      data_dir: "data",
      raw_retention_days: 90,
    },
  };
}

function configToml() {
  return [
    "# Synthetic QA workspace — not a real project.",
    "[project]",
    'name = "Demo Site"',
    'base_url = "https://demo.example/"',
    'default_property = "sc-domain:demo.example"',
    "",
    "[providers.gsc]",
    'property = "sc-domain:demo.example"',
    'auth = "keychain"',
    "",
    "[providers.yandex_webmaster]",
    'host_id = "https:demo.example:443"',
    "",
    "[providers.yandex_metrika]",
    'counter = "10000001"',
    "goals = [1001, 1002]",
    "",
    "[providers.bing]",
    'site = "https://demo.example/"',
    "",
    "[providers.crux]",
    'origin = "https://demo.example"',
    "",
    "[providers.psi]",
    'strategy = "mobile"',
    'urls = ["https://demo.example/", "https://demo.example/blog/"]',
    "",
    "[report]",
    'locale = "en"',
    'timezone = "Europe/Minsk"',
    'week_start = "monday"',
    "",
    "[report.thresholds]",
    "clicks_pct = 10.0",
    "impressions_pct = 15.0",
    "position_abs = 1.5",
    "",
    "[report.email]",
    "enabled = false",
    'to = ["owner@demo.example"]',
    'from = ""',
    "only_on_change = true",
    'smtp_host = ""',
    "smtp_port = 587",
    'smtp_user = ""',
    "",
    "[report.telegram]",
    "enabled = false",
    'chat_id = ""',
    'severity = "critical"',
    "",
    "[crawl]",
    "max_urls = 500",
    "concurrency = 4",
    "respect_robots = true",
    'user_agent = "lv24-seo/0.1"',
    "",
    "[storage]",
    'data_dir = "data"',
    "raw_retention_days = 90",
    "",
  ].join("\n");
}

function buildFixtures() {
  const model = configModel();
  const raw = configToml();
  const workspace = QA_WORKSPACE;
  const generatedAt = "2026-12-08T06:00:00Z";

  const shellStatus = {
    desktop: {
      name: "LV24 SEO Optimizer",
      version: "0.11.1",
      identifier: "by.lv24.seo-optimizer",
    },
    engine: {
      found: true,
      version: "0.18.2",
      path: "C:\\QA\\engine\\lv24-seo.exe",
      source: "bundled",
      minimumVersion: "0.18.2",
      compatible: true,
      features: ENGINE_FEATURES,
    },
    configPath: workspace,
    configExists: true,
    dataDir: "C:\\QA\\demo-site\\data",
    platform: "win32",
    arch: "x86_64",
    bundleKind: "nsis",
    paths: {
      appConfigDir: "C:\\QA\\app-config",
      appDataDir: "C:\\QA\\app-data",
      logDir: "C:\\QA\\logs",
      exportDir: QA_EXPORT_DIR,
    },
  };

  const settings = {
    settings: { configPath: workspace, uiLocale: "en" },
    path: "C:\\QA\\app-config\\desktop-settings.json",
  };

  const configRead = {
    path: workspace,
    raw,
    dataDir: "C:\\QA\\demo-site\\data",
    resolvedPath: workspace,
    config: model,
    syntaxError: null,
    envelope: envelope({ valid: true, warnings: [] }),
    warnings: [],
    exitCode: 0,
    stderr: "",
  };

  const configValidate = {
    path: workspace,
    valid: true,
    syntaxError: null,
    envelope: envelope({ valid: true, issues: [] }),
    exitCode: 0,
    stderr: "",
  };

  const configWrite = {
    path: workspace,
    backup: null,
    bytes: raw.length,
  };

  const configPatch = {
    path: workspace,
    raw,
    backup: null,
    bytes: raw.length,
    config: model,
    warnings: [],
    engineError: null,
  };

  const version = envelope(
    {
      name: "lv24-seo",
      version: "0.18.2",
      capabilities: { schema_version: 1, features: ENGINE_FEATURES },
    },
    { version: "0.18.2" },
  );

  const stats = envelope(
    {
      period: { start: "2026-12-01", end: "2026-12-07" },
      previous_period: { start: "2026-11-24", end: "2026-11-30" },
      generated_at: generatedAt,
      coverage: {
        configured: 6,
        returned: 5,
        failed: 0,
        missing: 1,
        complete: false,
      },
      limitations: [],
      warnings: [],
      services: [
        {
          provider: "gsc",
          label: "Google Search Console",
          configured: true,
          ready: true,
          status: "ok",
          metrics: {
            clicks: 12840,
            impressions: 482000,
            ctr: 0.0266,
            position: 8.4,
          },
          previous: {
            clicks: 12010,
            impressions: 470000,
            ctr: 0.0255,
            position: 8.9,
          },
          rows: 1280,
          data_age_days: 2,
          truncated: false,
          limitations: [],
          warnings: [],
          error: null,
        },
        {
          provider: "yandex_webmaster",
          label: "Yandex Webmaster",
          configured: true,
          ready: true,
          status: "ok",
          metrics: {
            clicks: 4210,
            impressions: 130500,
            ctr: 0.0323,
            position: 6.9,
          },
          previous: {
            clicks: 4090,
            impressions: 128000,
            ctr: 0.0319,
            position: 7.1,
          },
          rows: 640,
          data_age_days: 2,
          truncated: false,
          limitations: [],
          warnings: [],
          error: null,
        },
        {
          provider: "yandex_metrika",
          label: "Yandex Metrika",
          configured: true,
          ready: true,
          status: "ok",
          metrics: {
            visits: 21400,
            users: 15800,
            pageviews: 54100,
          },
          previous: {
            visits: 20400,
            users: 15100,
            pageviews: 52100,
          },
          rows: 920,
          data_age_days: 2,
          truncated: false,
          limitations: [],
          warnings: [],
          error: null,
        },
        {
          provider: "bing",
          label: "Bing Webmaster",
          configured: true,
          ready: true,
          status: "ok",
          metrics: {
            clicks: 860,
            impressions: 22400,
            ctr: 0.0384,
            position: 11.2,
          },
          previous: {
            clicks: 910,
            impressions: 23100,
            ctr: 0.0394,
            position: 10.8,
          },
          rows: 310,
          data_age_days: 2,
          truncated: false,
          limitations: [],
          warnings: [],
          error: null,
        },
        {
          provider: "crux",
          label: "Chrome UX Report (CrUX)",
          configured: true,
          ready: false,
          status: "no_data",
          metrics: {},
          previous: null,
          rows: 0,
          data_age_days: 2,
          truncated: false,
          limitations: ["No field data for this demo origin."],
          warnings: [],
          error: null,
        },
        {
          provider: "psi",
          label: "PageSpeed Insights (PSI)",
          configured: true,
          ready: true,
          status: "ok",
          metrics: {
            performance: 0.92,
            seo: 1,
            largest_contentful_paint: 1840,
            cumulative_layout_shift: 0.04,
          },
          previous: {
            performance: 0.89,
            seo: 1,
            largest_contentful_paint: 2010,
            cumulative_layout_shift: 0.05,
          },
          rows: 2,
          data_age_days: 2,
          truncated: false,
          limitations: ["Synthetic Lab metrics for QA only."],
          warnings: [],
          error: null,
          units: { largest_contentful_paint: "ms" },
        },
      ],
    },
    { truncated: false, limitations: [] },
  );

  const properties = envelope(
    {
      project: {
        name: "Demo Site",
        base_url: "https://demo.example/",
        default_property: "sc-domain:demo.example",
      },
      providers: [
        {
          provider: "gsc",
          configured: true,
          ready: false,
          requires_token: true,
          target: "sc-domain:demo.example",
          token: "missing",
          token_present: false,
          token_source: "missing",
        },
        {
          provider: "yandex_webmaster",
          configured: true,
          ready: false,
          requires_token: true,
          target: "https:demo.example:443",
          token: "missing",
          token_present: false,
          token_source: "missing",
        },
        {
          provider: "yandex_metrika",
          configured: true,
          ready: false,
          requires_token: true,
          target: "10000001",
          token: "missing",
          token_present: false,
          token_source: "missing",
        },
        {
          provider: "bing",
          configured: true,
          ready: false,
          requires_token: true,
          target: "https://demo.example/",
          token: "missing",
          token_present: false,
          token_source: "missing",
        },
        {
          provider: "crux",
          configured: true,
          ready: false,
          requires_token: true,
          target: "https://demo.example",
          token: "missing",
          token_present: false,
          token_source: "missing",
        },
        {
          provider: "psi",
          configured: true,
          ready: true,
          requires_token: false,
          target: "https://demo.example/",
          token: "missing",
          token_present: false,
          token_source: "not_required",
        },
      ],
    },
    { configured: ["gsc", "yandex_webmaster", "yandex_metrika", "bing", "crux", "psi"], ready: ["psi"], tokens_present: [], version: "0.18.2" },
  );

  const authStatus = envelope(
    {
      providers: [
        "gsc",
        "gsc_oauth",
        "gsc_oauth_secret",
        "yandex",
        "yandex_oauth",
        "yandex_oauth_secret",
        "metrika",
        "metrika_oauth",
        "metrika_oauth_secret",
        "bing",
        "crux",
        "psi",
        "smtp",
        "telegram",
      ].map((provider) => ({
        provider,
        secret: `${provider}_demo_entry`,
        present: false,
        source: "missing",
        expires_at: null,
      })),
      present: [],
      missing: [
        "gsc",
        "gsc_oauth",
        "gsc_oauth_secret",
        "yandex",
        "yandex_oauth",
        "yandex_oauth_secret",
        "metrika",
        "metrika_oauth",
        "metrika_oauth_secret",
        "bing",
        "crux",
        "psi",
        "smtp",
        "telegram",
      ],
      access: {
        bing: { mode: "none", ready: false },
        crux: { mode: "none", ready: false },
        gsc: { mode: "none", ready: false },
        metrika: { mode: "none", ready: false },
        psi: { mode: "none", ready: false },
        yandex: { mode: "none", ready: false },
      },
      oauth: Object.fromEntries(
        ["gsc", "yandex", "metrika"].map((provider) => [
          provider,
          {
            provider,
            state: "oauth_client_missing",
            detail: "Synthetic demo: OAuth client is not configured.",
            next_action: "Configure a demo OAuth client in Settings.",
            expires_at: null,
            scopes_recorded: false,
            limitations: [],
          },
        ]),
      ),
    },
    { version: "0.18.2" },
  );

  const doctor = envelope(
    {
      healthy: true,
      checks: [
        { id: "python", ok: true, detail: "3.14 (synthetic QA runtime)" },
        { id: "platform", ok: true, detail: "Windows (QA mock)" },
        { id: "config", ok: true, detail: workspace },
        { id: "data_dir", ok: true, detail: "C:\\QA\\demo-site\\data" },
        { id: "tokens", ok: false, detail: "synthetic demo: no live credentials" },
      ],
    },
    { config: workspace, data_dir: "C:\\QA\\demo-site\\data", version: "0.18.2" },
  );

  const reportWeekly = envelope(
    {
      kind: "weekly",
      property_id: "sc-domain:demo.example",
      period: { start: "2026-12-01", end: "2026-12-07" },
      generated_at: generatedAt,
      headline: "Demo weekly report",
      limitations: [],
      warnings: [],
      sections: [
        {
          key: "headline",
          title: "Headline",
          summary: "Week-over-week movement for Demo Site.",
          rows: [
            { metric: "clicks", current: 12840, previous: 12010 },
            { metric: "impressions", current: 482000, previous: 470000 },
            { metric: "ctr", current: 0.0266, previous: 0.0255 },
            { metric: "position", current: 8.4, previous: 8.9 },
          ],
          notes: [],
        },
        {
          key: "digest",
          kind: "digest",
          title: "Attributed change digest",
          summary: "Synthetic change attribution.",
          total: 1,
          truncated: false,
          rows: [
            {
              metric: "clicks",
              change: {
                current: 12840,
                previous: 12010,
                abs_delta: 830,
                pct_delta: 6.9,
                direction: "up",
                good: true,
              },
              cause: "new_crawl_issue",
              confidence: "medium",
              evidence: [
                {
                  kind: "crawl_issue",
                  url: "https://demo.example/guide/",
                  rule_id: "title.too_long",
                  severity: "medium",
                  change: "added",
                },
              ],
              next_action: "Review the demo title length.",
            },
          ],
          notes: [],
        },
        {
          key: "cwv",
          kind: "cwv",
          title: "Core Web Vitals",
          summary: "Synthetic p75 template summary.",
          total: 1,
          truncated: false,
          rows: [
            {
              template: "/blog/{slug}",
              device: "phone",
              compared: 2,
              regressed: true,
              regression_metric: "lcp",
              regression_pct: 12.5,
              metrics: [
                { metric: "lcp", p75: 2840, unit: "ms", delta: 320, regressed: true },
                { metric: "inp", p75: 240, unit: "ms", delta: 10, regressed: false },
                { metric: "cls", p75: 0.06, unit: "score", delta: 0.01, regressed: false },
              ],
            },
          ],
          notes: [],
        },
      ],
    },
    {
      property_id: "sc-domain:demo.example",
      period: { start: "2026-12-01", end: "2026-12-07" },
      previous_period: { start: "2026-11-24", end: "2026-11-30" },
      complete: true,
      data_age_days: 2,
      locale: "en",
      truncated: false,
      limitations: [],
      artifacts: {
        json: "C:\\QA\\exports\\reports\\weekly-demo.json",
        html: "C:\\QA\\exports\\reports\\weekly-demo.html",
      },
    },
  );

  const reportDiff = envelope(
    {
      base: {
        property_id: "sc-domain:demo.example",
        period: "2026-11-24..2026-11-30",
        headline: "Previous week",
      },
      head: {
        property_id: "sc-domain:demo.example",
        period: "2026-12-01..2026-12-07",
        headline: "Demo weekly report",
      },
      comparable: true,
      headline: [
        {
          metric: "clicks",
          base: 12010,
          head: 12840,
          abs_delta: 830,
          pct_delta: 6.9,
        },
        {
          metric: "impressions",
          base: 470000,
          head: 482000,
          abs_delta: 12000,
          pct_delta: 2.55,
        },
      ],
      unknown_metrics: [],
      issues: [{ severity: "medium", base: 2, head: 3, delta: 1 }],
      opportunities: {
        added: [
          {
            kind: "query",
            query: "demo seo checklist",
            page: "https://demo.example/guide/",
          },
        ],
        resolved: [],
        unchanged: 4,
      },
      limitations_changed: { added: [], lifted: [] },
      limitations: [],
    },
    {
      property_id: "sc-domain:demo.example",
      base_period: "2026-11-24..2026-11-30",
      head_period: "2026-12-01..2026-12-07",
      complete: true,
      truncated: false,
      limitations: [],
    },
  );

  const tasks = envelope(
    {
      tasks: [
        {
          id: 101,
          kind: "opportunity",
          property_id: "sc-domain:demo.example",
          url: "https://demo.example/guide/",
          rule_id: "ctr.title_rewrite",
          state: "open",
          payload: { query: "demo seo checklist", clicks: 12 },
          created_at: "2026-12-06T09:00:00Z",
          updated_at: "2026-12-06T09:00:00Z",
        },
        {
          id: 102,
          kind: "crawl",
          property_id: "sc-domain:demo.example",
          url: "https://demo.example/missing/",
          rule_id: "http.404",
          state: "in_progress",
          payload: { status: 404 },
          created_at: "2026-12-05T13:15:00Z",
          updated_at: "2026-12-07T08:30:00Z",
        },
        {
          id: 103,
          kind: "content",
          property_id: "sc-domain:demo.example",
          url: "https://demo.example/blog/demo-post/",
          rule_id: "content.decay",
          state: "verified",
          payload: { click_drop_pct: 22 },
          created_at: "2026-12-04T11:45:00Z",
          updated_at: "2026-12-07T10:10:00Z",
        },
      ],
    },
    {
      limit: 200,
      count: 3,
      total: 3,
      truncated: false,
      data_age_days: 2,
      property_id: "sc-domain:demo.example",
      limitations: [],
    },
  );

  const portfolio = envelope(
    {
      sites: [
        {
          config_path: "C:\\QA\\portfolio\\alpha\\seo.toml",
          name: "Alpha Demo",
          property: "sc-domain:alpha.demo.example",
          last_activity: "2026-12-07T18:20:00Z",
          issues_open: 4,
          issues_critical: 1,
          issues_total: 12,
        },
        {
          config_path: "C:\\QA\\portfolio\\beta\\seo.toml",
          name: "Beta Demo",
          property: "https://beta.demo.example/",
          last_activity: "2026-12-06T15:05:00Z",
          issues_open: 0,
          issues_critical: 0,
          issues_total: 7,
        },
        {
          config_path: "C:\\QA\\portfolio\\broken\\seo.toml",
          name: "Broken Demo",
          property: null,
          last_activity: null,
          issues_open: null,
          issues_critical: null,
          issues_total: null,
          error: "Synthetic demo: unreadable seo.toml",
        },
      ],
    },
    { total: 3, truncated: false, data_age_days: 2, limitations: [] },
  );

  const logsAnalyze = envelope(
    {
      total_lines: 12000,
      parsed_lines: 11800,
      skipped_lines: 200,
      bot_daily: [
        { date: "2026-12-01", bot: "googlebot", status: "2xx", hits: 820, bytes: 18400000, p95_ms: 240 },
        { date: "2026-12-01", bot: "googlebot", status: "4xx", hits: 95, bytes: 1400000, p95_ms: 180 },
        { date: "2026-12-01", bot: "yandexbot", status: "2xx", hits: 410, bytes: 9100000, p95_ms: 260 },
        { date: "2026-12-02", bot: "bingbot", status: "2xx", hits: 230, bytes: 4800000, p95_ms: 210 },
        { date: "2026-12-02", bot: "other", status: "5xx", hits: 45, bytes: 620000, p95_ms: 900 },
      ],
      crawl_waste: {
        hits: 950,
        bytes: 21000000,
        share: 0.08,
        total_hits: 11800,
        total_bytes: 250000000,
        by_bot: [
          { bot: "googlebot", hits: 915, bytes: 19800000, share: 0.082, total_hits: 11800 },
          { bot: "yandexbot", hits: 410, bytes: 9100000, share: 0.034, total_hits: 11800 },
          { bot: "bingbot", hits: 230, bytes: 4800000, share: 0.019, total_hits: 11800 },
          { bot: "other", hits: 45, bytes: 620000, share: 0.004, total_hits: 11800 },
        ],
      },
    },
    {
      file: QA_LOG_FILE,
      size_bytes: 1048576,
      bot: null,
      truncated: false,
      total: 11800,
      data_age_days: 2,
      limitations: ["User-Agent classification is UA-only in this synthetic fixture."],
    },
  );

  const indexingStatus = envelope(
    {
      providers: {
        bing: {
          property_id: "https://demo.example/",
          urls: 24,
          submitted: 12,
          inspected: 8,
          indexed: 250,
          not_indexed: 2,
          crawled: 220,
          unknown: 4,
          queued: 6,
          stale: 1,
          pending: 0,
          indexed_total: 250,
          indexed_total_source: "demo-snapshot",
          quota: {
            source: "demo",
            remaining: 9000,
            daily_remaining: 80,
            monthly_remaining: 9000,
            used: 1000,
            limit: 10000,
            reset: "2026-12-09T00:00:00Z",
          },
          limitations: [],
          data_age_days: 2,
        },
        yandex: {
          property_id: "https:demo.example:443",
          urls: 24,
          submitted: 8,
          inspected: 6,
          indexed: 180,
          not_indexed: 3,
          crawled: 160,
          unknown: 2,
          queued: 3,
          stale: 1,
          pending: 0,
          indexed_total: 180,
          indexed_total_source: "demo-snapshot",
          quota: { source: "demo", remaining: 180, daily_remaining: null, monthly_remaining: null, used: 20, limit: 200, reset: null },
          limitations: [],
          data_age_days: 2,
        },
        gsc: {
          property_id: "sc-domain:demo.example",
          urls: 24,
          submitted: 10,
          inspected: 4,
          indexed: 20,
          not_indexed: 2,
          crawled: 22,
          unknown: 2,
          queued: 5,
          stale: 0,
          pending: 0,
          indexed_total: 20,
          indexed_total_source: "demo-snapshot",
          quota: { source: "demo", remaining: 1880, daily_remaining: null, monthly_remaining: null, used: 120, limit: 2000, reset: "2026-12-09T00:00:00Z" },
          limitations: [],
          data_age_days: 2,
        },
        indexnow: {
          property_id: "demo-indexnow-key",
          urls: 24,
          submitted: 6,
          inspected: 0,
          indexed: null,
          not_indexed: null,
          crawled: 0,
          unknown: 24,
          queued: 2,
          stale: 0,
          pending: 0,
          indexed_total: null,
          indexed_total_source: null,
          quota: { source: "demo", remaining: 990, daily_remaining: 990, monthly_remaining: null, used: 10, limit: 1000, reset: null },
          limitations: [],
          data_age_days: 2,
        },
      },
      limitations: [],
      write_secret_present: false,
      data_age_days: 2,
      total: 24,
      truncated: false,
    },
    { live: true, total: 24, truncated: false, limitations: [] },
  );

  const indexingHistory = envelope(
    {
      runs: [
        {
          started_at: "2026-12-07T08:00:00Z",
          finished_at: "2026-12-07T08:02:00Z",
          provider: "bing",
          status: "succeeded",
          planned: 6,
          submitted: 6,
          checked: 4,
          skipped: 1,
          detail: { errors: 0, error_items: [] },
        },
        {
          started_at: "2026-12-06T08:00:00Z",
          finished_at: "2026-12-06T08:01:00Z",
          provider: "yandex",
          status: "succeeded",
          planned: 3,
          submitted: 3,
          checked: 2,
          skipped: 0,
          detail: { errors: 0, error_items: [] },
        },
      ],
      total: 2,
      truncated: false,
      limitations: [],
    },
    { total: 2, truncated: false, limitations: [] },
  );

  const scheduleStatus = envelope(
    {
      state: "installed",
      name: "lv24-seo-indexing-demo",
      target: "windows",
      warnings: [],
    },
    { kind: "indexing", target: "windows" },
  );

  const indexingWriteAttempts = envelope(
    { attempts: [] },
    { total: 0, offset: 0, limit: 50 },
  );

  const reportDeliveryAttempts = envelope(
    { attempts: [] },
    { total: 0, offset: 0, limit: 50 },
  );

  const bingSitemaps = envelope(
    {
      sitemaps: [
        {
          url: "https://demo.example/sitemap.xml",
          status: "ok",
          last_crawled: "2026-12-06T04:00:00Z",
          url_count: 20,
        },
      ],
    },
    { limitations: [] },
  );

  const bingIssues = envelope(
    {
      issues: [
        {
          url: "https://demo.example/missing/",
          http_code: 404,
          issues: 1,
          in_links: 0,
        },
      ],
    },
    { limitations: [] },
  );

  const bingQuota = envelope(
    { quota: { daily_remaining: 80, monthly_remaining: 9000 } },
    { limitations: [] },
  );

  const schedulePrint = envelope(
    {
      target: "windows",
      dry_run: true,
      command: "schtasks /create /tn lv24-seo-weekly-demo /tr lv24-seo-report-weekly /sc WEEKLY",
      files: {
        "lv24-seo-weekly-demo.xml":
          "<Task><!-- synthetic QA artifact; install is not invoked --></Task>",
      },
      warnings: [],
    },
    { config: workspace },
  );

  const scheduleInstall = envelope(
    { installed: true, target: "windows", kind: "weekly", job: "lv24-seo-weekly-demo" },
    { config: workspace },
    ["Synthetic QA stub: no host scheduler was touched."],
  );

  const crawl = envelope(
    {
      summary: {
        start_url: "https://demo.example/",
        site_url: "https://demo.example/",
        urls: 24,
        fetched: 24,
        errors: 1,
        blocked: 0,
        issues: 3,
        truncated: false,
        sitemap_urls: 20,
        sitemap_truncated: false,
        request_count: 25,
        request_budget: 500,
      },
      issues: [
        {
          rule_id: "title.too_long",
          severity: "medium",
          url: "https://demo.example/guide/",
          detail: { length: 72, limit: 60 },
        },
        {
          rule_id: "http.404",
          severity: "critical",
          url: "https://demo.example/missing/",
          detail: { status: 404 },
        },
        {
          rule_id: "meta.description_missing",
          severity: "low",
          url: "https://demo.example/blog/demo-post/",
          detail: {},
        },
      ],
      errors: ["https://demo.example/missing/ -> HTTP 404"],
      blocked: [],
      sitemap_coverage: {
        counts: { in_sitemap: 20, not_in_sitemap: 4 },
        complete: true,
        truncated: false,
        limitations: [],
      },
    },
    { truncated: false, limitations: [] },
  );

  return {
    workspace,
    exportDir: QA_EXPORT_DIR,
    shellStatus,
    settings,
    configRead,
    configValidate,
    configPatch,
    configWrite,
    doctor,
    authStatus,
    configShow: envelope({ config: model }),
    version,
    stats,
    properties,
    reportWeekly,
    reportDiff,
    tasksList: tasks,
    portfolioList: portfolio,
    logsAnalyze,
    indexingStatus,
    indexingHistory,
    scheduleStatus,
    indexingWriteAttempts,
    reportDeliveryAttempts,
    bingSitemaps,
    bingIssues,
    bingQuota,
    schedulePrint,
    scheduleInstall,
    crawl,
  };
}

export function buildMockFixtures() {
  return buildFixtures();
}

/** Plain structured-cloneable payload passed into `page.addInitScript`. */
export function createMockPayload() {
  return {
    schemaVersion: 1,
    cliCommandIds: [...CLI_COMMAND_IDS],
    fixtures: buildFixtures(),
  };
}
