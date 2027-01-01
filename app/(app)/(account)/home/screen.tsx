"use client";
import Link from "next/link";
import { BellLink, PinnedAlerts } from "@/components/alerts";
import { DueSoon } from "@/components/due-soon";
import { Cover, GameCard, Slots, useGameTexts } from "@/components/game";
import { HoneycombPattern } from "@/components/hexagon";
import { Logo } from "@/components/logo";
import { useShop } from "@/components/shop-provider";
import { useI18n } from "@/i18n/provider";
import { freeSlots, nextShipment, planRentals } from "@/rules/account";
import { findGame, weeklyPrice } from "@/rules/catalog";

const MOST_RENTED = ["azul", "codenames", "catan"];

/** The card at the top: how many games are at home and the most useful next step. */
function PlanCard() {
  const { t, pick } = useI18n();
  const { shop, account, plan } = useShop();
  const used = planRentals(account).length;
  const free = freeSlots(account, shop);
  const next = nextShipment(account, shop);
  const canReturn = planRentals(account).some((rental) => !rental.returnMethod);

  const situation = !plan ? t.home.noPlan
    : account.isPaused ? t.home.paused
    : free > 0 ? t.home.freeSlots(free) : t.home.full;

  const [label, href] = !plan ? [t.home.seePlans, "/profile"]
    : account.isPaused ? [t.home.resume, "/profile"]
    : next.length > 0 ? [t.home.requestDelivery, "/delivery"]
    : free > 0 ? (account.queue.length > 0 ? [t.home.seeQueue, "/my-games?tab=queue"] : [t.home.chooseGame, "/catalog"])
    : [canReturn ? t.home.returnGame : t.home.seeReturn, "/my-games"];

  return (
    <section className="card plan-card">
      <h2 className="eyebrow">{plan ? t.home.yourPlan(pick(plan.name)) : t.plan.none}</h2>
      <div className="row-between">
        <p className="title-s">{plan ? t.home.slots(used, plan.maxGames) : t.home.gamesAtHome(account.rentals.length)}</p>
        {plan && <Slots used={used} max={plan.maxGames} />}
      </div>
      <p className="soft">{situation} {next.length > 0 && t.home.next(pick(next[0].name))}</p>
      <Link className="button button-primary start" href={href}>{label}</Link>
    </section>
  );
}

export function HomeScreen() {
  const { t, pick, format } = useI18n();
  const { shop, user, today } = useShop();
  const { meta } = useGameTexts();
  const biggest = shop.plans.reduce((a, b) => (b.maxWeight > a.maxWeight ? b : a));
  const firstName = user?.name.split(/\s+/)[0] ?? "";

  return (
    <main className="screen home">
      <div className="mobile-header"><Logo /><BellLink /></div>
      <div className="greeting">
        <p className="note">{format.fullDay(today)}</p>
        <h1 className="title-m">{t.home.hello(firstName)}</h1>
        <PinnedAlerts />
        <DueSoon />
      </div>
      <PlanCard />
      <section className="arrivals">
        <div className="row-between">
          <h2 className="title-s">{t.home.newArrivals}</h2>
          <Link className="link note" href="/catalog">{t.home.seeAll}</Link>
        </div>
        <div className="carousel">{shop.games.filter((game) => game.isNew).map((game) => <GameCard key={game.slug} game={game} />)}</div>
      </section>
      <section className="top-rented">
        <h2 className="title-s">{t.home.mostRented}</h2>
        <ul className="list">
          {MOST_RENTED.map((slug) => findGame(shop, slug)).filter((game) => game !== undefined).map((game) => (
            <li key={game.slug}>
              <Link className="list-row" href={`/games/${game.slug}`}>
                <Cover game={game} size={56} />
                <span className="row-text"><span className="strong">{pick(game.name)}</span><span className="note">{meta(game)}</span></span>
                <span className="note bold">{t.home.perWeek(format.money(weeklyPrice(game.weight)))}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="banner">
        <HoneycombPattern cell={48} map={[" a#", "#a "]} style={{ position: "absolute", right: -28, bottom: -22 }} />
        <h2><span className="eyebrow">{t.plan.name(pick(biggest.name))}</span><span className="title-s">{t.home.bannerTitle}</span></h2>
        <p>{t.home.bannerText}</p>
        <Link className="button button-sticker" href="/profile">{t.home.seePlans}</Link>
      </section>
    </main>
  );
}
