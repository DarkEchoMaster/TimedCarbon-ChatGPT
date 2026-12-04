CREATE TABLE IF NOT EXISTS wallet_balances (
  user_id TEXT PRIMARY KEY REFERENCES auth_users(id) ON DELETE CASCADE,
  credits INTEGER NOT NULL DEFAULT 0 CHECK (credits >= 0),
  gems INTEGER NOT NULL DEFAULT 0 CHECK (gems >= 0),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  stripe_session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  currency TEXT NOT NULL CHECK (currency IN ('credits', 'gems')),
  units INTEGER NOT NULL CHECK (units > 0),
  amount_total INTEGER NOT NULL CHECK (amount_total > 0),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user_id ON wallet_transactions(user_id);
