import { currentUser, json, type AuthEnv } from "./_auth";

type GameStateEnv = AuthEnv;

async function ensureProgressTable(env: GameStateEnv) {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS player_game_progress (
      user_id TEXT PRIMARY KEY NOT NULL,
      state_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES auth_users(id) ON DELETE CASCADE
    )
  `).run();
}

export const onRequestGet = async ({ request, env }: { request: Request; env: GameStateEnv }) => {
  try {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Authentication required." }, 401);
    await ensureProgressTable(env);
    const row = await env.DB.prepare(
      "SELECT state_json, updated_at FROM player_game_progress WHERE user_id = ? LIMIT 1"
    ).bind(user.id).first();
    if (!row) return json({ state: null, updatedAt: null });
    let state: unknown;
    try {
      state = JSON.parse(String(row.state_json));
    } catch {
      return json({ error: "Saved progress could not be read. Your data has been preserved." }, 500);
    }
    return json({ state, updatedAt: row.updated_at });
  } catch (error) {
    console.error("Game progress load failed:", error);
    return json({ error: "Unable to load saved progress." }, 503);
  }
};

export const onRequestPut = async ({ request, env }: { request: Request; env: GameStateEnv }) => {
  try {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Authentication required." }, 401);
    const body = await request.json() as { state?: unknown };
    if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) {
      return json({ error: "A valid game progress object is required." }, 400);
    }
    const stateJson = JSON.stringify(body.state);
    if (stateJson.length > 2_500_000) {
      return json({ error: "Game progress is too large to save." }, 413);
    }
    await ensureProgressTable(env);
    const updatedAt = new Date().toISOString();
    await env.DB.prepare(`
      INSERT INTO player_game_progress (user_id, state_json, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        state_json = excluded.state_json,
        updated_at = excluded.updated_at
    `).bind(user.id, stateJson, updatedAt).run();
    return json({ ok: true, updatedAt });
  } catch (error) {
    console.error("Game progress save failed:", error);
    return json({ error: "Unable to save game progress." }, 503);
  }
};
