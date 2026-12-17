import type { Locale } from "@/shared/i18n";
import { crawlCopy, type CrawlCopy } from "@/features/crawl/model/copy";

/**
 * Page-local extension of the crawl copy. The base screen strings stay in
 * `features/crawl/model/copy.ts`; the workflow labels added by the crawl
 * workspace live here (all three locales) so the shared i18n dictionary is not
 * touched by this page.
 */
export interface CrawlPageCopyExtra {
  overviewTitle: string;
  overviewHint: string;
  issuePulseTitle: string;
  issuePulseHint: string;
  distributionPartial: string;
  distributionUnknown: string;
  distributionExact: string;
  distributionRows: string;
  sortLabel: string;
  sortPriority: string;
  sortAffected: string;
  sortRule: string;
  viewLabel: string;
  viewByRule: string;
  viewAllIssues: string;
  groupCaption: string;
  groupRule: string;
  groupIssues: string;
  groupUrls: string;
  groupSample: string;
  groupAction: string;
  inspect: string;
  hide: string;
  mixedSeverities: string;
  drilldownTitle: string;
  drilldownHint: string;
  drilldownClose: string;
  drilldownOpenIssues: string;
  drilldownEvidence: string;
  drilldownNoEvidence: string;
  issueDetails: string;
  hideDetails: string;
  prevPage: string;
  nextPage: string;
  pageRange: string;
  chipAll: string;
  ruleViewHint: string;
  nextStepTitle: string;
  openRecommendations: string;
  openReports: string;
}

export type CrawlPageCopy = CrawlCopy & CrawlPageCopyExtra;

const en: CrawlPageCopyExtra = {
  overviewTitle: "Crawl overview",
  overviewHint: "Run facts and issue severity from the payload returned by the engine.",
  issuePulseTitle: "Issue rows by severity",
  issuePulseHint: "Use the severity chips in Issues to focus the list.",
  distributionPartial:
    "Severity counts cover {rows} returned issue rows; the engine summary reports {total} issues. Missing rows are not assigned to any severity.",
  distributionUnknown:
    "No issue rows were returned, so severity distribution cannot be shown. Engine summary total: {total}.",
  distributionExact:
    "Counts cover all {rows} issue rows returned in this result.",
  distributionRows: "{count} rows",
  sortLabel: "Sort",
  sortPriority: "Priority: highest severity first",
  sortAffected: "Most affected URLs",
  sortRule: "Rule A–Z",
  viewLabel: "View",
  viewByRule: "By rule",
  viewAllIssues: "All URLs",
  groupCaption: "Crawl issues grouped by rule",
  groupRule: "Rule",
  groupIssues: "Issues",
  groupUrls: "URLs",
  groupSample: "Sample evidence",
  groupAction: "Actions",
  inspect: "Inspect",
  hide: "Hide",
  mixedSeverities: "{count} severities in this group",
  drilldownTitle: "Rule drilldown",
  drilldownHint:
    "Every URL and raw detail value returned for this rule in the current filter.",
  drilldownClose: "Close drilldown",
  drilldownOpenIssues: "Show these URLs in the list",
  drilldownEvidence: "Raw evidence",
  drilldownNoEvidence: "The engine returned no detail fields for this issue.",
  issueDetails: "Details",
  hideDetails: "Hide details",
  prevPage: "Previous",
  nextPage: "Next",
  pageRange: "{from}–{to} of {total}",
  chipAll: "All",
  ruleViewHint:
    "Counts use the rows returned in this result. Rule semantics and fixes are not inferred by the desktop.",
  nextStepTitle: "Next steps",
  openRecommendations: "Open recommendations",
  openReports: "Open reports",
};

