import type { Lesson } from "../types";

export const circuitBreaker: Lesson = {
  slug: "circuit-breaker",
  module: "reliability",
  level: "intermediate",
  minutes: 8,
  title: { en: "Circuit Breakers", ar: "الـ Circuit Breakers" },
  summary: {
    en: "Stop one slow dependency from dragging your whole system down. Fail fast, fall back, and probe for recovery.",
    ar: "امنع Dependency واحدة بطيئة إنها توقّع السيستم كله. افشل بسرعة، استخدم بديل، وجرّب لما ترجع.",
  },
  outcomes: [
    { en: "How a slow service causes cascading failure", ar: "إزاي Service بطيئة بتعمل Cascading failure" },
    { en: "Closed, open and half-open states", ar: "حالات Closed و Open و Half-open" },
    { en: "Timeouts and fallbacks", ar: "الـ Timeouts والبدايل" },
  ],
  metrics: [
    { id: "threads", label: { en: "Busy threads", ar: "Threads مشغولة" } },
    { id: "latency", label: { en: "Page latency", ar: "Latency الصفحة" } },
    { id: "breaker", label: { en: "Breaker", ar: "الـ Breaker" } },
  ],
  nodes: [
    { id: "users", kind: "users", at: [0, 0], label: { en: "users", ar: "المستخدمين" } },
    { id: "api", kind: "server", at: [3.6, 0], label: { en: "product API", ar: "product API" } },
    { id: "reco", kind: "server", at: [7.8, -3.9], label: { en: "recommendations", ar: "recommendations" } },
    { id: "db", kind: "database", at: [7.8, 3.9], label: { en: "products DB", ar: "products DB" } },
  ],
  edges: [
    { id: "u-api", from: "users", to: "api" },
    { id: "api-reco", from: "api", to: "reco", route: "elbow" },
    { id: "api-db", from: "api", to: "db", route: "elbow" },
  ],
  steps: [
    {
      id: "normal",
      tag: "concept",
      label: { en: "Normal day", ar: "يوم عادي" },
      title: { en: "A page that calls two services", ar: "صفحة بتنادي اتنين Services" },
      body: {
        en: [
          "The product page loads details from the database and \"you might also like\" from a recommendations service. Both answer in about 30 ms.",
          "The API server has 200 worker threads. Each request holds one thread until both answers come back.",
        ],
        ar: [
          "صفحة المنتج بتجيب التفاصيل من الداتابيز، و«ممكن يعجبك كمان» من recommendations service. الاتنين بيردوا في حوالي 30 ms.",
          "الـ API server عنده 200 Worker thread. كل Request بيمسك Thread لحد ما الإجابتين يرجعوا.",
        ],
      },
      states: { api: "active", reco: "active", db: "active" },
      flows: [
        { edge: "u-api", kind: "request" },
        { edge: "api-reco", kind: "request", at: 1 },
        { edge: "api-db", kind: "request", at: 1 },
        { edge: "u-api", kind: "response", reverse: true, at: 2 },
      ],
      metrics: { threads: "12 / 200", latency: "80 ms", breaker: "closed" },
    },
    {
      id: "slow",
      tag: "failure",
      label: { en: "It gets slow", ar: "بقى بطيء" },
      title: { en: "Recommendations gets slow — not down, slow", ar: "recommendations بقت بطيئة — مش واقعة، بطيئة" },
      body: {
        en: [
          "A bad deploy makes recommendations take **10 seconds**. Every product request now waits 10 s holding a thread.",
          "Within seconds all 200 threads are stuck waiting. The API can't serve anything — even pages that never needed recommendations. One slow dependency took down the product page: a **cascading failure**.",
        ],
        ar: [
          "Deploy بايظ خلّى recommendations تاخد **10 ثواني**. كل Request لصفحة منتج بقى بيستنى 10 ثواني وهو ماسك Thread.",
          "في ثواني الـ 200 Thread كلهم بقوا مستنيين. الـ API مش قادر يخدم أي حاجة — حتى الصفحات اللي مكانتش محتاجة recommendations. Dependency واحدة بطيئة وقّعت الصفحة: **Cascading failure**.",
        ],
      },
      states: { api: "overloaded", reco: "overloaded", db: "idle" },
      flows: [
        { edge: "u-api", kind: "request", count: 4 },
        { edge: "api-reco", kind: "request", count: 3, at: 1 },
      ],
      callouts: [{ node: "reco", text: { en: "10,000 ms", ar: "10,000 ms" }, tone: "failure" }],
      metrics: { threads: "200 / 200", latency: "timeout", breaker: "closed" },
    },
    {
      id: "open",
      tag: "solution",
      label: { en: "Trip the breaker", ar: "افصل الـ Breaker" },
      title: { en: "The breaker trips open", ar: "الـ Breaker بيفصل (Open)" },
      body: {
        en: [
          "A **circuit breaker** wraps the call. It counts failures and timeouts; when, say, 50% of the last 20 calls fail, it **opens**.",
          "While open, calls to recommendations fail **immediately** without waiting — threads are freed, and the rest of the page works again.",
        ],
        ar: [
          "الـ **Circuit breaker** بيلف حوالين النداء. بيعد الفشل والـ Timeouts؛ ولما مثلًا 50% من آخر 20 نداء يفشلوا، بيـ **فصل (Open)**.",
          "وهو مفصول، النداءات لـ recommendations بتفشل **فورًا** من غير انتظار — الـ Threads بتتحرر، وباقي الصفحة بيرجع يشتغل.",
        ],
      },
      states: { api: "active", reco: "failed", db: "active" },
      flows: [
        { edge: "u-api", kind: "request", count: 2 },
        { edge: "api-reco", kind: "request", at: 1, dropped: true },
        { edge: "api-db", kind: "request", at: 1 },
        { edge: "u-api", kind: "response", reverse: true, at: 2, count: 2 },
      ],
      callouts: [{ node: "api", text: { en: "breaker OPEN · fail fast", ar: "breaker OPEN · fail fast" }, tone: "warning" }],
      metrics: { threads: "14 / 200", latency: "85 ms", breaker: "open" },
    },
    {
      id: "fallback",
      tag: "insight",
      label: { en: "Fallback", ar: "البديل" },
      title: { en: "Degrade gracefully with a fallback", ar: "انزل بهدوء ببديل" },
      body: {
        en: [
          "Failing fast is good; failing *nicely* is better. When the breaker is open, show a cached \"popular products\" list instead of personal recommendations.",
          "Users get a slightly less clever page instead of an error page.",
        ],
        ar: [
          "إنك تفشل بسرعة حاجة كويسة؛ وإنك تفشل *بشياكة* أحسن. لما الـ Breaker يبقى مفصول، اعرض لستة «منتجات مشهورة» من الـ Cache بدل الترشيحات الشخصية.",
          "المستخدم بياخد صفحة أقل ذكاء شوية بدل صفحة Error.",
        ],
      },
      states: { api: "active", reco: "failed", db: "active" },
      flows: [
        { edge: "api-db", kind: "request" },
        { edge: "u-api", kind: "response", reverse: true, at: 1 },
      ],
      callouts: [{ node: "api", text: { en: "fallback: popular items", ar: "fallback: popular items" }, tone: "primary" }],
      metrics: { threads: "12 / 200", latency: "80 ms", breaker: "open" },
    },
    {
      id: "half-open",
      tag: "concept",
      label: { en: "Half-open", ar: "Half-open" },
      title: { en: "Half-open: test the water", ar: "Half-open: جرّب الميّه" },
      body: {
        en: [
          "After a cool-down (say 30 s) the breaker goes **half-open** and lets a few trial requests through.",
          "If they succeed, it **closes** and traffic returns to normal. If they fail, it opens again for another cool-down. The struggling service gets room to recover instead of being hammered.",
        ],
        ar: [
          "بعد فترة هدوء (مثلًا 30 ثانية) الـ Breaker بيبقى **Half-open** وبيعدّي كام Request تجريبي.",
          "لو نجحوا، بيـ **وصل (Close)** والترافيك بيرجع طبيعي. لو فشلوا، بيفصل تاني لفترة هدوء كمان. الـ Service التعبانة بتاخد فرصة تفوق بدل ما تتضرب.",
        ],
      },
      keyIdea: {
        en: "Every remote call needs a timeout; important ones need a breaker and a fallback.",
        ar: "كل Remote call محتاج Timeout؛ والمهمين محتاجين Breaker وبديل.",
      },
      states: { api: "active", reco: "recovering", db: "active" },
      flows: [
        { edge: "api-reco", kind: "handshake" },
        { edge: "api-reco", kind: "response", reverse: true, at: 1 },
      ],
      callouts: [{ node: "api", text: { en: "half-open · 3 trial calls", ar: "half-open · 3 trial calls" }, tone: "concept" }],
      metrics: { threads: "12 / 200", latency: "80 ms", breaker: "half-open" },
    },
  ],
};
