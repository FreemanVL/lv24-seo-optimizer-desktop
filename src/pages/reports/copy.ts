import type { Locale } from "@/shared/i18n";

/** Page-local workflow copy for the reports workspace; all three locales. */
export interface ReportsPageCopy {
  tocLabel: string;
  navOverview: string;
  navActions: string;
  navCompare: string;
  navDigest: string;
  navCwv: string;
  navSections: string;
  navExport: string;
  sourcesTitle: string;
  sourcesListed: string;
  sourcesFailed: string;
  sourcesMissing: string;
  sourcesIncomplete: string;
  sourcesNone: string;
  actionsTitle: string;
  actionsHint: string;
  actionsEmpty: string;
  actionsNote: string;
  actionsType: string;
  actionsSignal: string;
  actionsNext: string;
  actionsEvidence: string;
  actionsDigest: string;
  actionsCwv: string;
  actionsSource: string;
  actionsNoNext: string;
  actionsEvidenceSeverity: string;
  actionsOpenDigest: string;
  actionsOpenCwv: string;
  actionsSourceFailed: string;
  actionsSourceMissing: string;
  actionsSourceIncomplete: string;
  digestSearch: string;
  digestSearchPlaceholder: string;
  digestConfidence: string;
  digestCause: string;
  digestAllConfidences: string;
  digestAllCauses: string;
  digestActionableOnly: string;
  digestSort: string;
  digestSortEngine: string;
  digestSortConfidence: string;
  digestReset: string;
  digestFilteredEmpty: string;
  digestFilteredEmptyHint: string;
  digestFiltered: string;
  digestCauseColumn: string;
  digestConfidenceColumn: string;
  cwvSearch: string;
  cwvSearchPlaceholder: string;
  cwvDeviceFilter: string;
  cwvAllDevices: string;
  cwvRegressionFilter: string;
  cwvAllRegressions: string;
  cwvRegressedOnly: string;
  cwvNoRegressionOnly: string;
  cwvUnclassifiedOnly: string;
  cwvReset: string;
  cwvFilteredEmpty: string;
  cwvFilteredEmptyHint: string;
  cwvFiltered: string;
  sectionsTitle: string;
  sectionsHint: string;
  sectionsSearch: string;
  sectionsSearchPlaceholder: string;
  sectionsFilter: string;
  sectionsAll: string;
  sectionsReset: string;
  sectionsFilteredEmpty: string;
  sectionsFilteredEmptyHint: string;
  sectionRows: string;
  sectionPageRange: string;
  sectionPrev: string;
  sectionNext: string;
  sectionDetails: string;
  sectionHideDetails: string;
  sectionRowDetails: string;
}

const en: ReportsPageCopy = {
  tocLabel: "Report workflow",
  navOverview: "Overview",
  navActions: "Actions",
  navCompare: "Compare",
  navDigest: "Digest",
  navCwv: "Core Web Vitals",
  navSections: "Sections",
  navExport: "Export",
  sourcesTitle: "Source status",
  sourcesListed: "Listed sources",
  sourcesFailed: "Failed",
  sourcesMissing: "Missing",
  sourcesIncomplete: "Incomplete",
  sourcesNone: "The report metadata lists no source gaps.",
  actionsTitle: "Action queue",
  actionsHint:
    "Only engine-provided next actions, Core Web Vitals regressions and explicit source gaps are collected here.",
  actionsEmpty:
    "This report has no next_action, CWV regression or source-gap fields to act on.",
  actionsNote:
    "Derived from report fields only; the desktop does not rank or invent fixes.",
  actionsType: "Type",
  actionsSignal: "Signal",
  actionsNext: "Next action / state",
  actionsEvidence: "Evidence",
  actionsDigest: "Digest next action",
  actionsCwv: "CWV regression",
  actionsSource: "Source gap",
  actionsNoNext: "No next action reported",
  actionsEvidenceSeverity: "Evidence severity",
  actionsOpenDigest: "Open digest",
  actionsOpenCwv: "Open CWV",
  actionsSourceFailed: "Source failed",
  actionsSourceMissing: "Source missing",
  actionsSourceIncomplete: "Source incomplete",
  digestSearch: "Search",
  digestSearchPlaceholder: "Metric, cause, evidence or action",
  digestConfidence: "Confidence",
  digestCause: "Cause",
  digestAllConfidences: "All confidence levels",
  digestAllCauses: "All causes",
  digestActionableOnly: "With next action only",
  digestSort: "Sort",
  digestSortEngine: "Engine order",
  digestSortConfidence: "Confidence: high first",
  digestReset: "Reset filters",
  digestFilteredEmpty: "No digest changes match these filters",
  digestFilteredEmptyHint: "Change the confidence, cause, action or search filter.",
  digestFiltered: "Showing {shown} of {total} changes",
  digestCauseColumn: "Cause",
  digestConfidenceColumn: "Confidence",
  cwvSearch: "Search",
  cwvSearchPlaceholder: "Template, device or metric",
  cwvDeviceFilter: "Device",
  cwvAllDevices: "All devices",
  cwvRegressionFilter: "Regression",
  cwvAllRegressions: "All regression states",
  cwvRegressedOnly: "Regressed only",
  cwvNoRegressionOnly: "No regression only",
  cwvUnclassifiedOnly: "Unclassified only",
  cwvReset: "Reset filters",
  cwvFilteredEmpty: "No Core Web Vitals rows match these filters",
  cwvFilteredEmptyHint: "Change the device, regression or search filter.",
  cwvFiltered: "Showing {shown} of {total} metric rows",
  sectionsTitle: "Report sections",
  sectionsHint:
    "Compact engine tables with search, section filter and raw row drilldown.",
  sectionsSearch: "Search",
  sectionsSearchPlaceholder: "Query, page, metric, rule or source",
  sectionsFilter: "Section",
  sectionsAll: "All sections",
  sectionsReset: "Reset filters",
  sectionsFilteredEmpty: "No section rows match these filters",
  sectionsFilteredEmptyHint: "Clear the search or choose another section.",
  sectionRows: "Showing {shown} of {total} rows",
  sectionPageRange: "{from}–{to} of {total}",
  sectionPrev: "Previous",
  sectionNext: "Next",
  sectionDetails: "Details",
  sectionHideDetails: "Hide details",
  sectionRowDetails: "Raw engine row",
};

