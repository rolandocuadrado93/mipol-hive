"use client";
import { useState, useTransition } from "react";
import type { ActionProblem, PaymentPage } from "@/data/actions";
import { openPage } from "@/data/auth-client";
import { useI18n } from "@/i18n/provider";

/** Asks the server for a change. It knows if it is on its way, and shows a message if it could not be done. */
export function useAction() {
  const { t } = useI18n();
  const [isBusy, start] = useTransition();
  const [problem, setProblem] = useState<ActionProblem>(null);

  function run(action: () => Promise<ActionProblem>, whenDone?: () => void) {
    start(async () => {
      const result = await action().catch(() => "other" as const); // no connection
      start(() => setProblem(result));
      if (!result) whenDone?.();
    });
  }

  /** Leaves for the Stripe page. */
  const pay = (open: () => Promise<PaymentPage>) => run(async () => {
    const page = await open();
    if ("problem" in page) return page.problem;
    // If they come back with the Back button, the browser may show this page frozen as it was: load it again.
    window.addEventListener("pageshow", (event) => event.persisted && window.location.reload());
    openPage(page.url);
    return new Promise<never>(() => {}); // stay busy until the new page appears
  });

  // The box is always there, even if empty, so screen readers announce the message when it appears.
  const message = <p className="problem" role="alert">{problem && t.actionProblems[problem]}</p>;
  return { isBusy, run, pay, message };
}
