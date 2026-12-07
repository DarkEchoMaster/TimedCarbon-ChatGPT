import { currentUser, json, type AuthEnv } from "./_auth";

type RaceEnv = AuthEnv;
type Mode = "3d-grandprix" | "topdown";

type VehicleSnapshot = {
  id: string;
  manufacturer?: string;
  model?: string;
  totalCPR?: number;
  topSpeed?: number;
  horsepower?: number;
  cosmetics?: { paintColor?: string };
  tokenId?: number | string;
  owner?: string;
};

type RaceStanding = {
  rank: number;
  id: string;
  driver: string;
  model: string;
  color: string;
  isPlayer: boolean;
  isPlayerOwned?: boolean;
  tokenId?: number;
  ownerAddress?: string;
  speedMph: number;
  gapString: string;
  totalDistance: number;
};

const RACE_DURATION_MS = 65_000;

async function ensureRaceTable(env: RaceEnv) {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS race_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
      mode TEXT NOT NULL,
      track_id TEXT NOT NULL,
      track_name TEXT NOT NULL,
      vehicle_id TEXT NOT NULL,
      player_snapshot_json TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finishes_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      career_mode INTEGER NOT NULL DEFAULT 0,
      result_json TEXT,
      settled_at TEXT
    )
  `).run();
  try {
    await env.DB.prepare("ALTER TABLE race_sessions ADD COLUMN career_mode INTEGER NOT NULL DEFAULT 0").run();
  } catch {
    // The column already exists on databases created from the latest migration.
  }
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_race_sessions_user_status ON race_sessions(user_id, status, started_at DESC)").run();
}

function safeText(value: unknown, fallback: string, max = 80) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : fallback;
}

function makeStandings(raceId: string, player: VehicleSnapshot, username: string, trackId: string): RaceStanding[] {
  const baseCpr = Math.max(620, Math.min(990, Number(player.totalCPR) || 760));
  const rivals = [
    { id: "ai-kaelen", driver: "Kaelen Voss", manufacturer: "Kestrel", model: "667 GT2", color: "#ef4444", cpr: baseCpr + 18 },
    { id: "ai-nyx", driver: "Nyx Silver", manufacturer: "Echelon", model: "S7 Twin-Turbo", color: "#a855f7", cpr: baseCpr + 10 },
    { id: "ai-renjiro", driver: "Renjiro Takahashi", manufacturer: "Tetsuo", model: "Type-R 4-Rotor", color: "#ec4899", cpr: baseCpr - 8 },
    { id: "ai-mara", driver: "Mara Voss", manufacturer: "Caliber", model: "Thor RS", color: "#0ea5e9", cpr: baseCpr + 3 },
    { id: "ai-adrian", driver: "Adrian Cross", manufacturer: "Vettori", model: "Stradale V12", color: "#eab308", cpr: baseCpr + 24 },
    { id: "ai-rin", driver: "Rin Takahashi", manufacturer: "Kyber", model: "KX-E Hyper", color: "#22c55e", cpr: baseCpr - 15 },
    { id: "ai-ghost", driver: "Ghost Shadow", manufacturer: "Obsidian", model: "Stealth R", color: "#94a3b8", cpr: baseCpr + 6 },
    { id: "ai-eastline", driver: "Eastline Ace", manufacturer: "Tetsuo", model: "RZ Circuit", color: "#f97316", cpr: baseCpr - 2 },
    { id: "ai-titan", driver: "Drakon-01", manufacturer: "Caliber", model: "Proto Reaper", color: "#06b6d4", cpr: baseCpr + 14 }
  ];
  const playerEntry = {
    id: player.id,
    driver: username + " (You)",
    manufacturer: safeText(player.manufacturer, "Player"),
    model: safeText(player.model, "Your vehicle"),
    color: safeText(player.cosmetics?.paintColor, "#00f0ff", 16),
    cpr: baseCpr,
    isPlayer: true,
    isPlayerOwned: true,
    tokenId: Number(player.tokenId) || undefined
  };
  const entrants = [playerEntry, ...rivals.map((rival) => ({ ...rival, isPlayer: false, isPlayerOwned: false, tokenId: undefined as number | undefined }))].map((rival) => {
    const seed = Array.from(raceId + ":" + rival.id + ":" + trackId).reduce((n, char) => ((n * 31) + char.charCodeAt(0)) >>> 0, 7);
    const variance = ((seed % 1000) / 1000 - 0.5) * 26;
    const score = rival.cpr * 0.76 + (Number(player.topSpeed) || 210) * 0.07 + variance;
    return { ...rival, score };
  }).sort((a, b) => b.score - a.score);
  const trackDistance = trackId.includes("drag") ? 1609 : 9000;
  const winnerScore = entrants[0]?.score || 1;
  return entrants.map((entry, index) => ({
    rank: index + 1,
    id: entry.id,
    driver: entry.driver,
    model: entry.model,
    color: entry.color,
    isPlayer: entry.isPlayer,
    isPlayerOwned: entry.isPlayerOwned,
    tokenId: entry.tokenId,
    speedMph: Math.round(145 + Math.max(0, entry.cpr - 620) * 0.17),
    gapString: index === 0 ? "LEADER" : "+" + (0.42 + (winnerScore - entry.score) * 0.035).toFixed(2) + "s",
    totalDistance: Math.round(trackDistance * (1 - index * 0.001))
  }));
}

async function materializeRace(row: any, env: RaceEnv) {
  if (row.status === "active" && Date.now() >= Date.parse(String(row.finishes_at))) {
    let snapshot: any = {};
    try { snapshot = row.player_snapshot_json ? JSON.parse(String(row.player_snapshot_json)) : {}; } catch { snapshot = {}; }
    const vehicle = snapshot.vehicle && typeof snapshot.vehicle === "object" ? snapshot.vehicle : null;
    const standings = vehicle ? makeStandings(String(row.id), vehicle, safeText(snapshot.username, "Driver"), String(row.track_id)) : [];
    const summary = {
      raceId: String(row.id),
      trackName: String(row.track_name),
      isSpectatorOnly: false,
      participantRewardCredits: 0,
      participantRewardFuel: 0,
      participantRewardXp: 0,
      careerMode: Boolean(row.career_mode),
      standings
    };
    await env.DB.prepare("UPDATE race_sessions SET status = 'completed', result_json = ? WHERE id = ? AND user_id = ? AND status = 'active'")
      .bind(JSON.stringify(summary), row.id, row.user_id).run();
    return { ...row, status: "completed", result_json: JSON.stringify(summary) };
  }
  return row;
}

export const onRequestPost = async ({ request, env }: { request: Request; env: RaceEnv }) => {
  try {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Authentication required." }, 401);
    await ensureRaceTable(env);
    const active = await env.DB.prepare("SELECT * FROM race_sessions WHERE user_id = ? AND status = 'active' ORDER BY started_at DESC LIMIT 1").bind(user.id).first();
    if (active) return json({ race: { id: active.id, status: "active", trackId: active.track_id, trackName: active.track_name, startedAt: active.started_at, finishesAt: active.finishes_at, careerMode: Boolean(active.career_mode) } }, 409);

    const body = await request.json() as { mode?: unknown; trackId?: unknown; trackName?: unknown; vehicleId?: unknown; careerMode?: unknown };
    const mode: Mode = body.mode === "topdown" ? "topdown" : "3d-grandprix";
    const trackId = safeText(body.trackId, "neo-shinjuku", 64);
    const vehicleId = safeText(body.vehicleId, "", 128);
    const careerMode = body.careerMode === true;
    if (!vehicleId) return json({ error: "Select a vehicle before starting a race." }, 400);

    const progress = await env.DB.prepare("SELECT state_json FROM player_game_progress WHERE user_id = ? LIMIT 1").bind(user.id).first();
    if (!progress?.state_json) return json({ error: "Your garage must be synced before starting a server race." }, 409);
    let saved: any;
    try { saved = JSON.parse(String(progress.state_json)); } catch { return json({ error: "Saved garage data could not be read." }, 500); }
    const vehicle = Array.isArray(saved.vehicles) ? saved.vehicles.find((item: any) => item?.id === vehicleId && item?.owner === "Player") : null;
    if (!vehicle) return json({ error: "That vehicle is not registered to your garage." }, 403);

    const id = crypto.randomUUID();
    const startedAt = new Date().toISOString();
    const finishesAt = new Date(Date.now() + RACE_DURATION_MS).toISOString();
    const trackName = safeText(body.trackName, trackId.replace(/-/g, " ") + " Circuit");
    await env.DB.prepare(`
      INSERT INTO race_sessions (id, user_id, mode, track_id, track_name, vehicle_id, player_snapshot_json, started_at, finishes_at, status, career_mode)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
    `).bind(id, user.id, mode, trackId, trackName, vehicleId, JSON.stringify({ vehicle, username: safeText(saved.playerProfile?.username, "Driver") }), startedAt, finishesAt, careerMode ? 1 : 0).run();
    return json({ race: { id, status: "active", mode, trackId, trackName, startedAt, finishesAt, durationMs: RACE_DURATION_MS, careerMode } }, 201);
  } catch (error) {
    console.error("Race session start failed:", error);
    return json({ error: "Unable to start a server-side race." }, 503);
  }
};

export const onRequestGet = async ({ request, env }: { request: Request; env: RaceEnv }) => {
  try {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Authentication required." }, 401);
    await ensureRaceTable(env);
    const row = await env.DB.prepare("SELECT * FROM race_sessions WHERE user_id = ? AND status IN ('active', 'completed') ORDER BY started_at DESC LIMIT 1").bind(user.id).first();
    if (!row) return json({ race: null });
    const current = await materializeRace(row, env);
    let summary: any = null;
    try { summary = current.result_json ? JSON.parse(String(current.result_json)) : null; } catch { summary = null; }
    return json({
      race: {
        id: String(current.id),
        status: String(current.status),
        mode: String(current.mode),
        trackId: String(current.track_id),
        trackName: String(current.track_name),
        startedAt: String(current.started_at),
        finishesAt: String(current.finishes_at),
        careerMode: Boolean(current.career_mode),
        remainingMs: Math.max(0, Date.parse(String(current.finishes_at)) - Date.now()),
        summary
      }
    });
  } catch (error) {
    console.error("Race session lookup failed:", error);
    return json({ error: "Unable to load your race session." }, 503);
  }
};

export const onRequestPut = async ({ request, env }: { request: Request; env: RaceEnv }) => {
  try {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Authentication required." }, 401);
    await ensureRaceTable(env);
    const body = await request.json() as { raceId?: unknown };
    const raceId = safeText(body.raceId, "", 64);
    if (!raceId) return json({ error: "Race ID is required." }, 400);
    const result = await env.DB.prepare("UPDATE race_sessions SET status = 'settled', settled_at = ? WHERE id = ? AND user_id = ? AND status = 'completed'")
      .bind(new Date().toISOString(), raceId, user.id).run();
    return json({ ok: true, changes: result.meta?.changes || 0 });
  } catch (error) {
    console.error("Race settlement acknowledgement failed:", error);
    return json({ error: "Unable to acknowledge race settlement." }, 503);
  }
};
