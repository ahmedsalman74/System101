import type { L10n, NodeKind } from "@/content/types";
import { design, edge, node } from "./build";
import { chaosTest, simulate } from "./simulate";
import type { Design, SimResult } from "./types";
import { MORE_CHALLENGES } from "./moreChallenges";

export type Objective =
  | { type: "errors"; max: number }
  | { type: "p95"; max: number }
  | { type: "cost"; max: number }
  | { type: "chaos"; max: number }
  | { type: "backlog"; max: number };

/** Difficulty levels, easiest first. */
export const LEVELS = ["beginner", "intermediate", "senior", "lead", "architect"] as const;
export type Level = (typeof LEVELS)[number];

export interface Challenge {
  id: string;
  /** Position in the full list (1-based), assigned from LEVELS order. */
  number: number;
  level: Level;
  title: L10n;
  /** The incident, told as a story. */
  story: L10n;
  hint: L10n;
  traffic: number;
  /** Components the player may add. */
  palette: NodeKind[];
  start: Design;
  /** Star 1, 2 and 3 objectives. Each tier also requires the previous ones. */
  tiers: [Objective[], Objective[], Objective[]];
  /** Total XP for 1, 2 and 3 stars. */
  xp: [number, number, number];
}

const CORE: NodeKind[] = ["server", "loadbalancer", "cache", "database"];

const ORIGINAL: Omit<Challenge, "number">[] = [
  {
    id: "black-friday",
    level: "intermediate",
    title: { en: "Black Friday", ar: "Black Friday" },
    story: {
      en: "The sale just went live. Traffic jumped to 4,500 requests per second and your single server is melting. The database can only take 2,000 queries per second.",
      ar: "العرض لسه بدأ. الترافيك نط لـ 4,500 request في الثانية والسيرفر الوحيد بيسيح. والداتابيز مش بتستحمل غير 2,000 query في الثانية.",
    },
    hint: {
      en: "Add instances (or a load balancer and more servers), then protect the database with a cache.",
      ar: "زوّد الـ Instances (أو Load balancer وسيرفرات أكتر)، وبعدين احمي الداتابيز بـ Cache.",
    },
    traffic: 4500,
    palette: CORE,
    start: design(
      "Black Friday",
      4500,
      [
        node("users", "users", [0, 0], "shoppers", {}, true),
        node("app", "server", [4, 0], "app server", { instances: 1 }),
        node("db", "database", [8, 0], "orders DB", { instances: 1 }, true),
      ],
      [edge("users", "app"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 250 }],
      [{ type: "cost", max: 800 }],
      [{ type: "chaos", max: 0.05 }],
    ],
    xp: [100, 150, 250],
  },
  {
    id: "slow-homepage",
    level: "beginner",
    title: { en: "The slow homepage", ar: "الصفحة الرئيسية البطيئة" },
    story: {
      en: "6,000 visitors a second all load the same homepage. Five app servers cope fine, but every request runs the same heavy query and the database is drowning.",
      ar: "6,000 زائر في الثانية كلهم بيفتحوا نفس الصفحة الرئيسية. خمس سيرفرات مستحملين عادي، بس كل Request بيشغّل نفس الـ Query التقيلة والداتابيز بتغرق.",
    },
    hint: {
      en: "Most reads are identical. A cache with a high hit ratio means the database barely sees them.",
      ar: "معظم القراءات زي بعض. Cache بـ Hit ratio عالي معناه إن الداتابيز بالعافية هتشوفهم.",
    },
    traffic: 6000,
    palette: CORE,
    start: design(
      "The slow homepage",
      6000,
      [
        node("users", "users", [0, 0], "visitors", {}, true),
        node("lb", "loadbalancer", [3, 0], "load balancer", { instances: 1 }, true),
        node("app", "server", [6, 0], "web servers", { instances: 5 }, true),
        node("db", "database", [9, 0], "catalog DB", { instances: 1 }, true),
      ],
      [edge("users", "lb"), edge("lb", "app"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 150 }],
      [{ type: "cost", max: 900 }],
      [{ type: "chaos", max: 0.05 }],
    ],
    xp: [100, 150, 250],
  },
  {
    id: "email-backlog",
    level: "beginner",
    title: { en: "The welcome-email jam", ar: "زحمة إيميلات الترحيب" },
    story: {
      en: "Every sign-up waits while the API sends a welcome email through a slow worker. At 1,200 sign-ups a second, most requests time out.",
      ar: "كل Sign up بيستنى لحد ما الـ API يبعت إيميل ترحيب عن طريق Worker بطيء. مع 1,200 Sign up في الثانية، معظم الطلبات بتعمل Timeout.",
    },
    hint: {
      en: "Users shouldn't wait for email. Put a queue between the API and the workers — then give the workers enough capacity to keep up.",
      ar: "المستخدم مش لازم يستنى الإيميل. حط Queue بين الـ API والـ Workers — وبعدين ادّي الـ Workers قدرة كفاية تلحق.",
    },
    traffic: 1200,
    palette: ["server", "queue", "worker", "loadbalancer"],
    start: design(
      "The welcome-email jam",
      1200,
      [
        node("users", "users", [0, 0], "new users", {}, true),
        node("api", "server", [3.5, 0], "sign-up API", { instances: 1 }, true),
        node("mail", "worker", [8, 0], "email worker", { instances: 1 }, true),
      ],
      [edge("users", "api"), edge("api", "mail")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 150 }],
      [{ type: "backlog", max: 0 }],
      [{ type: "chaos", max: 0.05 }],
    ],
    xp: [120, 180, 280],
  },
  {
    id: "no-single-point",
    level: "senior",
    title: { en: "No single point of failure", ar: "ممنوع Single point of failure" },
    story: {
      en: "Everything works — until something dies. Your auditors will kill one instance of every component, one at a time. Make sure users barely notice.",
      ar: "كل حاجة شغالة — لحد ما حاجة تقع. المراجعين هيوقّعوا Instance واحدة من كل Component، واحدة ورا التانية. اتأكد إن المستخدمين بالعافية يحسّوا.",
    },
    hint: {
      en: "Give every component a spare: two load balancers, an extra server, a cache replica and a database replica.",
      ar: "ادّي كل Component واحد احتياطي: اتنين Load balancer، سيرفر زيادة، Cache replica، و Database replica.",
    },
    traffic: 3000,
    palette: CORE,
    start: design(
      "No single point of failure",
      3000,
      [
        node("users", "users", [0, 0], "users", {}, true),
        node("lb", "loadbalancer", [3, 0], "load balancer", { instances: 1 }, true),
        node("app", "server", [6, 0], "app servers", { instances: 3 }, true),
        node("cache", "cache", [9, -3], "cache", { instances: 1, hitRatio: 0.9 }, true),
        node("db", "database", [9, 3], "database", { instances: 1 }, true),
      ],
      [edge("users", "lb"), edge("lb", "app"), edge("app", "cache"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "chaos", max: 0.35 }],
      [{ type: "chaos", max: 0.05 }],
      [{ type: "cost", max: 700 }],
    ],
    xp: [120, 180, 300],
  },
  {
    id: "go-global",
    level: "senior",
    title: { en: "Going global", ar: "رايحين Global" },
    story: {
      en: "You launched worldwide. Your users are 160 ms away from the data center and the app feels sluggish everywhere except at home.",
      ar: "عملت Launch في العالم كله. المستخدمين على بُعد 160 ms من الداتا سنتر، والأبلكيشن تقيل في كل حتة غير في بلدك.",
    },
    hint: {
      en: "Put a CDN edge between users and your load balancer. Once it absorbs most traffic, you may not need so many servers.",
      ar: "حط CDN edge بين المستخدمين والـ Load balancer. أول ما يشيل معظم الترافيك، يمكن متحتاجش سيرفرات كتير كده.",
    },
    traffic: 5000,
    palette: ["cdn", ...CORE],
    start: design(
      "Going global",
      5000,
      [
        node("users", "users", [0, 0], "global users", { rtt: 160 }, true),
        node("lb", "loadbalancer", [4, 0], "load balancer", { instances: 2 }, true),
        node("app", "server", [7, 0], "app servers", { instances: 4 }, true),
        node("cache", "cache", [10, -3], "cache", { instances: 2, hitRatio: 0.9 }, true),
        node("db", "database", [10, 3], "database", { instances: 2 }, true),
      ],
      [edge("users", "lb"), edge("lb", "app"), edge("app", "cache"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 150 }],
      [{ type: "cost", max: 950 }],
      [{ type: "p95", max: 80 }, { type: "cost", max: 700 }],
    ],
    xp: [120, 180, 300],
  },
];

