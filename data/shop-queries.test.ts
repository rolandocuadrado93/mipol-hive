import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, it } from "vitest";
import type { Shop } from "@/rules/types";
import { readShop } from "./shop-queries";
import { games } from "./sample/games";
import { pickupPoints } from "./sample/pickup-points";
import { plans } from "./sample/plans";

let shop: Shop;

// A real PostgreSQL in memory, loaded with the same files we ran in Neon.
beforeAll(async () => {
  const database = new PGlite();
  for (const file of ["01-schema.sql", "02-sample-data.sql", "03-accounts.sql"]) await database.exec(await readFile(`db/${file}`, "utf8"));
  shop = await readShop(async (query) => (await database.query<Record<string, unknown>>(query)).rows);
}, 30_000);

it("reads the same shop from the database as from the sample files", () => {
  expect(shop.games).toEqual(games);
  expect(shop.plans).toEqual(plans);
  expect(shop.pickupPoints).toEqual(pickupPoints);
});
