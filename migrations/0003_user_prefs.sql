-- Per-user preferences, starting with the Design Lab component menu.
CREATE TABLE IF NOT EXISTS user_prefs (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  lab_palette TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
