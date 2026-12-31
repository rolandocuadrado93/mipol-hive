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
  minPlayers: number;
  maxPlayers: number;
  /** Null when we do not know it. */
  minPlaytime: number | null;
  maxPlaytime: number | null;
  minAge: number | null;
  weight: number;
  /** Boxes on the shelf when the page was loaded. */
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
  extended: boolean;
  /** Set once the person has asked to return it. */
  returnMethod: Method | null;
};

export type AlertType = "copy_available" | "slot_free" | "deposit_released" | "new_arrival" | "at_pickup_point";
export type Alert = { id: string; type: AlertType; slug: string; createdOn: string; isRead: boolean; isPinned: boolean };

/** A return from another customer, waiting on the store dashboard. */
export type OtherReturn = { slug: string; customer: string; method: Method; daysLate: number };

/** Who is logged in. Guests have no name or email. */
export type User = { id: string; name: string; email: string; isGuest: boolean };

/** What a person has in the shop: plan, games, queue... */
export type Account = {
  planId: PlanId | null;
  isPaused: boolean;
  renewsOn: string | null;
  rentals: Rental[];
  queue: string[];
  waitlist: string[];
  history: { slug: string; returnedOn: string; issue: string | null }[];
  alerts: Alert[];
  /** The alert shown as a push notification right now. */
  pushId: string | null;
  deliveryMethod: Method;
  pickupPointId: string;
  address: { street: string; postalCode: string; city: string };
  /** False until the first delivery, so we know we still have to ask where. */
  hasDeliveryDetails: boolean;
  /** Copies taken (-) or put back (+) in this demo. */
  copyChanges: Record<string, number>;
  otherReturns: OtherReturn[];
  signUp: { isPending: boolean; wantedSlug: string | null; reason: "rent" | "notify"; chosen: string[] };
  lastOrder: { slugs: string[]; type: RentalType; dueOn: string | null } | null;
};
