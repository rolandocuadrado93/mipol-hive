"use client";
// What each person has in the shop, saved in this browser. In the next stage this file will call the
// server instead; the screens will not have to change.
import { useSyncExternalStore } from "react";
import type { Account, User } from "@/rules/types";
import { guest, visitor } from "./sample/accounts";

const keyOf = (user: User | null) => `mipol-hive:${user?.id ?? "visitor"}`;
let key = "";
let account: Account = visitor;
const listeners = new Set<() => void>();

function load(from: string): Account | null {
  try {
    const saved = localStorage.getItem(from);
    return saved ? { ...visitor, ...JSON.parse(saved) } : null;
  } catch {
    return null; // Without storage, the demo still works until the page is reloaded.
  }
}

function save(to: string, value: Account) {
  try {
    localStorage.setItem(to, JSON.stringify(value));
  } catch {}
}

/** The first time we see someone: guests get games to play with; new members remember what they came for. */
function start(user: User | null): Account {
  if (!user) return visitor;
  if (user.isGuest) return guest(today());
  const before = load(keyOf(null)) ?? visitor;
  save(keyOf(null), visitor);
  return { ...visitor, signUp: { ...before.signUp, isPending: true } };
}

function read(user: User | null): Account {
  if (key !== keyOf(user)) {
    key = keyOf(user);
    const saved = load(key);
    account = saved ?? start(user);
    if (!saved) save(key, account);
  }
  return account;
}

/** Runs one of the rules on the account and saves the result. */
export function updateAccount(rule: (current: Account) => Account) {
  account = rule(account);
  save(key, account);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** The server cannot see what is saved in the browser, so it draws an empty account. */
export const useAccount = (user: User | null) => useSyncExternalStore(subscribe, () => read(user), () => visitor);

/** False on the server and during the first draw; true once this browser's account has been read. */
export const useIsReady = () => useSyncExternalStore(subscribe, () => true, () => false);

export function today() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Used when the account is deleted. */
export function forgetAccount() {
  try {
    localStorage.removeItem(key);
  } catch {}
}
