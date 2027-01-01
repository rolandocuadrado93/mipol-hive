"use server";
// Everything a person can change. "use server" means the browser can call these functions, but they run on the server.
// Nothing that arrives from the browser is trusted: we check who it is, the shape of the data and the rules, every time.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getLocale } from "@/i18n/server";
import { canDeliver, canRent, currentPlan } from "@/rules/account";
import { findGame } from "@/rules/catalog";
import type { DeliveryDetails, Method, PlanId, RentalType } from "@/rules/types";
import * as queries from "./account-queries";
import { getUser } from "./auth";
import { database, transaction } from "./database";
import { readSubscriptionId } from "./payment-queries";
import { customerOf } from "./payments";
import { demoIdOf, getShop } from "./shop";
import * as stripe from "./stripe";
import { today } from "./today";
import { wantedCookie } from "./wanted";

/** null if it went well. */
export type ActionProblem = "notPossible" | "other" | null;

/** Runs one or more changes for the person who is logged in, all or nothing, and refreshes the pages. */
async function change(steps: (context: queries.Context) => Promise<void>): Promise<ActionProblem> {
  let problem: ActionProblem = null;
  try {
    const [user, shop] = await Promise.all([getUser(), getShop()]);
    if (!user || !database) return "other";
    const { profileId } = user;
    await transaction(database, async (db) => {
      // One change at a time per person: a double click waits here for the first one to finish.
      await db.query("select 1 from profiles where id = $1 for no key update", [profileId]);
      const account = await queries.readAccount(db, profileId, today());
      await steps({ db, profileId, demoId: demoIdOf(user), account, shop, today: today() });
    });
  } catch (error) {
    problem = error instanceof queries.NotPossible ? "notPossible" : "other";
    if (problem === "other") console.error(error);
  }
  revalidatePath("/", "layout");
  return problem;
}

// ---------- Checking what arrives ----------

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const oneOf = <T extends string>(value: unknown, options: readonly T[]): T => {
  const found = options.find((option) => option === value);
  if (!found) throw new queries.NotPossible();
  return found;
};
const toMethod = (value: unknown) => oneOf<Method>(value, ["pickup_point", "home"]);

const toDelivery = (value: DeliveryDetails): DeliveryDetails => ({
  method: toMethod(value.method),
  pickupPointId: text(value.pickupPointId, 20) || null,
  street: text(value.street, 120),
  postalCode: text(value.postalCode, 12),
  city: text(value.city, 80),
});

// ---------- Actions ----------

/** Saves where to deliver and rents, in one go. Single rentals paid with Stripe do not pass through here. */
export async function rent(slug: string, type: RentalType, delivery: DeliveryDetails | null, weeks = 1) {
  if (type !== "plan" && (await getUser())?.paysWithStripe) return "notPossible";
  const problem = await change(async (context) => {
    if (delivery) await queries.saveDelivery(context, toDelivery(delivery));
    const account = delivery ? { ...context.account, delivery: toDelivery(delivery) } : context.account;
    await queries.rentGame({ ...context, account }, text(slug, 100), oneOf<RentalType>(type, ["single", "plan"]), { weeks });
  });
  if (!problem) (await cookies()).delete(wantedCookie);
  return problem;
}

export async function sendGames(delivery: DeliveryDetails) {
  const problem = await change(async (context) => {
    await queries.saveDelivery(context, toDelivery(delivery));
    await queries.sendQueue({ ...context, account: { ...context.account, delivery: toDelivery(delivery) } });
  });
  if (!problem) (await cookies()).delete(wantedCookie);
  return problem;
}

export const saveDelivery = async (delivery: DeliveryDetails) => change((context) => queries.saveDelivery(context, toDelivery(delivery)));

/** Only for payments that are simulated. With Stripe, see startExtensionPayment. */
export async function extendRental(slug: string, weeks: number) {
  if ((await getUser())?.paysWithStripe) return "notPossible";
  return change((context) => queries.extendRental(context, text(slug, 100), weeks));
}

export const requestReturn = async (slug: string, method: Method | null) =>
  change((context) => queries.requestReturn(context, text(slug, 100), method === null ? null : toMethod(method)));

