"use client";
import { HoneycombSides } from "@/components/honeycomb-sides";
import { LanguageSwitch } from "@/components/language-switch";
import { BackLink } from "@/components/nav";
import { useI18n } from "@/i18n/provider";

export function PrivacyScreen() {
  const { t } = useI18n();
  return (
    <main className="screen medium">
      <HoneycombSides fixed />
      <div className="row-between"><BackLink href="/">MIPOL HIVE</BackLink><LanguageSwitch /></div>
      <div>
        <h1 className="title-m">{t.privacy.title}</h1>
        <p className="note">{t.privacy.updated}</p>
      </div>
      <p>{t.privacy.intro}</p>
      {t.privacy.sections.map((section) => (
        <section key={section.title} className="group">
          <h2 className="title-s">{section.title}</h2>
          {section.items.map((item) => <p key={item}>{item}</p>)}
        </section>
      ))}
      <section className="group">
        <h2 className="title-s">{t.privacy.contactTitle}</h2>
        <p><a className="link underlined" href="https://github.com/rolandocuadrado93/mipol-hive/issues" target="_blank" rel="noopener">{t.privacy.contact}</a></p>
      </section>
    </main>
  );
}
