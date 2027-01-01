// The only file that talks to Stripe. The rest of the app does not know how Stripe works.
import "server-only";
import Stripe from "stripe";
import { dictionaries } from "@/i18n/config";
import { deliveryPrice, depositOf, weeksPrice } from "@/rules/catalog";
import type { Game, Locale, Method, Plan, PlanId } from "@/rules/types";
import { siteURL } from "./site";
import { dayOf } from "./today";

const key = process.env.STRIPE_SECRET_KEY;

/** Null without a key: then payments are simulated. Only test keys are accepted, so this site can never charge real money. */
const stripe = key && /^(sk|rk)_test_/.test(key) ? new Stripe(key) : null;

export const hasStripe = stripe !== null;

function client() {
  if (!stripe) throw new Error("Stripe is not configured");
  return stripe;
}

/** Stripe counts in cents, without decimals. */
const cents = (euros: number) => Math.round(euros * 100);

const isError = (error: unknown, code: string) => error instanceof Stripe.errors.StripeError && error.code === code;

// ---------- Customers ----------

export async function createCustomer(name: string, email: string) {
  return (await client().customers.create({ name, email })).id;
}

/** Stripe also cancels their subscription and forgets their card. */
export async function deleteCustomer(customerId: string) {
  if (!stripe) return;
  await stripe.customers.del(customerId).catch((error) => {
    if (!isError(error, "resource_missing")) throw error;
  });
}

// ---------- The payment page ----------

export type Purchase =
  | { kind: "single"; slug: string; method: Method; weeks: number }
  | { kind: "extension"; slug: string; weeks: number }
  | { kind: "plan"; planId: PlanId };

/** What all payment pages have in common. Returns the address of the page. */
async function openCheckout(customer: string, profileId: string, locale: Locale, purchase: Purchase, cancelTo: string, details: Stripe.Checkout.SessionCreateParams) {
  // Only one page at a time: a forgotten tab cannot be paid later by mistake.
  const open = await client().checkout.sessions.list({ customer, status: "open", limit: 10 });
  await Promise.all(open.data.map((session) => client().checkout.sessions.expire(session.id).catch(() => null)));
  const session = await client().checkout.sessions.create({
    ...details,
    customer,
    locale,
    allowed_payment_method_types: ["card"],
    metadata: { site: siteURL, profileId, ...purchase }, // Stripe gives it back to us when they pay
    success_url: `${siteURL}/api/stripe/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteURL}${cancelTo}`,
  });
  if (!session.url) throw new Error("Stripe did not return a payment page");
  return session.url;
}

/** One line of the receipt. */
const line = (name: string, euros: number) => ({ quantity: 1, price_data: { currency: "eur", unit_amount: cents(euros), product_data: { name } } });

/** The shortest time Stripe allows is 30 minutes. */
const inHalfAnHour = () => Math.floor(Date.now() / 1000) + 31 * 60;

export function openRentalCheckout(customer: string, profileId: string, locale: Locale, game: Game, method: Method, weeks: number) {
  const t = dictionaries[locale];
  const delivery = deliveryPrice("single", method);
  return openCheckout(customer, profileId, locale, { kind: "single", slug: game.slug, method, weeks }, `/games/${game.slug}/checkout?weeks=${weeks}`, {
    mode: "payment",
    line_items: [
      line(t.payment.rental(game.name[locale], weeks), weeksPrice(game, weeks)),
      ...(delivery > 0 ? [line(t.delivery.home, delivery)] : []),
      line(t.payment.deposit, depositOf(game)),
    ],
    expires_at: inHalfAnHour(),
  });
}

export const openExtensionCheckout = (customer: string, profileId: string, locale: Locale, game: Game, weeks: number) =>
  openCheckout(customer, profileId, locale, { kind: "extension", slug: game.slug, weeks }, `/my-games/extend/${game.slug}`, {
    mode: "payment",
    line_items: [line(dictionaries[locale].payment.extension(game.name[locale], weeks), weeksPrice(game, weeks))],
    expires_at: inHalfAnHour(),
  });

/** Plans need a price saved in Stripe, because they are charged every month. We create it the first time. */
async function priceOf(plan: Plan) {
  const lookupKey = `mipol-${plan.id}-${cents(plan.price)}`;
  const found = await client().prices.list({ lookup_keys: [lookupKey], limit: 1 });
  if (found.data[0]) return found.data[0].id;
  const price = await client().prices.create({
    currency: "eur",
    unit_amount: cents(plan.price),
    recurring: { interval: "month" },
    lookup_key: lookupKey,
    metadata: { planId: plan.id },
    product_data: { name: `MIPOL HIVE ${plan.name.en}` },
  });
  return price.id;
}

