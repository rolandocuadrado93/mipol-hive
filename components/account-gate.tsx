"use client";
import type { ReactNode } from "react";
import { useIsReady } from "@/data/demo-account";
import { LoadingScreen } from "./state-screens";

/** Waits until this browser has read what the person has, so we never flash an empty account. */
export function AccountGate({ children }: { children: ReactNode }) {
  return useIsReady() ? children : <LoadingScreen />;
}
