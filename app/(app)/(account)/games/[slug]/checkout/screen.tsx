"use client";
import { useRouter } from "next/navigation";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { TestCard } from "@/components/test-card";
import { useAction } from "@/components/use-action";
import { rent, startRentalPayment } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { canDeliver, canRent } from "@/rules/account";
import { amountDue, deliveryPrice, depositOf, rentalTotal, weeksPrice } from "@/rules/catalog";
import type { Game } from "@/rules/types";

export function CheckoutScreen({ game, weeks }: { game: Game; weeks: number }) {
  const { t, pick, format } = useI18n();
  const { shop, user, account } = useShop();
  const router = useRouter();
  const { isBusy, run, pay: payWithStripe, message } = useAction();
  const method = account.delivery.method;
  const delivery = deliveryPrice("single", method);
  // Three different questions: what it costs, what comes back, and what the card is charged today.
  const cost = format.money(rentalTotal(game, "single", method, weeks));
  const deposit = format.money(depositOf(game));
  const due = format.money(amountDue(game, "single", method, weeks));

  // With Stripe, the server creates the rental once the payment is confirmed. Guests only pretend to pay.
  const pay = () => user?.paysWithStripe
    ? payWithStripe(() => startRentalPayment(game.slug, weeks))
    : run(() => rent(game.slug, "single", null, weeks), () => router.push(`/done?games=${game.slug}`));

  return (
    <main className="screen narrow">
      <BackLink href={`/games/${game.slug}/rent`}>{t.back}</BackLink>
      <h1 className="title-m">{t.payment.title}</h1>
      <dl className="card receipt">
        <div><dt>{t.payment.rental(pick(game.name), weeks)}</dt><dd className="strong">{format.money(weeksPrice(game, weeks))}</dd></div>
        <div><dt>{method === "home" ? t.delivery.home : t.delivery.pickupPoint}</dt><dd className="strong">{delivery ? format.money(delivery) : t.free}</dd></div>
        <div><dt className="strong">{t.payment.cost}</dt><dd className="title-s">{cost}</dd></div>
      </dl>
      <div className="deposit">
        <p className="row-between strong"><span>{t.payment.deposit}</span><span>+ {deposit}</span></p>
        <p>{t.payment.depositNote}</p>
      </div>
      <TestCard />
      {message}
      <div className="actions actions-stack">
        <button type="button" className="button button-primary button-large" disabled={isBusy || !canRent(account, shop, game, "single") || !canDeliver(account.delivery)} onClick={pay}>
          {t.payment.pay(due)}
        </button>
        <p className="note">{t.payment.sum(cost, deposit)}</p>
      </div>
    </main>
  );
}
