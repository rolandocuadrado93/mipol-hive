// Rules about games, plans and prices. No React and no database here:
// plain functions that receive data and return data, so they are easy to test and reuse.
import type { Category, Game, Method, Plan, RentalType, Shop } from "./types";

export const HOME_DELIVERY_PRICE = 3.9;

/** The longest single rental, extensions included. */
export const MAX_WEEKS = 4;

export const weeklyPrice = (weight: number) => (weight <= 2 ? 3.9 : weight <= 3 ? 5.9 : 7.9);

/** Half of what the box costs, rounded up to the next 5 €, and never less than 10 €. */
export const depositOf = (game: Game) => Math.max(10, Math.ceil(game.value / 10) * 5);

export const weightLabel = (weight: number) => (weight <= 2 ? "light" : weight <= 3 ? "medium" : "heavy");

export const fitsPlan = (plan: Plan | null, game: Game) => plan !== null && game.weight <= plan.maxWeight;

/** The cheapest plan that includes the game. */
export function minimumPlan(plans: Plan[], game: Game): Plan {
  const sorted = [...plans].sort((a, b) => a.maxWeight - b.maxWeight);
  return sorted.find((plan) => fitsPlan(plan, game)) ?? sorted[sorted.length - 1];
}

/** The plan to suggest when renting for those weeks costs more than a whole month of it. */
export function cheaperPlan(plans: Plan[], game: Game, weeks: number): Plan | null {
  const plan = minimumPlan(plans, game);
  return fitsPlan(plan, game) && plan.price < weeksPrice(game, weeks) ? plan : null;
}

/** 1 for the smallest plan, 2 for the next one... It is drawn as filled hexagons. */
export const planLevel = (plans: Plan[], plan: Plan) =>
  1 + plans.filter((other) => other.maxWeight < plan.maxWeight).length;

export const deliveryPrice = (type: RentalType, method: Method) =>
  type === "single" && method === "home" ? HOME_DELIVERY_PRICE : 0;

export const weeksPrice = (game: Game, weeks: number) => weeklyPrice(game.weight) * weeks;

export const rentalTotal = (game: Game, type: RentalType, method: Method, weeks: number) =>
  type === "plan" ? 0 : weeksPrice(game, weeks) + deliveryPrice(type, method);

/** What is paid today: the rental and, if it is a single one, the deposit. */
export const amountDue = (game: Game, type: RentalType, method: Method, weeks: number) =>
  rentalTotal(game, type, method, weeks) + (type === "single" ? depositOf(game) : 0);

/** What comes back from the deposit. Picking the game up at home is paid from it. */
export const depositRefund = (deposit: number, returnMethod: Method) => Math.max(0, deposit - deliveryPrice("single", returnMethod));

export const findGame = (shop: Shop, slug: string) => shop.games.find((game) => game.slug === slug);

export type Filter = "all" | "plan" | Category;

/** "Código" and "codigo" should find the same game. */
const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

export function searchGames(games: Game[], text: string, filter: Filter, plan: Plan | null) {
  const wanted = normalize(text.trim());
  return games.filter((game) => {
    const matchesFilter = filter === "all" || (filter === "plan" ? fitsPlan(plan, game) : game.category === filter);
    const matchesText = Object.values(game.name).some((name) => normalize(name).includes(wanted));
    return matchesFilter && matchesText;
  });
}
