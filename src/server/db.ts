import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Data layer on Cloudflare D1 (SQLite). Schema: migrations/*.sql.
 * - Production: the D1 binding `DB` of the Worker.
 * - `next dev`: a local D1 provided by wrangler (see next.config.ts);
 *   create it with `npm run db:migrate:local`.
 * Everything goes through the functions below, so a different database only
 * touches this file.
 */

async function db(): Promise<D1Database> {
  const { env } = await getCloudflareContext({ async: true });
  const binding = (env as { DB?: D1Database }).DB;
  if (!binding) throw new Error("D1 binding `DB` is missing — check wrangler.jsonc");
  return binding;
}

/** React can only pass plain objects from server to client. */
const plain = <T,>(v: T): T => (v == null ? v : (JSON.parse(JSON.stringify(v)) as T));

/* ---------------------------------------------------------------- users */

export interface UserRow {
  id: string;
  email: string | null;
  name: string | null;
  image: string | null;
  xp: number;
}

export async function upsertUser(u: { id: string; email?: string | null; name?: string | null; image?: string | null }) {
  await (await db())
    .prepare(
      `INSERT INTO users (id, email, name, image) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name, image = excluded.image`,
    )
    .bind(u.id, u.email ?? null, u.name ?? null, u.image ?? null)
    .run();
}

/** Creates the user row if it doesn't exist yet (never overwrites). */
export async function ensureUser(u: { id: string; email?: string | null; name?: string | null; image?: string | null }) {
  await (await db())
    .prepare(`INSERT INTO users (id, email, name, image) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(id) DO NOTHING`)
    .bind(u.id, u.email ?? null, u.name ?? null, u.image ?? null)
    .run();
}

export async function getUser(id: string): Promise<UserRow | undefined> {
  const row = await (await db()).prepare(`SELECT id, email, name, image, xp FROM users WHERE id = ?1`).bind(id).first<UserRow>();
  return plain(row ?? undefined);
}

/* ------------------------------------------------------------- progress */

export interface ProgressRow {
  slug: string;
  reached: number;
  last: number;
  completed: boolean;
}

export async function getProgress(userId: string): Promise<ProgressRow[]> {
  const { results } = await (await db())
    .prepare(`SELECT slug, reached, last, completed FROM lesson_progress WHERE user_id = ?1`)
    .bind(userId)
    .all<{ slug: string; reached: number; last: number; completed: number }>();
  return results.map((r) => ({ slug: r.slug, reached: r.reached, last: r.last, completed: !!r.completed }));
}

/** Merges: reached = max, completed = OR, last = latest write. */
export async function saveProgress(userId: string, rows: ProgressRow[]) {
  if (!rows.length) return;
  const d = await db();
  const stmt = d.prepare(
    `INSERT INTO lesson_progress (user_id, slug, reached, last, completed) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(user_id, slug) DO UPDATE SET
       reached = max(reached, excluded.reached),
       last = excluded.last,
       completed = max(completed, excluded.completed),
       updated_at = datetime('now')`,
  );
  await d.batch(rows.map((r) => stmt.bind(userId, r.slug, r.reached, r.last, r.completed ? 1 : 0)));
}

/* -------------------------------------------------------------- designs */

export interface DesignRow {
  id: string;
  name: string;
  data: string;
  updated_at: string;
}

export async function listDesigns(userId: string): Promise<Omit<DesignRow, "data">[]> {
  const { results } = await (await db())
    .prepare(`SELECT id, name, updated_at FROM designs WHERE user_id = ?1 ORDER BY updated_at DESC LIMIT 100`)
    .bind(userId)
    .all<Omit<DesignRow, "data">>();
  return plain(results);
}

export async function getDesign(userId: string, id: string): Promise<DesignRow | undefined> {
  const row = await (await db())
    .prepare(`SELECT id, name, data, updated_at FROM designs WHERE user_id = ?1 AND id = ?2`)
    .bind(userId, id)
    .first<DesignRow>();
  return plain(row ?? undefined);
}

export async function saveDesign(userId: string, id: string, name: string, data: string) {
  await (await db())
    .prepare(
      `INSERT INTO designs (id, user_id, name, data) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, data = excluded.data, updated_at = datetime('now')
       WHERE designs.user_id = excluded.user_id`,
    )
    .bind(id, userId, name, data)
    .run();
}

export async function deleteDesign(userId: string, id: string) {
  await (await db()).prepare(`DELETE FROM designs WHERE user_id = ?1 AND id = ?2`).bind(userId, id).run();
}

/* ----------------------------------------------------------- challenges */

export interface ChallengeResultRow {
  challenge_id: string;
  stars: number;
  best_score: number;
  xp_awarded: number;
}

