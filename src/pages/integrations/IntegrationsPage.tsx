import { useState } from "react";
import { observer } from "mobx-react-lite";
import { useRootStore } from "@/app/providers/StoreProvider";
import { useI18n, type MessageKey } from "@/shared/i18n";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Notice } from "@/shared/ui/Notice";
import { BackupPanel } from "@/features/backup";
import { ConnectorsCard, ConnectorsStore } from "@/features/connectors";
import { IndexingPanel } from "@/features/indexing";
import {
  IndexingAutomationCard,
  IndexingStatusStore,
} from "@/features/indexing-status";
import { RecoveryLedgerCard } from "@/features/indexing-status/ui/RecoveryLedgerCard";
import { McpConfigPanel } from "@/features/mcp-config";
import { SchedulePanel } from "@/features/schedule";
import "./integrations.css";

const INTEGRATION_AREAS: ReadonlyArray<{ id: string; labelKey: MessageKey }> = [
  { id: "integrations-connectors", labelKey: "connectors.title" },
  { id: "integrations-mcp", labelKey: "integrations.mcp.title" },
  { id: "integrations-indexing-auto", labelKey: "indexingAuto.title" },
  { id: "integrations-recovery", labelKey: "recovery.title" },
  { id: "integrations-bing", labelKey: "indexing.title" },
  { id: "integrations-schedule", labelKey: "integrations.schedule.title" },
  { id: "integrations-backup", labelKey: "backup.title" },
];

/**
 * Local integrations: OAuth provider connectors, copy-ready MCP host snippets,
 * a read-only indexing automation card, two-phase Bing indexing actions, a
 * scheduler panel with a preview and an explicitly confirmed host install, and
 * a backup panel with create plus a two-phase restore. Every write is confirmed
 * first; the connectors only start the engine's own OAuth flow and never
 * receive a token.
 */
export const IntegrationsPage = observer(function IntegrationsPage() {
  const { t } = useI18n();
  const { engine } = useRootStore();
  const [connectors] = useState(() => new ConnectorsStore());
  const [indexingStatus] = useState(() => new IndexingStatusStore());
  const configPath = engine.status?.configPath ?? null;
  const blocked = engine.offline || engine.loading || !configPath;

  const jumpTo = (id: string) => {
    if (typeof document === "undefined") {
      return;
    }
    const target = document.getElementById(id);
    if (!target) {
      return;
    }
    target.scrollIntoView?.({ behavior: "smooth", block: "start" });
    target.focus?.({ preventScroll: true });
  };

  return (
    <section
      className="page integrations-page"
      data-testid="integrations-page-root"
    >
      <header className="page-header integrations-header">
        <div>
          <p className="eyebrow">{t("integrations.eyebrow")}</p>
          <h1>{t("integrations.title")}</h1>
          <p className="muted">{t("integrations.subtitle")}</p>
        </div>
        <div className="page-actions">
          <Badge tone="info">{t("integrations.readOnlyBadge")}</Badge>
        </div>
      </header>

      <Notice variant="info">
        <span>{t("integrations.readOnlyHint")}</span>
      </Notice>

      <nav
        className="integrations-jump"
        aria-label={t("integrations.jumpLabel")}
      >
        {INTEGRATION_AREAS.map((area) => (
          <Button
            key={area.id}
            variant="secondary"
            className="integrations-jump-btn"
            onClick={() => jumpTo(area.id)}
          >
            {t(area.labelKey)}
          </Button>
        ))}
      </nav>

      <div className="integrations-sections">
        <div
          id="integrations-connectors"
          className="integrations-section"
          tabIndex={-1}
          data-testid="integrations-section-connectors"
        >
          <ConnectorsCard
            store={connectors}
            configPath={configPath}
            blocked={blocked}
          />
        </div>
        <div
          id="integrations-mcp"
          className="integrations-section"
          tabIndex={-1}
          data-testid="integrations-section-mcp"
        >
          <McpConfigPanel />
        </div>
        <div
          id="integrations-indexing-auto"
          className="integrations-section"
          tabIndex={-1}
          data-testid="integrations-section-indexing-auto"
        >
          <IndexingAutomationCard
            store={indexingStatus}
            configPath={configPath}
            offline={engine.offline}
            loading={engine.loading}
            platform={engine.status?.platform ?? null}
          />
        </div>
        <div
          id="integrations-recovery"
          className="integrations-section"
          tabIndex={-1}
          data-testid="integrations-section-recovery"
        >
          <RecoveryLedgerCard configPath={configPath} blocked={blocked} />
        </div>
        <div
          id="integrations-bing"
          className="integrations-section"
          tabIndex={-1}
          data-testid="integrations-section-bing"
        >
          <IndexingPanel />
        </div>
        <div
          id="integrations-schedule"
          className="integrations-section"
          tabIndex={-1}
          data-testid="integrations-section-schedule"
        >
          <SchedulePanel />
        </div>
        <div
          id="integrations-backup"
          className="integrations-section"
          tabIndex={-1}
          data-testid="integrations-section-backup"
        >
          <BackupPanel />
        </div>
      </div>
    </section>
  );
});
