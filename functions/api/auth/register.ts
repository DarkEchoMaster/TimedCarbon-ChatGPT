import { createSession, json, passwordHash, validEmail, type AuthEnv } from "../_auth";

export const onRequestPost = async ({ request, env }: { request: Request; env: AuthEnv }) => {
  try {
    const body = await request.json() as { username?: string; email?: string; password?: string };
    const username = String(body.username || "").trim().slice(0, 24);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (username.length < 3) return json({ error: "Choose a username with at least 3 characters." }, 400);
    if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);
    if (password.length < 10) return json({ error: "Use a password with at least 10 characters." }, 400);
    const { salt, hash } = await passwordHash(password);
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare("INSERT INTO auth_users (id, username, email, password_salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(id, username, email, salt, hash, new Date().toISOString()).run();
    } catch {
      return json({ error: "An account with that email already exists." }, 409);
    }
    const headers = await createSession(request, env, id);
    return json({ user: { id, username, email } }, 201, headers);
  } catch {
    return json({ error: "Unable to create your account right now. Please try again." }, 500);
  }
};
