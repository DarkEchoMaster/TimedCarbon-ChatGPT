import { json, type AuthEnv } from "../_auth";

interface WebhookEnv extends AuthEnv { STRIPE_WEBHOOK_SECRET?: string; }

const PACKAGES: Record<string, { currency: "credits" | "gems"; units: number; amount: number }> = {
  credits_starter: { currency: "credits", units: 10000, amount: 199 },
  credits_racer: { currency: "credits", units: 30000, amount: 499 },
  credits_elite: { currency: "credits", units: 75000, amount: 999 },
  gems_starter: { currency: "gems", units: 100, amount: 199 },
  gems_racer: { currency: "gems", units: 350, amount: 499 },
  gems_elite: { currency: "gems", units: 800, amount: 999 }
};

function hexToBytes(hex: string) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

async function verifyStripeSignature(payload: string, header: string, secret: string) {
  const parts = header.split(",").map((part) => part.split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || !signatures.length || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const signedPayload = new TextEncoder().encode(timestamp + "." + payload);
  for (const signature of signatures) {
    try {
      if (await crypto.subtle.verify("HMAC", key, hexToBytes(signature), signedPayload)) return true;
    } catch { /* try next signature */ }
  }
  return false;
}

export const onRequestPost = async ({ request, env }: { request: Request; env: WebhookEnv }) => {
  try {
    if (!env.STRIPE_WEBHOOK_SECRET) return json({ error: "Stripe webhook is not configured." }, 503);
    const payload = await request.text();
    const signature = request.headers.get("stripe-signature") || "";
    if (!(await verifyStripeSignature(payload, signature, env.STRIPE_WEBHOOK_SECRET))) return json({ error: "Invalid webhook signature." }, 400);

    const event = JSON.parse(payload) as { type?: string; data?: { object?: any } };
    if (event.type !== "checkout.session.completed") return json({ received: true });
    const session = event.data?.object;
    if (!session || session.payment_status !== "paid") return json({ received: true });
    const sessionId = String(session.id || "");
    const userId = String(session.metadata?.user_id || "");
    const pack = PACKAGES[String(session.metadata?.package_id || "")];
    if (!sessionId || !userId || !pack || session.metadata?.currency !== pack.currency || Number(session.metadata?.units) !== pack.units || Number(session.amount_total) !== pack.amount) {
      return json({ error: "Invalid checkout metadata." }, 400);
    }

    const now = new Date().toISOString();
    const column = pack.currency === "credits" ? "credits" : "gems";
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO wallet_balances (user_id, credits, gems, updated_at) VALUES (?, 0, 0, ?)").bind(userId, now),
      env.DB.prepare("INSERT OR IGNORE INTO wallet_transactions (stripe_session_id, user_id, currency, units, amount_total, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(sessionId, userId, pack.currency, pack.units, pack.amount, now),
      env.DB.prepare("UPDATE wallet_balances SET " + column + " = " + column + " + ?, updated_at = ? WHERE user_id = ? AND changes() = 1").bind(pack.units, now, userId)
    ]);
    return json({ received: true });
  } catch {
    return json({ error: "Webhook processing failed." }, 500);
  }
};
