"use client";
import { useRouter } from "next/navigation";
import { useAlertTexts } from "@/components/alerts";
import { Cover } from "@/components/game";
import { BackLink } from "@/components/nav";
import { useShop } from "@/components/shop-provider";
import { useAction } from "@/components/use-action";
import { readAlert, readAllAlerts } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { addDays } from "@/rules/account";
import { findGame } from "@/rules/catalog";

export function AlertsScreen() {
  const { t, format } = useI18n();
  const { shop, account, today } = useShop();
  const { isBusy, run, message } = useAction();
  const textsOf = useAlertTexts();
  const router = useRouter();
  const when = (date: string) => (date === today ? t.alerts.today : date === addDays(today, -1) ? t.alerts.yesterday : format.dayAndMonth(date));

  return (
    <main className="screen medium">
      <BackLink href="/home">{t.nav.home}</BackLink>
      <div className="row-between">
        <h1 className="title-m">{t.alerts.title}</h1>
        {account.alerts.some((alert) => !alert.isRead) && (
          <button type="button" className="link note" disabled={isBusy} onClick={() => run(readAllAlerts)}>{t.alerts.readAll}</button>
        )}
      </div>
      {message}
      {account.alerts.length === 0 && <p className="empty">{t.alerts.empty}</p>}
      <ul className="alert-list">
        {account.alerts.map((alert) => {
          const game = findGame(shop, alert.slug);
          const { title, text, href } = textsOf(alert);
          return game && (
            <li key={alert.id} data-unread={!alert.isRead}>
              <button type="button" className="row" onClick={() => {
                run(() => readAlert(alert.id));
                router.push(href);
              }}>
                <Cover game={game} size={48} />
                <span className="row-text"><span className="alert-title">{title}</span><span className="note">{text}</span><span className="note">{when(alert.createdOn)}</span></span>
                {!alert.isRead && <span className="unread"><span className="sr">{t.alerts.unread}</span></span>}
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
