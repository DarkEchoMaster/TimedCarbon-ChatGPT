import { currentUser, json, type AuthEnv } from "../_auth";
const BUNDLES: Record<string, { label: string; amount: number; currency: "credits" | "gems"; stripeAmount: number }> = {
  credits_starter: { label: "10,000 Credits", amount: 10000, currency: "credits", stripeAmount: 199 },
  credits_racer: { label: "30,000 Credits", amount: 30000, currency: "credits", stripeAmount: 499 },
  credits_elite: { label: "75,000 Credits", amount: 75000, currency: "credits", stripeAmount: 999 },
  gems_starter: { label: "250 Gems", amount: 250, currency: "gems", stripeAmount: 199 },
  gems_racer: { label: "700 Gems", amount: 700, currency: "gems", stripeAmount: 499 },
  gems_elite: { label: "1,600 Gems", amount: 1600, currency: "gems", stripeAmount: 999 }
};
export const onRequestPost = async ({ request, env }: { request: Request; env: AuthEnv & { STRIPE_SECRET_KEY?: string } }) => {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to purchase currency." }, 401);
  if (!env.STRIPE_SECRET_KEY) return json({ error: "Checkout is not configured. Add STRIPE_SECRET_KEY in Cloudflare Pages settings." }, 503);
  try {
    const body = await request.json() as { bundleId?: string };
    const bundle = body.bundleId ? BUNDLES[body.bundleId] : undefined;
    if (!bundle) return json({ error: "Choose a valid currency bundle." }, 400);
    const origin = new URL(request.url).origin;
    const form = new URLSearchParams({
      mode: "payment",
      success_url: origin + "/?checkout=success",
      cancel_url: origin + "/?checkout=cancelled",
      client_reference_id: user.id,
      customer_email: user.email,
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(bundle.stripeAmount),
      "line_items[0][price_data][product_data][name]": "TimedCarbon " + bundle.label,
      "line_items[0][quantity]": "1",
      "metadata[userId]": user.id,
      "metadata[bundleId]": body.bundleId!,
      "metadata[currency]": bundle.currency,
      "metadata[amount]": String(bundle.amount)
    });
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY, "Content-Type": "application/x-www-form-urlencoded" }, body: form });
    const session = await response.json() as { url?: string; error?: { message?: string } };
    if (!response.ok || !session.url) return json({ error: session.error?.message || "Unable to start secure checkout." }, 502);
    return json({ url: session.url });
  } catch { return json({ error: "Unable to start secure checkout." }, 500); }
};
