"use client";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useIsReady } from "@/data/demo-account";
import { useShop } from "./shop-provider";
import { LoadingScreen } from "./state-screens";

/** In the demo this only decides what to draw. With real accounts, the server will check it too. */
export function RequireAccount({ children }: { children: ReactNode }) {
  const { account } = useShop();
  const isReady = useIsReady();
  const router = useRouter();
  const mustLeave = isReady && !account.isLoggedIn;

  useEffect(() => {
    if (mustLeave) router.replace("/");
  }, [mustLeave, router]);

  return isReady && account.isLoggedIn ? children : <LoadingScreen />;
}
