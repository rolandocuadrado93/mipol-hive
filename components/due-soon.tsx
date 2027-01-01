"use client";
import Link from "next/link";
import { useI18n } from "@/i18n/provider";
import { daysBetween, dueSoon, extensionProblem } from "@/rules/account";
import { useGameTexts } from "./game";
import { useShop } from "./shop-provider";

/** On Home, the single rentals that end in a few days or are already late. */
export function DueSoon() {
  const { t, format } = useI18n();
  const { account, today } = useShop();
  const { name } = useGameTexts();
  return dueSoon(account, today).map((rental) => {
    const days = daysBetween(today, rental.dueOn);
    const problem = extensionProblem(rental, today);
    return (
      <section key={rental.slug} className="card due-soon">
        <div>
          <h2 className="strong">{t.due.title(name(rental.slug), days)}</h2>
          <p className="note">{days < 0 ? t.due.late(format.dayAndMonth(rental.dueOn)) : problem ? t.extend.problems[problem] : t.due.until(format.dayAndMonth(rental.dueOn))}</p>
        </div>
        <div className="buttons">
          {!problem && <Link className="button button-primary" href={`/my-games/extend/${rental.slug}`}>{t.myGames.extend}</Link>}
          <Link className="button button-secondary" href={`/my-games/return/${rental.slug}`}>{t.myGames.return}</Link>
        </div>
      </section>
    );
  });
}
