"use client";
import { ErrorScreen } from "@/components/state-screens";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <ErrorScreen onRetry={reset} />;
}
