"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useGameTexts } from "@/components/game";
import { HoneycombPattern, Sticker } from "@/components/hexagon";
import { useShop } from "@/components/shop-provider";
import { useI18n } from "@/i18n/provider";
import { pickupPointOf } from "@/rules/account";

export function DoneScreen() {
  const { t, pick, format } = useI18n();
  const { shop, account } = useShop();
  const { name } = useGameTexts();
  // The games come in the address (?games=azul,catan). Only the ones that were really rented are shown.
  const wanted = useSearchParams().get("games")?.split(",") ?? [];
  const rentals = account.rentals.filter((rental) => wanted.includes(rental.slug));
  const [first] = rentals;
  const point = pickupPointOf(account.delivery, shop);

  const title = !first ? t.done.sticker
    : rentals.length > 1 ? t.done.onTheWay(rentals.length)
    : first.type === "plan" ? t.done.inPlan(name(first.slug))
    : t.done.forWeeks(name(first.slug), first.weeks);

  return (
    <main className="screen empty done">
      <HoneycombPattern cell={56} map={[" s#", "a# "]} style={{ position: "absolute", left: -48, bottom: -30 }} />
      <Sticker text={t.done.sticker} size={150} />
      <h1 className="title-m">{title}</h1>
      <p>{account.delivery.method === "home" ? t.done.home : point && t.done.point(pick(point.name))}</p>
      <p className="soft">{first?.dueOn ? t.done.singleReturn(format.dayAndMonth(first.dueOn)) : t.done.planReturn}</p>
      <div className="buttons centered">
        <Link className="button button-primary" href="/my-games">{t.done.seeMyGames}</Link>
        <Link className="button button-secondary" href="/catalog">{t.done.keepBrowsing}</Link>
      </div>
    </main>
  );
}
