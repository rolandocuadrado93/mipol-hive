"use client";
import { useState } from "react";
import { GameRow } from "@/components/game";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { today, updateAccount } from "@/data/demo-account";
import { useI18n } from "@/i18n/provider";
import { confirmOtherReturn, confirmReturn } from "@/rules/account";
import { findGame } from "@/rules/catalog";
import type { Method } from "@/rules/types";

type PendingReturn = { slug: string; customer: string; method: Method; daysLate: number; isMine: boolean };

function ReturnCard({ pending }: { pending: PendingReturn }) {
  const { t } = useI18n();
  const { shop } = useShop();
  const [isComplete, setIsComplete] = useState(false);
  /** null while nobody has reported a problem. */
  const [issue, setIssue] = useState<string | null>(null);
  const game = findGame(shop, pending.slug);
  if (!game) return null;

  const note = [
    pending.customer,
    pending.method === "home" ? t.store.home : t.store.pickupPoint,
    pending.daysLate > 0 && t.store.late(pending.daysLate),
  ].filter(Boolean).join(" · ");

  const checkIn = (problem: string | null) =>
    updateAccount((current) =>
      pending.isMine
        ? confirmReturn(current, pending.slug, problem, today())
        : confirmOtherReturn(current, shop, pending.slug, problem, today()),
    );

  return (
    <li className="card">
      <GameRow game={game} note={note} />
      <label className="check"><input type="checkbox" checked={isComplete} onChange={(event) => setIsComplete(event.target.checked)} /><span>{t.store.complete}</span></label>
      <button type="button" className="button button-primary start" disabled={!isComplete} onClick={() => checkIn(null)}>{t.store.confirm}</button>
      {issue === null ? (
        <button type="button" className="link start" onClick={() => setIssue("")}>{t.store.problem}</button>
      ) : (
        <>
          <label className="labeled"><span>{t.store.whatHappened}</span>
            <textarea className="field" rows={2} placeholder={t.store.example} value={issue} onChange={(event) => setIssue(event.target.value)} />
          </label>
          <button type="button" className="button button-secondary start" disabled={!issue.trim()} onClick={() => checkIn(issue.trim())}>{t.store.saveIssue}</button>
          <p className="note">{t.store.issueNote}</p>
        </>
      )}
    </li>
  );
}

export function ReturnsScreen() {
  const { t } = useI18n();
  const { user, account } = useShop();
  const mine = account.rentals.flatMap((rental) =>
    rental.returnMethod ? [{ slug: rental.slug, customer: user?.name || t.profile.guest, method: rental.returnMethod, daysLate: 0, isMine: true }] : [],
  );
  const pending: PendingReturn[] = [...mine, ...account.otherReturns.map((one) => ({ ...one, isMine: false }))];

  return (
    <main className="screen medium">
      <BackLink href="/profile">{t.store.back}</BackLink>
      <div><p className="eyebrow">{t.store.view}</p><h1 className="title-m">{t.store.title}</h1></div>
      <p className="note" role="status">{t.store.pending(pending.length)}</p>
      <ul className="rentals">{pending.map((one) => <ReturnCard key={`${one.isMine}-${one.slug}`} pending={one} />)}</ul>
      <p className="note">{t.store.note}</p>
    </main>
  );
}
