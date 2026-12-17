import { useEffect, useMemo, useState } from "react";
import { observer } from "mobx-react-lite";
import { Link } from "react-router-dom";
import { useRootStore } from "@/app/providers/StoreProvider";
import { useRecommendationCopy } from "@/entities/recommendation/model/useRecommendationCopy";
import {
  RECOMMENDATION_CATEGORIES,
  RECOMMENDATION_SEVERITIES,
  recommendationContext,
} from "@/entities/recommendation/model/types";
import { buildRecommendations } from "@/entities/recommendation/lib/buildRecommendations";
import { AgentTaskStore } from "@/features/agent-task/model/AgentTaskStore";
import { AgentQueue } from "@/features/agent-task/ui/AgentQueue";
import {
  copyRecommendationPrompt,
  exportRecommendationPrompt,
} from "@/features/agent-task/lib/actions";
import { writeTextFile } from "@/shared/desktop/files";
import { useI18n } from "@/shared/i18n";
import { appErrorText } from "@/shared/lib/errors";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Field } from "@/shared/ui/Field";
import { Input } from "@/shared/ui/Input";
import { Loading } from "@/shared/ui/Loading";
import { Notice } from "@/shared/ui/Notice";
import { Select } from "@/shared/ui/Select";
import { useFeedback } from "@/shared/ui/Feedback";
import { RecommendationTable, RecommendationPager } from "./RecommendationTable";
import { RecommendationsOverview } from "./RecommendationsOverview";
import {
  fillRecommendationsCopy,
  recommendationsPageCopy,
} from "./copy";
import { planBulkExport, pendingQueueIds } from "./lib/bulk";
import {
  filterRecommendations,
  recommendationFacets,
  recommendationSearchText,
  type RecommendationSort,
} from "./lib/filter";
import "./recommendations.css";

const PAGE_SIZE = 50;

export interface RecommendationsPageProps {
  /** Optional shared queue; the page owns a local store otherwise. */
  queueStore?: AgentTaskStore;
}

