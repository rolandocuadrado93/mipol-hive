"use client";
// The login as seen from the browser: it calls /api/auth.
import { anonymousClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { Dictionary } from "@/i18n/en";
import type { User } from "@/rules/types";

const client = createAuthClient({ plugins: [anonymousClient()] });

export type SignInProblem = keyof Dictionary["signInProblems"];
type Failure = { code?: string; status: number } | null;

function problemOf(error: Failure): SignInProblem | null {
  if (!error) return null;
  if (error.status === 429) return "tooMany";
  if (error.code?.startsWith("USER_ALREADY_EXISTS")) return "taken";
  if (error.code === "GAMES_TO_RETURN") return "gamesToReturn";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD") return "wrong";
  return "other";
}

/** Each function returns null if it went well, or the problem to show. */
async function attempt(action: () => Promise<{ error: Failure }>): Promise<SignInProblem | null> {
  try {
    return problemOf((await action()).error);
  } catch {
    return "other"; // no connection
  }
}

export const signUp = (name: string, email: string, password: string) => attempt(() => client.signUp.email({ name, email, password }));

export const signIn = (email: string, password: string) => attempt(() => client.signIn.email({ email, password }));

export const signInAsGuest = () => attempt(() => client.signIn.anonymous());

/** Leaves for Google, which sends the person back to one of these addresses. */
export const signInWithGoogle = (goTo: string) =>
  attempt(() => client.signIn.social({ provider: "google", callbackURL: goTo, newUserCallbackURL: "/welcome/plan", errorCallbackURL: "/login" }));

/** A guest cannot come back, so their account is deleted when they leave. */
export const signOut = (user: User) => attempt(() => (user.isGuest ? client.deleteAnonymousUser() : client.signOut()));

export const deleteAccount = () => attempt(() => client.deleteUser());

/** Loads the page again from the server, which already knows about the new session. */
export const openPage = (address: string) => window.location.assign(address);
