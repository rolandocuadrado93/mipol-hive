"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeliveryPicker, useDelivery } from "@/components/delivery-picker";
import { BackLink } from "@/components/nav";
import { Option } from "@/components/option";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { rent, saveDelivery } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { canDeliver, canRent } from "@/rules/account";
import { depositOf, fitsPlan, minimumPlan, rentalTotal, weeklyPrice } from "@/rules/catalog";
import type { Game, RentalType } from "@/rules/types";

export function RentScreen({ game }: { game: Game }) {
  const { t, pick, format } = useI18n();
  const { shop, account, plan } = useShop();
  const router = useRouter();
  const { isBusy, run, message } = useAction();
  const [delivery, setDelivery] = useDelivery();
  const canUsePlan = canRent(account, shop, game, "plan");
  const [chosen, setChosen] = useState<RentalType>("plan");
  const type = canUsePlan ? chosen : "single";

  const planNote = canUsePlan ? t.rent.planNote
    : !plan ? t.rent.noPlanNow
    : account.isPaused ? t.rent.pausedNow
    : !fitsPlan(plan, game) ? t.rent.needs(pick(minimumPlan(shop.plans, game).name))
    : t.rent.noSlots;

  function goOn() {
    if (type === "plan") run(() => rent(game.slug, "plan", delivery), () => router.push(`/done?games=${game.slug}`));
    else run(() => saveDelivery(delivery), () => router.push(`/games/${game.slug}/checkout`)); // the rental is created when they pay
  }

  return (
    <main className="screen narrow">
      <BackLink href={`/games/${game.slug}`}>{t.rent.header(pick(game.name))}</BackLink>
      <h1 className="title-m">{t.rent.title}</h1>
      <fieldset className="group">
        <legend className="eyebrow">{t.rent.type}</legend>
        <Option group="type" title={plan ? t.rent.withMyPlan(pick(plan.name)) : t.game.withPlan} note={planNote} price={format.money(0)}
          checked={type === "plan"} disabled={!canUsePlan} onChoose={() => setChosen("plan")} />
        <Option group="type" title={t.game.single} note={t.rent.singleNote(format.money(depositOf(game)))} price={format.money(weeklyPrice(game.weight))}
          checked={type === "single"} onChoose={() => setChosen("single")} />
      </fieldset>
      <DeliveryPicker type={type} delivery={delivery} onChange={setDelivery} />
      {message}
      <div className="actions actions-total">
        <p><span className="note">{t.payment.total}</span><span className="title-s">{format.money(rentalTotal(game, type, delivery.method))}</span></p>
        <button type="button" className="button button-primary" disabled={isBusy || !canRent(account, shop, game, type) || !canDeliver(delivery)} onClick={goOn}>
          {type === "plan" ? t.rent.confirm : t.rent.goToPayment}
        </button>
      </div>
    </main>
  );
}
