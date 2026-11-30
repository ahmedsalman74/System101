import type { MetadataRoute } from "next";
import { orderedLessons } from "@/content";
import { CHALLENGES } from "@/lab/challenges";
import { abs } from "@/lib/site";

const PATHS: { path: string; priority: number; freq: "daily" | "weekly" | "monthly" }[] = [
  { path: "", priority: 1, freq: "weekly" },
  { path: "/system-design-interview", priority: 0.95, freq: "monthly" },
  { path: "/system-design-problems", priority: 0.95, freq: "weekly" },
  ...orderedLessons.map((l) => ({ path: `/learn/${l.slug}`, priority: 0.8, freq: "monthly" as const })),
  { path: "/challenges", priority: 0.85, freq: "weekly" },
  ...CHALLENGES.map((c) => ({ path: `/challenges/${c.id}`, priority: 0.6, freq: "monthly" as const })),
  { path: "/lab", priority: 0.8, freq: "monthly" },
  { path: "/interview", priority: 0.4, freq: "monthly" },
  { path: "/privacy", priority: 0.2, freq: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return PATHS.flatMap(({ path, priority, freq }) =>
    (["en", "ar"] as const).map((locale) => ({
      url: abs(`/${locale}${path}`),
      lastModified: now,
      changeFrequency: freq,
      priority: locale === "en" ? priority : Math.max(0.1, priority - 0.05),
      alternates: { languages: { en: abs(`/en${path}`), ar: abs(`/ar${path}`) } },
    })),
  );
}
