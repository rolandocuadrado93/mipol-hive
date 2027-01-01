import { describe, expect, it } from "vitest";
import { games } from "@/data/sample/games";
import { pickupPoints } from "@/data/sample/pickup-points";
import { plans } from "@/data/sample/plans";
import { visitor } from "@/data/sample/visitor";
import { addMonths, canDeleteAccount, canDeliver, canRent, daysBetween, dueSoon, extensionProblem, freeSlots, gamesOverLimit, mainAction, move, needsBaseGame, nextShipment, queueStatus, starterGames } from "./account";
import { amountDue, cheaperPlan, depositOf, minimumPlan, planLevel, rentalTotal, searchGames, weeklyPrice } from "./catalog";
import type { Account, Rental, RentalType, Shop } from "./types";

const shop: Shop = { games, plans, pickupPoints };
const rental = (slug: string, type: RentalType = "plan"): Rental => ({ slug, type, dueOn: null, weeks: 1, isWaited: false, returnMethod: null, deposit: 0 });
/** A Worker plan with one of its two games at home. */
const member: Account = { ...visitor, planId: "worker", rentals: [rental("azul")], queue: ["wingspan", "terraforming-mars", "carcassonne"] };
const game = (slug: string) => games.find((one) => one.slug === slug)!;
const slugs = (list: { slug: string }[]) => list.map((one) => one.slug);

describe("prices and plans", () => {
  it("sets the weekly price from the weight", () => {
    expect([2, 2.5, 3, 3.3].map(weeklyPrice)).toEqual([3.9, 5.9, 5.9, 7.9]);
  });
  it("asks for a deposit of about half the value of the box", () => {
    expect(["codenames", "dixit", "catan", "gloomhaven"].map((slug) => depositOf(game(slug)))).toEqual([10, 20, 25, 70]);
    expect(depositOf({ ...game("azul"), value: 8 })).toBe(10);
  });
  it("adds home delivery only to single rentals", () => {
    expect(rentalTotal(game("wingspan"), "single", "home", 1)).toBeCloseTo(9.8);
    expect(rentalTotal(game("wingspan"), "single", "pickup_point", 1)).toBeCloseTo(5.9);
    expect(rentalTotal(game("wingspan"), "plan", "home", 1)).toBe(0);
  });
  it("finds the cheapest plan that includes a game", () => {
    expect(["wingspan", "terraforming-mars", "gloomhaven"].map((slug) => minimumPlan(plans, game(slug)).id)).toEqual(["scout", "worker", "queen"]);
    expect(plans.map((plan) => planLevel(plans, plan))).toEqual([1, 2, 3]);
  });
  it("renews on the same day next month", () => {
    expect(addMonths("2026-12-30", 1)).toBe("2027-01-30");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
  });
});

describe("search", () => {
  it("ignores accents and finds a game by its name in either language", () => {
    expect(slugs(searchGames(games, "codigo", "all", null))).toEqual(["codenames"]);
    expect(slugs(searchGames(games, "codenames", "all", null))).toEqual(["codenames"]);
  });
  it("filters by plan", () => {
    expect(slugs(searchGames(games, "", "plan", plans[1]))).not.toContain("gloomhaven");
  });
});

describe("renting", () => {
  it("refuses what the person cannot have", () => {
    expect(canRent(member, shop, game("catan"), "plan")).toBe(true);
    expect(canRent(member, shop, game("azul"), "single")).toBe(false); // already at home
    expect(canRent(member, shop, game("terraforming-mars"), "single")).toBe(false); // no copies
    expect(canRent(member, shop, game("gloomhaven"), "plan")).toBe(false); // too heavy
    expect(canRent({ ...member, isPaused: true }, shop, game("catan"), "plan")).toBe(false);
    expect(canRent(visitor, shop, game("catan"), "plan")).toBe(false); // no plan
  });
  it("counts only the games of the plan in the slots", () => {
    expect(freeSlots({ ...member, rentals: [rental("azul"), rental("catan", "single")] }, shop)).toBe(1);
  });
  it("warns about the base game unless it is at home", () => {
    const expansion = game("wingspan-european-expansion");
    expect(needsBaseGame(member, expansion)).toBe(true);
    expect(needsBaseGame({ ...member, rentals: [rental("wingspan")] }, expansion)).toBe(false);
    expect(needsBaseGame(member, game("azul"))).toBe(false);
  });
  it("does not let anyone delete their account with games to return", () => {
    expect(canDeleteAccount(visitor)).toBe(true);
    expect(canDeleteAccount(member)).toBe(false);
    expect(canDeleteAccount({ ...member, rentals: [{ ...rental("azul"), returnMethod: "home" }] })).toBe(false); // the store has not checked it
  });
  it("charges each week, and the delivery only once", () => {
    expect(rentalTotal(game("catan"), "single", "home", 3)).toBeCloseTo(21.6);
    expect(amountDue(game("catan"), "single", "pickup_point", 2)).toBeCloseTo(36.8);
  });
  it("suggests a plan when the weeks cost more than a month of it", () => {
    expect(cheaperPlan(plans, game("catan"), 1)).toBeNull();
    expect(cheaperPlan(plans, game("catan"), 2)?.id).toBe("scout"); // 11.80 against 9.90
    expect(cheaperPlan(plans, game("gloomhaven"), 3)).toBeNull(); // 23.70 against 27.90
  });
  it("needs an address only for home delivery", () => {
    expect(canDeliver(visitor.delivery)).toBe(true);
    expect(canDeliver({ ...visitor.delivery, method: "home", street: " " })).toBe(false);
  });
});

