"use client";
import { defaultLocale, dictionaries, localeCookie } from "@/i18n/config";
import "./globals.css";

/** The last safety net: shown when the layout itself fails, for example if the database does not answer. */
export default function GlobalError({ reset }: { reset: () => void }) {
  const isSpanish = typeof document !== "undefined" && document.cookie.includes(`${localeCookie}=es`);
  const locale = isSpanish ? "es" : defaultLocale;
  const { problems } = dictionaries[locale];
  return (
    <html lang={locale}>
      <body>
        <main className="screen empty">
          <h1 className="title-m">{problems.errorTitle}</h1>
          <p>{problems.errorText}</p>
          <button type="button" className="button button-primary" onClick={reset}>{problems.retry}</button>
        </main>
      </body>
    </html>
  );
}
