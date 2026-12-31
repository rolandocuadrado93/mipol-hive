"use client";
import { useState, useTransition } from "react";
import type { ActionProblem } from "@/data/actions";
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

  // The box is always there, even if empty, so screen readers announce the message when it appears.
  const message = <p className="problem" role="alert">{problem && t.actionProblems[problem]}</p>;
  return { isBusy, run, message };
}
