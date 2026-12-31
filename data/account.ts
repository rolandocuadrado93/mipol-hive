// The door to what each person has. The screens ask here to read; to change something, they use data/actions.ts.
import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Account, PendingReturn, Wanted } from "@/rules/types";
import { readAccount, readPendingReturns } from "./account-queries";
import { getUser } from "./auth";
import { database } from "./database";
import { visitor } from "./sample/visitor";
import { demoIdOf } from "./shop";
import { today } from "./today";
import { parseWanted, wantedCookie } from "./wanted";

export const getAccount = cache(async (): Promise<Account> => {
  const user = await getUser();
  return user && database ? readAccount(database, user.profileId, today()) : visitor;
});

/** What the store dashboard shows, or null if this person cannot open it. */
export async function getPendingReturns(): Promise<PendingReturn[] | null> {
  const user = await getUser();
  if (!user?.hasDashboard || !database) return null;
  return readPendingReturns(database, demoIdOf(user), user.profileId, today());
}

export const getWanted = async (): Promise<Wanted | null> => parseWanted((await cookies()).get(wantedCookie)?.value);
