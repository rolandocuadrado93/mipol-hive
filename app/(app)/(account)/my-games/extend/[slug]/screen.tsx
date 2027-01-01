"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { NotFoundScreen } from "@/components/state-screens";
import { TestCard } from "@/components/test-card";
import { useAction } from "@/components/use-action";
import { WeekPicker } from "@/components/week-picker";
import { extendRental, startExtensionPayment } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { addDays, extensionProblem } from "@/rules/account";
import { MAX_WEEKS, weeksPrice } from "@/rules/catalog";
import type { Game } from "@/rules/types";

export function ExtendScreen({ game }: { game: Game }) {
  const { t, pick, format } = useI18n();
  const { user, account, today } = useShop();
  const router = useRouter();
  const { isBusy, run, pay: payWithStripe, message } = useAction();
  const [chosen, setChosen] = useState(1);
  const rental = account.rentals.find((one) => one.slug === game.slug);
  if (!rental?.dueOn) return <NotFoundScreen />;

  const problem = extensionProblem(rental, today);
  const max = MAX_WEEKS - rental.weeks;
  const weeks = Math.min(chosen, Math.max(1, max));
  const price = format.money(weeksPrice(game, weeks));

  const pay = () => user?.paysWithStripe
    ? payWithStripe(() => startExtensionPayment(game.slug, weeks))
    : run(() => extendRental(game.slug, weeks), () => router.push("/my-games"));

  return (
    <main className="screen narrow">
      <BackLink href="/my-games">{t.myGames.title}</BackLink>
      <h1 className="title-m">{t.extend.title(pick(game.name))}</h1>
      <p>{t.myGames.returnBy(format.dayAndMonth(rental.dueOn))}</p>
      {problem ? (
        <>
          <p className="soft">{t.extend.problems[problem]}</p>
          <Link className="button button-primary start" href={`/my-games/return/${game.slug}`}>{t.myGames.return}</Link>
        </>
      ) : (
        <>
          <WeekPicker title={t.extend.howMany} max={max} weeks={weeks} onChange={setChosen} />
          <p className="note">{t.extend.limit(MAX_WEEKS)}</p>
          <dl className="card receipt" aria-live="polite">
            <div><dt>{t.extend.newDate}</dt><dd className="strong">{format.dayAndMonth(addDays(rental.dueOn, weeks * 7))}</dd></div>
            <div><dt className="strong">{t.payment.total}</dt><dd className="title-s">{price}</dd></div>
          </dl>
          <TestCard />
          {message}
          <div className="actions">
            <button type="button" className="button button-primary button-large" disabled={isBusy} onClick={pay}>{t.payment.pay(price)}</button>
          </div>
        </>
      )}
    </main>
  );
}
