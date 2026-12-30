"use client";
import { useI18n } from "@/i18n/provider";

export function TestCard() {
  const { t } = useI18n();
  return (
    <section className="group">
      <h2 className="eyebrow">{t.payment.method}</h2>
      <div className="option test-card">
        <span className="visa" aria-hidden="true">VISA</span>
        <span className="row-text"><span className="strong">{t.payment.testCard}</span><span className="note">{t.payment.notCharged}</span></span>
      </div>
    </section>
  );
}
