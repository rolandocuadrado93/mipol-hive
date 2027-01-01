// Rules about what a person has and can do.
// They only answer questions. The changes are made on the server, in data/account-queries.ts, which asks these same rules first.
import { findGame, fitsPlan, MAX_WEEKS } from "./catalog";
import type { Account, DeliveryDetails, Game, PickupPoint, Plan, Rental, RentalType, Shop } from "./types";

// ---------- Dates ----------

export function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** 3 if "to" is three days after "from"; negative if it is before. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Same day some months later; January 31 becomes February 28 or 29. */
export function addMonths(date: string, months: number) {
  const [year, month, day] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

// ---------- What they have ----------

export const currentPlan = (account: Account, shop: Shop): Plan | null =>
  shop.plans.find((plan) => plan.id === account.planId) ?? null;

/** The chosen point, or the first one if that point no longer exists. */
export const pickupPointOf = (delivery: DeliveryDetails, shop: Shop): PickupPoint | undefined =>
  shop.pickupPoints.find((point) => point.id === delivery.pickupPointId) ?? shop.pickupPoints[0];

export const isAtHome = (account: Account, slug: string) => account.rentals.some((rental) => rental.slug === slug);

export const planRentals = (account: Account) => account.rentals.filter((rental) => rental.type === "plan");

export const freeSlots = (account: Account, shop: Shop) =>
  Math.max(0, (currentPlan(account, shop)?.maxGames ?? 0) - planRentals(account).length);

export const canUseQueue = (account: Account, shop: Shop, game: Game) =>
  fitsPlan(currentPlan(account, shop), game) && !isAtHome(account, game.slug);

export function canRent(account: Account, shop: Shop, game: Game, type: RentalType) {
  if (isAtHome(account, game.slug) || game.availableCopies <= 0) return false;
  if (type === "single") return true;
  return fitsPlan(currentPlan(account, shop), game) && freeSlots(account, shop) > 0 && !account.isPaused;
}

/** Why a single rental cannot be extended, or null if it can. On the due date it is still possible. */
export function extensionProblem(rental: Rental, today: string) {
  if (!rental.dueOn || rental.returnMethod) return "returning";
  if (rental.weeks >= MAX_WEEKS) return "max";
  if (rental.dueOn < today) return "late";
  return rental.isWaited ? "waited" : null;
}

/** Single rentals that end in three days or less, or are late. The most urgent first. */
export const dueSoon = (account: Account, today: string) =>
  account.rentals
    .filter((rental): rental is Rental & { dueOn: string } => rental.dueOn !== null && !rental.returnMethod && daysBetween(today, rental.dueOn) <= 3)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));

/** An expansion needs its base game. We warn unless the base game is already at home. */
export const needsBaseGame = (account: Account, game: Game) =>
  game.baseGameSlug !== null && !isAtHome(account, game.baseGameSlug);

export type GameAction = "rent" | "at_home" | "add_to_queue" | "remove_from_queue" | "notify" | "stop_notifying";

/** What the main button of a game does. */
export function mainAction(account: Account, shop: Shop, game: Game): GameAction {
  if (isAtHome(account, game.slug)) return "at_home";
  if (game.availableCopies > 0) return "rent";
  if (canUseQueue(account, shop, game)) return account.queue.includes(game.slug) ? "remove_from_queue" : "add_to_queue";
  return account.waitlist.includes(game.slug) ? "stop_notifying" : "notify";
}

export type QueueStatus = "available" | "at_home" | "not_in_plan" | "out_of_stock";

export function queueStatus(account: Account, shop: Shop, game: Game): QueueStatus {
  if (isAtHome(account, game.slug)) return "at_home";
  if (!fitsPlan(currentPlan(account, shop), game)) return "not_in_plan";
  return game.availableCopies > 0 ? "available" : "out_of_stock";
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

/** Nobody can leave with a box of the store. A return counts once the store has checked it. */
export const canDeleteAccount = (account: Account) => account.rentals.length === 0;

/** The same list with one game in another place. */
export function move(queue: string[], from: number, to: number): string[] {
  if (to < 0 || to >= queue.length) return queue;
  const result = [...queue];
  const [slug] = result.splice(from, 1);
  result.splice(to, 0, slug);
  return result;
}

export const canDeliver = (delivery: DeliveryDetails) => delivery.method === "pickup_point" || delivery.street.trim() !== "";
