// The only door to the shop's data. The screens ask here and do not know where it comes from.
import "server-only";
import { neon } from "@neondatabase/serverless";
import { cache } from "react";
import type { Shop } from "@/rules/types";
import { readShop } from "./neon";
import { games } from "./sample/games";
import { pickupPoints } from "./sample/pickup-points";
import { plans } from "./sample/plans";

/** cache() makes sure we ask the database only once per visit, even if several parts of the page need it. */
export const getShop = cache(async (): Promise<Shop> => {
  // The address and password of the database. It lives in .env.local and in Vercel, never in the code.
  const url = process.env.DATABASE_URL;
  if (!url) return { games, plans, pickupPoints }; // without a database, the sample files

  const sql = neon(url);
  return readShop((query) => sql.query(query));
});

export async function getGame(slug: string) {
  const { games } = await getShop();
  return games.find((game) => game.slug === slug) ?? null;
}
