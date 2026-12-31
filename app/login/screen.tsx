"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import { HoneycombPattern } from "@/components/hexagon";
import { Logo } from "@/components/logo";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { GoogleButton, GuestButton, ProblemMessage, useSignIn } from "@/components/sign-in";
import { signIn } from "@/data/auth-client";
import { useI18n } from "@/i18n/provider";

export function LoginScreen({ hasGoogle }: { hasGoogle: boolean }) {
  const { t } = useI18n();
  const { user, account } = useShop();
  const { isBusy, problem, run } = useSignIn();
  // Google sends people back here with ?error=... when something fails.
  const googleError = useSearchParams().get("error");
  const wanted = user ? null : account.signUp.wantedSlug;
  const goTo = wanted ? `/games/${wanted}` : "/home";

  function logIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // we send the form ourselves, without reloading the page
    const form = new FormData(event.currentTarget);
    run(() => signIn(String(form.get("email")), String(form.get("password"))), goTo);
  }

  return (
    <main className="screen narrow auth">
      <HoneycombPattern cell={64} map={["  s#", " a#o", "  a "]} style={{ position: "absolute", top: -40, right: -64 }} />
      <BackLink href="/">{t.back}</BackLink>
      <Logo large />
      <h1 className="title-m">{t.login.title}</h1>
      <ProblemMessage problem={googleError ? (googleError === "account_not_linked" ? "otherMethod" : "other") : null} />
      <form className="group" method="post" onSubmit={logIn}>
        <label className="labeled"><span>{t.login.email}</span><input className="field" name="email" type="email" required autoComplete="email" placeholder={t.login.emailPlaceholder} /></label>
        <label className="labeled"><span>{t.login.password}</span><input className="field" name="password" type="password" required autoComplete="current-password" placeholder={t.login.passwordPlaceholder} /></label>
        <ProblemMessage problem={problem} />
        <button type="submit" className="button button-primary button-large" disabled={isBusy}>{t.login.submit}</button>
      </form>
      <p className="divider note">{t.login.or}</p>
      <div className="group">
        {hasGoogle && <GoogleButton goTo={goTo} />}
        <GuestButton className="button button-secondary button-large" />
      </div>
      <p className="note">{t.login.firstTime} <Link className="link underlined" href="/register">{t.login.create}</Link></p>
    </main>
  );
}
