"use client";
import Link from "next/link";
import { useOptimistic, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Cover, Slots } from "@/components/game";
import { Icon } from "@/components/icon";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { orderQueue, setQueued } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { freeSlots, move, nextShipment, planRentals, queuedGames, queueStatus } from "@/rules/account";

const ROW_HEIGHT = 84; // the same as .queue-row in globals.css

export function Queue() {
  const { t, pick, format } = useI18n();
  const { shop, account: saved, plan } = useShop();
  const { run, message } = useAction();
  // The new order shows at once, without waiting for the server. If saving fails, the list goes back to how it was.
  const [queue, showQueue] = useOptimistic(saved.queue);
  const account = { ...saved, queue };
  const list = useRef<HTMLUListElement>(null);
  /** While dragging: which row, where the finger started and how far it has moved. */
  const [drag, setDrag] = useState<{ from: number; startY: number; distance: number } | null>(null);

  if (!plan) {
    return <div className="empty"><p>{t.myGames.noQueue}</p><Link className="button button-primary" href="/profile">{t.home.seePlans}</Link></div>;
  }

  const games = queuedGames(account, shop);
  const next = nextShipment(account, shop);
  const free = freeSlots(account, shop);
  const summary = account.isPaused ? t.home.paused
    : free === 0 ? t.myGames.noSlots
    : games.length === 0 ? t.myGames.addToQueue
    : next.length === 0 ? t.myGames.noneAvailable
    : t.myGames.willSend(format.list(next.map((game) => pick(game.name))));

  const save = (slugs: string[]) => run(() => {
    showQueue(slugs);
    return orderQueue(slugs);
  });
  const remove = (slug: string) => run(() => {
    showQueue(queue.filter((one) => one !== slug));
    return setQueued(slug, false);
  });

  const target = (from: number, distance: number) =>
    Math.max(0, Math.min(games.length - 1, from + Math.round(distance / ROW_HEIGHT)));

  /** How far each row moves on screen while another one passes over it. */
  function offset(row: number) {
    if (!drag) return 0;
    if (row === drag.from) return drag.distance;
    const to = target(drag.from, drag.distance);
    if (row > drag.from && row <= to) return -ROW_HEIGHT;
    if (row < drag.from && row >= to) return ROW_HEIGHT;
    return 0;
  }

  const handle = (row: number) => ({
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      event.currentTarget.setPointerCapture(event.pointerId);
      setDrag({ from: row, startY: event.clientY, distance: 0 });
    },
    onPointerMove(event: PointerEvent) {
      if (drag) setDrag({ ...drag, distance: event.clientY - drag.startY });
    },
    onPointerUp(event: PointerEvent) {
      const to = drag ? target(drag.from, event.clientY - drag.startY) : 0;
      if (drag && to !== drag.from) save(move(queue, drag.from, to));
      setDrag(null);
    },
    onPointerCancel: () => setDrag(null),
    onKeyDown(event: KeyboardEvent) {
      const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
      if (step === 0) return;
      event.preventDefault();
      if (row + step < 0 || row + step >= games.length) return;
      save(move(queue, row, row + step));
      requestAnimationFrame(() => list.current?.querySelectorAll<HTMLElement>(".grip")[row + step]?.focus());
    },
  });

  return (
    <>
      <section className="card">
        <div className="row-between">
          <h2 className="title-s">{t.myGames.available(free, plan.maxGames)}</h2>
          <Slots used={planRentals(account).length} max={plan.maxGames} />
        </div>
        <p className="note">{summary}</p>
        {next.length > 0
          ? <Link className="button button-primary start" href="/delivery">{t.myGames.sendGames}</Link>
          : <button type="button" className="button button-primary start" disabled>{t.myGames.sendGames}</button>}
      </section>
      {message}
      {games.length > 1 && <p className="note">{t.myGames.dragHelp}</p>}
      <ul ref={list}>
        {games.map((game, row) => {
          const status = queueStatus(account, shop, game);
          const name = pick(game.name);
          const isDragged = drag?.from === row;
          return (
            <li key={game.slug} className="queue-row" data-available={status === "available"} data-dragged={isDragged}
              style={{ transform: `translateY(${offset(row)}px)`, transition: drag && !isDragged ? "transform .18s ease" : "none" }}>
              <button type="button" className="grip" aria-label={t.myGames.moveLabel(name, row + 1, games.length)} {...handle(row)}>
                <Icon name="grip" size={22} />
              </button>
              <Cover game={game} size={48} />
              <Link className="row-text" href={`/games/${game.slug}`}>
                <span className="strong">{name}</span>
                <span className="status">{t.myGames.status[status]}</span>
              </Link>
              <button type="button" className="link note" aria-label={t.myGames.removeLabel(name)}
                onClick={() => remove(game.slug)}>{t.myGames.remove}</button>
            </li>
          );
        })}
      </ul>
      {games.length === 0 && <p className="empty">{t.myGames.queueEmpty}</p>}
    </>
  );
}
