"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useAccount } from "@/data/demo-account";
import { currentPlan } from "@/rules/account";
import type { Shop, User } from "@/rules/types";

const ShopContext = createContext<{ shop: Shop; user: User | null } | null>(null);

/** Receives the shop and the user from the server and shares them with every screen below. */
export function ShopProvider({ shop, user, children }: { shop: Shop; user: User | null; children: ReactNode }) {
  return <ShopContext value={{ shop, user }}>{children}</ShopContext>;
}

/** What almost every screen needs: the shop, who is logged in, what they have and their plan. */
export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used inside ShopProvider");
  const { shop, user } = context;
  const account = useAccount(user);
  return { shop, user, account, plan: currentPlan(account, shop) };
}
