// Rules about what a person has and can do.
// Every action receives the account and returns a new one; it never changes the original.
import { findGame, fitsPlan } from "./catalog";
import type { Account, Alert, AlertType, Game, Method, PickupPoint, Plan, PlanId, RentalType, Shop } from "./types";

// ---------- Dates ----------

export function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** Same day next month; January 31 becomes February 28 or 29. */
export function addMonth(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

// ---------- Questions ----------

export const currentPlan = (account: Account, shop: Shop): Plan | null =>
  shop.plans.find((plan) => plan.id === account.planId) ?? null;

/** The chosen point, or the first one if that point no longer exists. */
export const pickupPointOf = (account: Account, shop: Shop): PickupPoint | undefined =>
  shop.pickupPoints.find((point) => point.id === account.pickupPointId) ?? shop.pickupPoints[0];

export const isAtHome = (account: Account, slug: string) => account.rentals.some((rental) => rental.slug === slug);

export const planRentals = (account: Account) => account.rentals.filter((rental) => rental.type === "plan");

export const freeSlots = (account: Account, shop: Shop) =>
  Math.max(0, (currentPlan(account, shop)?.maxGames ?? 0) - planRentals(account).length);

export const copiesLeft = (account: Account, game: Game) =>
  game.availableCopies + (account.copyChanges[game.slug] ?? 0);

export const canUseQueue = (account: Account, shop: Shop, game: Game) =>
  fitsPlan(currentPlan(account, shop), game) && !isAtHome(account, game.slug);

export function canRent(account: Account, shop: Shop, game: Game, type: RentalType) {
  if (isAtHome(account, game.slug) || copiesLeft(account, game) <= 0) return false;
  if (type === "single") return true;
  return fitsPlan(currentPlan(account, shop), game) && freeSlots(account, shop) > 0 && !account.isPaused;
}

/** An expansion needs its base game. We warn unless the base game is already at home. */
export const needsBaseGame = (account: Account, game: Game) =>
  game.baseGameSlug !== null && !isAtHome(account, game.baseGameSlug);

export type GameAction = "rent" | "at_home" | "add_to_queue" | "remove_from_queue" | "notify" | "stop_notifying";

/** What the main button of a game does. */
export function mainAction(account: Account, shop: Shop, game: Game): GameAction {
  if (isAtHome(account, game.slug)) return "at_home";
  if (copiesLeft(account, game) > 0) return "rent";
  if (canUseQueue(account, shop, game)) return account.queue.includes(game.slug) ? "remove_from_queue" : "add_to_queue";
  return account.waitlist.includes(game.slug) ? "stop_notifying" : "notify";
}

export type QueueStatus = "available" | "at_home" | "not_in_plan" | "out_of_stock";

export function queueStatus(account: Account, shop: Shop, game: Game): QueueStatus {
  if (isAtHome(account, game.slug)) return "at_home";
  if (!fitsPlan(currentPlan(account, shop), game)) return "not_in_plan";
  return copiesLeft(account, game) > 0 ? "available" : "out_of_stock";
}

export const queuedGames = (account: Account, shop: Shop) =>
  account.queue.map((slug) => findGame(shop, slug)).filter((game) => game !== undefined);

/** The games that would leave now: the first available ones, up to the free slots. */
export const nextShipment = (account: Account, shop: Shop): Game[] =>
  account.isPaused
    ? []
    : queuedGames(account, shop)
        .filter((game) => queueStatus(account, shop, game) === "available")
        .slice(0, freeSlots(account, shop));

/** Games a new member can start with. Expansions are left out. */
export const starterGames = (account: Account, shop: Shop) =>
  shop.games.filter((game) => game.type === "base" && canRent(account, shop, game, "plan"));

/** How many games must come back before moving to that plan. */
export const gamesOverLimit = (account: Account, plan: Plan | null) =>
  Math.max(0, planRentals(account).length - (plan?.maxGames ?? 0));

// ---------- Actions ----------

const without = (list: string[], slugs: string[]) => list.filter((slug) => !slugs.includes(slug));
const toggle = (list: string[], slug: string) => (list.includes(slug) ? without(list, [slug]) : [...list, slug]);

function changeCopies(changes: Account["copyChanges"], slugs: string[], amount: number) {
  const result = { ...changes };
  for (const slug of slugs) result[slug] = (result[slug] ?? 0) + amount;
  return result;
}

/** The common part of renting: the boxes leave the shelf and the lists are cleaned up. */
function takeHome(account: Account, slugs: string[], type: RentalType, dueOn: string | null): Account {
  return {
    ...account,
    rentals: [...account.rentals, ...slugs.map((slug) => ({ slug, type, dueOn, extended: false, returnMethod: null }))],
    queue: without(account.queue, slugs),
    waitlist: without(account.waitlist, slugs),
    copyChanges: changeCopies(account.copyChanges, slugs, -1),
    alerts: account.alerts.map((alert) =>
      alert.type === "copy_available" && slugs.includes(alert.slug) ? { ...alert, isPinned: false } : alert,
    ),
    hasDeliveryDetails: true,
    signUp: { isPending: false, wantedSlug: null, reason: "rent", chosen: [] },
    lastOrder: { slugs, type, dueOn },
  };
}

export function rentGame(account: Account, shop: Shop, slug: string, type: RentalType, today: string): Account {
  const game = findGame(shop, slug);
  if (!game || !canRent(account, shop, game, type)) return account;
  return takeHome(account, [slug], type, type === "single" ? addDays(today, 7) : null);
}

/** Nothing ships on its own: the person presses "Send games". */
export function sendQueue(account: Account, shop: Shop): Account {
  const slugs = nextShipment(account, shop).map((game) => game.slug);
  if (slugs.length === 0) return account;
  const sent = takeHome(account, slugs, "plan", null);
  return { ...sent, alerts: sent.alerts.map((alert) => (alert.type === "slot_free" ? { ...alert, isPinned: false } : alert)) };
}

/** A single rental can be extended by one week, once. */
export const extendRental = (account: Account, slug: string): Account => ({
  ...account,
  rentals: account.rentals.map((rental) =>
    rental.slug === slug && rental.dueOn && !rental.extended && !rental.returnMethod
      ? { ...rental, dueOn: addDays(rental.dueOn, 7), extended: true }
      : rental,
  ),
});

/** Step 1 of a return: the person asks for it. Pass null to cancel. */
export const requestReturn = (account: Account, slug: string, method: Method | null): Account => ({
  ...account,
  rentals: account.rentals.map((rental) => (rental.slug === slug ? { ...rental, returnMethod: method } : rental)),
});

function addAlert(account: Account, type: AlertType, slug: string, today: string): Account {
  const id = `${today}-${type}-${slug}-${account.alerts.length}`;
  const alert: Alert = { id, type, slug, createdOn: today, isRead: false, isPinned: true };
  return { ...account, alerts: [alert, ...account.alerts], pushId: id };
}

/** Step 2 of a return: the store checks the box. With an issue, the box does not go back to the shelf. */
export function confirmReturn(account: Account, slug: string, issue: string | null, today: string): Account {
  const rental = account.rentals.find((one) => one.slug === slug && one.returnMethod !== null);
  if (!rental) return account;
  const returned: Account = {
    ...account,
    rentals: account.rentals.filter((one) => one !== rental),
    history: [{ slug, returnedOn: today, issue }, ...account.history],
    copyChanges: issue ? account.copyChanges : changeCopies(account.copyChanges, [slug], 1),
  };
  if (rental.type === "plan") return addAlert(returned, "slot_free", slug, today);
  return issue ? returned : addAlert(returned, "deposit_released", slug, today);
}

/** The same check for another customer's box. It may be the one this person was waiting for. */
export function confirmOtherReturn(account: Account, shop: Shop, slug: string, issue: string | null, today: string): Account {
  const others = account.otherReturns.filter((one) => one.slug !== slug);
  if (issue) return { ...account, otherReturns: others };
  const isWaiting = account.waitlist.includes(slug) || (currentPlan(account, shop) !== null && account.queue.includes(slug));
  const returned: Account = {
    ...account,
    otherReturns: others,
    waitlist: without(account.waitlist, [slug]),
    copyChanges: changeCopies(account.copyChanges, [slug], 1),
  };
  return isWaiting ? addAlert(returned, "copy_available", slug, today) : returned;
}

export const toggleQueue = (account: Account, slug: string): Account => ({ ...account, queue: toggle(account.queue, slug) });
export const toggleWaitlist = (account: Account, slug: string): Account => ({ ...account, waitlist: toggle(account.waitlist, slug) });

export function moveInQueue(account: Account, from: number, to: number): Account {
  if (to < 0 || to >= account.queue.length || from === to) return account;
  const queue = [...account.queue];
  const [slug] = queue.splice(from, 1);
  queue.splice(to, 0, slug);
  return { ...account, queue };
}

/** Pass null to continue without a plan. */
export function changePlan(account: Account, shop: Shop, planId: PlanId | null, today: string): Account {
  const plan = shop.plans.find((one) => one.id === planId) ?? null;
  if (gamesOverLimit(account, plan) > 0) return account;
  return { ...account, planId, isPaused: false, renewsOn: planId ? (account.renewsOn ?? addMonth(today)) : null };
}

/** After choosing the first games, they go to the top of the queue. */
export const queueFirst = (account: Account, slugs: string[]): Account => ({
  ...account,
  queue: [...slugs, ...without(account.queue, slugs)],
});

export const closeAlert = (account: Account, id: string): Account => ({
  ...account,
  pushId: account.pushId === id ? null : account.pushId,
  alerts: account.alerts.map((alert) => (alert.id === id ? { ...alert, isPinned: false } : alert)),
});

export const readAlert = (account: Account, id: string): Account => {
  const closed = closeAlert(account, id);
  return { ...closed, alerts: closed.alerts.map((alert) => (alert.id === id ? { ...alert, isRead: true } : alert)) };
};

export const readAllAlerts = (account: Account): Account => ({
  ...account,
  alerts: account.alerts.map((alert) => ({ ...alert, isRead: true })),
});
