"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useGameTexts } from "@/components/game";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { updateAccount } from "@/data/demo-account";
import { visitor } from "@/data/sample/accounts";
import { useI18n } from "@/i18n/provider";

export function RegisterScreen() {
  const { t } = useI18n();
  const { account } = useShop();
  const { name } = useGameTexts();
  const router = useRouter();
  const { wantedSlug, reason } = account.signUp;

  function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateAccount((current) => ({
      ...visitor,
      isLoggedIn: true,
      name: String(form.get("name")).trim(),
      email: String(form.get("email")).trim(),
      signUp: { ...current.signUp, isPending: true },
    }));
    router.push("/welcome/plan");
  }

  return (
    <main className="screen narrow">
      <BackLink href={wantedSlug ? `/games/${wantedSlug}` : "/"}>{t.back}</BackLink>
      <div>
        <h1 className="title-m">{t.register.title}</h1>
        <p className="soft">{wantedSlug ? (reason === "rent" ? t.register.toRent : t.register.toNotify)(name(wantedSlug)) : t.register.quick}</p>
      </div>
      <form className="group" onSubmit={createAccount}>
        <label className="labeled"><span>{t.register.name}</span><input className="field" name="name" type="text" required pattern=".*\S.*" autoComplete="name" placeholder={t.register.namePlaceholder} /></label>
        <label className="labeled"><span>{t.login.email}</span><input className="field" name="email" type="email" required autoComplete="email" placeholder={t.login.emailPlaceholder} /></label>
        <label className="labeled"><span>{t.login.password}</span><input className="field" type="password" required minLength={8} autoComplete="new-password" placeholder={t.register.passwordHint} /></label>
        <p className="note">{t.register.demoNote}</p>
        <button type="submit" className="button button-primary button-large">{t.landing.createAccount}</button>
      </form>
      <p className="note">{t.landing.hasAccount} <Link className="link underlined" href="/login">{t.landing.login}</Link></p>
    </main>
  );
}
