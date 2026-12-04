import { currentUser, json, type AuthEnv } from "../_auth";

export const onRequestGet = async ({ request, env }: { request: Request; env: AuthEnv }) => {
  try {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Please sign in to view your wallet." }, 401);
    const now = new Date().toISOString();
    await env.DB.prepare("INSERT OR IGNORE INTO wallet_balances (user_id, credits, gems, updated_at) VALUES (?, 0, 0, ?)").bind(user.id, now).run();
    const balance = await env.DB.prepare("SELECT credits, gems FROM wallet_balances WHERE user_id = ?").bind(user.id).first();
    return json({ userId: user.id, balances: { credits: Number(balance?.credits || 0), gems: Number(balance?.gems || 0) } });
  } catch {
    return json({ error: "Wallet service is temporarily unavailable." }, 503);
  }
};
