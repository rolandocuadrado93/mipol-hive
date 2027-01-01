// The shapes of the data. Names match the database columns, written in camelCase.

export type Locale = "en" | "es";

/** A text stored in both languages. */
export type Text = Record<Locale, string>;

export type Category = "family" | "strategy" | "party";
export type PlanId = "scout" | "worker" | "queen";
export type RentalType = "single" | "plan";
export type Method = "pickup_point" | "home";

export type Game = {
  slug: string;
  name: Text;
  description: Text;
  type: "base" | "expansion";
  baseGameSlug: string | null;
  category: Category;
  /** The start of its two pictures, such as "/covers/azul". Null while there are none. */
  image: string | null;
  minPlayers: number;
  maxPlayers: number;
  /** Null when we do not know it. */
  minPlaytime: number | null;
  maxPlaytime: number | null;
  minAge: number | null;
  weight: number;
  /** What it costs to buy the box again, in euros. */
  value: number;
  /** Boxes on the shelf right now. */
  availableCopies: number;
  isNew: boolean;
};

export type Plan = {
  id: PlanId;
  name: Text;
  maxGames: number;
  maxWeight: number;
  price: number;
};

export type PickupPoint = { id: string; name: Text; openingHours: Text };

/** What the shop offers. It is the same for everyone. */
export type Shop = { games: Game[]; plans: Plan[]; pickupPoints: PickupPoint[] };

/** Dates are plain "YYYY-MM-DD" strings. */
export type Rental = {
  slug: string;
  type: RentalType;
  /** Only single rentals have a due date. */
  dueOn: string | null;
  /** Weeks paid so far, extensions included. Only for single rentals. */
  weeks: number;
  /** Someone wants this game and there is no copy left for them. */
  isWaited: boolean;
  /** Set once the person has asked to return it. */
  returnMethod: Method | null;
  /** 0 with a plan. */
  deposit: number;
};

export type AlertType = "copy_available" | "slot_free" | "deposit_released" | "deposit_kept" | "new_arrival" | "at_pickup_point";
export type Alert = { id: string; type: AlertType; slug: string; createdOn: string; isRead: boolean; isPinned: boolean };

/** A box on its way back, waiting on the store dashboard. */
export type PendingReturn = { id: string; slug: string; customer: string; method: Method; daysLate: number; deposit: number; isMine: boolean };

/** Where the games are delivered. */
export type DeliveryDetails = { method: Method; pickupPointId: string | null; street: string; postalCode: string; city: string };

/** Who is logged in. Guests have no name or email. */
export type User = {
  profileId: string;
  name: string;
  email: string;
  isGuest: boolean;
  /** The store sees every return; guests, only those of their own demo shop. */
  hasDashboard: boolean;
  /** Guests, or everyone if Stripe is not configured, pay with a button that does nothing. */
  paysWithStripe: boolean;
};

/** What a person has in the shop: plan, games, queue... */
export type Account = {
  planId: PlanId | null;
  isPaused: boolean;
  renewsOn: string | null;
  rentals: Rental[];
  /** Slugs, in the order they will be sent. */
  queue: string[];
  waitlist: string[];
  history: { slug: string; returnedOn: string }[];
  alerts: Alert[];
  delivery: DeliveryDetails;
  /** False until they say where to deliver for the first time. */
  hasDeliveryDetails: boolean;
};

/** The game someone was looking at when we asked them to create an account. */
export type Wanted = { slug: string; reason: "rent" | "notify" };
