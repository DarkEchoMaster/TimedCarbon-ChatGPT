import { currentUser, json, type AuthEnv } from "../_auth";

export const onRequestGet = async ({ request, env }: { request: Request; env: AuthEnv }) => {
  try {
    const user = await currentUser(request, env);
    return user ? json({ user }) : json({ user: null }, 401);
  } catch {
    return json({ error: "Authentication service is temporarily unavailable." }, 503);
  }
};
