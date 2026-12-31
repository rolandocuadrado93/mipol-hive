"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlanLevel } from "@/components/game";
import { useShop } from "@/components/shop-provider";
import { updateAccount } from "@/data/demo-account";
import { visitor } from "@/data/sample/accounts";
import { useI18n } from "@/i18n/provider";
import { findGame, fitsPlan, minimumPlan } from "@/rules/catalog";
import type { PlanId } from "@/rules/types";

export function ChoosePlanScreen() {
  const { t, pick, format } = useI18n();
  const { shop, user, account } = useShop();
  const router = useRouter();
  const [chosen, setChosen] = useState<PlanId | null>(null);
  const plan = shop.plans.find((one) => one.id === chosen);
  const wanted = findGame(shop, account.signUp.wantedSlug ?? "");
  const firstName = user?.name.split(/\s+/)[0] ?? "";

  function continueWithoutPlan() {
    updateAccount((current) => ({ ...current, signUp: visitor.signUp }));
    router.push(wanted ? `/games/${wanted.slug}` : "/catalog");
  }

  return (
    <main className="screen narrow">
      <div>
        <h1 className="title-m">{firstName && `${t.home.hello(firstName)}. `}{t.plan.question}</h1>
        <p className="soft">{t.plan.intro}</p>
      </div>
      <div className="group" role="group" aria-label={t.plan.choose}>
        {shop.plans.map((one) => (
          <button key={one.id} type="button" className="option" aria-pressed={chosen === one.id} onClick={() => setChosen(one.id)}>
            <PlanLevel plan={one} />
            <span className="row-text">
              <span className="strong">{pick(one.name)}</span>
              <span className="note">{t.plan.summary[one.id]}</span>
              {wanted && (
                <span className={fitsPlan(one, wanted) ? "note bold accent-text" : "note bold"}>
                  {!fitsPlan(one, wanted) ? t.plan.doesNotInclude(pick(wanted.name))
                    : minimumPlan(shop.plans, wanted) === one ? t.plan.youNeed(pick(wanted.name))
                    : t.plan.alsoIncludes(pick(wanted.name))}
                </span>
              )}
            </span>
            <span className="strong price">{format.money(one.price)}<span className="note">{t.perMonth}</span></span>
          </button>
        ))}
      </div>
      <p className="note">{t.plan.anyTime}</p>
      <div className="actions actions-column">
        {plan
          ? <Link className="button button-primary button-large" href={`/welcome/payment?plan=${plan.id}`}>{t.plan.continueWith(pick(plan.name))}</Link>
          : <button type="button" className="button button-primary button-large" disabled>{t.plan.choose}</button>}
        <button type="button" className="button button-secondary" onClick={continueWithoutPlan}>{t.plan.without}</button>
      </div>
    </main>
  );
}
