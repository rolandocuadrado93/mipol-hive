"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { canDeliver, DeliveryPicker } from "@/components/delivery-picker";
import { GameRow, useGameTexts } from "@/components/game";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { updateAccount } from "@/data/demo-account";
import { useI18n } from "@/i18n/provider";
import { nextShipment, sendQueue } from "@/rules/account";

/** Sends the first games of the queue. It is also the last step of signing up. */
export function DeliveryScreen() {
  const { t } = useI18n();
  const { shop, account } = useShop();
  const { meta } = useGameTexts();
  const router = useRouter();
  const games = nextShipment(account, shop);
  const isSigningUp = account.signUp.isPending;

  function send() {
    updateAccount((current) => sendQueue(current, shop));
    router.push("/done");
  }

  return (
    <main className="screen narrow">
      <BackLink href={isSigningUp ? "/welcome/games" : "/my-games?tab=queue"}>{isSigningUp ? t.titles.firstGames : t.myGames.tabs.queue}</BackLink>
      <h1 className="title-m">{t.delivery.title}</h1>
      {games.length === 0 ? (
        <div className="empty"><p>{t.delivery.nothing}</p><Link className="button button-primary" href="/my-games?tab=queue">{t.home.seeQueue}</Link></div>
      ) : (
        <>
          <ul className="card">{games.map((game) => <li key={game.slug}><GameRow game={game} note={meta(game)} /></li>)}</ul>
          <DeliveryPicker type="plan" />
          <div className="actions">
            <button type="button" className="button button-primary button-large" disabled={!canDeliver(account)} onClick={send}>{t.delivery.send(games.length)}</button>
          </div>
        </>
      )}
    </main>
  );
}
