"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PinnedAlerts } from "@/components/alerts";
import { Cover, Tag, useGameTexts } from "@/components/game";
import { SectionHeader } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { requestReturn } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { extensionProblem, pickupPointOf } from "@/rules/account";
import { findGame } from "@/rules/catalog";
import type { Rental } from "@/rules/types";
import { Queue } from "./queue";

const TABS = ["home", "queue", "history"] as const;

function RentalCard({ rental }: { rental: Rental }) {
  const { t, pick, format } = useI18n();
  const { shop, account, today } = useShop();
  const router = useRouter();
  const { isBusy, run, message } = useAction();
  const game = findGame(shop, rental.slug);
  const point = pickupPointOf(account.delivery, shop);
  if (!game) return null;
  const isReturning = rental.returnMethod !== null;
  const problem = rental.type === "single" && !isReturning ? extensionProblem(rental, today) : null;

  return (
    <li className="card rental">
      <div className="row">
        <Cover game={game} size={64} />
        <div className="row-text">
          <span className="strong">{pick(game.name)}</span>
          <Tag tone={rental.type === "plan" ? "soft" : "outline"}>{rental.type === "plan" ? t.game.withYourPlan : t.game.single}</Tag>
        </div>
      </div>
      <p className="note bold">{isReturning ? t.myGames.returning : rental.dueOn ? t.myGames.returnBy(format.dayAndMonth(rental.dueOn)) : t.myGames.noDate}</p>
      {rental.deposit > 0 && <p className="comes-back">{t.myGames.deposit(format.money(rental.deposit))}</p>}
      {isReturning && (
        <p className="note">
          {rental.returnMethod === "home" ? t.myGames.pickupAtHome : point && t.myGames.dropOff(pick(point.name))}{" "}
          {rental.type === "plan" ? t.myGames.slotAfterCheck : t.myGames.depositAfterCheck}
        </p>
      )}
      <div className="buttons">
        {isReturning
          ? <button type="button" className="button button-secondary" disabled={isBusy} onClick={() => run(() => requestReturn(rental.slug, null))}>{t.myGames.cancelReturn}</button>
          : <button type="button" className="button button-secondary" onClick={() => router.push(`/my-games/return/${rental.slug}`)}>{t.myGames.return}</button>}
        {rental.type === "single" && !isReturning && !problem && <Link className="button button-secondary" href={`/my-games/extend/${rental.slug}`}>{t.myGames.extend}</Link>}
      </div>
      {problem && <p className="note">{t.extend.problems[problem]}</p>}
      {message}
    </li>
  );
}

function AtHome() {
  const { t } = useI18n();
  const { account } = useShop();
  if (account.rentals.length === 0) {
    return <div className="empty"><p>{t.myGames.empty}</p><Link className="button button-primary" href="/catalog">{t.myGames.goToCatalog}</Link></div>;
  }
  return (
    <>
      <p className="note">{t.home.gamesAtHome(account.rentals.length)}</p>
      <ul className="rentals">{account.rentals.map((rental) => <RentalCard key={rental.slug} rental={rental} />)}</ul>
    </>
  );
}

function History() {
  const { t, format } = useI18n();
  const { shop, account } = useShop();
  const { name } = useGameTexts();
  if (account.history.length === 0) return <p className="empty">{t.myGames.historyEmpty}</p>;
  return (
    <ul className="list">
      {account.history.map(({ slug, returnedOn }, i) => {
        const game = findGame(shop, slug);
        return game && (
          <li key={`${slug}-${i}`} className="list-row">
            <Cover game={game} size={48} />
            <span className="row-text"><span className="strong">{name(slug)}</span><span className="note">{format.monthAndYear(returnedOn)}</span></span>
            <Link className="link note" href={`/games/${slug}`}>{t.myGames.rentAgain}</Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MyGamesScreen() {
  const { t } = useI18n();
  const router = useRouter();
  // The open tab lives in the address (?tab=queue), so other pages can link straight to it.
  const search = useSearchParams();
  const wanted = search.get("tab");
  const tab = TABS.find((one) => one === wanted) ?? "home";
  return (
    <main className="screen medium">
      <SectionHeader title={t.myGames.title} />
      <PinnedAlerts />
      {search.get("payment") === "refunded" && <p className="pinned" role="status">{t.extend.refunded}</p>}
      <div className="tabs" role="group" aria-label={t.myGames.sections}>
        {TABS.map((one) => (
          <button key={one} type="button" aria-pressed={tab === one} onClick={() => router.replace(`/my-games?tab=${one}`, { scroll: false })}>{t.myGames.tabs[one]}</button>
        ))}
      </div>
      {tab === "home" && <AtHome />}
      {tab === "queue" && <Queue />}
      {tab === "history" && <History />}
    </main>
  );
}
