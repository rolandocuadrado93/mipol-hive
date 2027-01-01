"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BoxCover, GamePlan, Tag, useGameTexts } from "@/components/game";
import { Sticker } from "@/components/hexagon";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { setQueued, setWaiting } from "@/data/actions";
import { rememberWanted } from "@/data/wanted";
import { useI18n } from "@/i18n/provider";
import { canUseQueue, freeSlots, isAtHome, mainAction, needsBaseGame } from "@/rules/account";
import { depositOf, fitsPlan, minimumPlan, weeklyPrice, weightLabel } from "@/rules/catalog";
import type { Game } from "@/rules/types";

function usePlanText(game: Game) {
  const { t, pick } = useI18n();
  const { shop, user, account, plan } = useShop();
  const minimum = pick(minimumPlan(shop.plans, game).name);
  if (!plan) return `${user ? `${t.game.noPlan} ` : ""}${t.game.needAtLeast(minimum)}`;
  if (account.isPaused) return t.game.pausedLong;
  if (!fitsPlan(plan, game)) return t.game.needsPlan(minimum);
  const free = freeSlots(account, shop);
  return free > 0 ? t.game.includedFree(pick(plan.name), free) : t.game.includedFull(plan.maxGames);
}

function useAvailabilityText(game: Game) {
  const { t } = useI18n();
  const { shop, account } = useShop();
  const copies = game.availableCopies;
  if (isAtHome(account, game.slug)) return t.game.atHome;
  if (copies > 0) return `${t.game.copies(copies)} · ${t.game.readyTomorrow}`;
  if (!canUseQueue(account, shop, game)) return t.game.outNotify;
  return account.queue.includes(game.slug) ? t.game.outQueued : t.game.outCanQueue;
}

export function GameScreen({ game }: { game: Game }) {
  const { t, pick, format } = useI18n();
  const { shop, user, account, plan } = useShop();
  const texts = useGameTexts();
  const planText = usePlanText(game);
  const availability = useAvailabilityText(game);
  const router = useRouter();
  const wasRefunded = useSearchParams().get("payment") === "refunded";
  const { isBusy, run, message } = useAction();

  const page = `/games/${game.slug}`;
  const action = mainAction(account, shop, game);
  const isQueued = account.queue.includes(game.slug);
  const showsQueueButton = canUseQueue(account, shop, game) && game.availableCopies > 0;
  const base = game.baseGameSlug;

  /** Expansions stop first at the "Do you have the base game?" page. */
  function rentOrQueue(next: "rent" | "queue") {
    if (needsBaseGame(account, game)) router.push(`${page}/base-game?next=${next}`);
    else if (next === "rent") router.push(`${page}/rent`);
    else run(() => setQueued(game.slug, true));
  }

  function runMainAction() {
    if (!user) {
      rememberWanted({ slug: game.slug, reason: action === "rent" ? "rent" : "notify" });
      router.push("/register");
    } else if (action === "rent") rentOrQueue("rent");
    else if (action === "add_to_queue") rentOrQueue("queue");
    else if (action === "remove_from_queue") run(() => setQueued(game.slug, false));
    else run(() => setWaiting(game.slug, action === "notify"));
  }

  return (
    <main className="game">
      <div className="game-cover">
        <BackLink href="/catalog">{t.catalog.title}</BackLink>
        <BoxCover game={game} size={170} />
        {game.isNew && <span className="game-sticker"><Sticker text={t.catalog.isNew} size={92} /></span>}
      </div>
      <div className="game-info">
        {wasRefunded && <p className="pinned" role="status">{t.payment.refunded(pick(game.name))}</p>}
        <div className="buttons">
          <Tag>{t.game.category[game.category]}</Tag>
          <Tag tone="outline">{t.game.weightTag(t.game.weight[weightLabel(game.weight)], format.number(game.weight))}</Tag>
        </div>
        <h1 className="title-m">{pick(game.name)}</h1>
        <p className="strong"><GamePlan game={game} /></p>
        {base && (
          <div className="expansion">
            <p className="strong">{t.game.expansionFor(texts.name(base))}</p>
            <p>{isAtHome(account, base) ? t.game.baseAtHome : t.game.baseNeeded}</p>
            <Link className="link" href={`/games/${base}`}>{t.game.see(texts.name(base))} →</Link>
          </div>
        )}
        <dl className="facts">
          <div><dt className="note">{t.game.players}</dt><dd className="strong">{texts.players(game)}</dd></div>
          <div><dt className="note">{t.game.playtime}</dt><dd className="strong">{texts.playtime(game) || "–"}</dd></div>
          <div><dt className="note">{t.game.age}</dt><dd className="strong">{game.minAge === null ? "–" : `${game.minAge}+`}</dd></div>
        </dl>
        <p>{pick(game.description)}</p>
        <div className="card">
          <h2 className="eyebrow">{plan ? t.game.withYourPlan : t.game.withPlan}</h2>
          <p>{planText}</p>
          <h2 className="eyebrow">{t.game.single}</h2>
          <p>{t.game.singlePrice(format.money(weeklyPrice(game.weight)), format.money(depositOf(game)))}</p>
        </div>
        <p className="note bold" role="status">{availability}</p>
        {message}
        <div className="credits">
          {/* Replace with the official logo once it is downloaded from BoardGameGeek. */}
          <a href="https://boardgamegeek.com" target="_blank" rel="noopener">{t.game.bggLogo}<br />Powered by BGG</a>
          <p className="note">{t.game.bggNote}</p>
        </div>
        <div className="actions">
          {showsQueueButton && (
            <button type="button" className="button button-secondary" aria-pressed={isQueued} disabled={isBusy}
              onClick={() => (isQueued ? run(() => setQueued(game.slug, false)) : rentOrQueue("queue"))}>
              {isQueued ? t.game.inYourQueue : t.game.actions.add_to_queue}
            </button>
          )}
          <button type="button" className="button button-primary" disabled={isBusy || action === "at_home"} onClick={runMainAction}>{t.game.actions[action]}</button>
        </div>
      </div>
    </main>
  );
}
