import { useEffect, useMemo, useState } from "react";
import { observer } from "mobx-react-lite";
import { Link } from "react-router-dom";
import { useRootStore } from "@/app/providers/StoreProvider";
import {
  CRAWL_FILTERS_DEFAULT,
  crawlIssueFacets,
  crawlLimitations,
  effectiveCrawlFilters,
  filterCrawlIssues,
  sortCrawlIssues,
  type CrawlFilters,
} from "@/entities/crawl";
import { useI18n } from "@/shared/i18n";
import { appErrorText } from "@/shared/lib/errors";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loading } from "@/shared/ui/Loading";
import { Notice } from "@/shared/ui/Notice";
import { CrawlExportPanel } from "@/features/crawl/ui/CrawlExportPanel";
import { CrawlRunForm } from "@/features/crawl/ui/CrawlRunForm";
import { isValidMaxUrls, isValidStartUrl } from "@/features/crawl/lib/validate";
import { CrawlOverview } from "./CrawlOverview";
import { CrawlWorkspace, type CrawlView } from "./CrawlWorkspace";
import { crawlPageCopy } from "./copy";
import {
  crawlIssueDistribution,
  crawlRuleGroups,
  type CrawlSort,
} from "./lib/issueView";
import "./crawl.css";

export const CrawlPage = observer(function CrawlPage() {
  const { t, locale } = useI18n();
  const { engine, crawl: store } = useRootStore();
  const copy = useMemo(() => crawlPageCopy(locale), [locale]);
  const [start, setStart] = useState("");
  const [maxUrls, setMaxUrls] = useState("");
  const [observations, setObservations] = useState(false);
  const [startInvalid, setStartInvalid] = useState(false);
  const [maxUrlsInvalid, setMaxUrlsInvalid] = useState(false);
  const [filters, setFilters] = useState<CrawlFilters>({
    ...CRAWL_FILTERS_DEFAULT,
  });
  const [view, setView] = useState<CrawlView>("rules");
  const [sort, setSort] = useState<CrawlSort>("priority");
  const [selectedRule, setSelectedRule] = useState<string | null>(null);

  const configPath = engine.status?.configPath ?? null;
  const blocked = engine.offline || engine.loading || !configPath;
  const exportDir = engine.status?.paths?.exportDir ?? null;

  const result = store.result;
  const issues = result?.issues ?? [];
  const facets = useMemo(() => crawlIssueFacets(issues), [issues]);
  const activeFilters = effectiveCrawlFilters(filters, facets);
  const visibleIssues = useMemo(
    () => sortCrawlIssues(filterCrawlIssues(issues, activeFilters)),
    [issues, activeFilters.severity, activeFilters.rule, activeFilters.query],
  );
  const distribution = useMemo(
    () => crawlIssueDistribution(issues, result?.summary.issues ?? null),
    [issues, result?.summary.issues],
  );
  const ruleGroups = useMemo(
    () => crawlRuleGroups(visibleIssues, sort),
    [visibleIssues, sort],
  );
  const limitations = crawlLimitations(result, store.meta);
  const warnings = [
    ...new Set(store.warnings.filter((item) => item.trim() !== "")),
  ];

  useEffect(() => {
    // A new result starts with the focused grouped view and no open drilldown.
    setSelectedRule(null);
    setView("rules");
    setSort("priority");
  }, [store.result]);

  const submit = async () => {
    if (blocked || store.loading) {
      return;
    }
    const trimmedStart = start.trim();
    const trimmedMax = maxUrls.trim();
    const badStart = !isValidStartUrl(trimmedStart);
    const badMax = !isValidMaxUrls(trimmedMax);
    setStartInvalid(badStart);
    setMaxUrlsInvalid(badMax);
    if (badStart || badMax) {
      return;
    }
    setFilters({ ...CRAWL_FILTERS_DEFAULT });
    setSelectedRule(null);
    setView("rules");
    setSort("priority");
    const args: { start?: string; maxUrls?: number; observations?: boolean } = {};
    if (observations) args.observations = true;
    if (trimmedStart) {
      args.start = trimmedStart;
    }
    if (trimmedMax) {
      args.maxUrls = Number(trimmedMax);
    }
    await store.run(args);
  };

  const reconnect = async () => {
    await engine.load();
  };

  const resetFilters = () => {
    setFilters({ ...CRAWL_FILTERS_DEFAULT });
    setSelectedRule(null);
  };

  const openRuleIssues = (rule: string) => {
    setView("issues");
    setSelectedRule(null);
    setFilters({ ...activeFilters, rule });
  };

  const requestText = result
    ? result.summary.request_count === null &&
      result.summary.request_budget === null
      ? "—"
      : `${formatNumber(result.summary.request_count, locale)} / ${formatNumber(
          result.summary.request_budget,
          locale,
        )}`
    : "—";

  const issueHeading = result
    ? visibleIssues.length === issues.length
      ? `${copy.issuesTitle} (${issues.length})`
      : `${copy.issuesTitle} (${visibleIssues.length} / ${issues.length})`
    : copy.issuesTitle;

  return (
    <section className="page crawl-page" data-testid="crawl-page-root">
      <header className="page-header">
        <div>
          <h1>{copy.title}</h1>
          <p className="muted">{copy.subtitle}</p>
        </div>
        {store.lastRunAt ? (
          <p className="muted small">
            {copy.lastRun}: {formatDateTime(store.lastRunAt, locale)}
          </p>
        ) : null}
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
          <strong>{copy.noWorkspaceTitle}</strong>
          <span>{copy.noWorkspaceHint}</span>
        </Notice>
      ) : null}

      <Card>
        <CrawlRunForm
          copy={copy}
          start={start}
          maxUrls={maxUrls}
          startInvalid={startInvalid}
          maxUrlsInvalid={maxUrlsInvalid}
          observations={observations}
          onObservationsChange={setObservations}
          loading={store.loading}
          disabled={blocked}
          onStartChange={(value) => {
            setStart(value);
            setStartInvalid(false);
          }}
          onMaxUrlsChange={(value) => {
            setMaxUrls(value);
            setMaxUrlsInvalid(false);
          }}
          onSubmit={() => void submit()}
        />
      </Card>

      {store.state === "cancelled" ? (
        <Notice
          variant="info"
          action={
            <Button
              variant="secondary"
              onClick={() => void submit()}
              disabled={blocked || store.loading}
            >
              {copy.retry}
            </Button>
          }
        >
          <strong>{t("runStatus.cancelled")}</strong>
          <span>{t("runStatus.cancelledHint")}</span>
        </Notice>
      ) : null}

      {store.error ? (
        <Notice
          variant="error"
          action={
            <Button
              variant="secondary"
              onClick={() => void submit()}
              disabled={blocked || store.loading}
            >
              {copy.retry}
            </Button>
          }
        >
          <strong>{copy.errorTitle}</strong>
          <span>{appErrorText(store.error)}</span>
        </Notice>
      ) : null}

      {store.loading && !result ? <Loading label={copy.loading} /> : null}

      {!result &&
      !store.loading &&
      !blocked &&
      !store.error &&
      store.state !== "cancelled" ? (
        <Card>
          <EmptyState title={copy.emptyTitle} hint={copy.emptyHint} />
        </Card>
      ) : null}

      {result ? (
        <>
          <CrawlOverview
            result={result}
            copy={copy}
            locale={locale}
            distribution={distribution}
            requestText={requestText}
          />

          <Card
            id="crawl-issues"
            className="crawl-issues-card"
            data-testid="crawl-issues-card"
          >
            <div className="card-header">
              <div>
                <p className="eyebrow">{copy.filtersTitle}</p>
                <h2>{issueHeading}</h2>
                <p className="muted small">{copy.issuesCaption}</p>
              </div>
            </div>

            <CrawlWorkspace
              copy={copy}
              locale={locale}
              issues={issues}
              visibleIssues={visibleIssues}
              groups={ruleGroups}
              facets={facets}
              filters={activeFilters}
              view={view}
              sort={sort}
              selectedRule={selectedRule}
              onFiltersChange={setFilters}
              onResetFilters={resetFilters}
              onViewChange={(next) => {
                setView(next);
                if (next === "issues") {
                  setSelectedRule(null);
                }
              }}
              onSortChange={setSort}
              onSelectRule={setSelectedRule}
              onOpenRuleIssues={openRuleIssues}
            />
          </Card>

          {limitations.length ? (
            <Card>
              <h3>{copy.limitations}</h3>
              <ul className="report-notes">
                {limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Card>
          ) : null}

          {warnings.length ? (
            <Card>
              <h3>{copy.warnings}</h3>
              <ul className="report-notes">
                {warnings.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Card>
          ) : null}

          <CrawlExportPanel
            copy={copy}
            store={store}
            exportDir={exportDir}
          />
        </>
      ) : null}
    </section>
  );
});
