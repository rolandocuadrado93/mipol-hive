// The only door to the shop's data. The screens ask here and do not know where it comes from.
import "server-only";
import { cache } from "react";
import type { Shop, User } from "@/rules/types";
import { getUser } from "./auth";
import { database } from "./database";
import { games } from "./sample/games";
import { pickupPoints } from "./sample/pickup-points";
import { plans } from "./sample/plans";
import { readShop } from "./shop-queries";

/** Guests see the boxes of their own demo shop; everyone else, the real ones. */
export const demoIdOf = (user: User | null) => (user?.isGuest ? user.profileId : null);

/** cache() makes sure we ask the database only once per visit, even if several parts of the page need it. */
export const getShop = cache(async (): Promise<Shop> => {
  if (!database) return { games, plans, pickupPoints }; // without a database, the sample files
  const [pool, user] = [database, await getUser()];
  return readShop(async (query, values) => (await pool.query(query, values)).rows, demoIdOf(user));
});

export async function getGame(slug: string) {
  const { games } = await getShop();
  return games.find((game) => game.slug === slug) ?? null;
}
