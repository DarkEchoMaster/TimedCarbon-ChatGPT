import { currentUser, json, type AuthEnv } from "../_auth";
export const onRequestGet = async ({ request, env }: { request: Request; env: AuthEnv }) => {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to view your wallet." }, 401);
  const wallet = await env.DB.prepare("SELECT credits, gems FROM player_wallets WHERE user_id = ?").bind(user.id).first() as { credits?: number; gems?: number } | null;
  return json({ credits: wallet?.credits || 0, gems: wallet?.gems || 0 });
};
