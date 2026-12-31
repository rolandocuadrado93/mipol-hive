import "server-only";
import { Pool } from "pg";

// The address and password of the database. They live in .env.local and in Vercel, never in the code.
const url = process.env.DATABASE_URL;

/** A few open connections that all the visits share. Null when there is no database. */
export const database = url ? new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 }) : null;