const ru: ReportsPageCopy = {
  tocLabel: "Сценарий отчёта",
  navOverview: "Обзор",
  navActions: "Действия",
  navCompare: "Сравнение",
  navDigest: "Дайджест",
  navCwv: "Core Web Vitals",
  navSections: "Разделы",
  navExport: "Экспорт",
  sourcesTitle: "Статус источников",
  sourcesListed: "Указанные источники",
  sourcesFailed: "Ошибки",
  sourcesMissing: "Отсутствуют",
  sourcesIncomplete: "Неполные",
  sourcesNone: "Метаданные отчёта не перечисляют пробелы источников.",
  actionsTitle: "Очередь действий",
  actionsHint:
    "Здесь собраны только next_action движка, регрессии Core Web Vitals и явно указанные пробелы источников.",
  actionsEmpty:
    "В отчёте нет полей next_action, регрессий CWV или пробелов источников для действий.",
  actionsNote:
    "Построено только по полям отчёта; интерфейс не ранжирует и не придумывает исправления.",
  actionsType: "Тип",
  actionsSignal: "Сигнал",
  actionsNext: "Действие или состояние",
  actionsEvidence: "Доказательства",
  actionsDigest: "Действие из дайджеста",
  actionsCwv: "Регрессия CWV",
  actionsSource: "Пробел источника",
  actionsNoNext: "Следующее действие не указано",
  actionsEvidenceSeverity: "Важность доказательства",
  actionsOpenDigest: "Открыть дайджест",
  actionsOpenCwv: "Открыть CWV",
  actionsSourceFailed: "Источник с ошибкой",
  actionsSourceMissing: "Источник отсутствует",
  actionsSourceIncomplete: "Источник неполный",
  digestSearch: "Поиск",
  digestSearchPlaceholder: "Метрика, причина, доказательство или действие",
  digestConfidence: "Уверенность",
  digestCause: "Причина",
  digestAllConfidences: "Любая уверенность",
  digestAllCauses: "Все причины",
  digestActionableOnly: "Только с действием",
  digestSort: "Сортировка",
  digestSortEngine: "Порядок движка",
  digestSortConfidence: "Уверенность: высокая сначала",
  digestReset: "Сбросить фильтры",
  digestFilteredEmpty: "Нет изменений дайджеста по этим фильтрам",
  digestFilteredEmptyHint: "Измените уверенность, причину, действие или поиск.",
  digestFiltered: "Показано {shown} из {total} изменений",
  digestCauseColumn: "Причина",
  digestConfidenceColumn: "Уверенность",
  cwvSearch: "Поиск",
  cwvSearchPlaceholder: "Шаблон, устройство или метрика",
  cwvDeviceFilter: "Устройство",
  cwvAllDevices: "Все устройства",
  cwvRegressionFilter: "Регрессия",
  cwvAllRegressions: "Любое состояние",
  cwvRegressedOnly: "Только регрессии",
  cwvNoRegressionOnly: "Только без регрессии",
  cwvUnclassifiedOnly: "Только неклассифицированные",
  cwvReset: "Сбросить фильтры",
  cwvFilteredEmpty: "Нет строк Core Web Vitals по этим фильтрам",
  cwvFilteredEmptyHint: "Измените устройство, регрессию или поиск.",
  cwvFiltered: "Показано {shown} из {total} строк метрик",
  sectionsTitle: "Разделы отчёта",
  sectionsHint:
    "Компактные таблицы движка с поиском, фильтром разделов и разбором исходной строки.",
  sectionsSearch: "Поиск",
  sectionsSearchPlaceholder: "Запрос, страница, метрика, правило или источник",
  sectionsFilter: "Раздел",
  sectionsAll: "Все разделы",
  sectionsReset: "Сбросить фильтры",
  sectionsFilteredEmpty: "Нет строк разделов по этим фильтрам",
  sectionsFilteredEmptyHint: "Очистите поиск или выберите другой раздел.",
  sectionRows: "Показано {shown} из {total} строк",
  sectionPageRange: "{from}–{to} из {total}",
  sectionPrev: "Назад",
  sectionNext: "Вперёд",
  sectionDetails: "Детали",
  sectionHideDetails: "Скрыть детали",
  sectionRowDetails: "Исходная строка движка",
};

