import { json, type AuthEnv } from "../_auth";
const BUNDLES: Record<string, { amount: number; currency: "credits" | "gems" }> = {
  credits_starter: { amount: 10000, currency: "credits" }, credits_racer: { amount: 30000, currency: "credits" }, credits_elite: { amount: 75000, currency: "credits" },
  gems_starter: { amount: 250, currency: "gems" }, gems_racer: { amount: 700, currency: "gems" }, gems_elite: { amount: 1600, currency: "gems" }
};
const toHex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
const safeEqual = (a: string, b: string) => a.length === b.length && [...a].reduce((d, ch, i) => d | (ch.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
async function verify(raw: string, header: string, secret: string) {
  const parts = header.split(",").map(v => v.split("="));
  const timestamp = parts.find(v => v[0] === "t")?.[1];
  const signatures = parts.filter(v => v[0] === "v1").map(v => v[1]);
  if (!timestamp || !signatures.length || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(timestamp + "." + raw)));
  return signatures.some(v => safeEqual(v, digest));
}
export const onRequestPost = async ({ request, env }: { request: Request; env: AuthEnv & { STRIPE_WEBHOOK_SECRET?: string } }) => {
  if (!env.STRIPE_WEBHOOK_SECRET) return json({ error: "Webhook is not configured." }, 503);
  const raw = await request.text();
  if (!await verify(raw, request.headers.get("stripe-signature") || "", env.STRIPE_WEBHOOK_SECRET)) return json({ error: "Invalid signature." }, 400);
  try {
    const event = JSON.parse(raw) as { id: string; type: string; data?: { object?: { id?: string; payment_status?: string; metadata?: Record<string, string> } } };
    if (event.type !== "checkout.session.completed") return json({ received: true });
    const session = event.data?.object; const metadata = session?.metadata || {};
    if (!session?.id || session.payment_status !== "paid") return json({ received: true });
    const bundle = BUNDLES[metadata.bundleId || ""]; const userId = metadata.userId;
    if (!bundle || !userId || metadata.currency !== bundle.currency || Number(metadata.amount) !== bundle.amount) return json({ error: "Invalid purchase metadata." }, 400);
    const now = new Date().toISOString();
    const result = await env.DB.prepare("INSERT OR IGNORE INTO stripe_payments (id, user_id, checkout_session_id, bundle_id, currency, amount_paid, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(event.id, userId, session.id, metadata.bundleId, bundle.currency, bundle.amount, now).run();
    if (result.meta?.changes) await env.DB.prepare("INSERT INTO player_wallets (user_id, credits, gems, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET credits = credits + excluded.credits, gems = gems + excluded.gems, updated_at = excluded.updated_at").bind(userId, bundle.currency === "credits" ? bundle.amount : 0, bundle.currency === "gems" ? bundle.amount : 0, now).run();
    return json({ received: true });
  } catch { return json({ error: "Unable to process payment event." }, 500); }
};
