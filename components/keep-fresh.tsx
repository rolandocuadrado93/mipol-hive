"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const A_WHILE = 30_000;

/** Other people change the shop too: asks the server again when someone moves around or comes back to this tab. */
export function KeepFresh() {
  const router = useRouter();
  const pathname = usePathname();
  const lastTime = useRef<number | null>(null);

  useEffect(() => {
    function refresh() {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      lastTime.current ??= now; // the page has just loaded, so it is fresh
      if (now - lastTime.current < A_WHILE) return;
      lastTime.current = now;
      router.refresh();
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [pathname, router]);

  return null;
}
