import type { Lesson } from "../types";

export const caching: Lesson = {
  slug: "caching",
  module: "scalability",
  level: "beginner",
  minutes: 9,
  title: { en: "Caching with Redis", ar: "الـ Caching بـ Redis" },
  summary: {
    en: "Stop asking the database the same question a thousand times a second. Learn cache-aside, hit ratio, TTLs and what happens when the cache disappears.",
    ar: "بطّل تسأل الداتابيز نفس السؤال ألف مرة في الثانية. اتعلّم Cache-aside والـ Hit ratio والـ TTL، وإيه اللي بيحصل لما الـ Cache يختفي.",
  },
  outcomes: [
    { en: "The cache-aside read path: miss, load, store", ar: "مسار القراءة في Cache-aside: miss، load، store" },
    { en: "Why hit ratio matters more than cache speed", ar: "ليه الـ Hit ratio أهم من سرعة الـ Cache نفسه" },
    { en: "TTLs and invalidation", ar: "الـ TTL والـ Invalidation" },
    { en: "Cache stampedes and how to avoid them", ar: "الـ Cache stampede وإزاي تتفاداه" },
  ],
  metrics: [
    { id: "dbLoad", label: { en: "DB load", ar: "ضغط الداتابيز" } },
    { id: "hit", label: { en: "Hit ratio", ar: "Hit ratio" } },
    { id: "latency", label: { en: "Avg latency", ar: "متوسط الـ Latency" } },
  ],
  nodes: [
    { id: "client", kind: "users", at: [0, 0], label: { en: "users", ar: "المستخدمين" } },
    { id: "app", kind: "server", at: [3.4, 0], label: { en: "app server", ar: "app server" } },
    { id: "cache", kind: "cache", at: [7.2, -3], label: { en: "Redis cache", ar: "Redis cache" } },
    { id: "db", kind: "database", at: [7.2, 3], label: { en: "PostgreSQL", ar: "PostgreSQL" } },
  ],
  edges: [
    { id: "c-app", from: "client", to: "app" },
    { id: "app-cache", from: "app", to: "cache", route: "elbow" },
    { id: "app-db", from: "app", to: "db", route: "elbow" },
  ],
  steps: [
    {
      id: "same-question",
      tag: "problem",
      label: { en: "Same question", ar: "نفس السؤال" },
      title: { en: "The same query, over and over", ar: "نفس الـ Query، مرة ورا مرة" },
      body: {
        en: [
          "Your homepage shows the top 20 products. Every visit runs the same expensive query, joining four tables and sorting thousands of rows.",
          "The answer only changes a few times an hour, yet the database recomputes it **thousands of times a second**. It's at 95% CPU and everything else on it is slowing down.",
        ],
        ar: [
          "الصفحة الرئيسية بتعرض أعلى 20 منتج. كل زيارة بتشغّل نفس الـ Query التقيلة، بتعمل Join لأربع جداول وبترتّب آلاف الـ Rows.",
          "الإجابة بتتغيّر كام مرة بس في الساعة، ومع ذلك الداتابيز بتحسبها **آلاف المرات في الثانية**. الـ CPU على 95% وكل حاجة تانية عليها بقت بطيئة.",
        ],
      },
      show: ["client", "app", "db"],
      states: { db: "overloaded", app: "active" },
      flows: [
        { edge: "c-app", kind: "request", count: 3 },
        { edge: "app-db", kind: "request", at: 1, count: 3 },
      ],
      callouts: [{ node: "db", text: { en: "CPU 95%", ar: "CPU 95%" }, tone: "failure" }],
      metrics: { dbLoad: "95%", hit: "—", latency: "180 ms" },
    },
    {
      id: "add-cache",
      tag: "solution",
      label: { en: "Add Redis", ar: "ضيف Redis" },
      title: { en: "Add an in-memory cache", ar: "ضيف Cache في الميموري" },
      body: {
        en: [
          "**Redis** keeps data in RAM and answers simple key lookups in well under a millisecond. We'll store the result of the expensive query under a key like `home:top-products`.",
          "The database stays the source of truth. The cache is just a fast copy we're allowed to lose.",
        ],
        ar: [
          "الـ **Redis** بيحتفظ بالداتا في الـ RAM وبيرد على أي Key lookup بسيط في أقل من ملّي ثانية. هنخزّن نتيجة الـ Query التقيلة تحت Key زي `home:top-products`.",
          "الداتابيز فاضلة هي مصدر الحقيقة. الـ Cache مجرد نسخة سريعة عادي لو ضاعت.",
        ],
      },
      focus: ["cache"],
      states: { cache: "scaling", db: "overloaded" },
      metrics: { dbLoad: "95%", hit: "—", latency: "180 ms" },
    },
    {
      id: "miss",
      tag: "concept",
      label: { en: "Cache miss", ar: "Cache miss" },
      title: { en: "First request: a cache miss", ar: "أول Request: Cache miss" },
      body: {
        en: [
          "This is **cache-aside**: the app checks Redis first. The key isn't there yet — a **miss** — so it runs the query on the database as before.",
          "Then it writes the result into Redis with a TTL before answering the user. One slow request pays for the next thousand fast ones.",
        ],
        ar: [
          "ده اسمه **Cache-aside**: الأبلكيشن بيشوف Redis الأول. الـ Key لسه مش موجود — **Miss** — فبيشغّل الـ Query على الداتابيز زي الأول.",
          "وبعدين بيكتب النتيجة في Redis ومعاها TTL قبل ما يرد على المستخدم. Request واحد بطيء بيدفع تمن الألف اللي بعده يبقوا سريعين.",
        ],
      },
      states: { app: "active", cache: "active", db: "active" },
      flows: [
        { edge: "app-cache", kind: "request", at: 0 },
        { edge: "app-cache", kind: "response", reverse: true, at: 1, dropped: false },
        { edge: "app-db", kind: "request", at: 2 },
        { edge: "app-db", kind: "response", reverse: true, at: 3 },
        { edge: "app-cache", kind: "event", at: 4 },
      ],
      callouts: [{ node: "cache", text: { en: "MISS → SET ttl=60s", ar: "MISS → SET ttl=60s" }, tone: "warning" }],
      metrics: { dbLoad: "95%", hit: "0%", latency: "185 ms" },
    },
    {
      id: "hit",
      tag: "concept",
      label: { en: "Cache hit", ar: "Cache hit" },
      title: { en: "Everyone after: cache hits", ar: "كل اللي بعده: Cache hits" },
      body: {
        en: [
          "The next request finds the key — a **hit** — and returns in about a millisecond without touching the database.",
          "With a 99% hit ratio, the database sees one query where it used to see a hundred. Its load collapses, and so does your latency.",
        ],
        ar: [
          "الـ Request اللي بعده بيلاقي الـ Key — **Hit** — وبيرجع في حوالي ملّي ثانية من غير ما يلمس الداتابيز.",
          "مع Hit ratio 99%، الداتابيز بتشوف Query واحدة مكان مية. الضغط عليها بينهار، والـ Latency كمان.",
        ],
      },
      focus: ["app", "cache"],
      states: { app: "active", cache: "active", db: "idle" },
      flows: [
        { edge: "c-app", kind: "request", at: 0, count: 2 },
        { edge: "app-cache", kind: "request", at: 1, count: 2 },
        { edge: "app-cache", kind: "response", reverse: true, at: 2, count: 2 },
        { edge: "c-app", kind: "response", reverse: true, at: 3, count: 2 },
      ],
      callouts: [{ node: "cache", text: { en: "HIT · 0.4 ms", ar: "HIT · 0.4 ms" }, tone: "primary" }],
      metrics: { dbLoad: "6%", hit: "99%", latency: "8 ms" },
    },
    {
      id: "invalidation",
      tag: "insight",
      label: { en: "Invalidation", ar: "Invalidation" },
      title: { en: "Keeping the copy fresh", ar: "إزاي النسخة تفضل جديدة" },
      body: {
        en: [
          "When a product's price changes, the cached list is now **stale**. Two common fixes: let the **TTL** expire it (simple, briefly stale) or **delete the key** when you write to the database (fresher, more code paths to get right).",
          "Pick the TTL from the question “how stale is acceptable?” — 60 seconds for a homepage, maybe zero for a bank balance.",
        ],
        ar: [
          "لما سعر منتج يتغيّر، اللستة اللي في الـ Cache بقت **Stale**. فيه حلّين مشهورين: تسيب الـ **TTL** يخلّصها (بسيط، وقديمة لفترة قصيرة) أو **تمسح الـ Key** لما تكتب في الداتابيز (أحدث، بس محتاج تظبط كذا مكان في الكود).",
          "اختار الـ TTL بالسؤال ده: «أقبل الداتا تكون قديمة قد إيه؟» — 60 ثانية للصفحة الرئيسية، ويمكن صفر لرصيد في بنك.",
        ],
      },
      states: { app: "active", db: "active", cache: "active" },
      flows: [
        { edge: "app-db", kind: "request", at: 0 },
        { edge: "app-cache", kind: "event", at: 1 },
      ],
      callouts: [
        { node: "db", text: { en: "UPDATE price", ar: "UPDATE price" }, tone: "concept" },
        { node: "cache", text: { en: "DEL home:top-products", ar: "DEL home:top-products" }, tone: "warning" },
      ],
      metrics: { dbLoad: "7%", hit: "98%", latency: "9 ms" },
    },
    {
      id: "stampede",
      tag: "failure",
      label: { en: "Stampede", ar: "Stampede" },
      title: { en: "The cache restarts: a stampede", ar: "الـ Cache عمل Restart: Stampede" },
      body: {
        en: [
          "Redis restarts and comes back empty. Thousands of requests miss at the same instant, and **every one of them** runs the expensive query.",
          "The database, sized for 1% of the traffic, suddenly gets 100% of it. This is a **cache stampede**, and it can take the database down with it.",
        ],
        ar: [
          "Redis عمل Restart ورجع فاضي. آلاف الطلبات عملت Miss في نفس اللحظة، و**كل واحد فيهم** شغّل الـ Query التقيلة.",
          "الداتابيز، اللي مجهّزة لـ 1% من الترافيك، فجأة جالها 100%. ده اسمه **Cache stampede**، وممكن يوقّع الداتابيز معاه.",
        ],
      },
      states: { app: "overloaded", cache: "recovering", db: "failed" },
      flows: [
        { edge: "app-cache", kind: "request", at: 0, count: 3, dropped: true },
        { edge: "app-db", kind: "request", at: 1, count: 6 },
      ],
      callouts: [{ node: "db", text: { en: "too many connections", ar: "too many connections" }, tone: "failure" }],
      metrics: { dbLoad: "100%", hit: "0%", latency: "timeout" },
    },
    {
      id: "tradeoffs",
      tag: "tradeoff",
      label: { en: "Trade-offs", ar: "Trade-offs" },
      title: { en: "Caching is a trade, not a free lunch", ar: "الـ Caching مقايضة، مش ببلاش" },
      body: {
        en: [
          "Protect against stampedes with **request coalescing** (one request rebuilds the key, others wait), **jittered TTLs** so keys don't expire together, and warming hot keys after a restart.",
          "In exchange for speed you accept **stale data** and a second system to run. Cache data that's read often, changes rarely, and is expensive to compute.",
        ],
        ar: [
          "احمي نفسك من الـ Stampede بـ **Request coalescing** (Request واحد بس يبني الـ Key والباقي يستنى)، و **TTL عشوائي شوية** علشان الـ Keys متخلصش مع بعض، وتسخين الـ Keys المهمة بعد الـ Restart.",
          "في مقابل السرعة بتقبل **داتا ممكن تكون قديمة** وسيستم تاني لازم تشغّله. اعمل Cache للداتا اللي بتتقري كتير، بتتغيّر قليل، وحسابها مكلف.",
        ],
      },
      keyIdea: {
        en: "A cache multiplies your database's capacity — until it's empty. Plan for the empty cache.",
        ar: "الـ Cache بيضاعف قدرة الداتابيز — لحد ما يفضى. خطّط للحظة اللي يبقى فاضي فيها.",
      },
      states: { app: "active", cache: "active", db: "active" },
      flows: [
        { edge: "app-cache", kind: "request", at: 0, count: 2 },
        { edge: "app-db", kind: "request", at: 1 },
      ],
      callouts: [{ node: "cache", text: { en: "1 rebuild, 999 wait", ar: "1 rebuild, 999 wait" }, tone: "primary" }],
      metrics: { dbLoad: "8%", hit: "97%", latency: "10 ms" },
    },
  ],
};
