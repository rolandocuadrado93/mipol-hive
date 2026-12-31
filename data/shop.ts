// The only door to the shop's data. The screens ask here and do not know where it comes from.
import "server-only";
import { cache } from "react";
import type { Shop } from "@/rules/types";
import { database } from "./database";
import { games } from "./sample/games";
import { pickupPoints } from "./sample/pickup-points";
import { plans } from "./sample/plans";
import { readShop } from "./shop-queries";

/** cache() makes sure we ask the database only once per visit, even if several parts of the page need it. */
export const getShop = cache(async (): Promise<Shop> => {
  if (!database) return { games, plans, pickupPoints }; // without a database, the sample files
  const pool = database;
  return readShop(async (query) => (await pool.query(query)).rows);
});

export async function getGame(slug: string) {
  const { games } = await getShop();
  return games.find((game) => game.slug === slug) ?? null;
}
