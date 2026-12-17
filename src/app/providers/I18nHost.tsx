import { useCallback, useRef, useState, type PropsWithChildren } from "react";
import {
  I18nProvider,
  detectLocale,
  loadLocale,
  persistLocale,
  type Locale,
} from "@/shared/i18n";

/**
 * UI locale is a desktop preference. It is persisted locally and falls back to
 * the system language; it never changes the report locale stored in seo.toml.
 * Non-default dictionaries are fetched on demand before the switch commits.
 */
export function I18nHost({ children }: PropsWithChildren) {
  const [locale, setLocaleState] = useState<Locale>(() => detectLocale());
  const pending = useRef(0);
  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) {
        return;
      }
      const request = ++pending.current;
      void loadLocale(next).then((loaded) => {
        if (!loaded || pending.current !== request) {
          return;
        }
        persistLocale(next);
        setLocaleState(next);
      });
    },
    [locale],
  );

  return (
    <I18nProvider locale={locale} onLocaleChange={setLocale}>
      {children}
    </I18nProvider>
  );
}
