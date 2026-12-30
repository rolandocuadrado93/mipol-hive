"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { canDeliver, DeliveryPicker } from "@/components/delivery-picker";
import { BackLink } from "@/components/nav";
import { Option } from "@/components/option";
import { useShop } from "@/components/shop-provider";
import { today, updateAccount } from "@/data/demo-account";
import { useI18n } from "@/i18n/provider";
import { canRent, rentGame } from "@/rules/account";
import { fitsPlan, minimumPlan, rentalTotal, weeklyPrice } from "@/rules/catalog";
import type { Game, RentalType } from "@/rules/types";

export function RentScreen({ game }: { game: Game }) {
  const { t, pick, format } = useI18n();
  const { shop, account, plan } = useShop();
  const router = useRouter();
  const canUsePlan = canRent(account, shop, game, "plan");
  const [chosen, setChosen] = useState<RentalType>("plan");
  const type = canUsePlan ? chosen : "single";

  const planNote = canUsePlan ? t.rent.planNote
    : !plan ? t.rent.noPlanNow
    : account.isPaused ? t.rent.pausedNow
    : !fitsPlan(plan, game) ? t.rent.needs(pick(minimumPlan(shop.plans, game).name))
    : t.rent.noSlots;

  function goOn() {
    if (type === "single") return router.push(`/games/${game.slug}/checkout`);
    updateAccount((current) => rentGame(current, shop, game.slug, "plan", today()));
    router.push("/done");
  }

  return (
    <main className="screen narrow">
      <BackLink href={`/games/${game.slug}`}>{t.rent.header(pick(game.name))}</BackLink>
      <h1 className="title-m">{t.rent.title}</h1>
      <fieldset className="group">
        <legend className="eyebrow">{t.rent.type}</legend>
        <Option group="type" title={plan ? t.rent.withMyPlan(pick(plan.name)) : t.game.withPlan} note={planNote} price={format.money(0)}
          checked={type === "plan"} disabled={!canUsePlan} onChoose={() => setChosen("plan")} />
        <Option group="type" title={t.game.single} note={t.rent.singleNote} price={format.money(weeklyPrice(game.weight))}
          checked={type === "single"} onChoose={() => setChosen("single")} />
      </fieldset>
      <DeliveryPicker type={type} />
      <div className="actions actions-total">
        <p><span className="note">{t.payment.total}</span><span className="title-s">{format.money(rentalTotal(game, type, account.deliveryMethod))}</span></p>
        <button type="button" className="button button-primary" disabled={!canRent(account, shop, game, type) || !canDeliver(account)} onClick={goOn}>
          {type === "plan" ? t.rent.confirm : t.rent.goToPayment}
        </button>
      </div>
    </main>
  );
}
