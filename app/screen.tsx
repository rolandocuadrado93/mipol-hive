"use client";
import Link from "next/link";
import { HoneycombPattern } from "@/components/hexagon";
import { Logo } from "@/components/logo";
import { BackLink } from "@/components/nav";
import { useEnterAsGuest } from "@/components/use-guest";
import { useI18n } from "@/i18n/provider";

export function LoginScreen() {
  const { t } = useI18n();
  const enterAsGuest = useEnterAsGuest();
  return (
    <main className="screen narrow auth">
      <HoneycombPattern cell={64} map={["  s#", " a#o", "  a "]} style={{ position: "absolute", top: -40, right: -64 }} />
      <BackLink href="/">{t.back}</BackLink>
      <Logo large />
      <h1 className="title-m">{t.login.title}</h1>
      <p className="soft">{t.login.notYet}</p>
      <button type="button" className="button button-primary button-large start" onClick={enterAsGuest}>{t.landing.guest}</button>
      {/* This form is switched on when accounts are connected. Until then we do not ask for any password. */}
      <form>
        <fieldset className="group" disabled>
          <label className="labeled"><span>{t.login.email}</span><input className="field" type="email" placeholder={t.login.emailPlaceholder} /></label>
          <label className="labeled"><span>{t.login.password}</span><input className="field" type="password" placeholder={t.login.passwordPlaceholder} /></label>
          <div className="buttons">
            <button type="button" className="button button-secondary">{t.login.google}</button>
            <button type="submit" className="button button-secondary">{t.login.submit}</button>
          </div>
        </fieldset>
      </form>
      <p className="note">{t.login.firstTime} <Link className="link underlined" href="/register">{t.login.create}</Link></p>
    </main>
  );
}
