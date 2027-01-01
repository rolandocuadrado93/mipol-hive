"use client";
import { useI18n } from "@/i18n/provider";
import { useShop } from "./shop-provider";

/** With Stripe, the card is typed on their page; here we only say which one to use. */
export function TestCard() {
  const { t } = useI18n();
  const { user } = useShop();
  const usesStripe = user?.paysWithStripe === true;
  return (
    <section className="group">
      <h2 className="eyebrow">{t.payment.method}</h2>
      <div className="option test-card">
        <span className="visa" aria-hidden="true">VISA</span>
        <span className="row-text"><span className="strong">{usesStripe ? "4242 4242 4242 4242" : t.payment.testCard}</span><span className="note">{usesStripe ? t.payment.stripeNote : t.payment.notCharged}</span></span>
      </div>
    </section>
  );
}
