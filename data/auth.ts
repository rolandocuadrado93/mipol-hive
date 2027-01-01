// Accounts and sessions, on the server. Better Auth stores a hash of each password, never the password, and checks who is who.
import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { anonymous } from "better-auth/plugins";
import { headers } from "next/headers";
import { cache } from "react";
import { canDeleteAccount } from "@/rules/account";
import type { User } from "@/rules/types";
import { readAccount, setUpGuest } from "./account-queries";
import { database, transaction } from "./database";
import { siteURL } from "./site";
import { deleteCustomer, hasStripe } from "./stripe";
import { today } from "./today";

const { BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

const google = GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET } : null;

/** The login pages use it to offer only what is ready. */
export const signInOptions = { isReady: Boolean(database && BETTER_AUTH_SECRET), hasGoogle: google !== null };

function createAuth(pool: NonNullable<typeof database>) {
  return betterAuth({
    database: pool,
    secret: BETTER_AUTH_SECRET,
    baseURL: siteURL,
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    socialProviders: google ? { google: { ...google, prompt: "select_account" } } : {},
    plugins: [anonymous()], // guests: a real session without email or password
    account: {
      // Emails are not verified yet, so someone could register with yours. Never join that account to your Google one.
      accountLinking: { enabled: false },
      encryptOAuthTokens: true, // what Google gives us is stored encrypted
    },
    user: {
      deleteUser: {
        enabled: true,
        // The profile page already hides the button; this stops anyone who tries it another way.
        beforeDelete: async (user) => {
          const { rows } = await pool.query("select id::text as id, stripe_customer_id as customer from profiles where auth_id = $1", [user.id]);
          if (rows.length === 0) return;
          if (!canDeleteAccount(await readAccount(pool, rows[0].id, today()))) {
            throw new APIError("CONFLICT", { code: "GAMES_TO_RETURN", message: "There are games to return" });
          }
          if (rows[0].customer) await deleteCustomer(rows[0].customer); // it also stops the monthly payments
        },
      },
    },
    session: { freshAge: 0 }, // deleting the account does not ask to log in again
    rateLimit: {
      storage: "database", // Vercel runs many copies of the app; the count has to be shared
      customRules: {
        "/sign-in/anonymous": { window: 3600, max: 20 },
        "/sign-up/email": { window: 3600, max: 10 },
        "/get-session": false,
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ["x-real-ip"] } }, // set by Vercel, visitors cannot fake it
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const taken = await pool.query("select 1 from profiles where email = $1", [user.email]);
            if (taken.rows.length > 0) throw new APIError("UNPROCESSABLE_ENTITY", { code: "USER_ALREADY_EXISTS", message: "User already exists" });
          },
          // Better Auth keeps the login in its own tables; everything about the shop hangs from our "profiles".
          after: async (user) => {
            const isGuest = "isAnonymous" in user && user.isAnonymous === true;
            await transaction(pool, async (db) => {
              const { rows } = await db.query(
                "insert into profiles (auth_id, name, email, is_guest) values ($1, $2, $3, $4) returning id::text as id",
                [user.id, user.name, user.email, isGuest],
              );
              if (isGuest) await setUpGuest(db, String(rows[0].id), today());
            });
            // Guests who left without pressing "Leave the demo" are cleaned up when a new one arrives.
            if (isGuest) await pool.query(`delete from "user" where "isAnonymous" and "createdAt" < now() - interval '2 days'`);
          },
        },
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | null = null;

/** Created the first time someone needs it. Null while the database or the secret are missing. */
export function getAuth() {
  if (!auth && database && signInOptions.isReady) auth = createAuth(database);
  return auth;
}

/** Who is visiting, or null. The browser cannot fake it: the server checks the session cookie. */
export const getUser = cache(async (): Promise<User | null> => {
  const session = await getAuth()?.api.getSession({ headers: await headers() });
  if (!session || !database) return null;
  const { rows } = await database.query("select id::text as id, name, email, role, is_guest from profiles where auth_id = $1", [session.user.id]);
  if (rows.length === 0) return null;
  const { id: profileId, name, email, role, is_guest: isGuest } = rows[0];
  return { profileId, name: isGuest ? "" : name, email: isGuest ? "" : email, isGuest, hasDashboard: isGuest || role === "store", paysWithStripe: hasStripe && !isGuest };
});
