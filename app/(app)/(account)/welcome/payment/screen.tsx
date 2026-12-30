"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { NotFoundScreen } from "@/components/state-screens";
import { TestCard } from "@/components/test-card";
import { today, updateAccount } from "@/data/demo-account";
import { useI18n } from "@/i18n/provider";
import { addMonth, changePlan } from "@/rules/account";

export function PlanPaymentScreen() {
  const { t, pick, format } = useI18n();
  const { shop, account } = useShop();
  const router = useRouter();
  const wanted = useSearchParams().get("plan");
  const plan = shop.plans.find((one) => one.id === wanted);
  if (!plan) return <NotFoundScreen />;
  const planId = plan.id;
  const price = format.money(plan.price);

  function pay() {
    updateAccount((current) => changePlan(current, shop, planId, today()));
    router.push("/welcome/games");
  }

  return (
    <main className="screen narrow">
      <BackLink href={account.signUp.isPending ? "/welcome/plan" : "/profile"}>{t.plan.choose}</BackLink>
      <h1 className="title-m">{t.payment.title}</h1>
      <dl className="card receipt">
        <div><dt>{t.payment.oneMonth(pick(plan.name))}</dt><dd className="strong">{price}</dd></div>
        <div><dt className="strong">{t.payment.dueToday}</dt><dd className="title-s">{price}</dd></div>
      </dl>
      <p className="note">{t.payment.renews(format.dayAndMonth(addMonth(today())), price)}</p>
      <TestCard />
      <div className="actions"><button type="button" className="button button-primary button-large" onClick={pay}>{t.payment.pay(price)}</button></div>
    </main>
  );
}
