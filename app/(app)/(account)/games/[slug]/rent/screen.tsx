"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DeliveryPicker, useDelivery } from "@/components/delivery-picker";
import { BackLink } from "@/components/nav";
import { Option } from "@/components/option";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { WeekPicker } from "@/components/week-picker";
import { rent, saveDelivery } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { addDays, canDeliver, canRent } from "@/rules/account";
import { cheaperPlan, depositOf, fitsPlan, MAX_WEEKS, minimumPlan, rentalTotal, weeklyPrice } from "@/rules/catalog";
import type { Game, RentalType } from "@/rules/types";

export function RentScreen({ game }: { game: Game }) {
  const { t, pick, format } = useI18n();
  const { shop, account, plan, today } = useShop();
  const router = useRouter();
  const { isBusy, run, message } = useAction();
  const [delivery, setDelivery] = useDelivery();
  const canUsePlan = canRent(account, shop, game, "plan");
  const [chosen, setChosen] = useState<RentalType>("plan");
  const type = canUsePlan ? chosen : "single";
  const [weeks, setWeeks] = useState(1);
  const suggested = plan ? null : cheaperPlan(shop.plans, game, weeks);

  const planNote = canUsePlan ? t.rent.planNote
    : !plan ? t.rent.noPlanNow
    : account.isPaused ? t.rent.pausedNow
    : !fitsPlan(plan, game) ? t.rent.needs(pick(minimumPlan(shop.plans, game).name))
    : t.rent.noSlots;

  function goOn() {
    if (type === "plan") run(() => rent(game.slug, "plan", delivery), () => router.push(`/done?games=${game.slug}`));
    else run(() => saveDelivery(delivery), () => router.push(`/games/${game.slug}/checkout?weeks=${weeks}`)); // the rental is created when they pay
  }

  return (
    <main className="screen narrow">
      <BackLink href={`/games/${game.slug}`}>{t.rent.header(pick(game.name))}</BackLink>
      <h1 className="title-m">{t.rent.title}</h1>
      <fieldset className="group">
        <legend className="eyebrow">{t.rent.type}</legend>
        <Option group="type" title={plan ? t.rent.withMyPlan(pick(plan.name)) : t.game.withPlan} note={planNote} price={format.money(0)}
          checked={type === "plan"} disabled={!canUsePlan} onChoose={() => setChosen("plan")} />
        <Option group="type" title={t.game.single} note={t.rent.singleNote(format.money(depositOf(game)))} price={t.home.perWeek(format.money(weeklyPrice(game.weight)))}
          checked={type === "single"} onChoose={() => setChosen("single")} />
      </fieldset>
      {type === "single" && (
        <div className="group">
          <WeekPicker title={t.rent.howLong} max={MAX_WEEKS} weeks={weeks} onChange={setWeeks} />
          <p className="bold" aria-live="polite">{t.myGames.returnBy(format.dayAndMonth(addDays(today, weeks * 7)))}</p>
          {suggested && (
            <p className="note">
              {t.rent.cheaper(pick(suggested.name), format.money(suggested.price))}{" "}
              <Link className="link" href={`/welcome/payment?plan=${suggested.id}`}>{t.rent.seePlan}</Link>
            </p>
          )}
        </div>
      )}
      <DeliveryPicker type={type} delivery={delivery} onChange={setDelivery} />
      {message}
      <div className="actions actions-total">
        <p>
          <span className="note">{t.payment.cost}</span>
          <span className="title-s">{format.money(rentalTotal(game, type, delivery.method, weeks))}</span>
          {type === "single" && <span className="comes-back">{t.rent.plusDeposit(format.money(depositOf(game)))}</span>}
        </p>
        <button type="button" className="button button-primary" disabled={isBusy || !canRent(account, shop, game, type) || !canDeliver(delivery)} onClick={goOn}>
          {type === "plan" ? t.rent.confirm : t.rent.goToPayment}
        </button>
      </div>
    </main>
  );
}
