import "server-only";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { defaultLocale, dictionaries, isLocale, localeCookie } from "./config";
import type { Dictionary } from "./en";

/** The language is kept in a cookie, so the server can already draw the page in the right one. */
export async function getLocale() {
  const saved = (await cookies()).get(localeCookie)?.value;
  return isLocale(saved) ? saved : defaultLocale;
}

export const pageTitle = (key: keyof Dictionary["titles"]) => async (): Promise<Metadata> => ({
  title: dictionaries[await getLocale()].titles[key],
});
