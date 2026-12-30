"use client";
// What we show while something loads, fails or is not there.
import Link from "next/link";
import { useI18n } from "@/i18n/provider";
import { HoneycombPattern } from "./hexagon";

export function LoadingScreen() {
  const { t } = useI18n();
  return (
    <main className="screen" aria-busy="true">
      <p className="sr" role="status">{t.problems.loading}</p>
      <div className="bone bone-title" />
      <div className="bone bone-card" />
      <div className="grid">{[1, 2, 3, 4].map((n) => <div key={n} className="bone bone-game" />)}</div>
    </main>
  );
}

export function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <main className="screen empty">
      <HoneycombPattern cell={56} map={["#o", " s"]} />
      <h1 className="title-m">{t.problems.errorTitle}</h1>
      <p>{t.problems.errorText}</p>
      <button type="button" className="button button-primary" onClick={onRetry}>{t.problems.retry}</button>
    </main>
  );
}

export function NotFoundScreen() {
  const { t } = useI18n();
  return (
    <main className="screen empty">
      <HoneycombPattern cell={56} map={["#o", " s"]} />
      <h1 className="title-m">{t.problems.notFoundTitle}</h1>
      <p>{t.problems.notFoundText}</p>
      <Link className="button button-primary" href="/catalog">{t.landing.browse}</Link>
    </main>
  );
}
