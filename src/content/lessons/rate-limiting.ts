import type { Lesson } from "../types";

export const rateLimiting: Lesson = {
  slug: "rate-limiting",
  module: "security",
  level: "intermediate",
  minutes: 7,
  title: { en: "Rate Limiting", ar: "الـ Rate Limiting" },
  summary: {
    en: "Protect your API from abusive clients and traffic floods by limiting how fast each caller can go.",
    ar: "احمي الـ API بتاعك من Clients مؤذية وفيضانات ترافيك بإنك تحدد كل واحد يقدر يبعت بسرعة قد إيه.",
  },
  outcomes: [
    { en: "Why one client can hurt everyone", ar: "ليه Client واحد ممكن يضر الكل" },
    { en: "The token bucket algorithm", ar: "خوارزمية الـ Token bucket" },
    { en: "Shared limits with Redis", ar: "حدود مشتركة بـ Redis" },
    { en: "429 responses and Retry-After", ar: "ردود 429 و Retry-After" },
  ],
  metrics: [
    { id: "bot", label: { en: "Bot traffic", ar: "ترافيك البوت" } },
    { id: "api", label: { en: "API load", ar: "ضغط الـ API" } },
    { id: "users", label: { en: "Real users", ar: "مستخدمين حقيقيين" } },
  ],
  nodes: [
    { id: "bot", kind: "client", at: [0, -3.9], label: { en: "scraper bot", ar: "scraper bot" } },
    { id: "users", kind: "users", at: [0, 3.9], label: { en: "real users", ar: "مستخدمين حقيقيين" } },
    { id: "gw", kind: "gateway", at: [4, 0], label: { en: "API gateway", ar: "API gateway" } },
    { id: "redis", kind: "cache", at: [4, 4.4], label: { en: "Redis counters", ar: "Redis counters" } },
    { id: "api", kind: "server", at: [8.2, 0], label: { en: "API", ar: "API" } },
  ],
  edges: [
    { id: "b-gw", from: "bot", to: "gw", route: "elbow" },
    { id: "u-gw", from: "users", to: "gw", route: "elbow" },
    { id: "gw-api", from: "gw", to: "api" },
    { id: "gw-r", from: "gw", to: "redis" },
  ],
  steps: [
    {
      id: "flood",
      tag: "problem",
      label: { en: "The flood", ar: "الفيضان" },
      title: { en: "One client floods the API", ar: "Client واحد بيغرّق الـ API" },
      body: {
        en: [
          "A scraper starts calling `/products` 5,000 times a second. Your API is sized for 3,000 in total.",
          "Real users now share an overloaded API with a bot. Their requests slow down and start failing — through no fault of their own.",
        ],
        ar: [
          "Scraper بدأ ينادي `/products` 5,000 مرة في الثانية. والـ API بتاعك متجهّز لـ 3,000 في المجموع.",
          "المستخدمين الحقيقيين دلوقتي بيشاركوا API مضغوط مع بوت. طلباتهم بتبطّأ وبتبدأ تفشل — من غير أي ذنب.",
        ],
      },
      show: ["bot", "users", "gw", "api"],
      states: { gw: "active", api: "overloaded" },
      flows: [
        { edge: "b-gw", kind: "request", count: 3 },
        { edge: "u-gw", kind: "request" },
        { edge: "gw-api", kind: "request", count: 3, at: 1 },
      ],
      callouts: [{ node: "bot", text: { en: "5,000 req/s", ar: "5,000 req/s" }, tone: "failure" }],
      metrics: { bot: "5,000/s", api: "180%", users: "41% errors" },
    },
    {
      id: "bucket",
      tag: "solution",
      label: { en: "Token bucket", ar: "Token bucket" },
      title: { en: "Give each client a token bucket", ar: "ادّي كل Client Token bucket" },
      body: {
        en: [
          "Each API key gets a bucket that holds up to 100 tokens and refills at 50 tokens per second. Every request spends one token.",
          "Normal clients never notice. Short bursts are allowed (up to the bucket size), but no one can sustain more than 50 requests per second.",
        ],
        ar: [
          "كل API key بياخد Bucket فيه لحد 100 Token وبيتملي 50 Token في الثانية. كل Request بيصرف Token.",
          "الـ Clients العادية مش هتحس. الدفعات القصيرة مسموحة (لحد حجم الـ Bucket)، بس محدش يقدر يكمّل بأكتر من 50 Request في الثانية.",
        ],
      },
      show: ["bot", "users", "gw", "api"],
      states: { gw: "active", api: "active" },
      flows: [
        { edge: "b-gw", kind: "request", count: 3 },
        { edge: "u-gw", kind: "request" },
        { edge: "gw-api", kind: "request", at: 1 },
      ],
      callouts: [{ node: "gw", text: { en: "100 tokens · +50/s", ar: "100 tokens · +50/s" }, tone: "concept" }],
      metrics: { bot: "5,000/s", api: "35%", users: "0% errors" },
    },
    {
      id: "429",
      tag: "concept",
      label: { en: "429", ar: "429" },
      title: { en: "Say no politely: 429", ar: "ارفض بأدب: 429" },
      body: {
        en: [
          "When the bucket is empty the gateway answers immediately with **429 Too Many Requests** and a `Retry-After` header — cheap to send, and the API never sees the request.",
          "Well-behaved clients slow down. Abusive ones just keep getting fast rejections.",
        ],
        ar: [
          "لما الـ Bucket يفضى الـ Gateway بيرد على طول بـ **429 Too Many Requests** ومعاه Header اسمه `Retry-After` — رخيص في البعت، والـ API مبيشوفش الـ Request أصلًا.",
          "الـ Clients المحترمة بتهدّى. والمؤذية بتفضل تاخد رفض سريع.",
        ],
      },
      show: ["bot", "users", "gw", "api"],
      states: { gw: "active", api: "active" },
      flows: [
        { edge: "b-gw", kind: "request", count: 2 },
        { edge: "b-gw", kind: "response", reverse: true, count: 2, at: 1 },
        { edge: "u-gw", kind: "request" },
        { edge: "gw-api", kind: "request", at: 1 },
      ],
      callouts: [{ node: "bot", text: { en: "429 · Retry-After: 1", ar: "429 · Retry-After: 1" }, tone: "warning" }],
      metrics: { bot: "50/s allowed", api: "35%", users: "0% errors" },
    },
    {
      id: "shared",
      tag: "insight",
      label: { en: "Shared counters", ar: "عدادات مشتركة" },
      title: { en: "Many gateways, one limit", ar: "Gateways كتير، وحد واحد" },
      body: {
        en: [
          "With ten gateway instances, each keeping its own bucket, a client could get 10× the limit. Keep the counters in **Redis** so every gateway sees the same number.",
          "An atomic `INCR` with expiry (or a small Lua script for token buckets) keeps it correct under concurrency.",
        ],
        ar: [
          "لو عندك عشر Gateway instances وكل واحد ليه Bucket لوحده، الـ Client ممكن ياخد 10 أضعاف الحد. خلّي العدادات في **Redis** علشان كل الـ Gateways يشوفوا نفس الرقم.",
          "`INCR` ذري مع Expiry (أو Lua script صغير للـ Token bucket) بيخلّيه صح حتى مع التزامن.",
        ],
      },
      states: { gw: "active", redis: "active", api: "active" },
      flows: [
        { edge: "u-gw", kind: "request" },
        { edge: "gw-r", kind: "request", at: 1 },
        { edge: "gw-r", kind: "response", reverse: true, at: 2 },
        { edge: "gw-api", kind: "request", at: 3 },
      ],
      callouts: [{ node: "redis", text: { en: "INCR rl:key42:1730", ar: "INCR rl:key42:1730" }, tone: "concept" }],
      metrics: { bot: "50/s allowed", api: "35%", users: "0% errors" },
    },
    {
      id: "choices",
      tag: "tradeoff",
      label: { en: "Which limit?", ar: "أنهي حد؟" },
      title: { en: "Limit by what, and how strictly?", ar: "تحدد على أساس إيه، وبصرامة قد إيه؟" },
      body: {
        en: [
          "Limit per API key, per user, per IP (careful: many users share an office IP) or per endpoint (login deserves a much tighter limit).",
          "**Fixed windows** are simplest but allow double bursts at window edges; **token buckets** and **sliding windows** are smoother. Fail open or closed if Redis is down? Usually open — don't let the limiter take the site down.",
        ],
        ar: [
          "حدد لكل API key، أو لكل مستخدم، أو لكل IP (خلي بالك: ناس كتير بيشاركوا IP مكتب)، أو لكل Endpoint (الـ Login يستاهل حد أضيق بكتير).",
          "الـ **Fixed windows** أبسط بس بتسمح بدفعة مزدوجة على حدود الشباك؛ الـ **Token buckets** والـ **Sliding windows** أنعم. لو Redis وقع تسيبها مفتوحة ولا مقفولة؟ غالبًا مفتوحة — متخليش الـ Limiter يوقّع الموقع.",
        ],
      },
      keyIdea: {
        en: "Rate limits keep one caller's problem from becoming everyone's problem.",
        ar: "الـ Rate limits بتمنع مشكلة Client واحد إنها تبقى مشكلة الكل.",
      },
      states: { gw: "active", redis: "active", api: "active" },
      flows: [
        { edge: "u-gw", kind: "request", count: 2 },
        { edge: "gw-api", kind: "request", count: 2, at: 1 },
      ],
      metrics: { bot: "50/s allowed", api: "35%", users: "0% errors" },
    },
  ],
};
