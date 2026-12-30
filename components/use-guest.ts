"use client";
import { useRouter } from "next/navigation";
import { today, updateAccount } from "@/data/demo-account";
import { guest } from "@/data/sample/accounts";

/** Loads the demo account, with games at home and in the queue, and opens Home. */
export function useEnterAsGuest() {
  const router = useRouter();
  return () => {
    updateAccount(() => guest(today()));
    router.push("/home");
  };
}
