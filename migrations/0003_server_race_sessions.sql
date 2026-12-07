CREATE TABLE IF NOT EXISTS race_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('3d-grandprix', 'topdown')),
  track_id TEXT NOT NULL,
  track_name TEXT NOT NULL,
  vehicle_id TEXT NOT NULL,
  player_snapshot_json TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finishes_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'settled')),
  career_mode INTEGER NOT NULL DEFAULT 0,
  result_json TEXT,
  settled_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_race_sessions_user_status
  ON race_sessions(user_id, status, started_at DESC);