export async function getChallengeResults(userId: string): Promise<ChallengeResultRow[]> {
  const { results } = await (await db())
    .prepare(`SELECT challenge_id, stars, best_score, xp_awarded FROM challenge_results WHERE user_id = ?1`)
    .bind(userId)
    .all<ChallengeResultRow>();
  return plain(results);
}

/**
 * Records an attempt. XP is only granted for improvement, so replaying a
 * challenge can't farm XP. Returns the XP gained by this attempt.
 */
export async function recordChallenge(
  userId: string,
  challengeId: string,
  stars: number,
  score: number,
  xpForStars: number,
  design: string,
): Promise<number> {
  const d = await db();
  const prev = await d
    .prepare(`SELECT xp_awarded FROM challenge_results WHERE user_id = ?1 AND challenge_id = ?2`)
    .bind(userId, challengeId)
    .first<{ xp_awarded: number }>();
  const gained = Math.max(0, xpForStars - (prev?.xp_awarded ?? 0));
  const statements = [
    d
      .prepare(
        `INSERT INTO challenge_results (user_id, challenge_id, stars, best_score, xp_awarded, design) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT(user_id, challenge_id) DO UPDATE SET
           stars = max(stars, excluded.stars),
           best_score = max(best_score, excluded.best_score),
           xp_awarded = max(xp_awarded, excluded.xp_awarded),
           design = CASE WHEN excluded.best_score >= best_score THEN excluded.design ELSE design END,
           updated_at = datetime('now')`,
      )
      .bind(userId, challengeId, stars, score, Math.max(xpForStars, prev?.xp_awarded ?? 0), design),
  ];
  if (gained > 0) statements.push(d.prepare(`UPDATE users SET xp = xp + ?1 WHERE id = ?2`).bind(gained, userId));
  await d.batch(statements);
  return gained;
}

export async function leaderboard(limit = 10): Promise<{ name: string | null; image: string | null; xp: number }[]> {
  const { results } = await (await db())
    .prepare(`SELECT name, image, xp FROM users WHERE xp > 0 ORDER BY xp DESC, created_at ASC LIMIT ?1`)
    .bind(limit)
    .all<{ name: string | null; image: string | null; xp: number }>();
  return plain(results);
}

/* ----------------------------------------------------------- site stats */

/** A visitor counts as "online" if their tab pinged within this window. */
const ONLINE_WINDOW_S = 120;

export interface SiteStats {
  online: number;
  visitors: number;
  solved: number;
}

/** Records a heartbeat. Skips the write when the last one is recent. */
export async function touchVisitor(id: string) {
  const now = Math.floor(Date.now() / 1000);
  await (await db())
    .prepare(
      `INSERT INTO visitors (id, first_seen, last_seen) VALUES (?1, ?2, ?2)
       ON CONFLICT(id) DO UPDATE SET last_seen = excluded.last_seen
       WHERE visitors.last_seen < ?2 - 45`,
    )
    .bind(id, now)
    .run();
}

export async function siteStats(): Promise<SiteStats> {
  const now = Math.floor(Date.now() / 1000);
  const d = await db();
  const [online, visitors, solved] = await d.batch<{ n: number }>([
    d.prepare(`SELECT COUNT(*) AS n FROM visitors WHERE last_seen >= ?1`).bind(now - ONLINE_WINDOW_S),
    d.prepare(`SELECT COUNT(*) AS n FROM visitors`),
    d.prepare(`SELECT COUNT(*) AS n FROM challenge_results WHERE stars > 0`),
  ]);
  return {
    online: Math.max(1, online.results[0]?.n ?? 0),
    visitors: visitors.results[0]?.n ?? 0,
    solved: solved.results[0]?.n ?? 0,
  };
}

/* ---------------------------------------------------------- preferences */

/** The user's Design Lab component menu (library item ids), or null for the default. */
export async function getLabPalette(userId: string): Promise<string[] | null> {
  const row = await (await db())
    .prepare(`SELECT lab_palette FROM user_prefs WHERE user_id = ?1`)
    .bind(userId)
    .first<{ lab_palette: string | null }>();
  if (!row?.lab_palette) return null;
  try {
    return JSON.parse(row.lab_palette) as string[];
  } catch {
    return null;
  }
}

/** Saves the menu; `null` resets it to the default. */
export async function setLabPalette(userId: string, ids: string[] | null) {
  await (await db())
    .prepare(
      `INSERT INTO user_prefs (user_id, lab_palette, updated_at) VALUES (?1, ?2, datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET lab_palette = excluded.lab_palette, updated_at = excluded.updated_at`,
    )
    .bind(userId, ids ? JSON.stringify(ids) : null)
    .run();
}
