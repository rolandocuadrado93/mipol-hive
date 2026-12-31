"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Cover } from "@/components/game";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { NotFoundScreen } from "@/components/state-screens";
import { useAction } from "@/components/use-action";
import { setQueued } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { findGame } from "@/rules/catalog";
import type { Game } from "@/rules/types";

export function BaseGameScreen({ game }: { game: Game }) {
  const { t, pick } = useI18n();
  const { shop } = useShop();
  const { isBusy, run, message } = useAction();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const page = `/games/${game.slug}`;
  const base = findGame(shop, game.baseGameSlug ?? "");
  if (!base) return <NotFoundScreen />;

  function goOn() {
    if (next === "queue") run(() => setQueued(game.slug, true), () => router.push(page));
    else router.push(`${page}/rent`);
  }

  return (
    <main className="screen narrow">
      <BackLink href={page}>{t.baseGame.back}</BackLink>
      <div className="game-pair" aria-hidden="true"><Cover game={base} size={88} /><span className="title-m">+</span><Cover game={game} size={88} /></div>
      <h1 className="title-m">{t.baseGame.question(pick(base.name))}</h1>
      <p>{t.baseGame.explanation(pick(game.name))}</p>
      <p className="note">{t.baseGame.baseCopies(pick(base.name), base.availableCopies)}</p>
      {message}
      <div className="actions actions-column">
        <button type="button" className="button button-primary" disabled={isBusy} onClick={goOn}>{t.baseGame.yes}</button>
        <Link className="button button-secondary" href={`/games/${base.slug}`}>{t.baseGame.no(pick(base.name))}</Link>
      </div>
    </main>
  );
}