describe("extending", () => {
  const single: Rental = { ...rental("catan", "single"), dueOn: "2027-01-15", weeks: 2 };
  it("is possible until the due date, if nobody waits and there are weeks left", () => {
    expect(extensionProblem(single, "2027-01-15")).toBeNull();
    expect(extensionProblem(single, "2027-01-16")).toBe("late");
    expect(extensionProblem({ ...single, weeks: 4 }, "2027-01-10")).toBe("max");
    expect(extensionProblem({ ...single, isWaited: true }, "2027-01-10")).toBe("waited");
    expect(extensionProblem({ ...single, returnMethod: "home" }, "2027-01-10")).toBe("returning");
  });
  it("reminds three days before, the most urgent first", () => {
    const late: Rental = { ...rental("dixit", "single"), dueOn: "2027-01-09" };
    const account = { ...visitor, rentals: [rental("azul"), single, late] };
    expect(slugs(dueSoon(account, "2027-01-11"))).toEqual(["dixit"]);
    expect(slugs(dueSoon(account, "2027-01-12"))).toEqual(["dixit", "catan"]);
    expect(daysBetween("2027-01-12", "2027-01-09")).toBe(-3);
  });
});

describe("the main button", () => {
  it("offers the queue only when the plan includes the game", () => {
    const mars = game("terraforming-mars");
    expect(mainAction(member, shop, mars)).toBe("remove_from_queue");
    expect(mainAction({ ...member, queue: [] }, shop, mars)).toBe("add_to_queue");
    expect(mainAction({ ...member, planId: "scout" }, shop, mars)).toBe("notify");
    expect(mainAction({ ...visitor, waitlist: [mars.slug] }, shop, mars)).toBe("stop_notifying");
    expect(mainAction(member, shop, game("azul"))).toBe("at_home");
    expect(mainAction(visitor, shop, game("azul"))).toBe("rent");
  });
});

describe("the queue", () => {
  it("sends the first available games that fit in the free slots", () => {
    expect(slugs(nextShipment(member, shop))).toEqual(["wingspan"]);
    expect(slugs(nextShipment({ ...member, planId: "queen" }, shop))).toEqual(["wingspan", "carcassonne"]);
    expect(nextShipment({ ...member, isPaused: true }, shop)).toEqual([]);
  });
  it("explains why a game cannot be sent", () => {
    expect(queueStatus(member, shop, game("terraforming-mars"))).toBe("out_of_stock");
    expect(queueStatus(member, shop, game("gloomhaven"))).toBe("not_in_plan");
  });
  it("moves a game and keeps the rest in order", () => {
    expect(move(member.queue, 2, 0)).toEqual(["carcassonne", "wingspan", "terraforming-mars"]);
    expect(move(member.queue, 0, -1)).toBe(member.queue);
  });
});

describe("plans", () => {
  it("counts the games that must come back before a smaller plan", () => {
    const full = { ...member, rentals: [rental("azul"), rental("catan")] };
    expect(gamesOverLimit(full, plans[0])).toBe(1);
    expect(gamesOverLimit(full, null)).toBe(2);
    expect(gamesOverLimit(member, plans[0])).toBe(0);
  });
  it("starts a new member with base games that can be sent today", () => {
    const options = slugs(starterGames({ ...visitor, planId: "queen" }, shop));
    expect(options).toContain("gloomhaven");
    expect(options).not.toContain("terraforming-mars");
    expect(options).not.toContain("wingspan-european-expansion");
  });
});
