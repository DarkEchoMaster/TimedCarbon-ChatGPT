import { currentUser, json, type AuthEnv } from "../_auth";

interface PaymentEnv extends AuthEnv { STRIPE_SECRET_KEY?: string; }

const PACKAGES: Record<string, { currency: "credits" | "gems"; units: number; amount: number; name: string }> = {
  credits_starter: { currency: "credits", units: 10000, amount: 199, name: "10,000 Credits" },
  credits_racer: { currency: "credits", units: 30000, amount: 499, name: "30,000 Credits" },
  credits_elite: { currency: "credits", units: 75000, amount: 999, name: "75,000 Credits" },
  gems_starter: { currency: "gems", units: 100, amount: 199, name: "100 Gems" },
  gems_racer: { currency: "gems", units: 350, amount: 499, name: "350 Gems" },
  gems_elite: { currency: "gems", units: 800, amount: 999, name: "800 Gems" }
};

export const onRequestPost = async ({ request, env }: { request: Request; env: PaymentEnv }) => {
  try {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Please sign in before purchasing currency." }, 401);
    if (!env.STRIPE_SECRET_KEY) return json({ error: "Stripe checkout is not configured yet. Add STRIPE_SECRET_KEY to Cloudflare Pages." }, 503);
    const body = await request.json() as { packageId?: string };
    const pack = PACKAGES[String(body.packageId || "")];
    if (!pack) return json({ error: "Choose a valid currency package." }, 400);

    const form = new URLSearchParams();
    form.set("mode", "payment");
    form.set("success_url", "https://timedcarbon.com/?purchase=success&session_id={CHECKOUT_SESSION_ID}");
    form.set("cancel_url", "https://timedcarbon.com/?purchase=cancelled");
    form.set("client_reference_id", user.id);
    form.set("customer_email", user.email);
    form.set("line_items[0][price_data][currency]", "usd");
    form.set("line_items[0][price_data][unit_amount]", String(pack.amount));
    form.set("line_items[0][price_data][product_data][name]", pack.name);
    form.set("line_items[0][price_data][product_data][description]", "Timed Carbon digital currency. Credited to your account after payment confirmation.");
    form.set("line_items[0][quantity]", "1");
    form.set("metadata[user_id]", user.id);
    form.set("metadata[currency]", pack.currency);
    form.set("metadata[units]", String(pack.units));
    form.set("metadata[package_id]", String(body.packageId));

    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY, "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString()
    });
    const session = await response.json() as { url?: string; error?: { message?: string } };
    if (!response.ok || !session.url) return json({ error: session.error?.message || "Unable to start secure checkout." }, 502);
    return json({ url: session.url });
  } catch {
    return json({ error: "Unable to start checkout right now." }, 503);
  }
};