/** All challenges, ordered by level (stable within a level), numbered 1…n. */
export const CHALLENGES: Challenge[] = LEVELS.flatMap((level) =>
  [...ORIGINAL, ...MORE_CHALLENGES].filter((c) => c.level === level),
).map((c, i) => ({ ...c, number: i + 1 }));

export function getChallenge(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

export interface ObjectiveResult {
  tier: 0 | 1 | 2;
  objective: Objective;
  value: number;
  pass: boolean;
}

export interface Evaluation {
  valid: boolean;
  sim: SimResult;
  chaosWorst: number;
  objectives: ObjectiveResult[];
  stars: 0 | 1 | 2 | 3;
  score: number;
  xp: number;
}

/** Scores a design against a challenge. Runs on the client for live feedback and on the server for the record. */
export function evaluate(ch: Challenge, d: Design): Evaluation {
  // Challenges are scored on the generic components only: drop any library variant.
  const run: Design = { ...d, traffic: ch.traffic, nodes: d.nodes.map((n) => ({ ...n, variant: undefined })) };
  const lockedPresent = ch.start.nodes.filter((n) => n.locked).every((n) => run.nodes.some((m) => m.id === n.id && m.kind === n.kind));
  const noForcedFailures = run.nodes.every((n) => !n.config.failed);
  const sim = simulate(run);
  const needsChaos = ch.tiers.some((t) => t.some((o) => o.type === "chaos"));
  const chaosWorst = needsChaos ? chaosTest(run).worst : 0;

  const measure = (o: Objective): number => {
    switch (o.type) {
      case "errors": return sim.errorRate;
      case "p95": return sim.p95;
      case "cost": return sim.cost;
      case "chaos": return chaosWorst;
      case "backlog": return sim.backlog;
    }
  };
  const objectives: ObjectiveResult[] = ch.tiers.flatMap((objs, tier) =>
    objs.map((objective) => {
      const value = measure(objective);
      return { tier: tier as 0 | 1 | 2, objective, value, pass: value <= objective.max + 1e-9 };
    }),
  );
  const valid = lockedPresent && noForcedFailures;
  let stars: 0 | 1 | 2 | 3 = 0;
  if (valid) {
    for (let t = 0; t < 3; t++) {
      if (objectives.filter((o) => o.tier === t).every((o) => o.pass)) stars = (t + 1) as 1 | 2 | 3;
      else break;
    }
  }
  const score = valid ? Math.round((100 * objectives.filter((o) => o.pass).length) / objectives.length) : 0;
  return { valid, sim, chaosWorst, objectives, stars, score, xp: stars ? ch.xp[stars - 1] : 0 };
}
