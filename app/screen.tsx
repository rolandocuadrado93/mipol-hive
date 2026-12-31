"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Hexagon, HoneycombPattern } from "@/components/hexagon";
import { HoneyDrop } from "@/components/honey-drop";
import { HoneycombSides } from "@/components/honeycomb-sides";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { useEnterAsGuest } from "@/components/use-guest";
import { useI18n } from "@/i18n/provider";

export function LandingScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const enterAsGuest = useEnterAsGuest();
  return (
    <main className="landing">
      <section className="hero">
        <HoneycombSides />
        <div className="hero-comb"><HoneycombPattern cell={64} map={["  s#", " a#o", "  a "]} /></div>
        <HoneyDrop />
        <div className="hero-content">
          <LanguageSwitch />
          <Logo large />
          <p className="eyebrow">{t.tagline}</p>
          <h1 className="title-l">{t.landing.title}</h1>
          <p className="soft">{t.landing.intro}</p>
          <div className="hero-buttons">
            <Link className="button button-primary button-large" href="/catalog">{t.landing.browse}</Link>
            <button type="button" className="button button-secondary" onClick={enterAsGuest}>{t.landing.guest}</button>
          </div>
          <p className="note">{t.landing.hasAccount} <Link className="link underlined" href="/login">{t.landing.login}</Link></p>
        </div>
      </section>
      <section className="steps">
        <h2 className="title-m">{t.landing.howItWorks}</h2>
        <ol>
          {t.landing.steps.map((step, i) => (
            <li key={step.title}>
              <Hexagon size={56} tone="white"><span className="initials step-number" aria-hidden="true">{i + 1}</span></Hexagon>
              <div><h3 className="title-s">{step.title}</h3><p>{step.text}</p></div>
            </li>
          ))}
        </ol>
      </section>
      <section className="closing">
        <svg className="wave" viewBox="0 0 390 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0L390 0L390 22C340 14 300 34 240 40C180 46 150 24 96 26C56 28 30 40 0 34Z" />
        </svg>
        <h2 className="title-m">{t.landing.closing}</h2>
        <button type="button" className="button button-dark" onClick={() => router.push("/register")}>{t.landing.createAccount}</button>
        <p className="note">{t.portfolioNote}</p>
      </section>
    </main>
  );
}
