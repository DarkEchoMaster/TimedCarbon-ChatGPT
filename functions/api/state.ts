interface D1DatabaseLike {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = unknown>(): Promise<T | null>;
      run(): Promise<unknown>;
    };
  };
}

interface Env { DB: D1DatabaseLike }
interface PagesContext { request: Request; env: Env }

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  },
});

const validPlayerId = (value: string | null): value is string =>
  !!value && /^[a-zA-Z0-9_-]{16,80}$/.test(value);

export async function onRequestGet({ request, env }: PagesContext) {
  const playerId = new URL(request.url).searchParams.get('playerId');
  if (!validPlayerId(playerId)) return json({ error: 'A valid playerId is required.' }, 400);

  const row = await env.DB.prepare(
    'SELECT state_json, updated_at FROM player_states WHERE player_id = ? LIMIT 1'
  ).bind(playerId).first<{ state_json: string; updated_at: string }>();

  if (!row) return json({ exists: false, state: {} });
  try {
    return json({ exists: true, state: JSON.parse(row.state_json), updatedAt: row.updated_at });
  } catch {
    return json({ error: 'Saved player data could not be read.' }, 500);
  }
}

export async function onRequestPost({ request, env }: PagesContext) {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ error: 'Content-Type must be application/json.' }, 415);
  }

  const raw = await request.text();
  if (raw.length > 1_500_000) return json({ error: 'Save data exceeds the 1.5 MB limit.' }, 413);

  let payload: { playerId?: string; state?: Record<string, unknown> };
  try { payload = JSON.parse(raw); }
  catch { return json({ error: 'Invalid JSON payload.' }, 400); }

  if (!validPlayerId(payload.playerId ?? null)) return json({ error: 'A valid playerId is required.' }, 400);
  if (!payload.state || typeof payload.state !== 'object' || Array.isArray(payload.state)) {
    return json({ error: 'A player state object is required.' }, 400);
  }

  const state: Record<string, string> = {};
  for (const [key, value] of Object.entries(payload.state)) {
    if (key.startsWith('genesis_') && typeof value === 'string') state[key] = value;
  }

  await env.DB.prepare(`
    INSERT INTO player_states (player_id, state_json, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(player_id) DO UPDATE SET
      state_json = excluded.state_json,
      updated_at = datetime('now')
  `).bind(payload.playerId, JSON.stringify(state)).run();

  return json({ success: true, updatedAt: new Date().toISOString() });
}
