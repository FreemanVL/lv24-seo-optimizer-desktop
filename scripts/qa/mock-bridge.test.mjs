import { afterEach, describe, expect, it } from "vitest";
import { createMockPayload } from "./mock-fixtures.mjs";
import { installMockBridge } from "./mock-bridge.mjs";

const windows = [];

function install() {
  const win = {};
  windows.push(win);
  const previous = globalThis.window;
  globalThis.window = win;
  try {
    const payload = createMockPayload();
    installMockBridge(payload);
    return { win, payload };
  } finally {
    if (previous === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = previous;
    }
  }
}

async function cli(win, command, args, extra = {}) {
  const raw = await win.__TAURI_INTERNALS__.invoke("cli_run", {
    command,
    ...(args === undefined ? {} : { args }),
    ...extra,
  });
  return { raw, envelope: raw.envelope };
}

afterEach(() => {
  for (const win of windows.splice(0)) {
    delete win.__TAURI_INTERNALS__;
    delete win.__TAURI_EVENT_PLUGIN_INTERNALS__;
    delete win.__QA_MOCK__;
  }
});

describe("safe mock fixtures", () => {
  it("are cloneable plain data and contain only synthetic demo values", () => {
    const payload = createMockPayload();
    expect(() => structuredClone(payload)).not.toThrow();
    const text = JSON.stringify(payload);
    expect(text).toContain("demo.example");
    expect(text).toMatch(/C:\\\\QA\\\\demo-site/);
    expect(text).not.toMatch(
      /(?:Bearer\s+[A-Za-z0-9._-]+|ghp_[A-Za-z0-9]+|sk-[A-Za-z0-9]{8,}|ya29\.[A-Za-z0-9_-]+|AIza[0-9A-Za-z_-]{20,})/,
    );
    expect(text).not.toMatch(/@(?:gmail|yandex|google|outlook)\.[a-z]+/i);
    expect(payload.fixtures.authStatus.data.present).toEqual([]);
    for (const provider of payload.fixtures.authStatus.data.providers) {
      expect(provider.present).toBe(false);
    }
    expect(payload.fixtures.shellStatus.engine.compatible).toBe(true);
    expect(payload.fixtures.shellStatus.configPath).toMatch(/^C:\\QA\\/);
  });
});

