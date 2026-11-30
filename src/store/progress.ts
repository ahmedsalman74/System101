"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface LessonProgress {
  /** Highest step index the learner has reached. */
  reached: number;
  /** Step index they were last on. */
  last: number;
  completed: boolean;
}

interface ProgressState {
  lessons: Record<string, LessonProgress>;
  lastLesson?: string;
  speed: number;
  visit: (slug: string, step: number) => void;
  complete: (slug: string) => void;
  setSpeed: (speed: number) => void;
  reset: () => void;
  /** Merge progress from the server: max reached, OR completed. */
  merge: (rows: { slug: string; reached: number; last: number; completed: boolean }[]) => void;
}

const empty: LessonProgress = { reached: 0, last: 0, completed: false };

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      lessons: {},
      lastLesson: undefined,
      speed: 1,
      visit: (slug, step) =>
        set((s) => {
          const cur = s.lessons[slug] ?? empty;
          if (cur.last === step && s.lastLesson === slug && cur.reached >= step) return s;
          return {
            lastLesson: slug,
            lessons: {
              ...s.lessons,
              [slug]: { ...cur, last: step, reached: Math.max(cur.reached, step) },
            },
          };
        }),
      complete: (slug) =>
        set((s) => ({
          lessons: { ...s.lessons, [slug]: { ...(s.lessons[slug] ?? empty), completed: true } },
        })),
      setSpeed: (speed) => set({ speed }),
      reset: () => set({ lessons: {}, lastLesson: undefined }),
      merge: (rows) =>
        set((s) => {
          const lessons = { ...s.lessons };
          for (const r of rows) {
            const cur = lessons[r.slug] ?? empty;
            lessons[r.slug] = {
              reached: Math.max(cur.reached, r.reached),
              last: s.lessons[r.slug] ? cur.last : r.last,
              completed: cur.completed || r.completed,
            };
          }
          return { lessons };
        }),
    }),
    {
      name: "system101-progress",
      version: 1,
      storage: createJSONStorage(() => {
        try {
          return window.localStorage;
        } catch {
          // Private mode / blocked storage: fall back to memory.
          const mem = new Map<string, string>();
          return {
            getItem: (k) => mem.get(k) ?? null,
            setItem: (k, v) => void mem.set(k, v),
            removeItem: (k) => void mem.delete(k),
          };
        }
      }),
      skipHydration: true,
    },
  ),
);

/** Call once on the client to load saved progress after hydration. */
export function hydrateProgress() {
  void useProgress.persist.rehydrate();
}
