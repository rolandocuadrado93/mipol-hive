// Joins both worlds: what Stripe says and what we write in the database.
import "server-only";
import { extendRental, NotPossible, readAccount, type Context } from "./account-queries";
import { database, transaction } from "./database";
import { claimPayment, readPayer, rentPaidGame, saveCustomer, startPaidPlan, syncPaidPlan, type Outcome } from "./payment-queries";
import { readShop } from "./shop-queries";
import * as stripe from "./stripe";
import { today } from "./today";

/** The same customer in Stripe every time, so it remembers their card. */
export async function customerOf({ db, profileId }: Pick<Context, "db" | "profileId">) {
  const payer = await readPayer(db, profileId);
  if (payer.customerId) return payer.customerId;
  const customerId = await stripe.createCustomer(payer.name, payer.email);
  await saveCustomer(db, profileId, customerId);
  return customerId;
}

/**
 * Hands over what was paid for. It is called twice for each payment: when the person comes back to the website
 * and when Stripe tells us. Whoever arrives first does the work; the other one finds it done.
 */
export async function completeCheckout(sessionId: string): Promise<{ purchase: stripe.Purchase; outcome: Outcome | "unpaid" } | null> {
  const checkout = await stripe.readCheckout(sessionId);
  if (!checkout) return null;
  const { profileId, purchase, paymentId, subscriptionId } = checkout;
  if (!checkout.isPaid) return { purchase, outcome: "unpaid" };
  if (!database) throw new Error("There is no database");

  const pool = database;
  const shop = await readShop(async (text, values) => (await pool.query(text, values)).rows);
  try {
    const outcome = await transaction(pool, async (db) => {
      const { rows } = await db.query("select 1 from profiles where id = $1 and not is_guest for no key update", [profileId]);
      if (rows.length === 0) throw new NotPossible(); // they deleted their account meanwhile
      const before = await claimPayment(db, checkout.id, profileId, "done");
      if (before) return before;
      const account = await readAccount(db, profileId, today());
      const context: Context = { db, profileId, demoId: null, account, shop, today: today() };
      if (purchase.kind === "single" && paymentId) {
        // The delivery they paid for, even if they have changed it in another tab.
        await rentPaidGame({ ...context, account: { ...account, delivery: { ...account.delivery, method: purchase.method } } }, purchase.slug, purchase.weeks, paymentId);
      } else if (purchase.kind === "extension") {
        await extendRental(context, purchase.slug, purchase.weeks, true);
      } else if (purchase.kind === "plan" && subscriptionId) {
        await startPaidPlan(context, await stripe.readSubscription(subscriptionId));
      } else throw new Error(`Unknown purchase in ${checkout.id}`);
      return "done" as const;
    });
    return { purchase, outcome };
  } catch (error) {
    if (!(error instanceof NotPossible)) throw error;
    // For example, someone took the last copy while they were paying: all the money goes back.
    await stripe.undoCheckout(checkout);
    await claimPayment(pool, checkout.id, profileId, "refunded");
    return { purchase, outcome: "refunded" };
  }
}

export async function syncSubscription(subscriptionId: string) {
  if (database) await syncPaidPlan(database, await stripe.readSubscription(subscriptionId));
}
