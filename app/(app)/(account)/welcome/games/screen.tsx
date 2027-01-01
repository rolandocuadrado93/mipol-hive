"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BoxCover, useGameTexts } from "@/components/game";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { chooseFirstGames } from "@/data/actions";
import { forgetWanted } from "@/data/wanted";
import { useI18n } from "@/i18n/provider";
import { freeSlots, starterGames } from "@/rules/account";
import type { Wanted } from "@/rules/types";

export function FirstGamesScreen({ wanted }: { wanted: Wanted | null }) {
  const { t, pick } = useI18n();
  const { shop, account } = useShop();
  const { meta } = useGameTexts();
  const router = useRouter();
  const games = starterGames(account, shop);
  // The game they came for is already chosen, if it can be sent.
  const [chosen, setChosen] = useState<string[]>(() => games.filter((game) => game.slug === wanted?.slug).map((game) => game.slug));
  const free = freeSlots(account, shop);

  const toggle = (slug: string) => setChosen(chosen.includes(slug) ? chosen.filter((one) => one !== slug) : [...chosen, slug]);

  const { isBusy, run, message } = useAction();

  const goOn = () => run(() => chooseFirstGames(chosen), () => router.push("/delivery"));

  return (
    <main className="screen">
      <div><h1 className="title-m">{t.firstGames.title}</h1><p className="soft">{t.firstGames.intro(free)}</p></div>
      <div className="grid">
        {games.map((game) => {
          const position = chosen.indexOf(game.slug);
          return (
            <button key={game.slug} type="button" className="game-card selectable" aria-pressed={position >= 0} onClick={() => toggle(game.slug)}>
              <span className="game-card-cover">
                <BoxCover game={game} size={104} />
                {position >= 0 && <span className="chosen">{position < free ? t.firstGames.sendingNow : t.firstGames.inQueue}</span>}
              </span>
              <span className="strong">{pick(game.name)}</span>
              <span className="note">{meta(game)}</span>
            </button>
          );
        })}
      </div>
      {message}
      <div className="actions actions-column">
        <button type="button" className="button button-primary button-large" disabled={isBusy || chosen.length === 0} onClick={goOn}>
          {chosen.length === 0 ? t.firstGames.chooseOne : t.firstGames.continueWith(chosen.length)}
        </button>
        <Link className="link note" href="/home" onClick={forgetWanted}>{t.firstGames.notNow}</Link>
      </div>
    </main>
  );
}
