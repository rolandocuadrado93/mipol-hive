// The only door to the shop's data. The screens ask here and do not know where it comes from.
// Today it reads the sample files; in the next stage these functions will query Neon.
import "server-only";
import type { Shop } from "@/rules/types";
import { games } from "./sample/games";
import { pickupPoints } from "./sample/pickup-points";
import { plans } from "./sample/plans";

export async function getShop(): Promise<Shop> {
  return { games, plans, pickupPoints };
}

export async function getGame(slug: string) {
  return games.find((game) => game.slug === slug) ?? null;
}
