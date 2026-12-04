CREATE TABLE IF NOT EXISTS player_states (
  player_id TEXT PRIMARY KEY NOT NULL,
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_player_states_updated_at ON player_states(updated_at);