const zh: ReportsPageCopy = {
  tocLabel: "报告流程",
  navOverview: "概览",
  navActions: "行动项",
  navCompare: "对比",
  navDigest: "摘要",
  navCwv: "Core Web Vitals",
  navSections: "分区",
  navExport: "导出",
  sourcesTitle: "来源状态",
  sourcesListed: "已列来源",
  sourcesFailed: "失败",
  sourcesMissing: "缺失",
  sourcesIncomplete: "不完整",
  sourcesNone: "报告元数据未列出数据源缺口。",
  actionsTitle: "行动队列",
  actionsHint: "仅收集引擎提供的 next_action、Core Web Vitals 退化以及明确列出的数据源缺口。",
  actionsEmpty: "本报告没有可执行的 next_action、CWV 退化或数据源缺口字段。",
  actionsNote: "仅由报告字段推导；桌面端不会额外排序或编造修复方案。",
  actionsType: "类型",
  actionsSignal: "信号",
  actionsNext: "下一步操作或状态",
  actionsEvidence: "证据",
  actionsDigest: "摘要下一步",
  actionsCwv: "CWV 退化",
  actionsSource: "来源缺口",
  actionsNoNext: "未提供下一步操作",
  actionsEvidenceSeverity: "证据严重程度",
  actionsOpenDigest: "打开摘要",
  actionsOpenCwv: "打开 CWV",
  actionsSourceFailed: "来源失败",
  actionsSourceMissing: "来源缺失",
  actionsSourceIncomplete: "来源不完整",
  digestSearch: "搜索",
  digestSearchPlaceholder: "指标、原因、证据或操作",
  digestConfidence: "置信度",
  digestCause: "原因",
  digestAllConfidences: "全部置信度",
  digestAllCauses: "全部原因",
  digestActionableOnly: "仅有下一步操作",
  digestSort: "排序",
  digestSortEngine: "引擎顺序",
  digestSortConfidence: "置信度：高优先",
  digestReset: "重置筛选",
  digestFilteredEmpty: "没有符合筛选的摘要变化",
  digestFilteredEmptyHint: "调整置信度、原因、行动或搜索条件。",
  digestFiltered: "显示 {shown} / {total} 条变化",
  digestCauseColumn: "原因",
  digestConfidenceColumn: "置信度",
  cwvSearch: "搜索",
  cwvSearchPlaceholder: "模板、设备或指标",
  cwvDeviceFilter: "设备",
  cwvAllDevices: "全部设备",
  cwvRegressionFilter: "退化",
  cwvAllRegressions: "全部退化状态",
  cwvRegressedOnly: "仅退化",
  cwvNoRegressionOnly: "仅未退化",
  cwvUnclassifiedOnly: "仅未分类",
  cwvReset: "重置筛选",
  cwvFilteredEmpty: "没有符合筛选的 Core Web Vitals 行",
  cwvFilteredEmptyHint: "调整设备、退化或搜索条件。",
  cwvFiltered: "显示 {shown} / {total} 条指标行",
  sectionsTitle: "报告分区",
  sectionsHint: "紧凑的引擎表格，支持搜索、分区筛选和原始行下钻。",
  sectionsSearch: "搜索",
  sectionsSearchPlaceholder: "查询、页面、指标、规则或来源",
  sectionsFilter: "分区",
  sectionsAll: "全部分区",
  sectionsReset: "重置筛选",
  sectionsFilteredEmpty: "没有符合筛选的分区行",
  sectionsFilteredEmptyHint: "清除搜索或选择其他分区。",
  sectionRows: "显示 {shown} / {total} 行",
  sectionPageRange: "{from}–{to} / {total}",
  sectionPrev: "上一页",
  sectionNext: "下一页",
  sectionDetails: "详情",
  sectionHideDetails: "收起详情",
  sectionRowDetails: "原始引擎行",
};

const DICTIONARIES: Record<Locale, ReportsPageCopy> = { en, ru, zh };

export function reportsPageCopy(locale: Locale): ReportsPageCopy {
  return DICTIONARIES[locale] ?? en;
}

export function fillReportsCopy(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}
