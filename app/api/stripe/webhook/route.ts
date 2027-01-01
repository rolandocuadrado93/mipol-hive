// A "webhook": an address that Stripe calls by itself when something happens, even if the person has closed the page.
import { completeCheckout, syncSubscription } from "@/data/payments";
import { readEvent } from "@/data/stripe";

export async function POST(request: Request) {
  let event;
  try {
    event = readEvent(await request.text(), request.headers.get("stripe-signature") ?? "");
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  // If anything fails here, Stripe receives an error and tries again later.
  if (event.type === "checkout.session.completed") await completeCheckout(event.data.object.id);
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") await syncSubscription(event.data.object.id);
  return new Response("OK");
}
