"use client";
// Pieces shared by the pages where people log in.
import { useState } from "react";
import { openPage, signInAsGuest, signInWithGoogle, type SignInProblem } from "@/data/auth-client";
import { useI18n } from "@/i18n/provider";
import { useShop } from "./shop-provider";

export function ProblemMessage({ problem }: { problem: SignInProblem | null }) {
  const { t } = useI18n();
  // The box is always there, even if empty, so screen readers announce the message when it appears.
  return <p className="problem" role="alert">{problem && t.signInProblems[problem]}</p>;
}

/** Runs a login, remembers if it is on its way and shows the problem if it fails. */
export function useSignIn() {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<SignInProblem | null>(null);

  async function run(action: () => Promise<SignInProblem | null>, goTo: string | null) {
    setIsBusy(true);
    setProblem(null);
    const failure = await action();
    if (failure) {
      setProblem(failure);
      setIsBusy(false);
    } else if (goTo) openPage(goTo);
  }

  return { isBusy, problem, run };
}

/** Opens the demo, with games at home and in the queue. */
export function GuestButton({ className }: { className: string }) {
  const { t } = useI18n();
  const { user } = useShop();
  const { isBusy, problem, run } = useSignIn();
  return (
    <>
      <button type="button" className={className} disabled={isBusy} onClick={() => (user ? openPage("/home") : run(signInAsGuest, "/home"))}>{t.landing.guest}</button>
      <ProblemMessage problem={problem} />
    </>
  );
}

export function GoogleButton({ goTo }: { goTo: string }) {
  const { t } = useI18n();
  const { isBusy, problem, run } = useSignIn();
  return (
    <>
      <button type="button" className="button button-secondary button-large" disabled={isBusy} onClick={() => run(() => signInWithGoogle(goTo), null)}>{t.register.google}</button>
      <ProblemMessage problem={problem} />
    </>
  );
}
