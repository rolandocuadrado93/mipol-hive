// What each person has, in the database. The rules decide what is allowed; here we read it and write it down.
import { addDays, addMonths, canRent, canUseQueue, currentPlan, gamesOverLimit, extensionProblem, nextShipment } from "@/rules/account";
import { depositOf, depositRefund, findGame, MAX_WEEKS, rentalTotal, weeksPrice } from "@/rules/catalog";
import type { Account, DeliveryDetails, Game, Method, PendingReturn, PlanId, RentalType, Shop } from "@/rules/types";

/** Anything that can run a query: the shared connections, a transaction or the test database. */
export type Database = { query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

/** Everything an action needs to know. `demoId` is the guest who owns the boxes, or null for the real shop. */
export type Context = { db: Database; profileId: string; demoId: string | null; account: Account; shop: Shop; today: string };

/** The action is not possible any more: the last copy is gone, the plan is full... */
export class NotPossible extends Error {}

function ensure(condition: unknown): asserts condition {
  if (!condition) throw new NotPossible();
}

// ---------- Reading ----------

// Someone else wants the game of rental "r" and there is no copy on the shelf. It counts "Notify me" and the queues of
// plans that include the game. Guests are alone in their demo shop, so nobody waits for their games.
const IS_WAITED = `
  (r.type = 'single' and c.demo_profile_id is null
    and not exists (select 1 from copies free where free.game_id = g.id and free.status = 'available' and free.demo_profile_id is null)
    and exists (select 1 from profiles other
                 where other.id <> r.profile_id and not other.is_guest
                   and (exists (select 1 from waitlist w where w.profile_id = other.id and w.game_id = g.id)
                        or exists (select 1 from queue_items q join subscriptions os on os.profile_id = q.profile_id and os.status = 'active'
                                     join plans op on op.id = os.plan_id
                                    where q.profile_id = other.id and q.game_id = g.id and op.max_weight >= g.weight))))`;

// One question that brings everything. $1, $2... are filled in by the database, so nobody can sneak in SQL.
const ACCOUNT = `
  select p.delivery_method, p.pickup_point_id, p.address, p.postal_code, p.city, p.has_delivery_details,
         s.plan_id, s.status, s.renews_on::text as renews_on,
         (select coalesce(json_agg(json_build_object('slug', g.slug, 'type', r.type, 'dueOn', r.due_on, 'weeks', r.weeks, 'deposit', r.deposit, 'isWaited', ${IS_WAITED},
                                                     'returnMethod', r.return_method) order by r.id), '[]')
            from rentals r join copies c on c.id = r.copy_id join games g on g.id = c.game_id
           where r.profile_id = p.id and r.status not in ('closed', 'cancelled')) as rentals,
         (select coalesce(json_agg(json_build_object('slug', g.slug, 'returnedOn', r.returned_on) order by r.returned_on desc, r.id desc), '[]')
            from rentals r join copies c on c.id = r.copy_id join games g on g.id = c.game_id
           where r.profile_id = p.id and r.status = 'closed') as history,
         (select coalesce(json_agg(g.slug order by q.position), '[]')
            from queue_items q join games g on g.id = q.game_id where q.profile_id = p.id) as queue,
         (select coalesce(json_agg(g.slug), '[]')
            from waitlist w join games g on g.id = w.game_id where w.profile_id = p.id) as waitlist,
         (select coalesce(json_agg(json_build_object('id', a.id::text, 'type', a.type, 'slug', a.slug, 'isRead', a.is_read, 'isPinned', a.is_pinned,
                                                     'createdOn', (a.created_at at time zone 'Europe/Madrid')::date) order by a.id desc), '[]')
            from (select a.*, g.slug from alerts a join games g on g.id = a.game_id where a.profile_id = p.id order by a.id desc limit 50) a) as alerts
  from profiles p
  left join subscriptions s on s.profile_id = p.id and s.status <> 'cancelled'
  where p.id = $1`;

export async function readAccount(db: Database, profileId: string, today: string): Promise<Account> {
  const [row] = (await db.query(ACCOUNT, [profileId])).rows;
  // Stripe tells us each new date. Plans without Stripe renew on their own, so we move the date forward.
  // Always counting from the original day: the 30th becomes the 28th in February, and the 30th again in March.
  const firstRenewal = row.renews_on as string | null;
  let renewsOn = firstRenewal;
  for (let months = 1; firstRenewal && renewsOn && renewsOn < today; months++) renewsOn = addMonths(firstRenewal, months);
  return {
    planId: row.plan_id as PlanId | null,
    isPaused: row.status === "paused",
    renewsOn,
    rentals: row.rentals as Account["rentals"],
    history: row.history as Account["history"],
    queue: row.queue as string[],
    waitlist: row.waitlist as string[],
    alerts: row.alerts as Account["alerts"],
    delivery: {
      method: row.delivery_method as Method,
      pickupPointId: row.pickup_point_id === null ? null : String(row.pickup_point_id),
      street: String(row.address ?? ""),
      postalCode: String(row.postal_code ?? ""),
      city: String(row.city ?? ""),
    },
    hasDeliveryDetails: row.has_delivery_details === true,
  };
}

/** Returns waiting for the store: the real ones, or those of one guest's demo shop. */
export async function readPendingReturns(db: Database, demoId: string | null, profileId: string, today: string): Promise<PendingReturn[]> {
  const { rows } = await db.query(
    `select r.id::text as id, g.slug, p.name, p.is_guest, p.id::text as profile_id, r.return_method, r.deposit, greatest(0, $2::date - r.due_on)::int as days_late
       from rentals r join copies c on c.id = r.copy_id join games g on g.id = c.game_id join profiles p on p.id = r.profile_id
      where r.status = 'return_requested' and c.demo_profile_id is not distinct from $1::bigint
      order by r.id`,
    [demoId, today],
  );
  return rows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    customer: row.is_guest ? "" : String(row.name),
    method: row.return_method as Method,
    daysLate: Number(row.days_late ?? 0),
    deposit: Number(row.deposit),
    isMine: row.profile_id === profileId,
  }));
}

