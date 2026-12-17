import { Fragment, useEffect, useState } from "react";
import type {
  CrawlFilters,
  CrawlIssue,
  CrawlIssueFacets,
  CrawlSeverity,
} from "@/entities/crawl";
import { issueDetailText } from "@/entities/crawl";
import { formatNumber } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Field } from "@/shared/ui/Field";
import { Input } from "@/shared/ui/Input";
import { Select } from "@/shared/ui/Select";
import { Table } from "@/shared/ui/Table";
import {
  crawlIssueDetailEntries,
  type CrawlRuleGroup,
  type CrawlSort,
} from "./lib/issueView";
import { fillCrawlCopy, type CrawlPageCopy } from "./copy";
import { crawlSeverityTone } from "./ui";

const PAGE_SIZE = 50;
const DRILLDOWN_PAGE_SIZE = 25;

export type CrawlView = "rules" | "issues";

export interface CrawlWorkspaceProps {
  copy: CrawlPageCopy;
  locale: string;
  issues: readonly CrawlIssue[];
  visibleIssues: readonly CrawlIssue[];
  groups: readonly CrawlRuleGroup[];
  facets: CrawlIssueFacets;
  filters: CrawlFilters;
  view: CrawlView;
  sort: CrawlSort;
  selectedRule: string | null;
  onFiltersChange: (next: CrawlFilters) => void;
  onResetFilters: () => void;
  onViewChange: (view: CrawlView) => void;
  onSortChange: (sort: CrawlSort) => void;
  onSelectRule: (rule: string | null) => void;
  onOpenRuleIssues: (rule: string) => void;
}

