import type { Account } from "@/rules/types";

/** Someone who has not logged in, or has just created their account. */
export const visitor: Account = {
  planId: null,
  isPaused: false,
  renewsOn: null,
  rentals: [],
  queue: [],
  waitlist: [],
  history: [],
  alerts: [],
  delivery: { method: "pickup_point", pickupPointId: null, street: "", postalCode: "", city: "" },
  hasDeliveryDetails: false,
};
