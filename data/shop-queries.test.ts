import { beforeAll, expect, it } from "vitest";
import type { Shop } from "@/rules/types";
import { games } from "./sample/games";
import { pickupPoints } from "./sample/pickup-points";
import { plans } from "./sample/plans";
import { readShop } from "./shop-queries";
import { createTestDatabase } from "./test-database";

let shop: Shop;

beforeAll(async () => {
  const database = await createTestDatabase();
  shop = await readShop(async (query, values) => (await database.query<Record<string, unknown>>(query, values)).rows);
}, 30_000);

it("reads the same shop from the database as from the sample files", () => {
  expect(shop.games).toEqual(games);
  expect(shop.plans).toEqual(plans);
  expect(shop.pickupPoints).toEqual(pickupPoints);
});
