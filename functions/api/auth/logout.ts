import { clearSession, json, type AuthEnv } from "../_auth";

export const onRequestPost = async ({ request, env }: { request: Request; env: AuthEnv }) => {
  try {
    const headers = await clearSession(request, env);
    return json({ success: true }, 200, headers);
  } catch {
    return json({ error: "Unable to sign out cleanly." }, 500);
  }
};
