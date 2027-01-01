"use client";
import { useState } from "react";
import { GameRow } from "@/components/game";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { confirmReturn } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { findGame } from "@/rules/catalog";
import type { PendingReturn } from "@/rules/types";

function ReturnCard({ pending }: { pending: PendingReturn }) {
  const { t, format } = useI18n();
  const { shop } = useShop();
  const { isBusy, run, message } = useAction();
  const [isComplete, setIsComplete] = useState(false);
  /** null while nobody has reported a problem. */
  const [issue, setIssue] = useState<string | null>(null);
  const [keepsDeposit, setKeepsDeposit] = useState(false);
  const game = findGame(shop, pending.slug);
  if (!game) return null;

  const note = [
    pending.customer || t.profile.guest,
    pending.method === "home" ? t.store.home : t.store.pickupPoint,
    pending.daysLate > 0 && t.store.late(pending.daysLate),
  ].filter(Boolean).join(" · ");

  const checkIn = (problem: string | null) => run(() => confirmReturn(pending.id, problem, keepsDeposit));

  return (
    <li className="card">
      <GameRow game={game} note={note} />
      <label className="check"><input type="checkbox" checked={isComplete} onChange={(event) => setIsComplete(event.target.checked)} /><span>{t.store.complete}</span></label>
      <button type="button" className="button button-primary start" disabled={isBusy || !isComplete} onClick={() => checkIn(null)}>{t.store.confirm}</button>
      {issue === null ? (
        <button type="button" className="link start" onClick={() => setIssue("")}>{t.store.problem}</button>
      ) : (
        <>
          <label className="labeled"><span>{t.store.whatHappened}</span>
            <textarea className="field" rows={2} placeholder={t.store.example} value={issue} onChange={(event) => setIssue(event.target.value)} />
          </label>
          {pending.deposit > 0 && (
            <label className="check">
              <input type="checkbox" checked={keepsDeposit} onChange={(event) => setKeepsDeposit(event.target.checked)} />
              <span>{t.store.keepDeposit(format.money(pending.deposit))}</span>
            </label>
          )}
          <button type="button" className="button button-secondary start" disabled={isBusy || !issue.trim()} onClick={() => checkIn(issue.trim())}>{t.store.saveIssue}</button>
          <p className="note">{t.store.issueNote}</p>
        </>
      )}
      {message}
    </li>
  );
}

export function ReturnsScreen({ pending }: { pending: PendingReturn[] }) {
  const { t } = useI18n();
  const { user } = useShop();
  return (
    <main className="screen medium">
      <BackLink href="/profile">{t.store.back}</BackLink>
      <div><p className="eyebrow">{t.store.view}</p><h1 className="title-m">{t.store.title}</h1></div>
      <p className="note" role="status">{t.store.pending(pending.length)}</p>
      <ul className="rentals">{pending.map((one) => <ReturnCard key={one.id} pending={one} />)}</ul>
      {user?.isGuest && <p className="note">{t.store.note}</p>}
    </main>
  );
}
