"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useAccount } from "@/data/demo-account";
import { currentPlan } from "@/rules/account";
import type { Shop } from "@/rules/types";

const ShopContext = createContext<Shop | null>(null);

/** Receives the shop from the server and shares it with every screen below. */
export function ShopProvider({ shop, children }: { shop: Shop; children: ReactNode }) {
  return <ShopContext value={shop}>{children}</ShopContext>;
}

/** What almost every screen needs: the shop, the person's account and their plan. */
export function useShop() {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside ShopProvider");
  const account = useAccount();
  return { shop, account, plan: currentPlan(account, shop) };
}
