"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { NotFoundScreen } from "@/components/state-screens";
import { TestCard } from "@/components/test-card";
import { useAction } from "@/components/use-action";
import { changePlan, startPlanPayment } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { addMonths } from "@/rules/account";

export function PlanPaymentScreen() {
  const { t, pick, format } = useI18n();
  const { shop, user, account, today } = useShop();
  const { isBusy, run, pay: payWithStripe, message } = useAction();
  const router = useRouter();
  const wanted = useSearchParams().get("plan");
  const plan = shop.plans.find((one) => one.id === wanted);
  if (!plan) return <NotFoundScreen />;
  const planId = plan.id;
  const price = format.money(plan.price);

  const pay = () => user?.paysWithStripe
    ? payWithStripe(() => startPlanPayment(planId))
    : run(() => changePlan(planId), () => router.push("/welcome/games"));

  return (
    <main className="screen narrow">
      <BackLink href={account.hasDeliveryDetails ? "/profile" : "/welcome/plan"}>{t.plan.choose}</BackLink>
      <h1 className="title-m">{t.payment.title}</h1>
      <dl className="card receipt">
        <div><dt>{t.payment.oneMonth(pick(plan.name))}</dt><dd className="strong">{price}</dd></div>
        <div><dt className="strong">{t.payment.dueToday}</dt><dd className="title-s">{price}</dd></div>
      </dl>
      <p className="note">{t.payment.renews(format.dayAndMonth(addMonths(today, 1)), price)}</p>
      <TestCard />
      {message}
      <div className="actions"><button type="button" className="button button-primary button-large" disabled={isBusy} onClick={pay}>{t.payment.pay(price)}</button></div>
    </main>
  );
}
