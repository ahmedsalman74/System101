import type { L10n } from "@/content/types";
import { design, edge, node } from "./build";
import type { Design } from "./types";

export interface Template {
  id: string;
  name: L10n;
  design: Design;
}

export const TEMPLATES: Template[] = [
  {
    id: "blank",
    name: { en: "Blank canvas", ar: "Canvas فاضي" },
    design: design("Untitled design", 1000, [node("users", "users", [0, 0], "users")], []),
  },
  {
    id: "web-app",
    name: { en: "Scaled web app", ar: "Web app متكبّر" },
    design: design(
      "Scaled web app",
      4000,
      [
        node("users", "users", [0, 0], "users"),
        node("lb", "loadbalancer", [3, 0], "load balancer", { instances: 2 }),
        node("app", "server", [6, 0], "app servers", { instances: 4 }),
        node("cache", "cache", [9, -3], "Redis", { instances: 1, hitRatio: 0.9 }),
        node("db", "database", [9, 3], "PostgreSQL", { instances: 2 }),
      ],
      [edge("users", "lb"), edge("lb", "app"), edge("app", "cache"), edge("app", "db")],
    ),
  },
  {
    id: "async",
    name: { en: "Async pipeline", ar: "Async pipeline" },
    design: design(
      "Async pipeline",
      1200,
      [
        node("users", "users", [0, 0], "users"),
        node("api", "server", [3, 0], "API", { instances: 2 }),
        node("queue", "queue", [6, 0], "jobs queue"),
        node("workers", "worker", [9, -2.5], "workers", { instances: 4 }),
        node("db", "database", [9, 2.5], "database"),
      ],
      [edge("users", "api"), edge("api", "queue"), edge("queue", "workers"), edge("api", "db")],
    ),
  },
  {
    id: "global",
    name: { en: "Global with CDN", ar: "Global مع CDN" },
    design: design(
      "Global with CDN",
      8000,
      [
        node("users", "users", [0, 0], "users", { rtt: 150 }),
        node("cdn", "cdn", [3, 0], "CDN edge", { hitRatio: 0.85 }),
        node("lb", "loadbalancer", [6, 0], "load balancer", { instances: 2 }),
        node("app", "server", [9, 0], "app servers", { instances: 2 }),
        node("db", "database", [12, 0], "database", { instances: 2 }),
      ],
      [edge("users", "cdn"), edge("cdn", "lb"), edge("lb", "app"), edge("app", "db")],
    ),
  },
];
