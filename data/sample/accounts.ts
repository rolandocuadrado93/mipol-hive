// The accounts of the demo: someone who has just arrived, and a guest with games to play with.
import { addDays } from "@/rules/account";
import type { Account } from "@/rules/types";

export const visitor: Account = {
  isLoggedIn: false,
  name: "",
  email: "",
  planId: null,
  isPaused: false,
  renewsOn: null,
  rentals: [],
  queue: [],
  waitlist: [],
  history: [],
  alerts: [],
  pushId: null,
  deliveryMethod: "pickup_point",
  pickupPointId: "downtown",
  address: { street: "", postalCode: "", city: "" },
  hasDeliveryDetails: false,
  copyChanges: {},
  otherReturns: [{ slug: "terraforming-mars", customer: "Lucía M.", method: "pickup_point", daysLate: 1 }],
  signUp: { isPending: false, wantedSlug: null, reason: "rent", chosen: [] },
  lastOrder: null,
};

export const guest = (today: string): Account => ({
  ...visitor,
  isLoggedIn: true,
  planId: "worker",
  renewsOn: addDays(today, 17),
  rentals: [{ slug: "azul", type: "plan", dueOn: null, extended: false, returnMethod: null }],
  queue: ["wingspan", "terraforming-mars", "carcassonne"],
  history: [
    { slug: "dixit", returnedOn: addDays(today, -30), issue: null },
    { slug: "catan", returnedOn: addDays(today, -60), issue: null },
  ],
  alerts: [
    { id: "demo-1", type: "new_arrival", slug: "carcassonne", createdOn: addDays(today, -1), isRead: false, isPinned: false },
    { id: "demo-2", type: "at_pickup_point", slug: "azul", createdOn: addDays(today, -12), isRead: true, isPinned: false },
    { id: "demo-3", type: "slot_free", slug: "dixit", createdOn: addDays(today, -30), isRead: true, isPinned: false },
  ],
  address: { street: "Calle Mayor, 1, 2A", postalCode: "28001", city: "Madrid" },
  hasDeliveryDetails: true,
});
