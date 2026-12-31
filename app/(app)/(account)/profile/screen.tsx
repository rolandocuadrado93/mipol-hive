"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BellLink } from "@/components/alerts";
import { PlanLevel } from "@/components/game";
import { Hexagon } from "@/components/hexagon";
import { Icon } from "@/components/icon";
import { LanguageSwitch } from "@/components/language-switch";
import { useShop } from "@/components/shop-provider";
import { ProblemMessage, useSignIn } from "@/components/sign-in";
import { useAction } from "@/components/use-action";
import { changePlan, setPaused } from "@/data/actions";
import { deleteAccount, signOut } from "@/data/auth-client";
import { useI18n } from "@/i18n/provider";
import { canDeleteAccount, gamesOverLimit } from "@/rules/account";
import type { Plan } from "@/rules/types";

function PlanButton({ plan, isBusy, run }: { plan: Plan | null } & Pick<ReturnType<typeof useAction>, "isBusy" | "run">) {
  const { t, pick, format } = useI18n();
  const { account } = useShop();
  const router = useRouter();
  const isCurrent = account.planId === (plan?.id ?? null);
  const over = gamesOverLimit(account, plan);
  const name = plan ? pick(plan.name) : t.plan.none;

  function choose() {
    if (plan && !account.planId) router.push(`/welcome/payment?plan=${plan.id}`);
    else run(() => changePlan(plan?.id ?? null));
  }

  return (
    <button type="button" className="option" aria-pressed={isCurrent} disabled={isBusy || over > 0 || isCurrent} data-current={isCurrent} onClick={choose}>
      <PlanLevel plan={plan} />
      <span className="row-text">
        <span className="strong">{isCurrent && plan ? t.profile.current(name) : name}</span>
        <span className="note">{over > 0 ? t.profile.returnFirst(over) : plan ? t.plan.summary[plan.id] : t.plan.noneSummary}</span>
      </span>
      <span className="strong price">{format.money(plan?.price ?? 0)}<span className="note">{t.perMonth}</span></span>
    </button>
  );
}

/** Log out and delete the account. */
function Leave() {
  const { t } = useI18n();
  const { user, account } = useShop();
  const { isBusy, problem, run } = useSignIn();
  const [isAsking, setIsAsking] = useState(false);
  if (!user) return null;

  return (
    <>
      <ul className="list">
        <li><button type="button" className="list-row link" disabled={isBusy} onClick={() => run(() => signOut(user), "/")}>{user.isGuest ? t.profile.leave : t.profile.logout}</button></li>
        {!user.isGuest && !isAsking && <li><button type="button" className="list-row link" onClick={() => setIsAsking(true)}>{t.profile.delete}</button></li>}
      </ul>
      {isAsking && !canDeleteAccount(account) && (
        <div className="card" role="status">
          <p>{t.profile.deleteLater(account.rentals.length)}</p>
          <Link className="button button-primary start" href="/my-games">{t.profile.deleteReturn}</Link>
        </div>
      )}
      {isAsking && canDeleteAccount(account) && (
        <div className="card">
          <p>{t.profile.deleteQuestion}</p>
          <div className="buttons">
            <button type="button" className="button button-secondary" disabled={isBusy} onClick={() => run(deleteAccount, "/")}>{t.profile.deleteConfirm}</button>
            <button type="button" className="button button-primary" onClick={() => setIsAsking(false)}>{t.profile.deleteCancel}</button>
          </div>
        </div>
      )}
      <ProblemMessage problem={problem} />
    </>
  );
}

export function ProfileScreen() {
  const { t, pick, format } = useI18n();
  const { shop, user, account, plan, today } = useShop();
  const { isBusy, run, message } = useAction();
  const name = user?.name || t.profile.guest;
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

  return (
    <main className="screen medium">
      <div className="row">
        <Hexagon size={72}><span className="initials" style={{ fontSize: 26 }} aria-hidden="true">{initials}</span></Hexagon>
        <div className="row-text"><h1 className="title-s">{name}</h1><p className="note">{user?.email || t.profile.guestNote}</p></div>
        <div className="phone-only"><BellLink /></div>
      </div>
      {user?.isGuest && <Link className="button button-primary start" href="/register">{t.profile.createAccount}</Link>}
      <section className="group">
        <h2 className="eyebrow">{t.profile.yourPlan}</h2>
        <p className="note bold">
          {!plan ? t.profile.none : account.isPaused ? t.profile.paused : t.profile.renews(pick(plan.name), format.dayAndMonth(account.renewsOn ?? today))}
        </p>
        {shop.plans.map((one) => <PlanButton key={one.id} plan={one} isBusy={isBusy} run={run} />)}
        <PlanButton plan={null} isBusy={isBusy} run={run} />
        {message}
        {plan && (
          <button type="button" className="button button-secondary" disabled={isBusy} onClick={() => run(() => setPaused(!account.isPaused))}>
            {account.isPaused ? t.profile.resume : t.profile.pause}
          </button>
        )}
      </section>
      <section>
        <h2 className="eyebrow">{t.profile.account}</h2>
        <ul className="list">
          <li><Link className="list-row row-between" href="/profile/addresses">{t.profile.addresses}<Icon name="chevron" size={20} /></Link></li>
          <li className="list-row row-between">{t.language}<LanguageSwitch /></li>
          {user?.hasDashboard && <li><Link className="list-row link" href="/store/returns">{t.profile.store}</Link></li>}
        </ul>
        <Leave />
      </section>
    </main>
  );
}
