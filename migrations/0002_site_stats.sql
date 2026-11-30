-- Anonymous visitor counter for the homepage live stats.
-- `id` is a random UUID kept in the visitor's browser; no personal data.
CREATE TABLE IF NOT EXISTS visitors (
  id TEXT PRIMARY KEY,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_visitors_last_seen ON visitors (last_seen);