/** Only from the dashboard. The query also checks that the box belongs to the shop this person manages. */
export async function confirmReturn(rentalId: string, issue: string | null, keepsDeposit: boolean) {
  const user = await getUser();
  if (!user?.hasDashboard || !/^\d{1,18}$/.test(rentalId)) return "notPossible" as const;
  return change(async (context) => {
    const check = { issue: issue === null ? null : text(issue, 500) || "-", keepsDeposit: keepsDeposit === true };
    const { paymentId, amount } = await queries.confirmReturn(context, rentalId, check);
    // Last step: if Stripe fails, nothing is saved and the store can try again.
    if (paymentId && amount > 0) await stripe.refundDeposit(paymentId, amount);
  });
}

export const setQueued = async (slug: string, isQueued: boolean) => change((context) => queries.setQueued(context, text(slug, 100), isQueued === true));

export const orderQueue = async (slugs: string[]) =>
  change((context) => queries.orderQueue(context, Array.isArray(slugs) ? context.account.queue.filter((slug) => slugs.includes(slug)).sort((a, b) => slugs.indexOf(a) - slugs.indexOf(b)) : []));

/** The first games of a new member: they go to the top of the queue. */
export const chooseFirstGames = async (slugs: string[]) =>
  change(async (context) => {
    const known = context.shop.games.map((game) => game.slug);
    await queries.orderQueue(context, Array.isArray(slugs) ? [...new Set(slugs)].filter((slug) => known.includes(slug)) : []);
  });

export const setWaiting = async (slug: string, isWaiting: boolean) => change((context) => queries.setWaiting(context, text(slug, 100), isWaiting === true));

/** To start paying for a plan, see startPlanPayment. Pass null to continue without a plan. */
export async function changePlan(planId: PlanId | null) {
  const user = await getUser();
  return change(async (context) => {
    const wanted = planId === null ? null : oneOf<PlanId>(planId, ["scout", "worker", "queen"]);
    if (wanted && user?.paysWithStripe && !currentPlan(context.account, context.shop)) throw new queries.NotPossible(); // pay first
    const subscriptionId = await readSubscriptionId(context.db, context.profileId);
    await queries.changePlan(context, wanted);
    const plan = context.shop.plans.find((one) => one.id === wanted);
    if (subscriptionId) await (plan ? stripe.movePlan(subscriptionId, plan) : stripe.cancelSubscription(subscriptionId));
  });
}

export const setPaused = async (isPaused: boolean) =>
  change(async (context) => {
    const subscriptionId = await readSubscriptionId(context.db, context.profileId);
    await queries.setPaused(context, isPaused === true);
    if (subscriptionId) await stripe.pauseSubscription(subscriptionId, isPaused === true);
  });

// ---------- Payments ----------

/** The address of the Stripe page where they pay, or the reason why it could not be opened. */
export type PaymentPage = { url: string } | { problem: ActionProblem };

async function openPaymentPage(open: (context: queries.Context, customer: string) => Promise<string>): Promise<PaymentPage> {
  const user = await getUser();
  if (!user?.paysWithStripe) return { problem: "other" };
  let url = "";
  const problem = await change(async (context) => {
    url = await open(context, await customerOf(context));
  });
  return problem ? { problem } : { url };
}

/** Nothing is rented yet: that happens when Stripe confirms the payment. See data/payments.ts. */
export async function startRentalPayment(slug: string, weeks: number) {
  const locale = await getLocale();
  return openPaymentPage(async ({ shop, account, profileId }, customer) => {
    const game = findGame(shop, text(slug, 100));
    if (!game || !canRent(account, shop, game, "single") || !canDeliver(account.delivery) || !queries.isWeeks(weeks)) throw new queries.NotPossible();
    return stripe.openRentalCheckout(customer, profileId, locale, game, account.delivery.method, weeks);
  });
}

export async function startExtensionPayment(slug: string, weeks: number) {
  const locale = await getLocale();
  return openPaymentPage(async (context, customer) => {
    const game = queries.checkExtension(context, text(slug, 100), weeks);
    return stripe.openExtensionCheckout(customer, context.profileId, locale, game, weeks);
  });
}

export async function startPlanPayment(planId: PlanId) {
  const locale = await getLocale();
  return openPaymentPage(async ({ shop, account, profileId }, customer) => {
    const plan = shop.plans.find((one) => one.id === planId);
    if (!plan || currentPlan(account, shop)) throw new queries.NotPossible();
    return stripe.openPlanCheckout(customer, profileId, locale, plan);
  });
}

// ---------- Alerts ----------

export const readAlert = async (id: string) => change((context) => queries.readAlerts(context, text(id, 20)));
export const readAllAlerts = async () => change((context) => queries.readAlerts(context, null));
export const unpinAlert = async (id: string) => change((context) => queries.unpinAlert(context, text(id, 20)));