const ru: CrawlPageCopyExtra = {
  overviewTitle: "Обзор краулинга",
  overviewHint: "Факты запуска и важность проблем по данным, которые вернул движок.",
  issuePulseTitle: "Строки проблем по важности",
  issuePulseHint: "Используйте фильтр важности в разделе «Проблемы», чтобы сузить список.",
  distributionPartial:
    "Счётчики важности охватывают {rows} полученных строк проблем; в итогах движка указано {total}. Недостающие строки не относятся к какой-либо важности.",
  distributionUnknown:
    "Строки проблем не получены, поэтому распределение по важности недоступно. Всего по итогам движка: {total}.",
  distributionExact:
    "Счётчики охватывают все {rows} строк проблем, полученных в этом результате.",
  distributionRows: "{count} строк",
  sortLabel: "Сортировка",
  sortPriority: "Приоритет: сначала высокая важность",
  sortAffected: "Больше затронутых URL",
  sortRule: "Правило А–Я",
  viewLabel: "Вид",
  viewByRule: "По правилам",
  viewAllIssues: "Все URL",
  groupCaption: "Проблемы краулинга по правилам",
  groupRule: "Правило",
  groupIssues: "Проблемы",
  groupUrls: "URL",
  groupSample: "Пример доказательств",
  groupAction: "Действия",
  inspect: "Разобрать",
  hide: "Скрыть",
  mixedSeverities: "Вариантов важности в группе: {count}",
  drilldownTitle: "Разбор правила",
  drilldownHint:
    "Все URL и исходные значения деталей, полученные для правила с текущим фильтром.",
  drilldownClose: "Закрыть разбор",
  drilldownOpenIssues: "Показать эти URL в списке",
  drilldownEvidence: "Исходные данные",
  drilldownNoEvidence: "Движок не вернул полей деталей для этой проблемы.",
  issueDetails: "Детали",
  hideDetails: "Скрыть детали",
  prevPage: "Назад",
  nextPage: "Вперёд",
  pageRange: "{from}–{to} из {total}",
  chipAll: "Все",
  ruleViewHint:
    "Счётчики используют полученные строки. Семантику правил и исправления интерфейс не придумывает.",
  nextStepTitle: "Дальше",
  openRecommendations: "Открыть рекомендации",
  openReports: "Открыть отчёты",
};

const zh: CrawlPageCopyExtra = {
  overviewTitle: "抓取概览",
  overviewHint: "本次运行事实与引擎返回数据中的问题严重程度。",
  issuePulseTitle: "按严重程度统计的问题行",
  issuePulseHint: "使用“问题”中的严重程度筛选来缩小列表。",
  distributionPartial:
    "严重程度计数仅覆盖返回的 {rows} 条问题行；引擎摘要报告 {total} 个问题。缺失行不会归入任何严重程度。",
  distributionUnknown:
    "未返回问题行，无法显示严重程度分布。引擎摘要总数：{total}。",
  distributionExact: "计数覆盖本次结果中返回的全部 {rows} 条问题行。",
  distributionRows: "{count} 行",
  sortLabel: "排序",
  sortPriority: "优先级：最高严重程度优先",
  sortAffected: "受影响 URL 最多",
  sortRule: "规则 A–Z",
  viewLabel: "视图",
  viewByRule: "按规则",
  viewAllIssues: "全部 URL",
  groupCaption: "按规则分组的抓取问题",
  groupRule: "规则",
  groupIssues: "问题数",
  groupUrls: "URL 数",
  groupSample: "示例证据",
  groupAction: "操作",
  inspect: "查看",
  hide: "收起",
  mixedSeverities: "该组包含 {count} 种严重程度",
  drilldownTitle: "规则下钻",
  drilldownHint: "当前筛选下该规则返回的全部 URL 与原始详情值。",
  drilldownClose: "关闭下钻",
  drilldownOpenIssues: "在列表中显示这些 URL",
  drilldownEvidence: "原始证据",
  drilldownNoEvidence: "引擎未返回此问题的详情字段。",
  issueDetails: "详情",
  hideDetails: "收起详情",
  prevPage: "上一页",
  nextPage: "下一页",
  pageRange: "{from}–{to} / {total}",
  chipAll: "全部",
  ruleViewHint: "计数基于返回的行；桌面端不会推断规则含义或修复方案。",
  nextStepTitle: "下一步",
  openRecommendations: "打开建议",
  openReports: "打开报告",
};

const EXTRAS: Record<Locale, CrawlPageCopyExtra> = { en, ru, zh };

export function crawlPageCopy(locale: Locale): CrawlPageCopy {
  return { ...crawlCopy(locale), ...(EXTRAS[locale] ?? en) };
}

export function fillCrawlCopy(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}
