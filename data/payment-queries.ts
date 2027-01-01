// What we write down about payments. No Stripe here, so it can be tested with the small local database.
import { currentPlan } from "@/rules/account";
import type { PlanId } from "@/rules/types";
import { NotPossible, rentGame, type Context, type Database } from "./account-queries";

export type Outcome = "done" | "refunded";

export async function readPayer(db: Database, profileId: string) {
  const [row] = (await db.query("select name, email, stripe_customer_id from profiles where id = $1", [profileId])).rows;
  return { name: String(row.name), email: String(row.email), customerId: row.stripe_customer_id as string | null };
}

export const saveCustomer = (db: Database, profileId: string, customerId: string) =>
  db.query("update profiles set stripe_customer_id = $2 where id = $1", [profileId, customerId]);

/** The subscription that Stripe charges every month, or null if the plan is simulated. */
export async function readSubscriptionId(db: Database, profileId: string) {
  const { rows } = await db.query("select stripe_subscription_id from subscriptions where profile_id = $1 and status <> 'cancelled'", [profileId]);
  return (rows[0]?.stripe_subscription_id ?? null) as string | null;
}

/** Notes that a payment page is dealt with. Returns null the first time, and what happened back then the next ones. */
export async function claimPayment(db: Database, sessionId: string, profileId: string | null, outcome: Outcome): Promise<Outcome | null> {
  // If two messages arrive at once, the second one waits here until the first one finishes.
  const { rows } = await db.query(
    "insert into payments (session_id, profile_id, outcome) values ($1, (select id from profiles where id = $2), $3) on conflict do nothing returning 1",
    [sessionId, profileId, outcome],
  );
  if (rows.length > 0) return null;
  return (await db.query("select outcome from payments where session_id = $1", [sessionId])).rows[0].outcome as Outcome;
}

export const rentPaidGame = (context: Context, slug: string, weeks: number, paymentId: string) =>
  rentGame(context, slug, "single", { weeks, paymentId });

export type PaidPlan = { id: string; planId: PlanId; status: "active" | "paused" | "cancelled"; renewsOn: string };

export async function startPaidPlan({ db, profileId, account, shop, today }: Context, paid: PaidPlan) {
  if (currentPlan(account, shop)) throw new NotPossible(); // they already have one
  await db.query(
    "insert into subscriptions (profile_id, plan_id, started_on, renews_on, stripe_subscription_id) values ($1, $2, $3, $4, $5)",
    [profileId, paid.planId, today, paid.renewsOn, paid.id],
  );
}

/** Copies what Stripe says: a new month, a pause, or the end because the card stopped working. */
export const syncPaidPlan = (db: Database, paid: PaidPlan) =>
  db.query(
    "update subscriptions set plan_id = $2, status = $3, renews_on = $4 where stripe_subscription_id = $1 and status <> 'cancelled'",
    [paid.id, paid.planId, paid.status, paid.renewsOn],
  );
