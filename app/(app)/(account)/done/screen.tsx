"use client";
import Link from "next/link";
import { useGameTexts } from "@/components/game";
import { HoneycombPattern, Sticker } from "@/components/hexagon";
import { useShop } from "@/components/shop-provider";
import { useI18n } from "@/i18n/provider";
import { pickupPointOf } from "@/rules/account";

export function DoneScreen() {
  const { t, pick, format } = useI18n();
  const { shop, account } = useShop();
  const { name } = useGameTexts();
  const order = account.lastOrder;
  const point = pickupPointOf(account, shop);

  const title = !order ? t.done.sticker
    : order.slugs.length > 1 ? t.done.onTheWay(order.slugs.length)
    : order.type === "plan" ? t.done.inPlan(name(order.slugs[0]))
    : t.done.forAWeek(name(order.slugs[0]));

  return (
    <main className="screen empty done">
      <HoneycombPattern cell={56} map={[" s#", "a# "]} style={{ position: "absolute", left: -48, bottom: -30 }} />
      <Sticker text={t.done.sticker} size={150} />
      <h1 className="title-m">{title}</h1>
      <p>{account.deliveryMethod === "home" ? t.done.home : point && t.done.point(pick(point.name))}</p>
      <p className="soft">{order?.dueOn ? t.done.singleReturn(format.dayAndMonth(order.dueOn)) : t.done.planReturn}</p>
      <div className="buttons centered">
        <Link className="button button-primary" href="/my-games">{t.done.seeMyGames}</Link>
        <Link className="button button-secondary" href="/catalog">{t.done.keepBrowsing}</Link>
      </div>
    </main>
  );
}
