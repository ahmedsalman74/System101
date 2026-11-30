import type { CourseModule, L10n, Lesson } from "./types";
import { requestLifecycle } from "./lessons/request-lifecycle";
import { cdn } from "./lessons/cdn";
import { loadBalancing } from "./lessons/load-balancing";
import { caching } from "./lessons/caching";
import { databaseReplication } from "./lessons/database-replication";
import { messageQueues } from "./lessons/message-queues";
import { consistentHashing } from "./lessons/consistent-hashing";
import { capTheorem } from "./lessons/cap-theorem";
import { microservices } from "./lessons/microservices";
import { pubSub } from "./lessons/pub-sub";
import { circuitBreaker } from "./lessons/circuit-breaker";
import { retriesBackoff } from "./lessons/retries-backoff";
import { rateLimiting } from "./lessons/rate-limiting";
import { authJwt } from "./lessons/auth-jwt";
import { urlShortener } from "./lessons/url-shortener";
import { chatSystem } from "./lessons/chat-system";

export const lessons: Lesson[] = [
  requestLifecycle,
  cdn,
  loadBalancing,
  caching,
  databaseReplication,
  messageQueues,
  consistentHashing,
  capTheorem,
  microservices,
  pubSub,
  circuitBreaker,
  retriesBackoff,
  rateLimiting,
  authJwt,
  urlShortener,
  chatSystem,
];

export const modules: CourseModule[] = [
  {
    id: "foundations",
    number: "01",
    title: { en: "Foundations", ar: "الأساسيات" },
    lessons: ["request-lifecycle", "cdn"],
  },
  {
    id: "scalability",
    number: "02",
    title: { en: "Scalability", ar: "الـ Scalability" },
    lessons: ["load-balancing", "caching"],
  },
  {
    id: "data",
    number: "03",
    title: { en: "Databases", ar: "قواعد البيانات" },
    lessons: ["database-replication"],
  },
  {
    id: "async",
    number: "04",
    title: { en: "Async & Messaging", ar: "الـ Async والـ Messaging" },
    lessons: ["message-queues"],
  },
  {
    id: "distributed",
    number: "05",
    title: { en: "Distributed Systems", ar: "الأنظمة الموزّعة" },
    lessons: ["consistent-hashing", "cap-theorem"],
    planned: { en: "CAP, consensus, Raft, consistent hashing", ar: "CAP، Consensus، Raft، Consistent hashing" },
  },
  {
    id: "architecture",
    number: "06",
    title: { en: "Architecture", ar: "الـ Architecture" },
    lessons: ["microservices", "pub-sub"],
    planned: { en: "Microservices, CQRS, sagas, event sourcing", ar: "Microservices، CQRS، Sagas، Event sourcing" },
  },
  {
    id: "reliability",
    number: "07",
    title: { en: "Reliability", ar: "الاعتمادية" },
    lessons: ["circuit-breaker", "retries-backoff"],
    planned: { en: "Circuit breakers, retries, observability", ar: "Circuit breakers، Retries، Observability" },
  },
  {
    id: "security",
    number: "08",
    title: { en: "Security", ar: "الأمان" },
    lessons: ["rate-limiting", "auth-jwt"],
    planned: { en: "JWT, OAuth, rate limiting, DDoS", ar: "JWT، OAuth، Rate limiting، DDoS" },
  },
  {
    id: "real-world",
    number: "09",
    title: { en: "Real-world Systems", ar: "أنظمة حقيقية" },
    lessons: ["url-shortener", "chat-system"],
    planned: { en: "Design a chat app, a live-score feed, a URL shortener", ar: "صمّم تطبيق شات، Live scores، URL shortener" },
  },
];

const bySlug = new Map(lessons.map((l) => [l.slug, l]));

export function getLesson(slug: string): Lesson | undefined {
  return bySlug.get(slug);
}

/** Lessons in course order (module order, then lesson order). */
export const orderedLessons: Lesson[] = modules.flatMap((m) =>
  m.lessons.map((s) => {
    const lesson = bySlug.get(s);
    if (!lesson) throw new Error(`Module ${m.id} lists unknown lesson "${s}"`);
    return lesson;
  }),
);

/** Lessons open to everyone; the rest need a (free) account. */
export const FREE_LESSONS = 4;

export function isFreeLesson(slug: string): boolean {
  const i = orderedLessons.findIndex((l) => l.slug === slug);
  return i >= 0 && i < FREE_LESSONS;
}

export function getModule(id: string): CourseModule | undefined {
  return modules.find((m) => m.id === id);
}

export function lessonNeighbours(slug: string) {
  const i = orderedLessons.findIndex((l) => l.slug === slug);
  return {
    index: i,
    prev: i > 0 ? orderedLessons[i - 1] : undefined,
    next: i >= 0 && i < orderedLessons.length - 1 ? orderedLessons[i + 1] : undefined,
  };
}

export function t(text: L10n, locale: string): string {
  return locale === "ar" ? text.ar : text.en;
}
