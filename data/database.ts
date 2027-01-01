import "server-only";
import { Pool } from "pg";
import type { Database } from "./account-queries";

// The address and password of the database. They live in .env.local and in Vercel, never in the code.
const url = process.env.DATABASE_URL;

/** A few open connections that all the visits share. Null when there is no database. */
export const database = url ? new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 }) : null;

/** Runs several steps as one: if any of them fails, it is as if none had happened. */
export async function transaction<T>(pool: Pool, steps: (db: Database) => Promise<T>) {
  const connection = await pool.connect();
  try {
    await connection.query("begin");
    const result = await steps(connection);
    await connection.query("commit");
    return result;
  } catch (error) {
    await connection.query("rollback");
    throw error;
  } finally {
    connection.release();
  }
}
