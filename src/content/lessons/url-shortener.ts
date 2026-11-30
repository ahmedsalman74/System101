import type { Lesson } from "../types";

export const urlShortener: Lesson = {
  slug: "url-shortener",
  module: "real-world",
  level: "intermediate",
  minutes: 10,
  title: { en: "Design a URL Shortener", ar: "صمّم URL Shortener" },
  summary: {
    en: "Put everything together: requirements, short codes, a read-heavy redirect path, caching and async analytics.",
    ar: "جمّع كل اللي اتعلمته: المتطلبات، الأكواد القصيرة، مسار Redirect أغلبه قراءة، Caching، و Analytics بشكل Async.",
  },
  outcomes: [
    { en: "Turn requirements into numbers", ar: "حوّل المتطلبات لأرقام" },
    { en: "Generate short, unique codes", ar: "اعمل أكواد قصيرة ومش متكررة" },
    { en: "Serve redirects from cache", ar: "اخدم الـ Redirects من الـ Cache" },
    { en: "Keep analytics off the hot path", ar: "خلّي الـ Analytics بعيد عن المسار السريع" },
  ],
  metrics: [
    { id: "reads", label: { en: "Redirects", ar: "Redirects" } },
    { id: "writes", label: { en: "New links", ar: "لينكات جديدة" } },
    { id: "p95", label: { en: "p95 redirect", ar: "p95 redirect" } },
  ],
  nodes: [
    { id: "users", kind: "users", at: [0, 0], label: { en: "users", ar: "المستخدمين" } },
    { id: "lb", kind: "loadbalancer", at: [3.4, 0], label: { en: "load balancer", ar: "load balancer" } },
    { id: "app", kind: "server", at: [6.8, 0], label: { en: "app servers", ar: "app servers" } },
    { id: "cache", kind: "cache", at: [10.4, -3.9], label: { en: "Redis", ar: "Redis" } },
    { id: "db", kind: "database", at: [10.4, 0], label: { en: "links DB", ar: "links DB" } },
    { id: "q", kind: "queue", at: [10.4, 3.9], label: { en: "click events", ar: "click events" } },
  ],
  edges: [
    { id: "u-lb", from: "users", to: "lb" },
    { id: "lb-app", from: "lb", to: "app" },
    { id: "app-cache", from: "app", to: "cache", route: "elbow" },
    { id: "app-db", from: "app", to: "db" },
    { id: "app-q", from: "app", to: "q", route: "elbow" },
  ],
  steps: [
    {
      id: "requirements",
      tag: "problem",
      label: { en: "Requirements", ar: "المتطلبات" },
      title: { en: "Start with the numbers", ar: "ابدأ بالأرقام" },
      body: {
        en: [
          "`sho.rt/x7Kp2` should redirect to a long URL. Expect **100 million new links a month** and **100× more redirects than creations**.",
          "That's ~40 writes and ~4,000 reads per second on average, peaks several times higher. Redirects must be fast (< 50 ms) and must never break. This is a read-heavy system.",
        ],
        ar: [
          "`sho.rt/x7Kp2` لازم يحوّل للينك طويل. توقّع **100 مليون لينك جديد في الشهر** و **Redirects أكتر 100 مرة من الإنشاء**.",
          "ده حوالي 40 Write و 4,000 Read في الثانية في المتوسط، والذروة أضعاف ده. الـ Redirects لازم تبقى سريعة (أقل من 50 ms) ومتقعش أبدًا. ده سيستم أغلبه قراءة.",
        ],
      },
      show: ["users", "app", "db"],
      hideEdges: ["app-db"],
      states: { app: "active" },
      callouts: [{ node: "users", text: { en: "reads : writes = 100 : 1", ar: "reads : writes = 100 : 1" }, tone: "concept" }],
      metrics: { reads: "4,000/s", writes: "40/s", p95: "—" },
    },
    {
      id: "codes",
      tag: "concept",
      label: { en: "Short codes", ar: "الأكواد" },
      title: { en: "Generating short codes", ar: "إزاي تطلّع أكواد قصيرة" },
      body: {
        en: [
          "Use **base62** (`a-z A-Z 0-9`). Seven characters give 62⁷ ≈ 3.5 trillion codes — decades of headroom.",
          "Take a unique number (a database sequence, or ranges handed out to each server) and encode it: `125,000,000 → \"8tbxe\"`. No collisions, no retries. Random codes work too but need a uniqueness check.",
        ],
        ar: [
          "استخدم **base62** (`a-z A-Z 0-9`). سبع حروف بيدّوا 62⁷ ≈ 3.5 تريليون كود — يكفّي عشرات السنين.",
          "خد رقم فريد (Sequence من الداتابيز، أو Ranges بتتوزّع على كل سيرفر) واعمله Encode: `125,000,000 → \"8tbxe\"`. مفيش تكرار ولا إعادة محاولة. الأكواد العشوائية تنفع برضه بس محتاجة Check إنها مش متكررة.",
        ],
      },
      show: ["users", "lb", "app", "db"],
      states: { app: "active", db: "active" },
      flows: [
        { edge: "u-lb", kind: "request" },
        { edge: "lb-app", kind: "request", at: 1 },
        { edge: "app-db", kind: "request", at: 2 },
      ],
      callouts: [{ node: "db", text: { en: "INSERT 8tbxe → https://…", ar: "INSERT 8tbxe → https://…" }, tone: "concept" }],
      metrics: { reads: "4,000/s", writes: "40/s", p95: "—" },
    },
    {
      id: "redirect",
      tag: "concept",
      label: { en: "Redirect path", ar: "مسار الـ Redirect" },
      title: { en: "The hot path: cache first", ar: "المسار السخن: الـ Cache الأول" },
      body: {
        en: [
          "A redirect is a pure key lookup: `x7Kp2 → URL`. Links rarely change, and a small fraction get most clicks, so a **cache** absorbs nearly everything.",
          "The app checks Redis, falls back to the database on a miss, and answers `302 Location: https://…`.",
        ],
        ar: [
          "الـ Redirect مجرد Key lookup: `x7Kp2 → URL`. اللينكات نادرًا ما بتتغيّر، وجزء صغير منها بياخد معظم الضغطات، فالـ **Cache** بيشيل تقريبًا كل حاجة.",
          "الـ App بيشوف Redis، ولو Miss بيروح للداتابيز، وبيرد بـ `302 Location: https://…`.",
        ],
      },
      show: ["users", "lb", "app", "cache", "db"],
      states: { lb: "active", app: "active", cache: "active" },
      flows: [
        { edge: "u-lb", kind: "request", count: 3 },
        { edge: "lb-app", kind: "request", count: 3, at: 1 },
        { edge: "app-cache", kind: "request", count: 3, at: 2 },
        { edge: "u-lb", kind: "response", reverse: true, count: 3, at: 3 },
      ],
      callouts: [{ node: "cache", text: { en: "hit ratio 97%", ar: "hit ratio 97%" }, tone: "primary" }],
      metrics: { reads: "4,000/s", writes: "40/s", p95: "12 ms" },
    },
    {
      id: "analytics",
      tag: "solution",
      label: { en: "Analytics", ar: "Analytics" },
      title: { en: "Count clicks without slowing redirects", ar: "عِدّ الضغطات من غير ما تبطّأ الـ Redirects" },
      body: {
        en: [
          "Writing a row per click to the database would add 4,000 writes a second to the critical path. Instead, the app drops a small **event** on a queue and redirects immediately.",
          "Workers aggregate clicks per link per minute in the background. Analytics can lag a little; redirects can't.",
        ],
        ar: [
          "إنك تكتب Row لكل ضغطة في الداتابيز هيزوّد 4,000 Write في الثانية على المسار الحرج. بدل كده، الـ App بيرمي **Event** صغير على Queue ويعمل Redirect على طول.",
          "الـ Workers بيجمّعوا الضغطات لكل لينك كل دقيقة في الخلفية. الـ Analytics ممكن تتأخر شوية؛ الـ Redirects لأ.",
        ],
      },
      states: { app: "active", cache: "active", q: "active" },
      flows: [
        { edge: "lb-app", kind: "request", count: 2 },
        { edge: "app-cache", kind: "request", count: 2, at: 1 },
        { edge: "app-q", kind: "event", count: 2, at: 1 },
      ],
      metrics: { reads: "4,000/s", writes: "40/s", p95: "12 ms" },
    },
    {
      id: "wrap-up",
      tag: "tradeoff",
      label: { en: "Trade-offs", ar: "Trade-offs" },
      title: { en: "Decisions worth defending in an interview", ar: "قرارات تستاهل تدافع عنها في انترفيو" },
      body: {
        en: [
          "**302 vs 301**: 301 is cached by browsers (less traffic, but you lose click counts and can't change the target); 302 keeps every click visible.",
          "Scale reads with more app servers and cache replicas; the database only sees misses and the ~40 writes/s, so a single primary with replicas goes a long way. Add rate limits on link creation to stop spam.",
        ],
        ar: [
          "**302 ولا 301**: الـ 301 المتصفحات بتعمله Cache (ترافيك أقل، بس هتخسر عدد الضغطات ومتقدرش تغيّر الهدف)؛ الـ 302 بيخلّي كل ضغطة باينة.",
          "كبّر القراءة بـ App servers أكتر و Cache replicas؛ الداتابيز بتشوف بس الـ Misses والـ ~40 Write/s، فـ Primary واحد مع Replicas بيكفّي كتير. وضيف Rate limits على إنشاء اللينكات علشان توقف الـ Spam.",
        ],
      },
      keyIdea: {
        en: "Find the hot path, make it a cache lookup, and push everything else off it.",
        ar: "لاقي المسار السخن، خليه Cache lookup، وابعد أي حاجة تانية عنه.",
      },
      states: { lb: "active", app: "active", cache: "active", db: "active", q: "active" },
      flows: [
        { edge: "u-lb", kind: "request", count: 2 },
        { edge: "lb-app", kind: "request", count: 2, at: 1 },
        { edge: "app-cache", kind: "request", at: 2 },
        { edge: "app-db", kind: "request", at: 2 },
        { edge: "app-q", kind: "event", at: 2 },
      ],
      metrics: { reads: "4,000/s", writes: "40/s", p95: "12 ms" },
    },
  ],
};
