"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Locale, Text } from "@/rules/types";
import { dictionaries, localeCookie } from "./config";
import { formatters } from "./format";

function rememberLocale(locale: Locale) {
  document.cookie = `${localeCookie}=${locale}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = locale;
}

function createI18n(locale: Locale, setLocale: (next: Locale) => void) {
  return {
    locale,
    setLocale,
    /** The texts of the interface. */
    t: dictionaries[locale],
    /** Picks the right language from a text that comes from the database. */
    pick: (text: Text) => text[locale],
    format: formatters(locale),
  };
}

const I18nContext = createContext<ReturnType<typeof createI18n> | null>(null);

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState(initialLocale);
  const router = useRouter();
  const value = useMemo(
    () =>
      createI18n(locale, (next) => {
        rememberLocale(next);
        setLocaleState(next);
        router.refresh(); // so the server also redraws the page titles
      }),
    [locale, router],
  );
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
