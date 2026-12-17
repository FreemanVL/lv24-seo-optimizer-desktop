import {
  en,
  type MessageKey,
  type MessageParams,
  type Messages,
} from "./messages/en";

export const LOCALES = ["en", "ru", "zh"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_STORAGE_KEY = "lv24.locale";

const loadedMessages = new Map<Locale, Messages>([["en", en]]);

/** Used by tests to register the full dictionaries without bundling them eagerly. */
export function registerLocaleMessages(locale: Locale, messages: Messages): void {
  loadedMessages.set(locale, messages);
}

/**
 * Load a non-default UI dictionary on demand. English is bundled eagerly; RU
 * and ZH become separate chunks and are only fetched when the UI switches.
 */
export async function loadLocale(locale: Locale): Promise<boolean> {
  if (loadedMessages.has(locale)) {
    return true;
  }
  try {
    if (locale === "ru") {
      const module = await import("./messages/ru");
      loadedMessages.set("ru", module.ru);
    } else if (locale === "zh") {
      const module = await import("./messages/zh");
      loadedMessages.set("zh", module.zh);
    }
    return loadedMessages.has(locale);
  } catch {
    return false;
  }
}

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ru" || value === "zh";
}

/** Map a BCP-47 tag such as ru-RU or zh-Hans-CN to one of our locales. */
export function normalizeLocale(tag: string | null | undefined): Locale | null {
  if (!tag) {
    return null;
  }
  const base = tag.trim().toLowerCase().split(/[-_]/)[0];
  return isLocale(base) ? base : null;
}

export function translate(
  locale: Locale,
  key: MessageKey,
  params?: MessageParams,
): string {
  const template = loadedMessages.get(locale)?.[key] ?? en[key] ?? key;
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

type LocaleStorage = Pick<Storage, "getItem" | "setItem">;

function browserStorage(): LocaleStorage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function browserLanguage(): string | undefined {
  if (typeof navigator === "undefined") {
    return undefined;
  }
  return navigator.languages?.[0] ?? navigator.language;
}

export function detectLocale(
  storage: LocaleStorage | null = browserStorage(),
  language: string | undefined = browserLanguage(),
): Locale {
  try {
    const stored = normalizeLocale(storage?.getItem(LOCALE_STORAGE_KEY));
    if (stored) {
      return stored;
    }
  } catch {
    // A locked-down storage backend must not break the UI.
  }
  return normalizeLocale(language) ?? DEFAULT_LOCALE;
}

export function persistLocale(
  locale: Locale,
  storage: LocaleStorage | null = browserStorage(),
): void {
  try {
    storage?.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // The UI still switches for this session.
  }
}

export function applyDocumentLocale(locale: Locale): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }
}

export type { MessageKey, MessageParams };

export { I18nProvider, useI18n } from "./I18nProvider";
export type { I18nValue } from "./I18nProvider";
