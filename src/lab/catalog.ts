import type { NodeKind } from "@/content/types";
import type { KindSpec } from "./types";

/** Every component available in the Design Lab, with its simulation behaviour. */
export const CATALOG: Record<NodeKind, KindSpec> = {
  users: {
    kind: "users",
    name: { en: "Users", ar: "المستخدمين" },
    blurb: { en: "Where traffic comes from", ar: "مصدر الترافيك" },
    capacity: Infinity, latency: 0, cost: 0, role: "source", managed: true,
    defaults: { rtt: 20 },
  },
  client: {
    kind: "client",
    name: { en: "Client app", ar: "Client app" },
    blurb: { en: "A browser or mobile app", ar: "متصفح أو تطبيق موبايل" },
    capacity: Infinity, latency: 0, cost: 0, role: "source", managed: true,
    defaults: { rtt: 20 },
  },
  dns: {
    kind: "dns",
    name: { en: "DNS", ar: "DNS" },
    blurb: { en: "Routes users to healthy endpoints", ar: "بيوجّه المستخدمين لأماكن سليمة" },
    capacity: Infinity, latency: 2, cost: 5, role: "router", healthAware: true, managed: true,
    defaults: {},
  },
  cdn: {
    kind: "cdn",
    name: { en: "CDN edge", ar: "CDN edge" },
    blurb: { en: "Caches content close to users", ar: "Cache قريب من المستخدمين" },
    capacity: 100_000, latency: 4, cost: 60, role: "cache", managed: true,
    defaults: { hitRatio: 0.85 },
  },
  loadbalancer: {
    kind: "loadbalancer",
    name: { en: "Load balancer", ar: "Load balancer" },
    blurb: { en: "Spreads requests, skips dead servers", ar: "بيوزّع الطلبات ويتفادى السيرفرات الواقعة" },
    capacity: 20_000, latency: 2, cost: 25, role: "router", healthAware: true,
    defaults: { instances: 1 },
  },
  gateway: {
    kind: "gateway",
    name: { en: "API gateway", ar: "API gateway" },
    blurb: { en: "One front door for many services", ar: "باب واحد لكذا Service" },
    capacity: 15_000, latency: 4, cost: 30, role: "router", healthAware: true,
    defaults: { instances: 1 },
  },
  server: {
    kind: "server",
    name: { en: "App server", ar: "App server" },
    blurb: { en: "Runs your code, ~1,500 req/s each", ar: "بيشغّل الكود، حوالي 1,500 req/s للواحد" },
    capacity: 1_500, latency: 35, cost: 80, role: "compute",
    defaults: { instances: 1 },
  },
  worker: {
    kind: "worker",
    name: { en: "Worker", ar: "Worker" },
    blurb: { en: "Background jobs, ~300 jobs/s each", ar: "شغل في الخلفية، حوالي 300 job/s للواحد" },
    capacity: 300, latency: 400, cost: 50, role: "compute",
    defaults: { instances: 1 },
  },
  cache: {
    kind: "cache",
    name: { en: "Redis cache", ar: "Redis cache" },
    blurb: { en: "In-memory answers in < 1 ms", ar: "إجابات من الميموري في أقل من 1 ms" },
    capacity: 50_000, latency: 1, cost: 40, role: "cache",
    defaults: { instances: 1, hitRatio: 0.9 },
  },
  database: {
    kind: "database",
    name: { en: "Database", ar: "Database" },
    blurb: { en: "Source of truth, ~2,000 queries/s", ar: "مصدر الحقيقة، حوالي 2,000 query/s" },
    capacity: 2_000, latency: 12, cost: 150, role: "store",
    defaults: { instances: 1 },
  },
  queue: {
    kind: "queue",
    name: { en: "Message queue", ar: "Message queue" },
    blurb: { en: "Buffers work for workers", ar: "بيحجز الشغل لحد ما الـ Workers ياخدوه" },
    capacity: 50_000, latency: 3, cost: 30, role: "queue",
    defaults: { instances: 1 },
  },
};

export const PALETTE_ORDER: (keyof typeof CATALOG)[] = [
  "users", "client", "dns", "cdn", "loadbalancer", "gateway", "server", "worker", "cache", "database", "queue",
];
