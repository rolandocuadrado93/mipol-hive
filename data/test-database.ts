import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

/** A real PostgreSQL in memory, loaded with the same files we ran in Neon. Only for the tests. */
export async function createTestDatabase() {
  const database = new PGlite();
  for (const file of ["01-schema.sql", "02-sample-data.sql", "03-accounts.sql", "04-rentals.sql", "05-deposits.sql", "06-payments.sql", "07-covers.sql", "08-weeks.sql"]) await database.exec(await readFile(`db/${file}`, "utf8"));
  return database;
}
