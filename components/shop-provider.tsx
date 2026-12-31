"use client";
import { createContext, useContext, type ReactNode } from "react";
import { currentPlan } from "@/rules/account";
import type { Account, Shop, User } from "@/rules/types";

/** What the server knows about this visit. When something changes, the server sends it again and the screens redraw. */
type Visit = { shop: Shop; user: User | null; account: Account; today: string };

const ShopContext = createContext<Visit | null>(null);

/** Shares the visit with every screen below. */
export function ShopProvider({ visit, children }: { visit: Visit; children: ReactNode }) {
  return <ShopContext value={visit}>{children}</ShopContext>;
}

/** What almost every screen needs: the shop, who is logged in, what they have and their plan. */
export function useShop() {
  const visit = useContext(ShopContext);
  if (!visit) throw new Error("useShop must be used inside ShopProvider");
  return { ...visit, plan: currentPlan(visit.account, visit.shop) };
}
