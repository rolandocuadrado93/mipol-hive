"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DeliveryPicker, useDelivery } from "@/components/delivery-picker";
import { GameRow, useGameTexts } from "@/components/game";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { sendGames } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { canDeliver, nextShipment } from "@/rules/account";

/** Sends the first games of the queue. It is also the last step of signing up. */
export function DeliveryScreen() {
  const { t } = useI18n();
  const { shop, account } = useShop();
  const { meta } = useGameTexts();
  const router = useRouter();
  const games = nextShipment(account, shop);
  const isSigningUp = !account.hasDeliveryDetails;
  const [delivery, setDelivery] = useDelivery();
  const { isBusy, run, message } = useAction();

  const send = () => run(() => sendGames(delivery), () => router.push(`/done?games=${games.map((game) => game.slug).join(",")}`));

  return (
    <main className="screen narrow">
      <BackLink href={isSigningUp ? "/welcome/games" : "/my-games?tab=queue"}>{isSigningUp ? t.titles.firstGames : t.myGames.tabs.queue}</BackLink>
      <h1 className="title-m">{t.delivery.title}</h1>
      {games.length === 0 ? (
        <div className="empty"><p>{t.delivery.nothing}</p><Link className="button button-primary" href="/my-games?tab=queue">{t.home.seeQueue}</Link></div>
      ) : (
        <>
          <ul className="card">{games.map((game) => <li key={game.slug}><GameRow game={game} note={meta(game)} /></li>)}</ul>
          <DeliveryPicker type="plan" delivery={delivery} onChange={setDelivery} />
          {message}
          <div className="actions">
            <button type="button" className="button button-primary button-large" disabled={isBusy || !canDeliver(delivery)} onClick={send}>{t.delivery.send(games.length)}</button>
          </div>
        </>
      )}
    </main>
  );
}
