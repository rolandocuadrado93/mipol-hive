"use client";
// The demo account, saved in this browser. When accounts exist, this file will call the server
// instead; the screens will not have to change.
import { useSyncExternalStore } from "react";
import type { Account } from "@/rules/types";
import { visitor } from "./sample/accounts";

const KEY = "mipol-hive-demo-v2";
let account: Account = visitor;
let isLoaded = false;
const listeners = new Set<() => void>();

function read(): Account {
  if (!isLoaded) {
    isLoaded = true;
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) account = { ...visitor, ...JSON.parse(saved) };
    } catch {
      // Without storage, the demo still works until the page is reloaded.
    }
  }
  return account;
}

/** Runs one of the rules on the account and saves the result. */
export function updateAccount(rule: (current: Account) => Account) {
  account = rule(read());
  try {
    localStorage.setItem(KEY, JSON.stringify(account));
  } catch {}
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** The server does not know who is visiting, so it always draws the page for a visitor. */
export const useAccount = () => useSyncExternalStore(subscribe, read, () => visitor);

/** False on the server and during the first draw; true once this browser's account has been read. */
export const useIsReady = () => useSyncExternalStore(subscribe, () => true, () => false);

export function today() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