export const openPlanCheckout = async (customer: string, profileId: string, locale: Locale, plan: Plan) =>
  openCheckout(customer, profileId, locale, { kind: "plan", planId: plan.id }, `/welcome/payment?plan=${plan.id}`, {
    mode: "subscription",
    line_items: [{ price: await priceOf(plan), quantity: 1 }],
  });

const idOf = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : value?.id ?? null);

/** Asks Stripe what happened on a payment page. We never believe the browser about this. Null if the page is not from this website. */
export async function readCheckout(sessionId: string) {
  if (!/^cs_test_\w+$/.test(sessionId)) return null;
  const session = await client().checkout.sessions.retrieve(sessionId);
  if (session.metadata?.site !== siteURL) return null; // for example, a payment made while developing
  return {
    id: session.id,
    isPaid: session.payment_status === "paid",
    profileId: session.metadata.profileId,
    purchase: { ...session.metadata, weeks: Number(session.metadata.weeks ?? 1) } as unknown as Purchase, // Stripe returns everything as text
    paymentId: idOf(session.payment_intent),
    subscriptionId: idOf(session.subscription),
    invoiceId: idOf(session.invoice),
  };
}

export type Checkout = NonNullable<Awaited<ReturnType<typeof readCheckout>>>;

/** Gives all the money back, and stops the subscription if there is one. Doing it twice is safe. */
export async function undoCheckout(checkout: Checkout) {
  if (checkout.subscriptionId) await cancelSubscription(checkout.subscriptionId);
  let { paymentId } = checkout;
  if (!paymentId && checkout.invoiceId) {
    const payments = await client().invoicePayments.list({ invoice: checkout.invoiceId, limit: 1 });
    paymentId = idOf(payments.data[0]?.payment.payment_intent);
  }
  if (paymentId) await refund(paymentId, undefined, `undo-${checkout.id}`);
}

// ---------- Refunds ----------

/** The key tells Stripe "this is the same refund as before", in case we have to try again. */
async function refund(paymentId: string, euros: number | undefined, idempotencyKey: string) {
  await client().refunds.create({ payment_intent: paymentId, amount: euros === undefined ? undefined : cents(euros) }, { idempotencyKey }).catch((error) => {
    if (!isError(error, "charge_already_refunded")) throw error;
  });
}

export const refundDeposit = (paymentId: string, euros: number) => refund(paymentId, euros, `deposit-${paymentId}`);

// ---------- Subscriptions ----------

/** A subscription in our own words. */
export async function readSubscription(subscriptionId: string) {
  const subscription = await client().subscriptions.retrieve(subscriptionId);
  const [item] = subscription.items.data;
  const isOver = ["canceled", "unpaid", "incomplete_expired"].includes(subscription.status);
  const status: "active" | "paused" | "cancelled" = isOver ? "cancelled" : subscription.pause_collection ? "paused" : "active";
  return { id: subscription.id, planId: item.price.metadata.planId as PlanId, status, renewsOn: dayOf(item.current_period_end) };
}

/** The difference in price is added to, or taken from, the next monthly payment. */
export async function movePlan(subscriptionId: string, plan: Plan) {
  const subscription = await client().subscriptions.retrieve(subscriptionId);
  await client().subscriptions.update(subscriptionId, {
    items: [{ id: subscription.items.data[0].id, price: await priceOf(plan) }],
    proration_behavior: "create_prorations",
    pause_collection: "",
  });
}

/** While it is paused, each monthly invoice is cancelled. */
export async function pauseSubscription(subscriptionId: string, isPaused: boolean) {
  await client().subscriptions.update(subscriptionId, { pause_collection: isPaused ? { behavior: "void" } : "" });
}

export async function cancelSubscription(subscriptionId: string) {
  await client().subscriptions.cancel(subscriptionId).catch((error) => {
    if (!isError(error, "resource_missing")) throw error; // it was already cancelled
  });
}

// ---------- Messages from Stripe ----------

/** Checks the signature, so nobody can pretend to be Stripe. Throws if it is not right. */
export function readEvent(body: string, signature: string) {
  return client().webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET ?? "");
}
