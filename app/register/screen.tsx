"use client";
import Link from "next/link";
import type { FormEvent } from "react";
import { useGameTexts } from "@/components/game";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { GoogleButton, ProblemMessage, useSignIn } from "@/components/sign-in";
import { signUp } from "@/data/auth-client";
import { useI18n } from "@/i18n/provider";

export function RegisterScreen({ hasGoogle }: { hasGoogle: boolean }) {
  const { t } = useI18n();
  const { user, account } = useShop();
  const { name } = useGameTexts();
  const { isBusy, problem, run } = useSignIn();
  const { reason } = account.signUp;
  const wanted = user ? null : account.signUp.wantedSlug;

  function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // we send the form ourselves, without reloading the page
    const form = new FormData(event.currentTarget);
    run(() => signUp(String(form.get("name")).trim(), String(form.get("email")), String(form.get("password"))), "/welcome/plan");
  }

  return (
    <main className="screen narrow">
      <BackLink href={wanted ? `/games/${wanted}` : user ? "/profile" : "/"}>{t.back}</BackLink>
      <div>
        <h1 className="title-m">{t.register.title}</h1>
        <p className="soft">{wanted ? (reason === "rent" ? t.register.toRent : t.register.toNotify)(name(wanted)) : t.register.quick}</p>
      </div>
      {hasGoogle && (
        <>
          <div className="group"><GoogleButton goTo="/home" /></div>
          <p className="divider note">{t.register.orEmail}</p>
        </>
      )}
      <form className="group" method="post" onSubmit={createAccount}>
        <label className="labeled"><span>{t.register.name}</span><input className="field" name="name" type="text" required pattern=".*\S.*" maxLength={80} autoComplete="name" placeholder={t.register.namePlaceholder} /></label>
        <label className="labeled"><span>{t.login.email}</span><input className="field" name="email" type="email" required autoComplete="email" placeholder={t.login.emailPlaceholder} /></label>
        <label className="labeled"><span>{t.login.password}</span><input className="field" name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" placeholder={t.register.passwordHint} /></label>
        <p className="note">{t.register.demoNote}</p>
        <Link className="link note underlined start" href="/privacy">{t.privacy.title}</Link>
        <ProblemMessage problem={problem} />
        <button type="submit" className="button button-primary button-large" disabled={isBusy}>{t.landing.createAccount}</button>
      </form>
      <p className="note">{t.landing.hasAccount} <Link className="link underlined" href="/login">{t.landing.login}</Link></p>
    </main>
  );
}
