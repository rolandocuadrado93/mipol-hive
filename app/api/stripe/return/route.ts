// Stripe sends people here after paying. We hand over what they paid for and show them the right page.
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { completeCheckout } from "@/data/payments";

/** Decides the next page. It is apart because redirect() works by throwing, and must stay out of "try". */
async function nextPage(sessionId: string) {
  try {
    const result = await completeCheckout(sessionId);
    if (!result) return "/home";
    const { purchase, outcome } = result;
    if (purchase.kind === "plan") return outcome === "done" ? "/welcome/games" : outcome === "unpaid" ? `/welcome/payment?plan=${purchase.planId}` : "/profile";
    if (purchase.kind === "extension") return outcome === "done" ? "/my-games" : outcome === "unpaid" ? `/my-games/extend/${purchase.slug}` : "/my-games?payment=refunded";
    if (outcome === "unpaid") return `/games/${purchase.slug}/checkout?weeks=${purchase.weeks}`;
    return outcome === "done" ? `/done?games=${purchase.slug}` : `/games/${purchase.slug}?payment=refunded`;
  } catch (error) {
    console.error(error);
    return "/my-games"; // Stripe also tells us on its own, so the payment is not lost
  }
}

export async function GET(request: NextRequest) {
  redirect(await nextPage(request.nextUrl.searchParams.get("session_id") ?? ""));
}
