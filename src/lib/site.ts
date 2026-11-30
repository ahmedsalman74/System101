import type { Metadata } from "next";

/** Public origin of the site. Override with NEXT_PUBLIC_SITE_URL (e.g. a custom domain). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://system101.system101.workers.dev").replace(/\/$/, "");
export const SITE_NAME = "System101";
export const REPO = "https://github.com/ahmedsalman74/System101";
export const X_CREATOR = "@ahmedsalman74_";

export const SEO_KEYWORDS = [
  "system design",
  "system design interview",
  "system design interview preparation",
  "system design problems",
  "system design practice",
  "system design training",
  "system design course",
  "learn system design",
  "system architecture",
  "software architecture",
  "distributed systems",
  "scalability",
  "load balancing",
  "caching",
  "database replication",
  "message queues",
  "microservices",
  "high level design",
  "backend engineering",
  "system design in Arabic",
  "سيستم ديزاين",
  "تصميم الأنظمة",
];

/** Canonical URL + hreflang alternates for a path like "/learn/caching" ("" = home). */
export function alternatesFor(locale: string, path = ""): Metadata["alternates"] {
  return {
    canonical: `/${locale}${path}`,
    languages: { en: `/en${path}`, ar: `/ar${path}`, "x-default": `/en${path}` },
  };
}

export const abs = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
