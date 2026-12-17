import type { Locale } from "@/shared/i18n";

/** Page-local workflow copy for the recommendations workspace (en/ru/zh). */
export interface RecommendationsPageCopy {
  focusTitle: string;
  focusHint: string;
  focusCriticalHigh: string;
  focusCriticalHighValue: string;
  focusCategories: string;
  focusSources: string;
  focusTopSeverity: string;
  workspaceTitle: string;
  workspaceHint: string;
  filtersCategory: string;
  allCategories: string;
  sortImpact: string;
  tableCaption: string;
  tableTask: string;
  tableTarget: string;
  tableImpact: string;
  tableState: string;
  tableDetails: string;
  detailsOpen: string;
  detailsClose: string;
  detailTitle: string;
  detailHint: string;
  notQueued: string;
  prevPage: string;
  nextPage: string;
  pageRange: string;
  bulkScope: string;
  matching: string;
  focusNoPriority: string;
  categoryLabel: string;
}

const en: RecommendationsPageCopy = {
  focusTitle: "Priority focus",
  focusHint:
    "Counts are derived from recommendations built from the current report and stats. No provider calls are made on this screen.",
  focusCriticalHigh: "Critical or high",
  focusCriticalHighValue: "{count} of {total}",
  focusCategories: "Categories present",
  focusSources: "Sources present",
  focusTopSeverity: "Highest severity present",
  focusNoPriority: "None",
  workspaceTitle: "Recommendation queue",
  workspaceHint:
    "Filter the built tasks, inspect the evidence, then copy, queue or export the brief you choose.",
  filtersCategory: "Category",
  allCategories: "All categories",
  sortImpact: "Impact: expected clicks first",
  tableCaption: "Recommendations built from the weekly report and stats",
  tableTask: "Task",
  tableTarget: "Target",
  tableImpact: "Impact",
  tableState: "Queue state",
  tableDetails: "Details",
  detailsOpen: "Inspect",
  detailsClose: "Hide details",
  detailTitle: "Recommendation details",
  detailHint: "Evidence, action and verification from the built task.",
  notQueued: "Not queued",
  prevPage: "Previous",
  nextPage: "Next",
  pageRange: "{from}–{to} of {total}",
  bulkScope:
    "Bulk actions apply to every matching recommendation, not only the current page.",
  matching: "{shown} matching / {total} total",
  categoryLabel: "Category",
};

const ru: RecommendationsPageCopy = {
  focusTitle: "Фокус приоритетов",
  focusHint:
    "Счётчики получены из рекомендаций, собранных по текущему отчёту и статистике. Провайдеры на этом экране не вызываются.",
  focusCriticalHigh: "Критичные и высокие",
  focusCriticalHighValue: "{count} из {total}",
  focusCategories: "Категорий",
  focusSources: "Источников",
  focusTopSeverity: "Максимальная важность",
  focusNoPriority: "Нет",
  workspaceTitle: "Очередь рекомендаций",
  workspaceHint:
    "Отфильтруйте задачи, изучите доказательства и скопируйте, поставьте в очередь или экспортируйте нужную.",
  filtersCategory: "Категория",
  allCategories: "Все категории",
  sortImpact: "Влияние: сначала ожидаемые клики",
  tableCaption: "Рекомендации по недельному отчёту и статистике",
  tableTask: "Задача",
  tableTarget: "Цель",
  tableImpact: "Влияние",
  tableState: "Очередь",
  tableDetails: "Детали",
  detailsOpen: "Разобрать",
  detailsClose: "Скрыть детали",
  detailTitle: "Детали рекомендации",
  detailHint: "Доказательства, действие и проверка из созданной задачи.",
  notQueued: "Не в очереди",
  prevPage: "Назад",
  nextPage: "Вперёд",
  pageRange: "{from}–{to} из {total}",
  bulkScope:
    "Массовые действия применяются ко всем подходящим рекомендациям, а не только к текущей странице.",
  matching: "{shown} подходящих / {total} всего",
  categoryLabel: "Категория",
};

const zh: RecommendationsPageCopy = {
  focusTitle: "优先级重点",
  focusHint: "计数来自根据当前报告和统计数据生成的建议；此页面不会调用数据源。",
  focusCriticalHigh: "严重或高",
  focusCriticalHighValue: "{count} / {total}",
  focusCategories: "涉及的类别",
  focusSources: "涉及的来源",
  focusTopSeverity: "最高严重程度",
  focusNoPriority: "无",
  workspaceTitle: "建议队列",
  workspaceHint: "筛选已生成的任务，查看证据，然后复制、加入队列或导出所需简报。",
  filtersCategory: "类别",
  allCategories: "全部类别",
  sortImpact: "影响：预期点击优先",
  tableCaption: "根据周报和统计数据生成的建议",
  tableTask: "任务",
  tableTarget: "目标",
  tableImpact: "影响",
  tableState: "队列状态",
  tableDetails: "详情",
  detailsOpen: "查看",
  detailsClose: "收起详情",
  detailTitle: "建议详情",
  detailHint: "已生成任务中的证据、操作和验证方式。",
  notQueued: "未加入队列",
  prevPage: "上一页",
  nextPage: "下一页",
  pageRange: "{from}–{to} / {total}",
  bulkScope: "批量操作作用于所有匹配的建议，而不只是当前页。",
  matching: "{shown} 条匹配 / 共 {total} 条",
  categoryLabel: "类别",
};

const DICTIONARIES: Record<Locale, RecommendationsPageCopy> = { en, ru, zh };

export function recommendationsPageCopy(locale: Locale): RecommendationsPageCopy {
  return DICTIONARIES[locale] ?? en;
}

export function fillRecommendationsCopy(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}
