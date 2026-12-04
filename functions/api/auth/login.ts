import { createSession, json, verifyPassword, type AuthEnv } from "../_auth";

export const onRequestPost = async ({ request, env }: { request: Request; env: AuthEnv }) => {
  try {
    const body = await request.json() as { email?: string; password?: string };
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) return json({ error: "Enter your email and password." }, 400);
    const user = await env.DB.prepare("SELECT id, username, email, password_salt, password_hash FROM auth_users WHERE email = ? LIMIT 1").bind(email).first();
    if (!user || !(await verifyPassword(password, user.password_salt, user.password_hash))) {
      return json({ error: "Email or password is incorrect." }, 401);
    }
    const headers = await createSession(request, env, user.id);
    return json({ user: { id: user.id, username: user.username, email: user.email } }, 200, headers);
  } catch {
    return json({ error: "Unable to sign in right now. Please try again." }, 500);
  }
};
