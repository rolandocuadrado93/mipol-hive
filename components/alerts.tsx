"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { updateAccount } from "@/data/demo-account";
import { useI18n } from "@/i18n/provider";
import { closeAlert, readAlert } from "@/rules/account";
import { findGame } from "@/rules/catalog";
import type { Alert } from "@/rules/types";
import { Cover, useGameTexts } from "./game";
import { Icon } from "./icon";
import { useShop } from "./shop-provider";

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
      : alert.type === "deposit_released" ? "/my-games?tab=history"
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

function CloseButton({ alert }: { alert: Alert }) {
  const { t } = useI18n();
  return (
    <button type="button" className="icon-button" aria-label={t.alerts.dismiss} onClick={() => updateAccount((current) => closeAlert(current, alert.id))}>
      <Icon name="close" size={20} />
    </button>
  );
}

/** Alerts that stay on Home and My games until they are used or closed. */
export function PinnedAlerts() {
  const { account } = useShop();
  const textsOf = useAlertTexts();
  return account.alerts.filter((alert) => alert.isPinned).map((alert) => {
    const { title, text, action, href } = textsOf(alert);
    return (
      <div key={alert.id} className="pinned">
        <div className="row-between">
          <p><span className="strong">{title}</span><span>{text}</span></p>
          <CloseButton alert={alert} />
        </div>
        <Link className="strong" href={href} onClick={() => updateAccount((current) => readAlert(current, alert.id))}>{action} →</Link>
      </div>
    );
  });
}

const hidePush = () => updateAccount((current) => ({ ...current, pushId: null }));

/** A simulated push notification. It goes away by itself; the alert stays in the list. */
export function PushNotification() {
  const { t } = useI18n();
  const { shop, account } = useShop();
  const router = useRouter();
  const textsOf = useAlertTexts();
  const { pushId } = account;

  useEffect(() => {
    if (!pushId) return;
    const timer = setTimeout(hidePush, 6000);
    return () => clearTimeout(timer);
  }, [pushId]);

  const alert = account.alerts.find((one) => one.id === pushId);
  const game = alert && findGame(shop, alert.slug);
  if (!alert || !game) return null;
  const { title, text, href } = textsOf(alert);
  return (
    <div className="push" role="status">
      <button type="button" className="row" onClick={() => {
        updateAccount((current) => readAlert(current, alert.id));
        router.push(href);
      }}>
        <Cover game={game} size={44} />
        <span className="row-text"><span className="note">{t.alerts.push}</span><span className="strong">{title}</span><span className="note">{text}</span></span>
      </button>
      <button type="button" className="icon-button" aria-label={t.alerts.dismiss} onClick={hidePush}>
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}
