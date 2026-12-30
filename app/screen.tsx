"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Hexagon, HoneycombPattern } from "@/components/hexagon";
import { HoneyDrop } from "@/components/honey-drop";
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
        <HoneycombPattern cell={64} map={["  s#", " a#o", "  a "]} style={{ position: "absolute", top: -40, right: -64 }} />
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
        <h2 className="title-m">{t.landing.closing}</h2>
        <button type="button" className="button button-primary" onClick={() => router.push("/register")}>{t.landing.createAccount}</button>
        <p className="note">{t.portfolioNote}</p>
      </section>
    </main>
  );
}
