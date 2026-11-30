import "server-only";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Tiny data layer on Node's built-in SQLite. Everything goes through the
 * functions below, so moving to PostgreSQL later only touches this file.
 */

const path = resolve(process.env.DATABASE_PATH ?? "./data/system101.db");

declare global {
  var __system101Db: DatabaseSync | undefined;
}

function open(): DatabaseSync {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE,
      name TEXT,
      image TEXT,
      xp INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS lesson_progress (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      reached INTEGER NOT NULL DEFAULT 0,
      last INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, slug)
    );
    CREATE TABLE IF NOT EXISTS designs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS designs_user ON designs(user_id, updated_at);
    CREATE TABLE IF NOT EXISTS challenge_results (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      challenge_id TEXT NOT NULL,
      stars INTEGER NOT NULL,
      best_score INTEGER NOT NULL,
      xp_awarded INTEGER NOT NULL DEFAULT 0,
      design TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, challenge_id)
    );
  `);
  return db;
}

/** node:sqlite rows have a null prototype; React can only pass plain objects to the client. */
const plain = <T,>(rows: T): T => (rows == null ? rows : (JSON.parse(JSON.stringify(rows)) as T));

export function db(): DatabaseSync {
  globalThis.__system101Db ??= open();
  return globalThis.__system101Db;
}

/* ---------------------------------------------------------------- users */

export interface UserRow {
  id: string;
  email: string | null;
  name: string | null;
  image: string | null;
  xp: number;
}

export function upsertUser(u: { id: string; email?: string | null; name?: string | null; image?: string | null }) {
  db()
    .prepare(
      `INSERT INTO users (id, email, name, image) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name, image = excluded.image`,
    )
    .run(u.id, u.email ?? null, u.name ?? null, u.image ?? null);
}

export function getUser(id: string): UserRow | undefined {
  return plain(db().prepare(`SELECT id, email, name, image, xp FROM users WHERE id = ?`).get(id) as unknown as UserRow | undefined);
}

/* ------------------------------------------------------------- progress */

export interface ProgressRow {
  slug: string;
  reached: number;
  last: number;
  completed: boolean;
}

export function getProgress(userId: string): ProgressRow[] {
  const rows = db()
    .prepare(`SELECT slug, reached, last, completed FROM lesson_progress WHERE user_id = ?`)
    .all(userId) as unknown as { slug: string; reached: number; last: number; completed: number }[];
  return rows.map((r) => ({ ...r, completed: !!r.completed }));
}

/** Merges: reached = max, completed = OR, last = latest write. */
export function saveProgress(userId: string, rows: ProgressRow[]) {
  const stmt = db().prepare(
    `INSERT INTO lesson_progress (user_id, slug, reached, last, completed) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, slug) DO UPDATE SET
       reached = max(reached, excluded.reached),
       last = excluded.last,
       completed = max(completed, excluded.completed),
       updated_at = datetime('now')`,
  );
  for (const r of rows) stmt.run(userId, r.slug, r.reached, r.last, r.completed ? 1 : 0);
}

/* -------------------------------------------------------------- designs */

export interface DesignRow {
  id: string;
  name: string;
  data: string;
  updated_at: string;
}

export function listDesigns(userId: string): Omit<DesignRow, "data">[] {
  return plain(db()
    .prepare(`SELECT id, name, updated_at FROM designs WHERE user_id = ? ORDER BY updated_at DESC LIMIT 100`)
    .all(userId) as unknown as Omit<DesignRow, "data">[]);
}

export function getDesign(userId: string, id: string): DesignRow | undefined {
  return plain(db().prepare(`SELECT id, name, data, updated_at FROM designs WHERE user_id = ? AND id = ?`).get(userId, id) as unknown as
    | DesignRow
    | undefined);
}

export function saveDesign(userId: string, id: string, name: string, data: string) {
  db()
    .prepare(
      `INSERT INTO designs (id, user_id, name, data) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, data = excluded.data, updated_at = datetime('now')
       WHERE designs.user_id = excluded.user_id`,
    )
    .run(id, userId, name, data);
}

export function deleteDesign(userId: string, id: string) {
  db().prepare(`DELETE FROM designs WHERE user_id = ? AND id = ?`).run(userId, id);
}

/* ----------------------------------------------------------- challenges */

export interface ChallengeResultRow {
  challenge_id: string;
  stars: number;
  best_score: number;
  xp_awarded: number;
}

export function getChallengeResults(userId: string): ChallengeResultRow[] {
  return plain(db()
    .prepare(`SELECT challenge_id, stars, best_score, xp_awarded FROM challenge_results WHERE user_id = ?`)
    .all(userId) as unknown as ChallengeResultRow[]);
}

/**
 * Records an attempt. XP is only granted for improvement, so replaying a
 * challenge can't farm XP. Returns the XP gained by this attempt.
 */
export function recordChallenge(userId: string, challengeId: string, stars: number, score: number, xpForStars: number, design: string) {
  const d = db();
  const prev = d
    .prepare(`SELECT stars, best_score, xp_awarded FROM challenge_results WHERE user_id = ? AND challenge_id = ?`)
    .get(userId, challengeId) as unknown as ChallengeResultRow | undefined;
  const gained = Math.max(0, xpForStars - (prev?.xp_awarded ?? 0));
  d.prepare(
    `INSERT INTO challenge_results (user_id, challenge_id, stars, best_score, xp_awarded, design) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, challenge_id) DO UPDATE SET
       stars = max(stars, excluded.stars),
       best_score = max(best_score, excluded.best_score),
       xp_awarded = max(xp_awarded, excluded.xp_awarded),
       design = CASE WHEN excluded.best_score >= best_score THEN excluded.design ELSE design END,
       updated_at = datetime('now')`,
  ).run(userId, challengeId, stars, score, Math.max(xpForStars, prev?.xp_awarded ?? 0), design);
  if (gained > 0) d.prepare(`UPDATE users SET xp = xp + ? WHERE id = ?`).run(gained, userId);
  return gained;
}

export function leaderboard(limit = 10): { name: string | null; image: string | null; xp: number }[] {
  return plain(db()
    .prepare(`SELECT name, image, xp FROM users WHERE xp > 0 ORDER BY xp DESC, created_at ASC LIMIT ?`)
    .all(limit) as unknown as { name: string | null; image: string | null; xp: number }[]);
}
