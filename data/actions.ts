"use server";
// Everything a person can change. "use server" means the browser can call these functions, but they run on the server.
// Nothing that arrives from the browser is trusted: we check who it is, the shape of the data and the rules, every time.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { DeliveryDetails, Method, PlanId, RentalType } from "@/rules/types";
import * as queries from "./account-queries";
import { getUser } from "./auth";
import { database, transaction } from "./database";
import { demoIdOf, getShop } from "./shop";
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

/** Saves where to deliver and rents, in one go. */
export async function rent(slug: string, type: RentalType, delivery: DeliveryDetails | null) {
  const problem = await change(async (context) => {
    if (delivery) await queries.saveDelivery(context, toDelivery(delivery));
    const account = delivery ? { ...context.account, delivery: toDelivery(delivery) } : context.account;
    await queries.rentGame({ ...context, account }, text(slug, 100), oneOf<RentalType>(type, ["single", "plan"]));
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

export const extendRental = async (slug: string) => change((context) => queries.extendRental(context, text(slug, 100)));

export const requestReturn = async (slug: string, method: Method | null) =>
  change((context) => queries.requestReturn(context, text(slug, 100), method === null ? null : toMethod(method)));

/** Only from the dashboard. The query also checks that the box belongs to the shop this person manages. */
export async function confirmReturn(rentalId: string, issue: string | null) {
  const user = await getUser();
  if (!user?.hasDashboard || !/^\d{1,18}$/.test(rentalId)) return "notPossible" as const;
  return change((context) => queries.confirmReturn(context, rentalId, issue === null ? null : text(issue, 500) || "-"));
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

export const changePlan = async (planId: PlanId | null) =>
  change((context) => queries.changePlan(context, planId === null ? null : oneOf<PlanId>(planId, ["scout", "worker", "queen"])));

export const setPaused = async (isPaused: boolean) => change((context) => queries.setPaused(context, isPaused === true));

export const readAlert = async (id: string) => change((context) => queries.readAlerts(context, text(id, 20)));
export const readAllAlerts = async () => change((context) => queries.readAlerts(context, null));
export const unpinAlert = async (id: string) => change((context) => queries.unpinAlert(context, text(id, 20)));
