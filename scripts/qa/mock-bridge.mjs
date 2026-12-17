/**
 * Browser-side Tauri IPC mock, injected with `page.addInitScript` before the
 * application bundle runs.
 *
 * IMPORTANT: this function is serialized by Playwright. It must be completely
 * self-contained (no imports, no outer references) and only use plain data
 * passed through `payload` created by `createMockPayload()`.
 *
 * It never opens a socket, spawns a process, reads a file or touches a real
 * secret store. Unknown commands are logged in `window.__QA_MOCK__.unsupported`
 * so the audit fails instead of silently rendering fabricated success.
 */
export function installMockBridge(payload) {
  const root = typeof window !== "undefined" ? window : globalThis;
  const fixtures = payload.fixtures;
  const allowedCli = new Set(payload.cliCommandIds || []);
  const calls = [];
  const unsupported = [];
  const callbacks = new Map();
  let nextCallbackId = 1;

  function record(entry) {
    calls.push(entry);
  }

  function failUnsupported(command, cliCommand) {
    const entry = { command };
    if (cliCommand !== undefined) {
      entry.cliCommand = cliCommand;
    }
    unsupported.push(entry);
    return entry;
  }

  function okEnvelope(data, meta, warnings) {
    return {
      ok: true,
      data: data === undefined ? {} : data,
      meta: meta && typeof meta === "object" ? meta : {},
      warnings: Array.isArray(warnings) ? warnings : [],
    };
  }

  function cliResult(command, value) {
    return {
      command,
      exitCode: value.warnings && value.warnings.length > 0 ? 5 : 0,
      envelope: value,
      stderr: "",
      durationMs: 1,
      truncated: false,
    };
  }

  function normalizeInvokeArgs(args) {
    if (typeof args === "string") {
      try {
        return JSON.parse(args);
      } catch {
        return {};
      }
    }
    return args && typeof args === "object" ? args : {};
  }

  const cliTable = {
    version: () => fixtures.version,
    stats: () => fixtures.stats,
    config_show: () => fixtures.configShow,
    doctor: () => fixtures.doctor,
    properties: () => fixtures.properties,
    auth_status: () => fixtures.authStatus,
    report_weekly: () => fixtures.reportWeekly,
    report_diff: () => fixtures.reportDiff,
    tasks_list: () => fixtures.tasksList,
    portfolio_list: () => fixtures.portfolioList,
    logs_analyze: () => fixtures.logsAnalyze,
    indexing_status: () => fixtures.indexingStatus,
    indexing_history: () => fixtures.indexingHistory,
    schedule_status: () => fixtures.scheduleStatus,
    indexing_write_attempts: () => fixtures.indexingWriteAttempts,
    report_delivery_attempts: () => fixtures.reportDeliveryAttempts,
    bing_sitemaps: () => fixtures.bingSitemaps,
    bing_issues: () => fixtures.bingIssues,
    bing_quota: () => fixtures.bingQuota,
    schedule_print: () => fixtures.schedulePrint,
    schedule_install: () => fixtures.scheduleInstall,
    crawl: () => fixtures.crawl,
  };

  const tauriTable = {
    shell_status: () => fixtures.shellStatus,
    settings_get: () => fixtures.settings,
    settings_set: (args) => ({
      settings: Object.assign(
        {},
        fixtures.settings.settings,
        args && args.settings && typeof args.settings === "object"
          ? args.settings
          : {},
      ),
      path: fixtures.settings.path,
    }),
    config_read: () => fixtures.configRead,
    config_validate: () => fixtures.configValidate,
    config_write: () => fixtures.configWrite,
    config_patch: () => fixtures.configPatch,
    open_path: () => null,
    pick_config: () => fixtures.workspace,
    pick_directory: () => "C:\\QA\\portfolio",
    pick_log_file: () => "C:\\QA\\logs\\access.log",
    pick_backup_archive: () => "C:\\QA\\backups\\demo-backup.zip",
    pick_topic_manifest: () => null,
    pick_regression_snapshot: () => null,
    open_bing_sitescan: () => "opened",
    open_oauth_url: () => "opened",
    auth_set: () =>
      cliResult("auth_set", okEnvelope({ stored: false, synthetic: true }, { mocked: true })),
    auth_delete: () =>
      cliResult("auth_delete", okEnvelope({ removed: false, synthetic: true }, { mocked: true })),
    write_text_file: (args) => ({
      path: args && typeof args.path === "string" ? args.path : "C:\\QA\\exports\\demo.txt",
      bytes: args && typeof args.content === "string" ? args.content.length : 0,
      written: false,
      synthetic: true,
    }),
    save_experiment_draft: () => ({
      ok: true,
      path: "C:\\QA\\exports\\experiment-draft.json",
      synthetic: true,
    }),
    run_cancel: () => true,
    prepare_update: () => 0,
    update_install: (args) => ({
      version:
        args && typeof args.expectedVersion === "string"
          ? args.expectedVersion
          : "0.11.0",
      installed: false,
    }),
    update_cancel: () => false,
    "plugin:app|version": () => "0.11.0",
    "plugin:app|name": () => "LV24 SEO Optimizer",
    "plugin:updater|check": () => null,
    "plugin:event|listen": () => 1,
    "plugin:event|unlisten": () => null,
    "plugin:event|emit": () => null,
    "plugin:event|emit_to": () => null,
    "plugin:process|relaunch": () => null,
    "plugin:dialog|save": () => null,
    "plugin:dialog|open": () => null,
    "plugin:opener|open_url": () => null,
  };

  const internals = {
    invoke: async (command, rawArgs) => {
      const args = normalizeInvokeArgs(rawArgs);
      if (command === "cli_run") {
        const cliCommand = typeof args.command === "string" ? args.command : "";
        record({ command, cliCommand });
        const handler = cliTable[cliCommand];
        if (handler) {
          return cliResult(cliCommand, handler(args));
        }
        if (allowedCli.has(cliCommand)) {
          return cliResult(
            cliCommand,
            okEnvelope({}, { mocked: true, command: cliCommand }),
          );
        }
        failUnsupported(command, cliCommand);
        return cliResult(cliCommand, {
          ok: false,
          error: {
            code: "QA_MOCK_UNSUPPORTED",
            message: 'No QA fixture for CLI command "' + cliCommand + '".',
            retryable: false,
          },
          meta: { mocked: true },
          warnings: [],
        });
      }
      record({ command });
      const handler = tauriTable[command];
      if (!handler) {
        failUnsupported(command);
        throw {
          code: "QA_MOCK_UNSUPPORTED",
          message: 'No QA fixture for Tauri command "' + command + '".',
        };
      }
      return handler(args);
    },
    transformCallback: (callback, once) => {
      const id = nextCallbackId++;
      const fn = typeof callback === "function" ? callback : () => {};
      callbacks.set(id, (value) => {
        if (once) {
          callbacks.delete(id);
        }
        return fn(value);
      });
      return id;
    },
    unregisterCallback: (id) => {
      callbacks.delete(id);
    },
    convertFileSrc: (path, protocol) =>
      (protocol || "asset") + "://localhost/" + encodeURIComponent(String(path)),
  };

  root.__TAURI_INTERNALS__ = internals;
  root.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
    unregisterListener: () => {},
  };
  root.__QA_MOCK__ = {
    calls,
    unsupported,
    schemaVersion: payload.schemaVersion,
    reset: () => {
      calls.length = 0;
      unsupported.length = 0;
    },
    snapshot: () => ({
      calls: calls.slice(),
      unsupported: unsupported.slice(),
      schemaVersion: payload.schemaVersion,
    }),
  };
}
