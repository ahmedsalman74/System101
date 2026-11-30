"use server";

import { randomUUID } from "node:crypto";
import { auth, signIn, signOut } from "@/auth";
import { lessons } from "@/content";
import { parseDesign } from "@/lab/build";
import { evaluate, getChallenge, type Evaluation } from "@/lab/challenges";
import { cleanPalette } from "@/lab/library";
import * as store from "./db";

async function requireUser(): Promise<string> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) throw new Error("Not signed in");
  await store.ensureUser({ id, email: session.user.email, name: session.user.name, image: session.user.image });
  return id;
}

/** Only allow same-site relative redirects. */
function safePath(p: string | undefined, fallback = "/") {
  return p && p.startsWith("/") && !p.startsWith("//") ? p : fallback;
}

/* ------------------------------------------------------------------ auth */

export async function signInWithGoogle(formData: FormData) {
  await signIn("google", { redirectTo: safePath(formData.get("callbackUrl")?.toString()) });
}

export async function signInDemo(formData: FormData) {
  await signIn("demo", { redirectTo: safePath(formData.get("callbackUrl")?.toString()) });
}

export async function signOutAction(formData: FormData) {
  await signOut({ redirectTo: safePath(formData.get("redirectTo")?.toString()) });
}

/* -------------------------------------------------------------- progress */

const validSlugs = new Set(lessons.map((l) => l.slug));

export async function syncProgress(rows: store.ProgressRow[]): Promise<store.ProgressRow[]> {
  const userId = await requireUser();
  const clean = rows
    .filter((r) => validSlugs.has(r.slug))
    .slice(0, 500)
    .map((r) => ({
      slug: r.slug,
      reached: Math.max(0, Math.min(50, Math.floor(r.reached) || 0)),
      last: Math.max(0, Math.min(50, Math.floor(r.last) || 0)),
      completed: !!r.completed,
    }));
  if (clean.length) await store.saveProgress(userId, clean);
  return store.getProgress(userId);
}

/* --------------------------------------------------------------- designs */

export async function listMyDesigns() {
  return store.listDesigns(await requireUser());
}

export async function loadMyDesign(id: string) {
  const row = await store.getDesign(await requireUser(), id);
  return row ? { id: row.id, name: row.name, design: parseDesign(JSON.parse(row.data)) } : null;
}

export async function saveMyDesign(id: string | null, raw: unknown): Promise<{ id: string } | { error: string }> {
  const userId = await requireUser();
  const d = parseDesign(raw);
  if (!d) return { error: "invalid" };
  const designId = id && /^[a-z0-9-]{8,40}$/.test(id) ? id : randomUUID();
  await store.saveDesign(userId, designId, d.name || "Untitled", JSON.stringify(d));
  return { id: designId };
}

export async function deleteMyDesign(id: string) {
  await store.deleteDesign(await requireUser(), id);
}

/* ------------------------------------------------------------ challenges */

export async function submitChallenge(
  challengeId: string,
  raw: unknown,
): Promise<{ error: string } | { evaluation: Omit<Evaluation, "sim">; xpGained: number; totalXp: number }> {
  const userId = await requireUser();
  const ch = getChallenge(challengeId);
  const d = parseDesign(raw);
  if (!ch || !d) return { error: "invalid" };
  // Scored on the server: the client's own evaluation is never trusted.
  const result = evaluate(ch, d);
  const xpGained = result.stars
    ? await store.recordChallenge(userId, ch.id, result.stars, result.score, result.xp, JSON.stringify(d))
    : 0;
  const evaluation: Omit<Evaluation, "sim"> = { ...result };
  delete (evaluation as Partial<Evaluation>).sim;
  return { evaluation, xpGained, totalXp: (await store.getUser(userId))?.xp ?? 0 };
}

export async function myChallengeResults() {
  return store.getChallengeResults(await requireUser());
}

/* ------------------------------------------------- Design Lab component menu */

/** Saves the signed-in user's component menu. Pass `null` to reset to the default. */
export async function saveMyLabPalette(ids: string[] | null): Promise<string[] | null> {
  const user = await requireUser();
  const clean = ids ? cleanPalette(ids) : null;
  await store.setLabPalette(user, clean && clean.length ? clean : null);
  return clean && clean.length ? clean : null;
}
