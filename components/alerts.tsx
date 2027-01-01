"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readAlert, unpinAlert } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { findGame } from "@/rules/catalog";
import type { Alert } from "@/rules/types";
import { Cover, useGameTexts } from "./game";
import { Icon } from "./icon";
import { useShop } from "./shop-provider";
import { useAction } from "./use-action";

/** The words of an alert and where it leads. Only its type is saved, so it can change language. */
export function useAlertTexts() {
  const { t } = useI18n();
  const { account, plan } = useShop();
  const texts = useGameTexts();
  return (alert: Alert) => {
    const words = t.alerts[alert.type];
    const isQueued = plan !== null && account.queue.includes(alert.slug);
    const toQueue = alert.type === "slot_free" || (alert.type === "copy_available" && isQueued);
    const href = toQueue ? "/my-games?tab=queue"
      : alert.type === "deposit_released" || alert.type === "deposit_kept" ? "/my-games?tab=history"
      : alert.type === "at_pickup_point" ? "/my-games"
      : `/games/${alert.slug}`;
    return {
      title: words.title(texts.name(alert.slug)),
      text: alert.type === "copy_available" && isQueued ? t.alerts.copyInQueue : words.text,
      action: toQueue ? t.alerts.slot_free.action : words.action,
      href,
    };
  };
}

export function BellLink() {
  const { t } = useI18n();
  const { account } = useShop();
  const unread = account.alerts.filter((alert) => !alert.isRead).length;
  return (
    <Link className="icon-button" href="/alerts" aria-label={t.alerts.bell(unread)}>
      <Icon name="bell" />
      {unread > 0 && <span className="dot" />}
    </Link>
  );
}

/** Alerts that stay on Home and My games until they are used or closed. */
export function PinnedAlerts() {
  const { t } = useI18n();
  const { account } = useShop();
  const textsOf = useAlertTexts();
  const { isBusy, run, message } = useAction();
  const pinned = account.alerts.filter((alert) => alert.isPinned);
  if (pinned.length === 0) return null;
  return (
    <>
      {pinned.map((alert) => {
        const { title, text, action, href } = textsOf(alert);
        return (
          <div key={alert.id} className="pinned">
            <div className="row-between">
              <p><span className="strong">{title}</span><span>{text}</span></p>
              <button type="button" className="icon-button" aria-label={t.alerts.dismiss} disabled={isBusy} onClick={() => run(() => unpinAlert(alert.id))}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <Link className="strong" href={href} onClick={() => run(() => readAlert(alert.id))}>{action} →</Link>
          </div>
        );
      })}
      {message}
    </>
  );
}

/** A simulated push notification for alerts that arrive while the page is open. It goes away by itself; the alert stays in the list. */
export function PushNotification() {
  const { t } = useI18n();
  const { shop, account } = useShop();
  const router = useRouter();
  const textsOf = useAlertTexts();
  const { run } = useAction();
  const newest = account.alerts[0]?.id ?? null;
  /** The last alert that was already shown or closed. */
  const [seen, setSeen] = useState(newest);

  useEffect(() => {
    if (newest === seen) return;
    const timer = setTimeout(() => setSeen(newest), 6000);
    return () => clearTimeout(timer);
  }, [newest, seen]);

  const alert = newest === seen ? undefined : account.alerts[0];
  const game = alert && findGame(shop, alert.slug);
  if (!alert || !game) return null;
  const { title, text, href } = textsOf(alert);
  return (
    <div className="push" role="status">
      <button type="button" className="row" onClick={() => {
        setSeen(newest);
        run(() => readAlert(alert.id));
        router.push(href);
      }}>
        <Cover game={game} size={44} />
        <span className="row-text"><span className="note">{t.alerts.push}</span><span className="strong">{title}</span><span className="note">{text}</span></span>
      </button>
      <button type="button" className="icon-button" aria-label={t.alerts.dismiss} onClick={() => setSeen(newest)}>
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}
