import { describe, expect, it } from "vitest";
import { guest, visitor } from "@/data/sample/accounts";
import { games } from "@/data/sample/games";
import { pickupPoints } from "@/data/sample/pickup-points";
import { plans } from "@/data/sample/plans";
import {
  addMonth, canRent, changePlan, confirmOtherReturn, confirmReturn, copiesLeft, extendRental, freeSlots, mainAction,
  moveInQueue, needsBaseGame, nextShipment, queueFirst, queueStatus, rentGame, requestReturn, sendQueue, starterGames,
  toggleQueue, toggleWaitlist,
} from "./account";
import { minimumPlan, planLevel, rentalTotal, searchGames, weeklyPrice } from "./catalog";
import type { Account, Shop } from "./types";

const TODAY = "2026-12-30";
const shop: Shop = { games, plans, pickupPoints };
const member = guest(TODAY);
const newcomer: Account = { ...visitor, isLoggedIn: true };
const game = (slug: string) => games.find((one) => one.slug === slug)!;
const slugs = (list: { slug: string }[]) => list.map((one) => one.slug);

describe("prices and plans", () => {
  it("sets the weekly price from the weight", () => {
    expect([2, 2.5, 3, 3.3].map(weeklyPrice)).toEqual([3.9, 5.9, 5.9, 7.9]);
  });
  it("adds home delivery only to single rentals", () => {
    expect(rentalTotal(game("wingspan"), "single", "home")).toBeCloseTo(9.8);
    expect(rentalTotal(game("wingspan"), "single", "pickup_point")).toBeCloseTo(5.9);
    expect(rentalTotal(game("wingspan"), "plan", "home")).toBe(0);
  });
  it("finds the cheapest plan that includes a game", () => {
    expect(["wingspan", "terraforming-mars", "gloomhaven"].map((slug) => minimumPlan(plans, game(slug)).id)).toEqual(["scout", "worker", "queen"]);
    expect(plans.map((plan) => planLevel(plans, plan))).toEqual([1, 2, 3]);
  });
  it("renews on the same day next month", () => {
    expect(addMonth("2026-12-30")).toBe("2027-01-30");
    expect(addMonth("2027-01-31")).toBe("2027-02-28");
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
  it("gives a single rental seven days and leaves the plan alone", () => {
    const after = rentGame(member, shop, "catan", "single", TODAY);
    expect(after.rentals.at(-1)).toMatchObject({ slug: "catan", dueOn: "2027-01-06" });
    expect(freeSlots(after, shop)).toBe(1);
    expect(copiesLeft(after, game("catan"))).toBe(1);
  });
  it("uses a slot with a plan, with no due date", () => {
    const after = rentGame(member, shop, "wingspan", "plan", TODAY);
    expect(after.rentals.at(-1)?.dueOn).toBeNull();
    expect(after.queue).not.toContain("wingspan");
    expect(freeSlots(after, shop)).toBe(0);
  });
  it("refuses what the person cannot have", () => {
    expect(rentGame(member, shop, "azul", "single", TODAY)).toBe(member); // already at home
    expect(rentGame(member, shop, "terraforming-mars", "single", TODAY)).toBe(member); // no copies
    expect(canRent(member, shop, game("gloomhaven"), "plan")).toBe(false); // too heavy
    expect(canRent({ ...member, isPaused: true }, shop, game("catan"), "plan")).toBe(false);
    expect(canRent(newcomer, shop, game("catan"), "plan")).toBe(false); // no plan
  });
  it("extends a single rental only once", () => {
    const rented = rentGame(member, shop, "catan", "single", TODAY);
    expect(extendRental(extendRental(rented, "catan"), "catan").rentals.at(-1)?.dueOn).toBe("2027-01-13");
  });
  it("warns about the base game unless it is at home", () => {
    const expansion = game("wingspan-european-expansion");
    expect(needsBaseGame(member, expansion)).toBe(true);
    expect(needsBaseGame(rentGame(member, shop, "wingspan", "plan", TODAY), expansion)).toBe(false);
    expect(needsBaseGame(member, game("azul"))).toBe(false);
  });
});

describe("the main button", () => {
  it("offers the queue only when the plan includes the game", () => {
    const mars = game("terraforming-mars");
    expect(mainAction(member, shop, mars)).toBe("remove_from_queue"); // it is in the demo queue
    expect(mainAction(toggleQueue(member, mars.slug), shop, mars)).toBe("add_to_queue");
    expect(mainAction({ ...member, planId: "scout" }, shop, mars)).toBe("notify");
    expect(mainAction(toggleWaitlist(newcomer, mars.slug), shop, mars)).toBe("stop_notifying");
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
    expect(moveInQueue(member, 2, 0).queue).toEqual(["carcassonne", "wingspan", "terraforming-mars"]);
    expect(moveInQueue(member, 0, -1)).toBe(member);
  });
  it("only ships when it is asked to", () => {
    const sent = sendQueue(member, shop);
    expect(slugs(sent.rentals)).toEqual(["azul", "wingspan"]);
    expect(sendQueue(sent, shop)).toBe(sent);
  });
});

describe("returns", () => {
  it("frees the slot when the store confirms, not before, and nothing ships on its own", () => {
    const asked = requestReturn(member, "azul", "home");
    expect(freeSlots(asked, shop)).toBe(1);
    const done = confirmReturn(asked, "azul", null, TODAY);
    expect(freeSlots(done, shop)).toBe(2);
    expect(done.rentals).toEqual([]);
    expect(done.queue).toEqual(member.queue);
    expect(done.alerts[0]).toMatchObject({ type: "slot_free", isPinned: true });
    expect(copiesLeft(done, game("azul"))).toBe(4);
  });
  it("cannot be confirmed if nobody asked for it", () => {
    expect(confirmReturn(member, "azul", null, TODAY)).toBe(member);
  });
  it("keeps a box with an issue away from the catalog", () => {
    const rented = requestReturn(rentGame(member, shop, "catan", "single", TODAY), "catan", "home");
    const done = confirmReturn(rented, "catan", "Two dice are missing", TODAY);
    expect(copiesLeft(done, game("catan"))).toBe(1);
    expect(done.alerts).toEqual(rented.alerts); // the deposit is not released
    expect(done.history[0].issue).toBe("Two dice are missing");
  });
  it("tells whoever is waiting that a copy is back", () => {
    expect(confirmOtherReturn(member, shop, "terraforming-mars", null, TODAY).alerts[0].type).toBe("copy_available");
    expect(confirmOtherReturn(newcomer, shop, "terraforming-mars", null, TODAY).alerts).toEqual([]);
    expect(confirmOtherReturn(member, shop, "terraforming-mars", "Damaged", TODAY).alerts).toEqual(member.alerts);
  });
});

describe("plans", () => {
  it("does not move to a smaller plan with too many games at home", () => {
    const full = sendQueue(member, shop);
    expect(changePlan(full, shop, "scout", TODAY)).toBe(full);
    expect(changePlan(full, shop, null, TODAY)).toBe(full);
    expect(changePlan(member, shop, "scout", TODAY).planId).toBe("scout");
  });
  it("starts a new member with base games that can be sent today", () => {
    const joined = changePlan(newcomer, shop, "queen", TODAY);
    expect(joined.renewsOn).toBe("2027-01-30");
    const options = slugs(starterGames(joined, shop));
    expect(options).toContain("gloomhaven");
    expect(options).not.toContain("terraforming-mars");
    expect(options).not.toContain("wingspan-european-expansion");
    expect(queueFirst(member, ["carcassonne"]).queue[0]).toBe("carcassonne");
  });
});
