"use client";
import { useRouter } from "next/navigation";
import { canDeliver } from "@/components/delivery-picker";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { TestCard } from "@/components/test-card";
import { today, updateAccount } from "@/data/demo-account";
import { useI18n } from "@/i18n/provider";
import { canRent, rentGame } from "@/rules/account";
import { deliveryPrice, rentalTotal, weeklyPrice } from "@/rules/catalog";
import type { Game } from "@/rules/types";

export function CheckoutScreen({ game }: { game: Game }) {
  const { t, pick, format } = useI18n();
  const { shop, account } = useShop();
  const router = useRouter();
  const method = account.deliveryMethod;
  const delivery = deliveryPrice("single", method);
  const total = format.money(rentalTotal(game, "single", method));

  // The payment is simulated. With Stripe, the server will create the rental once the payment is confirmed.
  function pay() {
    updateAccount((current) => rentGame(current, shop, game.slug, "single", today()));
    router.push("/done");
  }

  return (
    <main className="screen narrow">
      <BackLink href={`/games/${game.slug}/rent`}>{t.back}</BackLink>
      <h1 className="title-m">{t.payment.title}</h1>
      <dl className="card receipt">
        <div><dt>{t.payment.oneWeek(pick(game.name))}</dt><dd className="strong">{format.money(weeklyPrice(game.weight))}</dd></div>
        <div><dt>{method === "home" ? t.delivery.home : t.delivery.pickupPoint}</dt><dd className="strong">{delivery ? format.money(delivery) : t.free}</dd></div>
        <div><dt className="strong">{t.payment.total}</dt><dd className="title-s">{total}</dd></div>
      </dl>
      <p className="note">{t.payment.deposit}</p>
      <TestCard />
      <div className="actions">
        <button type="button" className="button button-primary button-large" disabled={!canRent(account, shop, game, "single") || !canDeliver(account)} onClick={pay}>
          {t.payment.pay(total)}
        </button>
      </div>
    </main>
  );
}
