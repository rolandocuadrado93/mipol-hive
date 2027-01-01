"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GameRow } from "@/components/game";
import { BackLink } from "@/components/nav";
import { Option } from "@/components/option";
import { useShop } from "@/components/shop-provider";
import { NotFoundScreen } from "@/components/state-screens";
import { useAction } from "@/components/use-action";
import { requestReturn } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { pickupPointOf } from "@/rules/account";
import { deliveryPrice, depositRefund } from "@/rules/catalog";
import type { Game, Method } from "@/rules/types";

export function ReturnScreen({ game }: { game: Game }) {
  const { t, pick, format } = useI18n();
  const { shop, account } = useShop();
  const router = useRouter();
  const { isBusy, run, message } = useAction();
  const [method, setMethod] = useState<Method>("pickup_point");
  const rental = account.rentals.find((one) => one.slug === game.slug);
  const point = pickupPointOf(account.delivery, shop);
  if (!rental) return <NotFoundScreen />;
  const pickupPrice = deliveryPrice(rental.type, "home");

  const request = () => run(() => requestReturn(game.slug, method), () => router.push("/my-games"));

  return (
    <main className="screen narrow">
      <BackLink href="/my-games">{t.myGames.title}</BackLink>
      <h1 className="title-m">{t.return.title}</h1>
      <div className="card"><GameRow game={game} note={rental.type === "plan" ? t.game.withYourPlan : t.game.single} /></div>
      <fieldset className="group">
        <legend className="eyebrow">{t.return.heading}</legend>
        <Option group="return" title={t.delivery.pickupPoint} note={point && t.return.anyTime(pick(point.name))} price={t.free}
          checked={method === "pickup_point"} onChoose={() => setMethod("pickup_point")} />
        <Option group="return" title={t.return.homePickup} note={t.return.homePickupNote} price={pickupPrice ? format.money(pickupPrice) : t.included}
          checked={method === "home"} onChoose={() => setMethod("home")} />
      </fieldset>
      <section>
        <h2 className="eyebrow">{t.return.next}</h2>
        <p>{rental.type === "plan" ? t.return.nextPlan : t.return.nextSingle(format.money(depositRefund(rental.deposit, method)))}{rental.type === "single" && method === "home" && ` ${t.return.pickupFromDeposit}`}</p>
      </section>
      {message}
      <div className="actions"><button type="button" className="button button-primary button-large" disabled={isBusy} onClick={request}>{t.return.request}</button></div>
    </main>
  );
}
