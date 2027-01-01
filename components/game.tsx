"use client";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n/provider";
import { isAtHome } from "@/rules/account";
import { findGame, fitsPlan, minimumPlan, planLevel } from "@/rules/catalog";
import type { Game, Plan } from "@/rules/types";
import { Hexagon } from "./hexagon";
import { useShop } from "./shop-provider";

const range = (min: number, max: number) => (min === max ? `${min}` : `${min}–${max}`);

/** The short facts of a game, already in the right language. */
export function useGameTexts() {
  const { t, pick } = useI18n();
  const { shop } = useShop();
  const players = (game: Game) => range(game.minPlayers, game.maxPlayers);
  /** Empty when we do not know it. */
  const playtime = (game: Game) =>
    game.minPlaytime === null || game.maxPlaytime === null ? "" : `${range(game.minPlaytime, game.maxPlaytime)}′`;
  return {
    players,
    playtime,
    name: (slug: string) => {
      const game = findGame(shop, slug);
      return game ? pick(game.name) : slug;
    },
    meta: (game: Game) => t.game.meta(players(game), playtime(game)),
  };
}

const COVER_TONE = { family: "brand", strategy: "ink", party: "accent" } as const;

/** "Terraforming Mars" gives "TM"; "Azul" gives "Az". */
function initialsOf(name: string) {
  const words = name.split(/\s+/);
  return words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2);
}

/** The front of the box cut into a hexagon. Without a picture, the initials on the color of the category. */
export function Cover({ game, size }: { game: Game; size: number }) {
  return (
    <Hexagon size={size} tone={COVER_TONE[game.category]}>
      {game.image
        ? <Image className="cover-front" src={`${game.image}-front.webp`} alt="" fill sizes={`${size}px`} />
        : <span className="initials" style={{ fontSize: Math.round(size * 0.33) }} aria-hidden="true">{initialsOf(game.name.en)}</span>}
    </Hexagon>
  );
}

/** The whole box, for the places with room. It fills its container; `size` is for the hexagon that replaces it while there is no picture. */
export function BoxCover({ game, size }: { game: Game; size: number }) {
  if (!game.image) return <Cover game={game} size={size} />;
  return <span className="box-cover"><Image src={`${game.image}.webp`} alt="" fill sizes={`${size * 3}px`} /></span>;
}

export function Tag({ tone = "soft", children }: { tone?: "soft" | "brand" | "outline"; children: ReactNode }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}

/** One, two or three filled hexagons. */
export function LevelMark({ level, size = 14 }: { level: number; size?: number }) {
  return (
    <span className="level" aria-hidden="true">
      {[1, 2, 3].map((n) => <Hexagon key={n} size={size} tone={n <= level ? "brand" : "outline"} />)}
    </span>
  );
}

export function PlanLevel({ plan }: { plan: Plan | null }) {
  const { shop } = useShop();
  return <LevelMark level={plan ? planLevel(shop.plans, plan) : 0} />;
}

/** The free and used slots of a plan. */
export function Slots({ used, max }: { used: number; max: number }) {
  return (
    <span className="slots" aria-hidden="true">
      {Array.from({ length: max }, (_, i) => <Hexagon key={i} size={26} tone={i < used ? "brand" : "outline"} />)}
    </span>
  );
}

/** Which plan a game needs. With `short`, only the name, for narrow cards. */
export function GamePlan({ game, short = false }: { game: Game; short?: boolean }) {
  const { t, pick } = useI18n();
  const { shop, plan } = useShop();
  const minimum = minimumPlan(shop.plans, game);
  const isIncluded = fitsPlan(plan, game);
  return (
    <span className="game-plan">
      <PlanLevel plan={minimum} />
      <span>
        {short && <span className="sr">{t.game.minimumPlan} </span>}
        {isIncluded ? t.game.inYourPlan : short ? pick(minimum.name) : t.game.from(pick(minimum.name))}
      </span>
    </span>
  );
}

export function GameCard({ game, withDetails = false }: { game: Game; withDetails?: boolean }) {
  const { t, pick } = useI18n();
  const { account } = useShop();
  const texts = useGameTexts();
  const copies = game.availableCopies;
  return (
    <Link className="game-card" href={`/games/${game.slug}`}>
      <span className="game-card-cover">
        <BoxCover game={game} size={104} />
        {withDetails && game.isNew && <Tag tone="brand">{t.catalog.isNew}</Tag>}
      </span>
      <span className="strong">{pick(game.name)}</span>
      {withDetails && game.baseGameSlug && (
        <span className="note bold accent-text">{t.game.expansionFor(texts.name(game.baseGameSlug))}</span>
      )}
      <span className="note">{texts.meta(game)}</span>
      {withDetails && (
        <>
          <span className="note"><GamePlan game={game} short /></span>
          <span className={copies > 0 ? "note bold" : "note bold accent-text"}>
            {isAtHome(account, game.slug) ? t.game.atHome : t.game.copies(copies)}
          </span>
        </>
      )}
    </Link>
  );
}

/** Cover, name and one line of text. Used in lists and summaries. */
export function GameRow({ game, note, children }: { game: Game; note: ReactNode; children?: ReactNode }) {
  const { pick } = useI18n();
  return (
    <div className="row">
      <Cover game={game} size={56} />
      <span className="row-text"><span className="strong">{pick(game.name)}</span><span className="note">{note}</span></span>
      {children}
    </div>
  );
}
