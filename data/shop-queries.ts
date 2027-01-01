// Everything that knows SQL: the questions we ask the database and how its answers become our types.
import type { Game, PickupPoint, Plan, Shop } from "@/rules/types";

/** A row as the database returns it: column names and their values. */
type Row = Record<string, unknown>;

/** Runs a query and returns its rows. In production it is Neon; in the tests, a small local PostgreSQL. */
export type RunQuery = (query: string, values?: unknown[]) => Promise<Row[]>;

const PLANS = "select id, name, name_es, max_games, max_weight, price from plans order by max_weight";

const PICKUP_POINTS = "select id, name, name_es, opening_hours, opening_hours_es from pickup_points order by id";

// The last three base games are the new arrivals. $1 is the guest who owns the boxes, or null for the real ones.
const GAMES = `
  select slug, name, name_es, description, description_es, type, base_game_slug, category, image,
         min_players, max_players, min_playtime, max_playtime, min_age, weight, value,
         (select count(*) from copies c where c.game_id = catalog.id and c.status = 'available' and c.demo_profile_id is not distinct from $1::bigint) as available_copies,
         id in (select id from games where type = 'base' order by created_at desc, id desc limit 3) as is_new
  from catalog
  order by id`;

// The database uses names_like_this and may send numbers as text; our types use namesLikeThis and real numbers.
const toPlan = (row: Row): Plan => ({
  id: row.id as Plan["id"],
  name: { en: String(row.name), es: String(row.name_es) },
  maxGames: Number(row.max_games),
  maxWeight: Number(row.max_weight),
  price: Number(row.price),
});

const toPickupPoint = (row: Row): PickupPoint => ({
  id: String(row.id),
  name: { en: String(row.name), es: String(row.name_es) },
  openingHours: { en: String(row.opening_hours), es: String(row.opening_hours_es) },
});

const toGame = (row: Row): Game => ({
  slug: String(row.slug),
  // Empty Spanish texts mean "the same as in English".
  name: { en: String(row.name), es: String(row.name_es ?? row.name) },
  description: { en: String(row.description), es: String(row.description_es || row.description) },
  type: row.type as Game["type"],
  baseGameSlug: row.base_game_slug === null ? null : String(row.base_game_slug),
  category: row.category as Game["category"],
  image: row.image === null ? null : String(row.image),
  minPlayers: Number(row.min_players),
  maxPlayers: Number(row.max_players),
  minPlaytime: row.min_playtime === null ? null : Number(row.min_playtime),
  maxPlaytime: row.max_playtime === null ? null : Number(row.max_playtime),
  minAge: row.min_age === null ? null : Number(row.min_age),
  weight: Number(row.weight),
  value: Number(row.value),
  availableCopies: Number(row.available_copies),
  isNew: row.is_new === true,
});

/** Asks the three questions at the same time and waits for all the answers. */
export async function readShop(run: RunQuery, demoId: string | null = null): Promise<Shop> {
  const [games, plans, pickupPoints] = await Promise.all([run(GAMES, [demoId]), run(PLANS), run(PICKUP_POINTS)]);
  return { games: games.map(toGame), plans: plans.map(toPlan), pickupPoints: pickupPoints.map(toPickupPoint) };
}
