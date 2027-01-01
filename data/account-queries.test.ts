import type { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import type { DeliveryDetails } from "@/rules/types";
import * as queries from "./account-queries";
import * as payments from "./payment-queries";
import { readShop } from "./shop-queries";
import { createTestDatabase } from "./test-database";

const TODAY = "2026-12-30";
const HOME: DeliveryDetails = { method: "home", pickupPointId: null, street: "Calle Luna, 3", postalCode: "28004", city: "Madrid" };
const slugs = (list: { slug: string }[]) => list.map((one) => one.slug);

let database: PGlite;
let db: queries.Database;

beforeEach(async () => {
  database = await createTestDatabase();
  db = { query: (text, values) => database.query<Record<string, unknown>>(text, values) };
}, 30_000);

async function join(name: string, isGuest = false) {
  const { rows } = await db.query("insert into profiles (name, email, is_guest) values ($1, $2, $3) returning id::text as id", [name, `${name}@example.com`, isGuest]);
  const id = String(rows[0].id);
  if (isGuest) await queries.setUpGuest(db, id, TODAY);
  return { id, demoId: isGuest ? id : null };
}
type Person = Awaited<ReturnType<typeof join>>;

const accountOf = (person: Person) => queries.readAccount(db, person.id, TODAY);
const shopOf = (person: Person) => readShop(async (text, values) => (await db.query(text, values)).rows, person.demoId);
const copiesOf = async (person: Person, slug: string) => (await shopOf(person)).games.find((game) => game.slug === slug)?.availableCopies;
const returnsOf = (person: Person) => queries.readPendingReturns(db, person.demoId, person.id, TODAY);

/** The same as data/actions.ts, without the web around it. */
const act = async (person: Person, steps: (context: queries.Context) => Promise<void>) =>
  steps({ db, profileId: person.id, demoId: person.demoId, account: await accountOf(person), shop: await shopOf(person), today: TODAY });

const confirm = async (store: Person, slug: string, issue: string | null = null, keepsDeposit = true) => {
  const pending = (await returnsOf(store)).find((one) => one.slug === slug)!;
  return queries.confirmReturn({ db, demoId: store.demoId, today: TODAY }, pending.id, { issue, keepsDeposit });
};

describe("two people in the same shop", () => {
  it("does not rent the last copy twice", async () => {
    const [ana, leo] = [await join("ana"), await join("leo")];
    await act(leo, async (leosView) => {
      await act(ana, (context) => queries.rentGame(context, "wingspan", "single")); // Ana is faster
      await expect(queries.rentGame(leosView, "wingspan", "single")).rejects.toThrow(queries.NotPossible);
    });
    expect(await copiesOf(leo, "wingspan")).toBe(0);
    expect((await accountOf(leo)).rentals).toEqual([]);
  });

  it("tells whoever is waiting when the store confirms a return", async () => {
    const [ana, leo] = [await join("ana"), await join("leo")];
    await act(ana, (context) => queries.rentGame(context, "wingspan", "single"));
    await act(leo, (context) => queries.setWaiting(context, "wingspan", true));
    await act(ana, (context) => queries.requestReturn(context, "wingspan", "home"));
    expect(await copiesOf(leo, "wingspan")).toBe(0); // on its way: nobody has checked the box yet
    await confirm(leo, "wingspan");
    expect(await copiesOf(leo, "wingspan")).toBe(1);
    expect(await accountOf(leo)).toMatchObject({ waitlist: [], alerts: [{ type: "copy_available", slug: "wingspan", isPinned: true }] });
    expect(await accountOf(ana)).toMatchObject({ rentals: [], history: [{ slug: "wingspan", returnedOn: TODAY }], alerts: [{ type: "deposit_released" }] });
  });

  it("keeps a box with an issue away from the catalog and tells nobody", async () => {
    const [ana, leo] = [await join("ana"), await join("leo")];
    await act(ana, (context) => queries.rentGame(context, "wingspan", "single"));
    await act(leo, (context) => queries.setWaiting(context, "wingspan", true));
    await act(ana, (context) => queries.requestReturn(context, "wingspan", "home"));
    await confirm(leo, "wingspan", "Two dice are missing");
    expect(await copiesOf(leo, "wingspan")).toBe(0);
    expect((await accountOf(leo)).waitlist).toEqual(["wingspan"]);
    expect((await accountOf(ana)).alerts).toMatchObject([{ type: "deposit_kept" }]);
  });

  it("puts the box back on the shelf if the account is deleted", async () => {
    const ana = await join("ana");
    await act(ana, (context) => queries.rentGame(context, "wingspan", "single"));
    await db.query("delete from profiles where id = $1", [ana.id]);
    expect(await copiesOf({ id: "0", demoId: null }, "wingspan")).toBe(1);
  });
});

describe("a member", () => {
  it("joins, chooses where to receive the games and sends the queue only when asked", async () => {
    const ana = await join("ana");
    await act(ana, (context) => queries.changePlan(context, "worker"));
    await act(ana, (context) => queries.orderQueue(context, ["catan", "terraforming-mars", "azul", "dixit"]));
    await queries.saveDelivery({ db, profileId: ana.id }, HOME);
    expect(await accountOf(ana)).toMatchObject({ planId: "worker", renewsOn: "2027-01-30", rentals: [], delivery: HOME, hasDeliveryDetails: true });
    await act(ana, queries.sendQueue);
    const after = await accountOf(ana);
    expect(slugs(after.rentals)).toEqual(["catan", "azul"]);
    expect(after.queue).toEqual(["terraforming-mars", "dixit"]);
    await expect(act(ana, queries.sendQueue)).rejects.toThrow(queries.NotPossible);
    await expect(act(ana, (context) => queries.changePlan(context, "scout"))).rejects.toThrow(queries.NotPossible);
  });

  it("keeps the rest of the queue when only some games are ordered", async () => {
    const ana = await join("ana", true);
    await act(ana, (context) => queries.orderQueue(context, ["carcassonne"]));
    expect((await accountOf(ana)).queue).toEqual(["carcassonne", "wingspan", "terraforming-mars"]);
  });

  it("rents for several weeks and pays for the extra ones, up to four", async () => {
    const ana = await join("ana");
    await queries.saveDelivery({ db, profileId: ana.id }, HOME);
    await act(ana, (context) => queries.rentGame(context, "wingspan", "single", { weeks: 2 }));
    const read = async () => (await db.query("select price::float as price, deposit::float as deposit from rentals where profile_id = $1", [ana.id])).rows[0];
    expect(await read()).toEqual({ price: 15.7, deposit: 30 }); // 2 x 5.90 + 3.90
    expect((await accountOf(ana)).rentals[0]).toMatchObject({ dueOn: "2027-01-13", weeks: 2 });
    await expect(act(ana, (context) => queries.extendRental(context, "wingspan", 3))).rejects.toThrow(queries.NotPossible);
    await act(ana, (context) => queries.extendRental(context, "wingspan", 2));
    expect((await accountOf(ana)).rentals[0]).toMatchObject({ dueOn: "2027-01-27", weeks: 4 });
    expect(await read()).toEqual({ price: 27.5, deposit: 30 });
    await expect(act(ana, (context) => queries.extendRental(context, "wingspan", 1))).rejects.toThrow(queries.NotPossible);
  });

  it("does not accept strange numbers of weeks", async () => {
    const ana = await join("ana");
    for (const weeks of [0, 5, 1.5, -1]) {
      await expect(act(ana, (context) => queries.rentGame(context, "catan", "single", { weeks }))).rejects.toThrow(queries.NotPossible);
    }
  });

  it("cannot extend a game that someone waits for, unless there are copies left", async () => {
    const [ana, leo, guest] = [await join("ana"), await join("leo"), await join("guest", true)];
    await act(ana, (context) => queries.rentGame(context, "wingspan", "single"));
    const isWaited = async () => (await accountOf(ana)).rentals[0].isWaited;
    await act(guest, (context) => queries.setWaiting(context, "wingspan", true));
    expect(await isWaited()).toBe(false); // guests live in another shop
    await act(leo, (context) => queries.setWaiting(context, "wingspan", true));
    expect(await isWaited()).toBe(true);
    await expect(act(ana, (context) => queries.extendRental(context, "wingspan", 1))).rejects.toThrow(queries.NotPossible);
    await act(ana, (context) => queries.extendRental(context, "wingspan", 1, true)); // already paid: we keep our word
    await db.query("insert into copies (game_id) select id from games where slug = 'wingspan'");
    expect(await isWaited()).toBe(false);
  });

  it("counts the queue of a plan as waiting only if the plan includes the game", async () => {
    const [ana, leo] = [await join("ana"), await join("leo")];
    await act(leo, (context) => queries.changePlan(context, "worker"));
    await act(leo, (context) => queries.orderQueue(context, ["wingspan", "gloomhaven"]));
    await act(ana, (context) => queries.rentGame(context, "wingspan", "single"));
    await act(ana, (context) => queries.rentGame(context, "gloomhaven", "single"));
    expect((await accountOf(ana)).rentals.map((rental) => rental.isWaited)).toEqual([true, false]);
  });

  it("can cancel a return, but not touch the rentals of others", async () => {
    const [ana, leo] = [await join("ana"), await join("leo")];
    await act(ana, (context) => queries.rentGame(context, "catan", "single"));
    await expect(act(leo, (context) => queries.requestReturn(context, "catan", "home"))).rejects.toThrow(queries.NotPossible);
    await act(ana, (context) => queries.requestReturn(context, "catan", "home"));
    expect(slugs(await returnsOf(leo))).toEqual(["terraforming-mars", "catan"]);
    await act(ana, (context) => queries.requestReturn(context, "catan", null));
    expect(slugs(await returnsOf(leo))).toEqual(["terraforming-mars"]);
  });

  it("moves the renewal date forward", async () => {
    const ana = await join("ana");
    await act(ana, (context) => queries.changePlan(context, "worker"));
    expect((await queries.readAccount(db, ana.id, "2027-03-02")).renewsOn).toBe("2027-03-30");
  });

  it("reads and closes alerts", async () => {
    const ana = await join("ana", true);
    expect((await accountOf(ana)).alerts.map((alert) => [alert.type, alert.isRead])).toEqual([["new_arrival", false], ["at_pickup_point", true], ["slot_free", true]]);
    await act(ana, (context) => queries.readAlerts(context, null));
    expect((await accountOf(ana)).alerts.every((alert) => alert.isRead)).toBe(true);
  });
});

describe("payments", () => {
  const ready = async (method: "home" | "pickup_point") => {
    const ana = await join("ana");
    await act(ana, (context) => payments.rentPaidGame(context, "gloomhaven", 1, "pi_1"));
    await act(ana, (context) => queries.requestReturn(context, "gloomhaven", method));
    return ana;
  };

  it("gives back the whole deposit", async () => {
    await ready("pickup_point");
    expect(await confirm(await join("store"), "gloomhaven")).toEqual({ paymentId: "pi_1", amount: 70 });
  });
  it("takes the pickup at home from the deposit", async () => {
    await ready("home");
    expect((await confirm(await join("store"), "gloomhaven"))?.amount).toBeCloseTo(66.1);
  });
  it("lets the store decide about the deposit when something is wrong", async () => {
    const ana = await ready("pickup_point");
    expect(await confirm(await join("store"), "gloomhaven", "A torn card", false)).toEqual({ paymentId: "pi_1", amount: 70 });
    expect((await accountOf(ana)).alerts).toMatchObject([{ type: "deposit_released" }]);
  });
  it("only deals with each payment once", async () => {
    const ana = await join("ana");
    expect(await payments.claimPayment(db, "cs_1", ana.id, "done")).toBeNull();
    expect(await payments.claimPayment(db, "cs_1", ana.id, "refunded")).toBe("done");
  });
  it("follows what Stripe says about a plan, but never brings back a cancelled one", async () => {
    const ana = await join("ana");
    const paid = { id: "sub_1", planId: "worker", status: "active", renewsOn: "2027-01-30" } as const;
    await act(ana, (context) => payments.startPaidPlan(context, paid));
    await expect(act(ana, (context) => payments.startPaidPlan(context, { ...paid, id: "sub_2" }))).rejects.toThrow(queries.NotPossible);
    await payments.syncPaidPlan(db, { ...paid, status: "paused", renewsOn: "2027-02-28" });
    expect(await accountOf(ana)).toMatchObject({ planId: "worker", isPaused: true, renewsOn: "2027-02-28" });
    await payments.syncPaidPlan(db, { ...paid, status: "cancelled" });
    await payments.syncPaidPlan(db, paid);
    expect((await accountOf(ana)).planId).toBeNull();
  });
});

describe("guests", () => {
  it("have their own boxes and never touch the real shop", async () => {
    const [ana, guest, other] = [await join("ana"), await join("guest", true), await join("other", true)];
    await act(guest, (context) => queries.rentGame(context, "wingspan", "single"));
    expect([await copiesOf(guest, "wingspan"), await copiesOf(other, "wingspan"), await copiesOf(ana, "wingspan")]).toEqual([0, 1, 1]);
  });

  it("only see and confirm the returns of their own demo", async () => {
    const [ana, guest, other] = [await join("ana"), await join("guest", true), await join("other", true)];
    await act(guest, (context) => queries.requestReturn(context, "azul", "home"));
    expect((await returnsOf(guest)).map((one) => [one.slug, one.customer, one.isMine, one.daysLate])).toEqual([["azul", "", true, 0], ["terraforming-mars", "Lucía Martín", false, 1]]);
    expect(slugs(await returnsOf(other))).toEqual(["terraforming-mars"]);
    const [real] = await returnsOf(ana);
    await expect(queries.confirmReturn({ db, demoId: guest.demoId, today: TODAY }, real.id, { issue: null, keepsDeposit: false })).rejects.toThrow(queries.NotPossible);

    await confirm(guest, "azul");
    await confirm(guest, "terraforming-mars");
    expect((await accountOf(guest)).alerts.slice(0, 2).map((alert) => alert.type)).toEqual(["copy_available", "slot_free"]);
    expect((await accountOf(other)).alerts).toHaveLength(3); // the other demo has not noticed anything
    expect(await returnsOf(ana)).toHaveLength(1);
  });

  it("leave nothing behind", async () => {
    const count = async () => (await db.query("select (select count(*) from copies)::int as copies, (select count(*) from rentals)::int as rentals")).rows[0];
    const before = await count();
    const guest = await join("guest", true);
    await db.query("delete from profiles where id = $1", [guest.id]);
    expect(await count()).toEqual(before);
  });
});