describe("browser Tauri mock bridge", () => {
  it("answers bootstrap shell, settings and app-version commands without a real shell", async () => {
    const { win } = install();
    const invoke = win.__TAURI_INTERNALS__.invoke;

    const status = await invoke("shell_status", {});
    expect(status.engine).toMatchObject({
      found: true,
      version: "0.18.2",
      compatible: true,
    });
    expect(status.configPath).toMatch(/seo\.toml$/);
    expect(status.desktop.version).toBe("0.11.0");

    const settings = await invoke("settings_get", {});
    expect(settings.settings.configPath).toBe(status.configPath);

    expect(await invoke("plugin:app|version", {})).toBe("0.11.0");
    expect(await invoke("plugin:updater|check", {})).toBeNull();
    expect(
      await invoke("plugin:event|listen", {
        event: "update://progress",
        handler: 1,
      }),
    ).toBe(1);
    expect(
      win.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener("x", 1),
    ).toBeUndefined();
  });

  it("returns valid safe config and envelopes for every audited route's load path", async () => {
    const { win } = install();
    const read = await win.__TAURI_INTERNALS__.invoke("config_read", {
      path: "C:\\QA\\demo-site\\seo.toml",
    });
    expect(read.syntaxError).toBeNull();
    expect(read.raw).toContain("[project]");
    expect(read.raw).toContain("https://demo.example/");
    expect(read.envelope.ok).toBe(true);

    const validate = await win.__TAURI_INTERNALS__.invoke("config_validate", {
      path: read.path,
      content: read.raw,
    });
    expect(validate.valid).toBe(true);

    const stats = await cli(win, "stats", { days: 7, lagDays: 2 });
    expect(stats.envelope.ok).toBe(true);
    expect(stats.envelope.data.services).toHaveLength(6);
    expect(stats.envelope.data.coverage).toMatchObject({
      configured: 6,
      returned: 5,
      missing: 1,
      complete: false,
    });

    const properties = await cli(win, "properties");
    expect(properties.envelope.ok).toBe(true);
    expect(properties.envelope.data.project.base_url).toBe(
      "https://demo.example/",
    );

    const auth = await cli(win, "auth_status");
    expect(auth.envelope.ok).toBe(true);
    expect(auth.envelope.data.present).toEqual([]);

    const doctor = await cli(win, "doctor");
    expect(doctor.envelope.ok).toBe(true);
    expect(doctor.envelope.data.healthy).toBe(true);

    const report = await cli(win, "report_weekly", {
      days: 7,
      lagDays: 2,
    });
    expect(report.envelope.ok).toBe(true);
    expect(report.envelope.data.sections.length).toBeGreaterThan(0);

    const diff = await cli(win, "report_diff");
    expect(diff.envelope.ok).toBe(true);
    expect(diff.envelope.data.base).toBeTruthy();
    expect(diff.envelope.data.head).toBeTruthy();

    const tasks = await cli(win, "tasks_list", { limit: 200 });
    expect(tasks.envelope.ok).toBe(true);
    expect(tasks.envelope.data.tasks.length).toBeGreaterThan(0);

    const portfolio = await cli(win, "portfolio_list", {
      root: "C:\\QA\\portfolio",
      limit: 50,
    });
    expect(portfolio.envelope.ok).toBe(true);
    expect(portfolio.envelope.data.sites.length).toBeGreaterThan(0);

    const logs = await cli(win, "logs_analyze", {
      file: "C:\\QA\\logs\\access.log",
    });
    expect(logs.envelope.ok).toBe(true);
    expect(logs.envelope.data.bot_daily.length).toBeGreaterThan(0);

    const indexingStatus = await cli(win, "indexing_status", {
      provider: "all",
      limit: 50,
      live: true,
    });
    expect(indexingStatus.envelope.ok).toBe(true);
    expect(Object.keys(indexingStatus.envelope.data.providers)).toEqual(
      expect.arrayContaining(["bing", "yandex", "gsc", "indexnow"]),
    );

    const history = await cli(win, "indexing_history", { limit: 30 });
    expect(history.envelope.ok).toBe(true);
    expect(Array.isArray(history.envelope.data.runs)).toBe(true);

    const schedule = await cli(win, "schedule_status", { kind: "indexing" });
    expect(schedule.envelope.ok).toBe(true);
    expect(schedule.envelope.data.state).toBeTruthy();

    const ledger = await cli(win, "indexing_write_attempts", {
      limit: 50,
      offset: 0,
    });
    expect(ledger.envelope.ok).toBe(true);
    expect(ledger.envelope.meta).toMatchObject({
      total: 0,
      offset: 0,
      limit: 50,
    });
    expect(ledger.envelope.data.attempts).toEqual([]);
  });

  it("handles callback registration, safe write stubs and unsupported-command logging", async () => {
    const { win } = install();
    const callback = () => {};
    const callbackId = win.__TAURI_INTERNALS__.transformCallback(callback);
    expect(typeof callbackId).toBe("number");
    expect(win.__TAURI_INTERNALS__.transformCallback(callback, true)).not.toBe(
      callbackId,
    );
    win.__TAURI_INTERNALS__.unregisterCallback(callbackId);
    expect(
      win.__TAURI_INTERNALS__.convertFileSrc("C:\\QA\\demo.png"),
    ).toContain("asset://");

    const scene = await cli(win, "geo_policy", { url: "https://demo.example/" });
    expect(scene.envelope.ok).toBe(true);
    expect(scene.envelope.meta.mocked).toBe(true);

    const saved = await win.__TAURI_INTERNALS__.invoke("save_experiment_draft", {
      archive: "C:\\QA\\experiment",
      content: "demo",
      expectedSha256: "0".repeat(64),
    });
    expect(saved.ok).toBe(true);

    const unknown = await cli(win, "not_a_real_command");
    expect(unknown.envelope.ok).toBe(false);
    expect(unknown.envelope.error.code).toBe("QA_MOCK_UNSUPPORTED");
    expect(win.__QA_MOCK__.unsupported).toEqual([
      expect.objectContaining({ command: "cli_run", cliCommand: "not_a_real_command" }),
    ]);

    await expect(
      win.__TAURI_INTERNALS__.invoke("not_a_real_tauri_command", {}),
    ).rejects.toMatchObject({ code: "QA_MOCK_UNSUPPORTED" });
    expect(win.__QA_MOCK__.unsupported).toHaveLength(2);

    win.__QA_MOCK__.reset();
    expect(win.__QA_MOCK__.calls).toEqual([]);
    expect(win.__QA_MOCK__.unsupported).toEqual([]);
  });
});