// ---------- Renting ----------

/** Only for single rentals: for how long, and the payment in Stripe if there is one. */
type SingleDetails = { weeks?: number; paymentId?: string | null };

/** The common part of renting: take one box of each game and clean up the lists. */
async function takeHome({ db, profileId, demoId, account, today }: Context, games: Game[], type: RentalType, { weeks = 1, paymentId = null }: SingleDetails = {}) {
  const { method } = account.delivery;
  for (const game of games) {
    // "for update skip locked": if two people want the last box at the same time, only one gets it.
    const { rows } = await db.query(
      `update copies set status = 'rented'
        where id = (select c.id from copies c join games g on g.id = c.game_id
                     where g.slug = $1 and c.status = 'available' and c.demo_profile_id is not distinct from $2::bigint
                     order by c.id limit 1 for update of c skip locked)
        returning id`,
      [game.slug, demoId],
    );
    ensure(rows.length === 1);
    await db.query(
      `insert into rentals (profile_id, copy_id, type, delivery_method, sent_on, due_on, price, deposit, stripe_payment_id, weeks) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [profileId, rows[0].id, type, method, today, type === "single" ? addDays(today, weeks * 7) : null, rentalTotal(game, type, method, weeks), type === "single" ? depositOf(game) : 0, paymentId, weeks],
    );
  }
  const slugs = games.map((game) => game.slug);
  await db.query("delete from queue_items where profile_id = $1 and game_id in (select id from games where slug = any($2))", [profileId, slugs]);
  await db.query("delete from waitlist where profile_id = $1 and game_id in (select id from games where slug = any($2))", [profileId, slugs]);
  await db.query(
    `update alerts set is_pinned = false
      where profile_id = $1 and type = 'copy_available' and game_id in (select id from games where slug = any($2))`,
    [profileId, slugs],
  );
}

export async function rentGame(context: Context, slug: string, type: RentalType, details: SingleDetails = {}) {
  const game = findGame(context.shop, slug);
  ensure(isWeeks(details.weeks ?? 1) && game && canRent(context.account, context.shop, game, type));
  await takeHome(context, [game], type, details);
}

/** Nothing ships on its own: the person presses "Send games". */
export async function sendQueue(context: Context) {
  const games = nextShipment(context.account, context.shop);
  ensure(games.length > 0);
  await takeHome(context, games, "plan");
  await context.db.query("update alerts set is_pinned = false where profile_id = $1 and type = 'slot_free'", [context.profileId]);
}

export const isWeeks = (weeks: number) => Number.isInteger(weeks) && weeks >= 1 && weeks <= MAX_WEEKS;

/** Checks that a rental can have some more weeks. Throws if it cannot. */
export function checkExtension({ account, shop, today }: Pick<Context, "account" | "shop" | "today">, slug: string, weeks: number, isPaid = false) {
  const game = findGame(shop, slug);
  const rental = account.rentals.find((one) => one.slug === slug);
  ensure(game && rental && isWeeks(weeks) && rental.weeks + weeks <= MAX_WEEKS);
  const problem = extensionProblem(rental, today);
  // It was possible when they went to pay. If someone started waiting, or midnight passed meanwhile, we keep our word.
  ensure(problem === null || (isPaid && (problem === "waited" || problem === "late")));
  return game;
}

export async function extendRental(context: Context, slug: string, weeks: number, isPaid = false) {
  const game = checkExtension(context, slug, weeks, isPaid);
  await context.db.query(
    `update rentals r set due_on = due_on + $3::int * 7, weeks = weeks + $3::int, price = price + $4
       from copies c join games g on g.id = c.game_id
      where c.id = r.copy_id and r.profile_id = $1 and g.slug = $2 and r.status in ('on_the_way', 'at_home')`,
    [context.profileId, slug, weeks, weeksPrice(game, weeks)],
  );
}

// ---------- Returning ----------

/** Step 1 of a return: the person asks for it. Pass null to cancel. */
export async function requestReturn({ db, profileId }: Context, slug: string, method: Method | null) {
  const { rows } = await db.query(
    `update rentals r set return_method = $3, status = $4
       from copies c join games g on g.id = c.game_id
      where c.id = r.copy_id and r.profile_id = $1 and g.slug = $2 and r.status not in ('closed', 'cancelled')
      returning r.copy_id`,
    [profileId, slug, method, method ? "return_requested" : "at_home"],
  );
  ensure(rows.length === 1);
  await db.query("update copies set status = $2 where id = $1", [rows[0].copy_id, method ? "in_transit" : "rented"]);
}

/** What the store decides. Without an issue, the deposit always goes back. */
export type Check = { issue: string | null; keepsDeposit: boolean };

/** Step 2: the store checks the box. With an issue, the box does not go back to the shelf. Returns the money to give back, if it was paid with Stripe. */
export async function confirmReturn({ db, demoId, today }: Pick<Context, "db" | "demoId" | "today">, rentalId: string, { issue, keepsDeposit }: Check) {
  const { rows } = await db.query(
    `update rentals r set status = 'closed', returned_on = $3, issue = $4
       from copies c
      where c.id = r.copy_id and r.id = $1 and r.status = 'return_requested' and c.demo_profile_id is not distinct from $2::bigint
      returning r.profile_id, r.type, r.copy_id, c.game_id, r.deposit, r.return_method, r.stripe_payment_id`,
    [rentalId, demoId, today, issue],
  );
  ensure(rows.length === 1);
  const { profile_id: owner, type, copy_id: copy, game_id: game } = rows[0];
  await db.query("update copies set status = $2 where id = $1", [copy, issue ? "under_review" : "available"]);
  if (type === "plan") await db.query("insert into alerts (profile_id, game_id, type) values ($1, $2, 'slot_free')", [owner, game]);
  const isKept = issue !== null && keepsDeposit;
  const amount = type === "single" && !isKept ? depositRefund(Number(rows[0].deposit), rows[0].return_method as Method) : 0;
  if (type === "single") {
    await db.query("update rentals set deposit_refund = $2 where id = $1", [rentalId, amount]);
    await db.query("insert into alerts (profile_id, game_id, type) values ($1, $2, $3)", [owner, game, isKept ? "deposit_kept" : "deposit_released"]);
  }
  const refund = { paymentId: rows[0].stripe_payment_id as string | null, amount };
  if (issue) return refund;

  // Tell everyone who was waiting for this game: with "Notify me", or in the queue of a plan.
  await db.query(
    `insert into alerts (profile_id, game_id, type)
     select p.id, $1::bigint, 'copy_available' from profiles p
      where p.id <> $2 and (case when $3::bigint is null then not p.is_guest else p.id = $3 end)
        and (exists (select 1 from waitlist w where w.profile_id = p.id and w.game_id = $1)
             or exists (select 1 from queue_items q join subscriptions s on s.profile_id = q.profile_id and s.status <> 'cancelled'
                         where q.profile_id = p.id and q.game_id = $1))`,
    [game, owner, demoId],
  );
  await db.query(
    `delete from waitlist w using profiles p
      where p.id = w.profile_id and w.game_id = $1 and (case when $2::bigint is null then not p.is_guest else p.id = $2 end)`,
    [game, demoId],
  );
  return refund;
}

// ---------- Queue and "Notify me" ----------

export async function setQueued({ db, profileId, shop, account }: Context, slug: string, isQueued: boolean) {
  if (isQueued) {
    const game = findGame(shop, slug);
    ensure(game && canUseQueue(account, shop, game));
    await db.query(
      `insert into queue_items (profile_id, game_id, position)
       select $1::bigint, g.id, (select coalesce(max(position), 0) + 1 from queue_items where profile_id = $1) from games g where g.slug = $2
       on conflict (profile_id, game_id) do nothing`,
      [profileId, slug],
    );
  } else await db.query("delete from queue_items where profile_id = $1 and game_id = (select id from games where slug = $2)", [profileId, slug]);
}

/** Saves a new order. Games that are not in the list go after it, in the order they had. */
export async function orderQueue({ db, profileId, account }: Context, slugs: string[]) {
  const order = [...slugs, ...account.queue.filter((slug) => !slugs.includes(slug))];
  await db.query(
    `insert into queue_items (profile_id, game_id, position)
     select $1::bigint, g.id, wanted.position from unnest($2::text[]) with ordinality as wanted (slug, position) join games g using (slug)
     on conflict (profile_id, game_id) do update set position = excluded.position`,
    [profileId, order],
  );
}

export async function setWaiting({ db, profileId }: Context, slug: string, isWaiting: boolean) {
  await db.query(
    isWaiting
      ? "insert into waitlist (profile_id, game_id) select $1::bigint, id from games where slug = $2 on conflict do nothing"
      : "delete from waitlist where profile_id = $1 and game_id = (select id from games where slug = $2)",
    [profileId, slug],
  );
}

// ---------- Plan, delivery and alerts ----------

/** Pass null to continue without a plan. */
export async function changePlan({ db, profileId, account, shop, today }: Context, planId: PlanId | null) {
  const plan = shop.plans.find((one) => one.id === planId) ?? null;
  ensure(gamesOverLimit(account, plan) === 0);
  if (!plan) await db.query("update subscriptions set status = 'cancelled' where profile_id = $1 and status <> 'cancelled'", [profileId]);
  else if (currentPlan(account, shop)) {
    await db.query("update subscriptions set plan_id = $2, status = 'active' where profile_id = $1 and status <> 'cancelled'", [profileId, plan.id]);
  } else {
    await db.query("insert into subscriptions (profile_id, plan_id, started_on, renews_on) values ($1, $2, $3, $4)", [profileId, plan.id, today, addMonths(today, 1)]);
  }
}

export async function setPaused({ db, profileId }: Context, isPaused: boolean) {
  await db.query("update subscriptions set status = $2 where profile_id = $1 and status <> 'cancelled'", [profileId, isPaused ? "paused" : "active"]);
}

export async function saveDelivery({ db, profileId }: Pick<Context, "db" | "profileId">, delivery: DeliveryDetails) {
  await db.query(
    `update profiles set delivery_method = $2, pickup_point_id = (select id from pickup_points where id::text = $3),
            address = $4, postal_code = $5, city = $6, has_delivery_details = true
      where id = $1`,
    [profileId, delivery.method, delivery.pickupPointId, delivery.street, delivery.postalCode, delivery.city],
  );
}

/** Without an id, it marks them all. */
export async function readAlerts({ db, profileId }: Context, id: string | null) {
  await db.query("update alerts set is_read = true, is_pinned = is_pinned and $2::text is null where profile_id = $1 and ($2::text is null or id::text = $2)", [profileId, id]);
}

export async function unpinAlert({ db, profileId }: Context, id: string) {
  await db.query("update alerts set is_pinned = false where profile_id = $1 and id::text = $2", [profileId, id]);
}

// ---------- Guests ----------

/** Gives a new guest their own demo shop: a copy of every box, a plan, a game at home and something to check on the dashboard. */
export async function setUpGuest(db: Database, profileId: string, today: string) {
  const run = (text: string, ...values: unknown[]) => db.query(text, [profileId, ...values]);
  await run(`insert into copies (game_id, condition, purchased_on, demo_profile_id)
             select game_id, condition, purchased_on, $1::bigint from copies where demo_profile_id is null and status <> 'retired' order by id`);
  await run("insert into subscriptions (profile_id, plan_id, started_on, renews_on) values ($1, 'worker', $2::date - 13, $2::date + 17)", today);
  await run(`update profiles set address = 'Calle Mayor, 1, 2A', postal_code = '28001', city = 'Madrid', has_delivery_details = true,
                    pickup_point_id = (select min(id) from pickup_points) where id = $1`);
  await run(`insert into queue_items (profile_id, game_id, position)
             select $1::bigint, g.id, wanted.position from unnest(array['wingspan', 'terraforming-mars', 'carcassonne']) with ordinality as wanted (slug, position)
             join games g using (slug)`);

  const box = `(select min(c.id) from copies c join games g on g.id = c.game_id where c.demo_profile_id = $1 and g.slug = $2)`;
  await run(`insert into rentals (profile_id, copy_id, type, status, delivery_method, sent_on) select $1::bigint, ${box}, 'plan', 'at_home', 'pickup_point', $3::date - 13`, "azul", today);
  await run(`update copies set status = 'rented' where id = ${box}`, "azul");
  for (const [slug, days] of [["catan", 60], ["dixit", 30]] as const) {
    await run(`insert into rentals (profile_id, copy_id, type, status, delivery_method, return_method, sent_on, returned_on)
               select $1::bigint, ${box}, 'plan', 'closed', 'pickup_point', 'pickup_point', $3::date - $4::int - 20, $3::date - $4::int`, slug, today, days);
  }
  // Lucía has the only Terraforming Mars of this demo and wants to return it, one day late.
  await run(`insert into rentals (profile_id, copy_id, type, status, delivery_method, return_method, sent_on, due_on, price, deposit)
             select p.id, ${box}, 'single', 'return_requested', 'pickup_point', 'pickup_point', $3::date - 8, $3::date - 1, 7.90, 35
               from profiles p where p.email = 'lucia@example.com'`, "terraforming-mars", today);
  await run(`update copies set status = 'in_transit' where id = ${box}`, "terraforming-mars");

  await run(`insert into alerts (profile_id, game_id, type, is_read, is_pinned, created_at)
             select $1::bigint, g.id, a.type, a.is_read, false, now() - a.age
               from (values ('dixit', 'slot_free', true, interval '30 days'), ('azul', 'at_pickup_point', true, interval '12 days'),
                            ('carcassonne', 'new_arrival', false, interval '1 day')) as a (slug, type, is_read, age) join games g using (slug)
              order by a.age desc`);
}
