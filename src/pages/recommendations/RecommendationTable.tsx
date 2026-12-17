import { Fragment } from "react";
import { observer } from "mobx-react-lite";
import type { Recommendation } from "@/entities/recommendation/model/types";
import { useRecommendationCopy } from "@/entities/recommendation/model/useRecommendationCopy";
import type { AgentTaskStore } from "@/features/agent-task/model/AgentTaskStore";
import { useI18n } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Table } from "@/shared/ui/Table";
import {
  fillRecommendationsCopy,
  type RecommendationsPageCopy,
} from "./copy";

function severityTone(
  severity: Recommendation["severity"],
): "danger" | "warning" | "info" | "neutral" {
  if (severity === "critical") return "danger";
  if (severity === "high") return "warning";
  if (severity === "medium") return "info";
  return "neutral";
}

export const RecommendationTable = observer(function RecommendationTable({
  pageItems,
  pageCopy,
  queue,
  selectedId,
  onSelect,
  onCopy,
  onAdd,
  onExport,
}: {
  pageItems: readonly Recommendation[];
  pageCopy: RecommendationsPageCopy;
  queue: AgentTaskStore;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onCopy: (id: string) => void;
  onAdd: (id: string) => void;
  onExport: (id: string) => void;
}) {
  const { locale } = useI18n();
  const copy = useRecommendationCopy();
  const evidenceLabel = (key: string): string =>
    (copy.evidenceLabel as Record<string, string>)[key] ?? key;

  return (
    <Table caption={pageCopy.tableCaption} className="rec-table">
      <thead>
        <tr>
          <th scope="col">{copy.filters.severity}</th>
          <th scope="col">{pageCopy.tableTask}</th>
          <th scope="col">{pageCopy.tableTarget}</th>
          <th scope="col">{pageCopy.tableImpact}</th>
          <th scope="col">{pageCopy.tableState}</th>
          <th scope="col">{pageCopy.tableDetails}</th>
        </tr>
      </thead>
      <tbody>
        {pageItems.map((recommendation) => {
          const open = selectedId === recommendation.id;
          const task = queue.tasks.find(
            (item) => item.id === recommendation.id,
          );
          const queued = Boolean(task);
          const title = copy.taskText(recommendation, "title");
          const action = copy.taskText(recommendation, "action");
          const verification = copy.taskText(
            recommendation,
            "verification",
          );
          const source = copy.sourceLabel(
            recommendation.source,
            recommendation.provider,
          );
          const category = copy.category[recommendation.category];
          const impact =
            recommendation.expected_clicks !== undefined
              ? formatNumber(recommendation.expected_clicks, locale, 1)
              : null;

          return (
            <Fragment key={recommendation.id}>
              <tr
                className={open ? "rec-row-selected" : undefined}
                data-testid="recommendation-row"
              >
                <td data-label={copy.filters.severity}>
                  <Badge tone={severityTone(recommendation.severity)}>
                    {copy.severity[recommendation.severity]}
                  </Badge>
                </td>
                <td data-label={pageCopy.tableTask}>
                  <div className="rec-task-cell">
                    <strong>{title}</strong>
                    <span className="muted small">
                      {source} · {category}
                    </span>
                  </div>
                </td>
                <td data-label={pageCopy.tableTarget}>
                  {recommendation.query || recommendation.page ? (
                    <div className="rec-target-cell">
                      {recommendation.query ? (
                        <code>{recommendation.query}</code>
                      ) : null}
                      {recommendation.page ? (
                        <span className="rec-page-url">{recommendation.page}</span>
                      ) : null}
                    </div>
                  ) : (
                    <span className="muted small">—</span>
                  )}
                </td>
                <td data-label={pageCopy.tableImpact}>
                  {impact !== null ? (
                    <span
                      className="rec-impact"
                      title={copy.expectedClicks.replace("{value}", impact)}
                    >
                      {impact}
                    </span>
                  ) : (
                    <span className="muted small">—</span>
                  )}
                </td>
                <td data-label={pageCopy.tableState}>
                  {task ? (
                    <Badge
                      tone={
                        task.status === "exported"
                          ? "success"
                          : task.status === "copied"
                            ? "info"
                            : "neutral"
                      }
                    >
                      {task.status === "draft"
                        ? copy.inQueue
                        : copy.status[task.status]}
                    </Badge>
                  ) : (
                    <span className="muted small">{pageCopy.notQueued}</span>
                  )}
                </td>
                <td data-label={pageCopy.tableDetails}>
                  <Button
                    variant="secondary"
                    className="btn-small"
                    aria-expanded={open}
                    aria-controls={open ? "recommendation-detail" : undefined}
                    onClick={() =>
                      onSelect(open ? null : recommendation.id)
                    }
                  >
                    {open ? pageCopy.detailsClose : pageCopy.detailsOpen}
                  </Button>
                </td>
              </tr>
              {open ? (
                <tr className="rec-detail-row">
                  <td colSpan={6}>
                    <div
                      id="recommendation-detail"
                      className="rec-detail"
                      data-testid="recommendation-detail"
                    >
                      <div className="rec-detail-header">
                        <div>
                          <p className="eyebrow">{pageCopy.detailTitle}</p>
                          <h4>{title}</h4>
                          <p className="muted small">
                            {pageCopy.detailHint}
                          </p>
                        </div>
                        <div className="row-actions">
                          <Button
                            variant="secondary"
                            className="btn-small"
                            onClick={() => onCopy(recommendation.id)}
                          >
                            {copy.copyPrompt}
                          </Button>
                          <Button
                            variant="secondary"
                            className="btn-small"
                            disabled={queued}
                            onClick={() => onAdd(recommendation.id)}
                          >
                            {queued ? copy.inQueue : copy.addToQueue}
                          </Button>
                          <Button
                            variant="secondary"
                            className="btn-small"
                            onClick={() => onExport(recommendation.id)}
                          >
                            {copy.exportMd}
                          </Button>
                        </div>
                      </div>

                      <div className="rec-detail-grid">
                        <section>
                          <h4>{copy.action}</h4>
                          <p>{action}</p>
                        </section>
                        <section>
                          <h4>{copy.verification}</h4>
                          <p className="muted small">{verification}</p>
                        </section>
                        <section className="rec-detail-evidence">
                          <h4>{copy.evidence}</h4>
                          {recommendation.evidence.length === 0 ? (
                            <p className="muted small">{copy.noEvidence}</p>
                          ) : (
                            <dl className="details">
                              {recommendation.evidence.map((item, index) => (
                                <Fragment key={`${item.key}-${index}`}>
                                  <dt>{evidenceLabel(item.key)}</dt>
                                  <dd>{item.value}</dd>
                                </Fragment>
                              ))}
                            </dl>
                          )}
                        </section>
                        {recommendation.rule_ids?.length || recommendation.status ? (
                          <section className="rec-detail-evidence">
                            <h4>{pageCopy.tableTarget}</h4>
                            <dl className="details">
                              {recommendation.query ? (
                                <>
                                  <dt>{copy.query}</dt>
                                  <dd>
                                    <code>{recommendation.query}</code>
                                  </dd>
                                </>
                              ) : null}
                              {recommendation.page ? (
                                <>
                                  <dt>{copy.page}</dt>
                                  <dd>
                                    <code>{recommendation.page}</code>
                                  </dd>
                                </>
                              ) : null}
                              {recommendation.rule_ids?.length ? (
                                <>
                                  <dt>{copy.evidenceLabel.rule_ids}</dt>
                                  <dd>{recommendation.rule_ids.join(", ")}</dd>
                                </>
                              ) : null}
                              {recommendation.status ? (
                                <>
                                  <dt>{copy.evidenceLabel.status}</dt>
                                  <dd>{recommendation.status}</dd>
                                </>
                              ) : null}
                            </dl>
                          </section>
                        ) : null}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : null}
            </Fragment>
          );
        })}
      </tbody>
    </Table>
  );
});

export function RecommendationPager({
  pageCopy,
  locale,
  page,
  pageSize,
  total,
  onPage,
}: {
  pageCopy: RecommendationsPageCopy;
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
    <div className="rec-pager" data-testid="recommendations-pager">
      <span className="muted small" role="status">
        {fillRecommendationsCopy(pageCopy.pageRange, {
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
          {pageCopy.prevPage}
        </Button>
        <Button
          variant="secondary"
          className="btn-small"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          {pageCopy.nextPage}
        </Button>
      </div>
    </div>
  );
}