export const RecommendationsPage = observer(function RecommendationsPage({
  queueStore,
}: RecommendationsPageProps = {}) {
  const { locale, t } = useI18n();
  const copy = useRecommendationCopy();
  const pageCopy = useMemo(() => recommendationsPageCopy(locale), [locale]);
  const { engine, reports, stats } = useRootStore();
  const { notify } = useFeedback();
  const [localQueue] = useState(() => new AgentTaskStore());
  const queue = queueStore ?? localQueue;
  const [sourceFilter, setSourceFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<RecommendationSort>("report");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bulkExporting, setBulkExporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const configPath = engine.status?.configPath ?? null;
  const blocked = engine.offline || engine.loading || !configPath;

  useEffect(() => {
    // Without a workspace configuration `stats` is a guaranteed failure.
    if (!engine.loading && !engine.offline && configPath && stats.state === "idle") {
      void stats.refresh();
    }
  }, [engine.loading, engine.offline, configPath, stats]);

  const context = useMemo(
    () => recommendationContext(reports.report, stats.data),
    [reports.report, stats.data],
  );
  const recommendations = useMemo(
    () => buildRecommendations(reports.report, stats.data),
    [reports.report, stats.data],
  );
  const facets = useMemo(
    () => recommendationFacets(recommendations),
    [recommendations],
  );

  const sources = useMemo(
    () =>
      [...new Set(recommendations.map((item) => item.source))].sort((a, b) =>
        a < b ? -1 : a > b ? 1 : 0,
      ),
    [recommendations],
  );
  const effectiveSource =
    sourceFilter === "all" || sources.includes(sourceFilter)
      ? sourceFilter
      : "all";
  const effectiveSeverity =
    severityFilter === "all" ||
    (RECOMMENDATION_SEVERITIES as readonly string[]).includes(severityFilter)
      ? severityFilter
      : "all";
  const effectiveCategory =
    categoryFilter === "all" ||
    ((RECOMMENDATION_CATEGORIES as readonly string[]).includes(categoryFilter) &&
      facets.categories.some((item) => item.value === categoryFilter))
      ? categoryFilter
      : "all";

  const filtered = filterRecommendations(
    recommendations,
    {
      source: effectiveSource,
      severity: effectiveSeverity,
      category: effectiveCategory,
      query: search,
      sort,
    },
    (item) =>
      recommendationSearchText(item, copy.taskText, copy.sourceLabel, {
        severity: copy.severity[item.severity],
        category: copy.category[item.category],
      }),
  );

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const filtersChanged =
    effectiveSource !== "all" ||
    effectiveSeverity !== "all" ||
    effectiveCategory !== "all" ||
    search !== "";

  useEffect(() => {
    // Any narrowing changes the result set; start at page one and collapse
    // the previous drilldown so it never points at a filtered-out task.
    setPage(1);
    setSelectedId(null);
  }, [
    effectiveSource,
    effectiveSeverity,
    effectiveCategory,
    search,
    sort,
    recommendations,
  ]);

  const buildWeekly = async () => {
    if (blocked) {
      return;
    }
    const ok = await reports.buildWeekly();
    notify(
      ok
        ? copy.reportBuilt
        : reports.error
          ? appErrorText(reports.error)
          : copy.reportError,
      ok ? "success" : "error",
    );
  };

  const requestBuild = () => {
    if (!blocked) {
      setConfirmOpen(true);
    }
  };

  const reconnect = async () => {
    await engine.load();
    // Read the fresh status: the shell may have reported a config path.
    if (!engine.offline && engine.status?.configPath) {
      await stats.refresh();
    }
  };

  const copyPrompt = async (id: string) => {
    const recommendation = recommendations.find((item) => item.id === id);
    if (!recommendation) {
      return;
    }
    const ok = await copyRecommendationPrompt(
      recommendation,
      context.property,
      context.period,
    );
    if (ok) {
      queue.markCopied(id);
      notify(copy.copied);
    } else {
      notify(copy.copyFailed, "error");
    }
  };

  const addToQueue = (id: string) => {
    const recommendation = recommendations.find((item) => item.id === id);
    if (!recommendation || queue.has(id)) {
      return;
    }
    queue.add(recommendation, context.property, context.period);
    notify(copy.addedToQueue);
  };

  const exportTask = async (id: string) => {
    const recommendation = recommendations.find((item) => item.id === id);
    if (!recommendation) {
      return;
    }
    const result = await exportRecommendationPrompt(
      recommendation,
      context.property,
      context.period,
      { defaultDir: engine.status?.paths?.exportDir ?? null },
    );
    if (result.status === "exported") {
      queue.markExported(id);
      notify(copy.exported);
    } else if (result.status === "failed") {
      notify(
        result.error ? appErrorText(result.error) : copy.exportFailed,
        "error",
      );
    }
  };

  /**
   * Bulk queue uses the same store call as one card: existing ids are skipped
   * by the store, and the count tells the user what actually changed.
   */
  const queueVisible = () => {
    const ids = pendingQueueIds(filtered, (id) => queue.has(id));
    if (ids.length === 0) {
      notify(t("recommendations.bulk.queueEmpty"));
      return;
    }
    for (const id of ids) {
      const recommendation = filtered.find((item) => item.id === id);
      if (recommendation) {
        queue.add(recommendation, context.property, context.period);
      }
    }
    notify(t("recommendations.bulk.queued", { count: ids.length }));
  };

  /**
   * Bulk export writes one brief per matching task into the shell export root.
   * A partial write is reported honestly instead of claiming full success.
   */
  const exportVisible = async () => {
    const exportDir = engine.status?.paths?.exportDir?.trim() ?? "";
    if (!exportDir) {
      notify(t("recommendations.bulk.noExportDir"), "error");
      return;
    }
    if (filtered.length === 0) {
      notify(t("recommendations.bulk.exportEmpty"));
      return;
    }
    const files = planBulkExport(
      filtered,
      context.property,
      context.period,
      exportDir,
    );
    setBulkExporting(true);
    let exported = 0;
    let failed = 0;
    try {
      for (const file of files) {
        try {
          await writeTextFile(file.path, file.content);
          queue.markExported(file.id);
          exported += 1;
        } catch {
          failed += 1;
        }
      }
    } finally {
      setBulkExporting(false);
    }
    if (failed === 0) {
      notify(
        t("recommendations.bulk.exported", {
          count: exported,
          path: exportDir,
        }),
        "success",
      );
    } else {
      notify(
        t("recommendations.bulk.exportPartial", { exported, failed }),
        "error",
      );
    }
  };

  const resetFilters = () => {
    setSourceFilter("all");
    setSeverityFilter("all");
    setCategoryFilter("all");
    setSearch("");
    setPage(1);
    setSelectedId(null);
  };

  return (
    <section
      className="page rec-page"
      data-testid="recommendations-page-root"
    >
      <header className="page-header">
        <div>
          <h1>{copy.title}</h1>
          <p className="muted">{copy.subtitle}</p>
        </div>
        <div className="page-actions">
          <Button
            variant="secondary"
            loading={stats.loading}
            onClick={() => void stats.refresh()}
            disabled={blocked}
          >
            {stats.loading ? copy.refreshing : copy.refreshStats}
          </Button>
          <Button
            variant="primary"
            loading={reports.loading}
            onClick={requestBuild}
            disabled={blocked}
          >
            {reports.loading ? copy.building : copy.buildWeekly}
          </Button>
        </div>
      </header>

      {engine.offline ? (
        <Notice
          variant="info"
          action={
            <Button variant="secondary" onClick={() => void reconnect()}>
              {copy.retry}
            </Button>
          }
        >
          <strong>{copy.offlineTitle}</strong>
          <span>{copy.offlineHint}</span>
        </Notice>
      ) : null}

      {!configPath && !engine.loading && !engine.offline ? (
        <Notice
          variant="info"
          action={
            <Link className="btn btn-secondary" to="/settings">
              {copy.openSettings}
            </Link>
          }
        >
          <strong>{copy.noConfigTitle}</strong>
          <span>{copy.noConfigHint}</span>
        </Notice>
      ) : null}

      {reports.error ? (
        <Notice
          variant="error"
          action={
            <Button
              variant="secondary"
              onClick={requestBuild}
              disabled={blocked}
            >
              {copy.retry}
            </Button>
          }
        >
          <strong>{copy.reportError}</strong>
          <span>{appErrorText(reports.error)}</span>
        </Notice>
      ) : null}

      {stats.error ? (
        <Notice
          variant="error"
          action={
            <Button
              variant="secondary"
              onClick={() => void stats.refresh()}
              disabled={blocked}
            >
              {copy.retry}
            </Button>
          }
        >
          <strong>{copy.statsError}</strong>
          <span>{appErrorText(stats.error)}</span>
        </Notice>
      ) : null}

      {reports.loading && !reports.report ? (
        <Loading label={copy.loading} />
      ) : null}

      {!reports.report &&
      !reports.loading &&
      recommendations.length === 0 ? (
        <Card>
          <EmptyState
            title={copy.reportMissingTitle}
            hint={copy.reportMissingHint}
            action={
              <Button
                variant="primary"
                loading={reports.loading}
                onClick={requestBuild}
                disabled={blocked}
              >
                {reports.loading ? copy.building : copy.buildWeekly}
              </Button>
            }
          />
        </Card>
      ) : null}

      {reports.report ? (
        <Card className="report-summary">
          <div className="card-header">
            <div>
              <p className="eyebrow">{copy.title}</p>
              <h2>{reports.report.headline ?? copy.title}</h2>
            </div>
          </div>
          <div className="report-facts">
            {context.property ? (
              <span>
                {copy.property}: <code>{context.property}</code>
              </span>
            ) : null}
            {context.period ? (
              <span>
                {copy.period}: {context.period.start} – {context.period.end}
              </span>
            ) : null}
            {reports.report.generated_at ? (
              <span>
                {copy.generated.replace(
                  "{value}",
                  formatDateTime(reports.report.generated_at, locale),
                )}
              </span>
            ) : null}
          </div>
        </Card>
      ) : null}

      {recommendations.length > 0 ? (
        <RecommendationsOverview
          recommendations={recommendations}
          pageCopy={pageCopy}
          locale={locale}
        />
      ) : null}

      {recommendations.length > 0 ? (
        <Card
          id="recommendations-workspace"
          data-testid="recommendations-workspace"
        >
          <div className="card-header">
            <div>
              <p className="eyebrow">{copy.title}</p>
              <h2>{pageCopy.workspaceTitle}</h2>
              <p className="muted small">{pageCopy.workspaceHint}</p>
            </div>
            <span className="muted small" role="status">
              {fillRecommendationsCopy(pageCopy.matching, {
                shown: formatNumber(filtered.length, locale),
                total: formatNumber(recommendations.length, locale),
              })}
            </span>
          </div>

          <div className="rec-controls">
            <div
              className="rec-chip-row"
              role="group"
              aria-label={copy.filters.severity}
            >
              <button
                type="button"
                className={`rec-chip${effectiveSeverity === "all" ? " is-active" : ""}`}
                aria-pressed={effectiveSeverity === "all"}
                data-testid="recommendation-severity-all"
                onClick={() => setSeverityFilter("all")}
              >
                <span>{t("recommendations.filters.allSeverities")}</span>
                <span className="rec-chip-count">
                  {formatNumber(recommendations.length, locale)}
                </span>
              </button>
              {facets.severities.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`rec-chip${effectiveSeverity === item.value ? " is-active" : ""}`}
                  aria-pressed={effectiveSeverity === item.value}
                  data-testid={`recommendation-severity-${item.value}`}
                  onClick={() => setSeverityFilter(item.value)}
                >
                  <span>{copy.severity[item.value]}</span>
                  <span className="rec-chip-count">
                    {formatNumber(item.count, locale)}
                  </span>
                </button>
              ))}
            </div>

            <div
              className="toolbar rec-filters"
              role="group"
              aria-label={copy.title}
            >
              <Field
                id="recommendation-search"
                label={t("recommendations.search.label")}
              >
                <Input
                  id="recommendation-search"
                  type="search"
                  value={search}
                  placeholder={t("recommendations.search.placeholder")}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </Field>
              <Field id="recommendation-source" label={copy.filters.source}>
                <Select
                  id="recommendation-source"
                  value={effectiveSource}
                  onChange={(event) => setSourceFilter(event.target.value)}
                >
                  <option value="all">{copy.filters.allSources}</option>
                  {sources.map((source) => (
                    <option key={source} value={source}>
                      {copy.sourceLabel(source)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                id="recommendation-category"
                label={pageCopy.filtersCategory}
              >
                <Select
                  id="recommendation-category"
                  value={effectiveCategory}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="all">{pageCopy.allCategories}</option>
                  {facets.categories.map((item) => (
                    <option key={item.value} value={item.value}>
                      {copy.category[item.value]} ({item.count})
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                id="recommendation-sort"
                label={t("recommendations.sort.label")}
              >
                <Select
                  id="recommendation-sort"
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as RecommendationSort)
                  }
                >
                  <option value="report">{t("recommendations.sort.report")}</option>
                  <option value="severity-desc">
                    {t("recommendations.sort.severityDesc")}
                  </option>
                  <option value="severity-asc">
                    {t("recommendations.sort.severityAsc")}
                  </option>
                  <option value="impact-desc">{pageCopy.sortImpact}</option>
                </Select>
              </Field>
              <div className="rec-filter-actions">
                <Button
                  variant="ghost"
                  className="btn-small"
                  disabled={!filtersChanged}
                  onClick={resetFilters}
                >
                  {copy.resetFilters}
                </Button>
              </div>
            </div>
          </div>

          {filtered.length > 0 ? (
            <>
              <div
                className="rec-bulk-bar"
                role="group"
                aria-label={t("recommendations.bulk.label")}
              >
                <div className="rec-bulk-copy">
                  <span className="muted small" aria-live="polite">
                    {t("recommendations.bulk.visible", {
                      count: filtered.length,
                    })}
                  </span>
                  <span className="muted small">{pageCopy.bulkScope}</span>
                </div>
                <div className="row-actions">
                  <Button variant="secondary" onClick={queueVisible}>
                    {t("recommendations.bulk.queue")}
                  </Button>
                  <Button
                    variant="secondary"
                    loading={bulkExporting}
                    onClick={() => void exportVisible()}
                  >
                    {t("recommendations.bulk.export")}
                  </Button>
                </div>
              </div>

              <RecommendationTable
                pageItems={pageItems}
                pageCopy={pageCopy}
                queue={queue}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onCopy={(id) => void copyPrompt(id)}
                onAdd={addToQueue}
                onExport={(id) => void exportTask(id)}
              />
              <RecommendationPager
                pageCopy={pageCopy}
                locale={locale}
                page={safePage}
                pageSize={PAGE_SIZE}
                total={filtered.length}
                onPage={(next) => {
                  setPage(next);
                  setSelectedId(null);
                }}
              />
            </>
          ) : null}
        </Card>
      ) : null}

      {reports.report && recommendations.length === 0 ? (
        <Card>
          <EmptyState
            title={copy.emptyTitle}
            hint={copy.emptyHint}
            action={
              <Button
                variant="secondary"
                loading={stats.loading}
                onClick={() => void stats.refresh()}
                disabled={blocked}
              >
                {stats.loading ? copy.refreshing : copy.refreshStats}
              </Button>
            }
          />
        </Card>
      ) : null}

      {recommendations.length > 0 && filtered.length === 0 ? (
        <Card>
          <EmptyState
            title={copy.filteredEmptyTitle}
            hint={copy.filteredEmptyHint}
            action={
              <Button variant="secondary" onClick={resetFilters}>
                {copy.resetFilters}
              </Button>
            }
          />
        </Card>
      ) : null}

      <AgentQueue
        store={queue}
        exportDir={engine.status?.paths?.exportDir ?? null}
      />

      <ConfirmDialog
        open={confirmOpen}
        title={copy.confirmTitle}
        confirmLabel={copy.confirmConfirm}
        cancelLabel={copy.cancel}
        busy={reports.loading}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void buildWeekly();
        }}
      >
        <p>{copy.confirmBody}</p>
      </ConfirmDialog>
    </section>
  );
});