function EvidenceList({
  detail,
  emptyText,
}: {
  detail: Record<string, unknown>;
  emptyText: string;
}) {
  const entries = crawlIssueDetailEntries(detail);
  if (entries.length === 0) {
    return <p className="muted small crawl-evidence-empty">{emptyText}</p>;
  }
  return (
    <dl className="crawl-evidence-list">
      {entries.map((entry) => (
        <Fragment key={entry.key}>
          <dt>{entry.key}</dt>
          <dd>{entry.value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function Pager({
  copy,
  locale,
  page,
  pageSize,
  total,
  onPage,
}: {
  copy: CrawlPageCopy;
  locale: string;
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) {
    return null;
  }
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="crawl-pager" data-testid="crawl-pager">
      <span className="muted small" role="status">
        {fillCrawlCopy(copy.pageRange, {
          from: formatNumber(from, locale),
          to: formatNumber(to, locale),
          total: formatNumber(total, locale),
        })}
      </span>
      <div className="row-actions">
        <Button
          variant="secondary"
          className="btn-small"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          {copy.prevPage}
        </Button>
        <Button
          variant="secondary"
          className="btn-small"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          {copy.nextPage}
        </Button>
      </div>
    </div>
  );
}

function RuleDrilldown({
  copy,
  locale,
  group,
  onClose,
  onOpenRuleIssues,
}: {
  copy: CrawlPageCopy;
  locale: string;
  group: CrawlRuleGroup;
  onClose: () => void;
  onOpenRuleIssues: (rule: string) => void;
}) {
  const [page, setPage] = useState(1);
  const safePage = Math.min(
    page,
    Math.max(1, Math.ceil(group.issues.length / DRILLDOWN_PAGE_SIZE)),
  );
  const start = (safePage - 1) * DRILLDOWN_PAGE_SIZE;
  const shown = group.issues.slice(start, start + DRILLDOWN_PAGE_SIZE);

  return (
    <section
      className="crawl-drilldown"
      aria-label={copy.drilldownTitle}
      data-testid="crawl-rule-drilldown"
    >
      <div className="crawl-drilldown-header">
        <div>
          <p className="eyebrow">{copy.drilldownTitle}</p>
          <h3>
            <code>{group.ruleId}</code>{" "}
            <Badge tone={crawlSeverityTone(group.severity)}>
              {copy.severityLabel[group.severity]}
            </Badge>
          </h3>
          <p className="muted small">{copy.drilldownHint}</p>
        </div>
        <div className="row-actions">
          <Button
            variant="secondary"
            className="btn-small"
            onClick={() => onOpenRuleIssues(group.ruleId)}
          >
            {copy.drilldownOpenIssues}
          </Button>
          <Button variant="ghost" className="btn-small" onClick={onClose}>
            {copy.drilldownClose}
          </Button>
        </div>
      </div>

      <div className="crawl-drilldown-facts muted small">
        <span>
          {copy.groupIssues}: {formatNumber(group.issueCount, locale)}
        </span>
        <span>
          {copy.groupUrls}: {formatNumber(group.urlCount, locale)}
        </span>
        {group.severities.length > 1 ? (
          <span>
            {fillCrawlCopy(copy.mixedSeverities, {
              count: group.severities.length,
            })}
          </span>
        ) : null}
      </div>

      <ol className="crawl-drill-list">
        {shown.map((issue, index) => (
          <li
            key={`${issue.rule_id}|${issue.url}|${start + index}`}
            className="crawl-drill-item"
          >
            <div className="crawl-drill-item-head">
              <Badge tone={crawlSeverityTone(issue.severity)}>
                {copy.severityLabel[issue.severity]}
              </Badge>
              <code className="crawl-url">{issue.url}</code>
            </div>
            <div className="crawl-drill-evidence">
              <span className="muted small">{copy.drilldownEvidence}</span>
              <EvidenceList
                detail={issue.detail}
                emptyText={copy.drilldownNoEvidence}
              />
            </div>
          </li>
        ))}
      </ol>

      <Pager
        copy={copy}
        locale={locale}
        page={safePage}
        pageSize={DRILLDOWN_PAGE_SIZE}
        total={group.issues.length}
        onPage={setPage}
      />
    </section>
  );
}

export function CrawlWorkspace({
  copy,
  locale,
  issues,
  visibleIssues,
  groups,
  facets,
  filters,
  view,
  sort,
  selectedRule,
  onFiltersChange,
  onResetFilters,
  onViewChange,
  onSortChange,
  onSelectRule,
  onOpenRuleIssues,
}: CrawlWorkspaceProps) {
  const [page, setPage] = useState(1);
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const filterSignature = `${filters.severity}|${filters.rule}|${filters.query}|${sort}|${view}|${issues.length}`;

  useEffect(() => {
    setPage(1);
    setExpandedIssue(null);
  }, [filterSignature]);

  const changed =
    filters.severity !== "all" ||
    filters.rule !== "all" ||
    filters.query !== "";
  const selectedGroup =
    view === "rules"
      ? groups.find((group) => group.ruleId === selectedRule) ?? null
      : null;

  if (issues.length === 0) {
    return (
      <div className="crawl-workspace" data-testid="crawl-workspace">
        <EmptyState title={copy.cleanTitle} hint={copy.cleanHint} />
      </div>
    );
  }

  const total = view === "rules" ? groups.length : visibleIssues.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageGroups = groups.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const pageIssues = visibleIssues.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const severityButton = (
    value: CrawlSeverity | "all",
    label: string,
    count: number,
  ) => (
    <button
      key={value}
      type="button"
      className={`crawl-chip${filters.severity === value ? " is-active" : ""}`}
      aria-pressed={filters.severity === value}
      data-testid={`crawl-severity-${value}`}
      onClick={() =>
        onFiltersChange({
          ...filters,
          severity: value,
        })
      }
    >
      <span>{label}</span>
      <span className="crawl-chip-count">{formatNumber(count, locale)}</span>
    </button>
  );

  return (
    <div className="crawl-workspace" data-testid="crawl-workspace">
      <div className="crawl-controls">
        <div
          className="crawl-chip-row"
          role="group"
          aria-label={copy.severity}
        >
          {severityButton("all", copy.chipAll, issues.length)}
          {facets.severities.map((item) =>
            severityButton(
              item.value,
              copy.severityLabel[item.value],
              item.count,
            ),
          )}
        </div>

        <div
          className="toolbar crawl-filters crawl-filter-row"
          role="group"
          aria-label={copy.filtersTitle}
        >
          <Field id="crawl-filter-rule" label={copy.rule}>
            <Select
              id="crawl-filter-rule"
              value={filters.rule}
              onChange={(event) =>
                onFiltersChange({ ...filters, rule: event.target.value })
              }
            >
              <option value="all">{copy.allRules}</option>
              {facets.rules.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.value} ({item.count})
                </option>
              ))}
            </Select>
          </Field>
          <Field id="crawl-filter-search" label={copy.search}>
            <Input
              id="crawl-filter-search"
              type="search"
              autoComplete="off"
              placeholder={copy.searchPlaceholder}
              value={filters.query}
              onChange={(event) =>
                onFiltersChange({ ...filters, query: event.target.value })
              }
            />
          </Field>
          {view === "rules" ? (
            <Field id="crawl-sort" label={copy.sortLabel}>
              <Select
                id="crawl-sort"
                value={sort}
                onChange={(event) =>
                  onSortChange(event.target.value as CrawlSort)
                }
              >
                <option value="priority">{copy.sortPriority}</option>
                <option value="affected">{copy.sortAffected}</option>
                <option value="rule">{copy.sortRule}</option>
              </Select>
            </Field>
          ) : null}
          <div className="crawl-filter-actions">
            <span className="muted small" role="status">
              {formatNumber(visibleIssues.length, locale)} /{" "}
              {formatNumber(issues.length, locale)}
            </span>
            <Button
              variant="ghost"
              className="btn-small"
              disabled={!changed}
              onClick={onResetFilters}
            >
              {copy.resetFilters}
            </Button>
          </div>
        </div>

        <div className="crawl-view-row">
          <div
            className="crawl-view-toggle"
            role="group"
            aria-label={copy.viewLabel}
          >
            <Button
              variant={view === "rules" ? "primary" : "secondary"}
              className="btn-small"
              aria-pressed={view === "rules"}
              data-testid="crawl-view-rules"
              onClick={() => onViewChange("rules")}
            >
              {copy.viewByRule}
            </Button>
            <Button
              variant={view === "issues" ? "primary" : "secondary"}
              className="btn-small"
              aria-pressed={view === "issues"}
              data-testid="crawl-view-issues"
              onClick={() => onViewChange("issues")}
            >
              {copy.viewAllIssues}
            </Button>
          </div>
          <span className="muted small">
            {view === "rules" ? copy.ruleViewHint : copy.filtersTitle}
          </span>
        </div>
      </div>

      {visibleIssues.length === 0 ? (
        <EmptyState
          title={copy.filteredEmptyTitle}
          hint={copy.filteredEmptyHint}
          action={
            <Button variant="secondary" onClick={onResetFilters}>
              {copy.resetFilters}
            </Button>
          }
        />
      ) : view === "rules" ? (
        <>
          <Table caption={copy.groupCaption} className="crawl-table crawl-rule-table">
            <thead>
              <tr>
                <th scope="col">{copy.tableSeverity}</th>
                <th scope="col">{copy.groupRule}</th>
                <th scope="col">{copy.groupIssues}</th>
                <th scope="col">{copy.groupUrls}</th>
                <th scope="col">{copy.groupSample}</th>
                <th scope="col">{copy.groupAction}</th>
              </tr>
            </thead>
            <tbody>
              {pageGroups.map((group) => {
                const selected = selectedGroup?.ruleId === group.ruleId;
                const sampleText = issueDetailText(group.sampleDetail, 2000);
                return (
                  <tr
                    key={group.ruleId}
                    className={selected ? "crawl-row-selected" : undefined}
                    data-testid="crawl-rule-row"
                  >
                    <td data-label={copy.tableSeverity}>
                      <div className="crawl-severity-cell">
                        <Badge tone={crawlSeverityTone(group.severity)}>
                          {copy.severityLabel[group.severity]}
                        </Badge>
                        {group.severities.length > 1 ? (
                          <span className="muted small">
                            {fillCrawlCopy(copy.mixedSeverities, {
                              count: group.severities.length,
                            })}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td data-label={copy.groupRule}>
                      <code>{group.ruleId}</code>
                    </td>
                    <td data-label={copy.groupIssues}>
                      {formatNumber(group.issueCount, locale)}
                    </td>
                    <td data-label={copy.groupUrls}>
                      {formatNumber(group.urlCount, locale)}
                    </td>
                    <td data-label={copy.groupSample}>
                      <span className="crawl-detail" title={sampleText}>
                        {issueDetailText(group.sampleDetail)}
                      </span>
                    </td>
                    <td data-label={copy.groupAction}>
                      <Button
                        variant="secondary"
                        className="btn-small"
                        aria-expanded={selected}
                        aria-controls={selected ? "crawl-rule-detail" : undefined}
                        onClick={() =>
                          onSelectRule(selected ? null : group.ruleId)
                        }
                      >
                        {selected ? copy.hide : copy.inspect}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          {selectedGroup ? (
            <div id="crawl-rule-detail">
              <RuleDrilldown
                key={selectedGroup.ruleId}
                copy={copy}
                locale={locale}
                group={selectedGroup}
                onClose={() => onSelectRule(null)}
                onOpenRuleIssues={onOpenRuleIssues}
              />
            </div>
          ) : null}
          <Pager
            copy={copy}
            locale={locale}
            page={safePage}
            pageSize={PAGE_SIZE}
            total={groups.length}
            onPage={setPage}
          />
        </>
      ) : (
        <>
          <Table caption={copy.issuesCaption} className="crawl-table crawl-issue-table">
            <thead>
              <tr>
                <th scope="col">{copy.tableSeverity}</th>
                <th scope="col">{copy.tableRule}</th>
                <th scope="col">{copy.tableUrl}</th>
                <th scope="col">{copy.tableDetail}</th>
                <th scope="col">{copy.groupAction}</th>
              </tr>
            </thead>
            <tbody>
              {pageIssues.map((issue, index) => {
                const rowKey = `${filterSignature}|${issue.rule_id}|${issue.url}|${(safePage - 1) * PAGE_SIZE + index}`;
                const expanded = expandedIssue === rowKey;
                const fullDetail = issueDetailText(issue.detail, 2000);
                return (
                  <Fragment key={rowKey}>
                    <tr
                      className={expanded ? "crawl-row-selected" : undefined}
                      data-testid="crawl-issue-row"
                    >
                      <td data-label={copy.tableSeverity}>
                        <Badge tone={crawlSeverityTone(issue.severity)}>
                          {copy.severityLabel[issue.severity]}
                        </Badge>
                      </td>
                      <td data-label={copy.tableRule}>
                        <code>{issue.rule_id}</code>
                      </td>
                      <td data-label={copy.tableUrl}>
                        <span className="crawl-url">{issue.url}</span>
                      </td>
                      <td data-label={copy.tableDetail}>
                        <span className="crawl-detail" title={fullDetail}>
                          {issueDetailText(issue.detail)}
                        </span>
                      </td>
                      <td data-label={copy.groupAction}>
                        <Button
                          variant="secondary"
                          className="btn-small"
                          aria-expanded={expanded}
                          onClick={() =>
                            setExpandedIssue(expanded ? null : rowKey)
                          }
                        >
                          {expanded ? copy.hideDetails : copy.issueDetails}
                        </Button>
                      </td>
                    </tr>
                    {expanded ? (
                      <tr className="crawl-detail-row">
                        <td colSpan={5}>
                          <div
                            className="crawl-issue-evidence"
                            data-testid="crawl-issue-evidence"
                          >
                            <h4>{copy.drilldownEvidence}</h4>
                            <EvidenceList
                              detail={issue.detail}
                              emptyText={copy.drilldownNoEvidence}
                            />
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </Table>
          <Pager
            copy={copy}
            locale={locale}
            page={safePage}
            pageSize={PAGE_SIZE}
            total={visibleIssues.length}
            onPage={setPage}
          />
        </>
      )}
    </div>
  );
}
