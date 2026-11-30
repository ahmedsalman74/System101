import { design, edge, node } from "./build";
import type { Challenge } from "./challenges";

/**
 * Challenges added on top of the original five, grouped by level.
 * `number` is assigned in challenges.ts from the final order.
 * Every challenge has a 3-star reference solution in lab.test.ts.
 */
export const MORE_CHALLENGES: Omit<Challenge, "number">[] = [
  /* -------------------------------------------------------------- beginner */
  {
    id: "launch-day",
    level: "beginner",
    title: { en: "Launch day", ar: "يوم الـ Launch" },
    story: {
      en: "Your side project hit the front page. 1,800 requests a second are arriving and your one app server can only handle 1,500. Some visitors get errors.",
      ar: "مشروعك الجانبي طلع في الصفحة الأولى. جايلك 1,800 request في الثانية والسيرفر الوحيد بيستحمل 1,500 بس. في زوار بيشوفوا Errors.",
    },
    hint: {
      en: "Select the app server and add a second instance. Don't buy more than you need.",
      ar: "اختار الـ App server وزوّد Instance تانية. متشتريش أكتر من اللي محتاجه.",
    },
    traffic: 1800,
    palette: ["server", "database"],
    start: design(
      "Launch day",
      1800,
      [
        node("users", "users", [0, 0], "visitors", {}, true),
        node("app", "server", [4, 0], "app server", { instances: 1 }, true),
        node("db", "database", [8, 0], "database", { instances: 1 }, true),
      ],
      [edge("users", "app"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }],
      [{ type: "p95", max: 200 }],
      [{ type: "cost", max: 350 }],
    ],
    xp: [80, 120, 200],
  },
  {
    id: "far-away-users",
    level: "beginner",
    title: { en: "Far-away users", ar: "مستخدمين بعيد" },
    story: {
      en: "Most of your visitors are 120 ms away from your only data center, and the database is running at 100%. Pages take ages to load.",
      ar: "معظم الزوار على بُعد 120 ms من الداتا سنتر الوحيد، والداتابيز شغالة 100%. الصفحات بتاخد وقت طويل جدًا.",
    },
    hint: {
      en: "A CDN edge answers most requests close to the user, so far fewer reach your servers and database.",
      ar: "الـ CDN edge بيرد على معظم الطلبات قريب من المستخدم، فطلبات أقل بكتير بتوصل للسيرفرات والداتابيز.",
    },
    traffic: 2000,
    palette: ["cdn", "server", "database"],
    start: design(
      "Far-away users",
      2000,
      [
        node("users", "users", [0, 0], "visitors", { rtt: 120 }, true),
        node("app", "server", [5, 0], "web servers", { instances: 2 }, true),
        node("db", "database", [9, 0], "database", { instances: 1 }, true),
      ],
      [edge("users", "app"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 250 }],
      [{ type: "p95", max: 100 }],
      [{ type: "cost", max: 400 }],
    ],
    xp: [80, 120, 200],
  },

  /* ---------------------------------------------------------- intermediate */
  {
    id: "personal-feed",
    level: "intermediate",
    title: { en: "The personal feed", ar: "الـ Feed الشخصي" },
    story: {
      en: "Every user sees a different feed, so caching barely helps. 4,000 reads a second hit one database that can take 2,000.",
      ar: "كل مستخدم بيشوف Feed مختلف، فالـ Cache مش هيفيد كتير. 4,000 قراية في الثانية بتضرب داتابيز واحدة بتستحمل 2,000.",
    },
    hint: {
      en: "Scale reads with database replicas, then make sure the app servers aren't running hot.",
      ar: "كبّر القراءات بـ Database replicas، وبعدين اتأكد إن الـ App servers مش شغالين على آخرهم.",
    },
    traffic: 4000,
    palette: ["server", "database", "loadbalancer"],
    start: design(
      "The personal feed",
      4000,
      [
        node("users", "users", [0, 0], "users", {}, true),
        node("app", "server", [4, 0], "feed service", { instances: 3 }, true),
        node("db", "database", [8, 0], "feed DB", { instances: 1 }, true),
      ],
      [edge("users", "app"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }],
      [{ type: "p95", max: 150 }],
      [{ type: "cost", max: 800 }],
    ],
    xp: [100, 150, 250],
  },
  {
    id: "ticket-rush",
    level: "intermediate",
    title: { en: "Concert ticket rush", ar: "زحمة تذاكر الحفلة" },
    story: {
      en: "Tickets went on sale: 2,600 orders a second, all written straight to the database. It can take 2,000, so a quarter of fans get an error.",
      ar: "التذاكر نزلت: 2,600 أوردر في الثانية، كلهم بيتكتبوا على الداتابيز على طول. هي بتستحمل 2,000، فربع الجمهور بيشوف Error.",
    },
    hint: {
      en: "Accept the order, put it on a queue and let workers write it. Then clear the backlog without overloading the database.",
      ar: "استلم الأوردر، حطه في Queue وخلّي Workers يكتبوه. وبعدين خلّص الـ Backlog من غير ما تضغط الداتابيز.",
    },
    traffic: 2600,
    palette: ["server", "queue", "worker", "database"],
    start: design(
      "Concert ticket rush",
      2600,
      [
        node("users", "users", [0, 0], "fans", {}, true),
        node("api", "server", [4, 0], "orders API", { instances: 2 }, true),
        node("db", "database", [10, 0], "orders DB", { instances: 1 }, true),
      ],
      [edge("users", "api"), edge("api", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 150 }],
      [{ type: "backlog", max: 0 }],
      [{ type: "cost", max: 1100 }],
    ],
    xp: [100, 150, 250],
  },
  {
    id: "front-door",
    level: "intermediate",
    title: { en: "One front door", ar: "باب واحد" },
    story: {
      en: "An API gateway sends half the traffic to orders and half to search. Each service has one server running flat out, and responses take over a second.",
      ar: "الـ API gateway بيبعت نص الترافيك للـ Orders ونصه للـ Search. كل Service عنده سيرفر واحد شغال على آخره، والرد بياخد أكتر من ثانية.",
    },
    hint: {
      en: "Give each service headroom and a spare, double the gateway and databases, and cache search results.",
      ar: "ادّي كل Service مساحة وواحد احتياطي، ضاعف الـ Gateway والداتابيز، واعمل Cache لنتايج البحث.",
    },
    traffic: 3000,
    palette: ["gateway", "server", "cache", "database"],
    start: design(
      "One front door",
      3000,
      [
        node("users", "users", [0, 0], "users", {}, true),
        node("gw", "gateway", [3, 0], "API gateway", { instances: 1 }, true),
        node("orders", "server", [7, -3], "orders", { instances: 1 }, true),
        node("search", "server", [7, 3], "search", { instances: 1 }, true),
        node("odb", "database", [11, -3], "orders DB", { instances: 1 }, true),
        node("sdb", "database", [11, 3], "search index", { instances: 1 }, true),
      ],
      [edge("users", "gw"), edge("gw", "orders"), edge("gw", "search"), edge("orders", "odb"), edge("search", "sdb")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 200 }],
      [{ type: "chaos", max: 0.05 }],
      [{ type: "p95", max: 120 }, { type: "cost", max: 1300 }],
    ],
    xp: [100, 150, 250],
  },

  /* ---------------------------------------------------------------- senior */
  {
    id: "super-bowl-ad",
    level: "senior",
    title: { en: "The Super Bowl ad", ar: "إعلان الـ Super Bowl" },
    story: {
      en: "Your ad airs in ten minutes. Expect 12,000 requests a second, and the board wants zero visible errors even if a machine dies mid-ad.",
      ar: "الإعلان هيتذاع كمان عشر دقايق. استنى 12,000 request في الثانية، والإدارة عايزة صفر Errors حتى لو ماكينة وقعت في نص الإعلان.",
    },
    hint: {
      en: "Size the app tier so it still copes with one server down (N+1), and double every other component.",
      ar: "خلّي الـ App tier يستحمل حتى لو سيرفر واقع (N+1)، وضاعف كل Component تاني.",
    },
    traffic: 12000,
    palette: ["loadbalancer", "server", "cache", "database"],
    start: design(
      "The Super Bowl ad",
      12000,
      [
        node("users", "users", [0, 0], "viewers", {}, true),
        node("lb", "loadbalancer", [3, 0], "load balancer", { instances: 1 }, true),
        node("app", "server", [6, 0], "web servers", { instances: 6 }, true),
        node("cache", "cache", [10, -3], "cache", { instances: 1, hitRatio: 0.9 }, true),
        node("db", "database", [10, 3], "database", { instances: 1 }, true),
      ],
      [edge("users", "lb"), edge("lb", "app"), edge("app", "cache"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 160 }],
      [{ type: "chaos", max: 0.01 }],
      [{ type: "cost", max: 1300 }],
    ],
    xp: [120, 180, 300],
  },
  {
    id: "video-uploads",
    level: "senior",
    title: { en: "Video uploads", ar: "رفع الفيديوهات" },
    story: {
      en: "1,500 videos a second are uploaded and transcoded while the user waits. Two transcoding workers can't keep up and most uploads fail.",
      ar: "1,500 فيديو في الثانية بيترفعوا ويتعملهم Transcode والمستخدم مستني. اتنين Workers مش لاحقين ومعظم الرفع بيفشل.",
    },
    hint: {
      en: "Never make users wait for slow work: queue it. Then size the workers to drain the queue and survive a failure.",
      ar: "متخليش المستخدم يستنى شغل بطيء: حطه في Queue. وبعدين ظبط عدد الـ Workers يخلّصوا الـ Queue ويستحملوا لو واحد وقع.",
    },
    traffic: 1500,
    palette: ["server", "queue", "worker", "database"],
    start: design(
      "Video uploads",
      1500,
      [
        node("users", "users", [0, 0], "creators", {}, true),
        node("api", "server", [3.5, 0], "upload API", { instances: 1 }, true),
        node("tx", "worker", [8, 0], "transcoders", { instances: 2 }, true),
        node("db", "database", [12, 0], "video DB", { instances: 1 }, true),
      ],
      [edge("users", "api"), edge("api", "tx"), edge("tx", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 200 }],
      [{ type: "backlog", max: 0 }, { type: "chaos", max: 0.05 }],
      [{ type: "cost", max: 900 }],
    ],
    xp: [120, 180, 300],
  },

  /* ------------------------------------------------------------- team lead */
  {
    id: "budget-review",
    level: "lead",
    title: { en: "The budget review", ar: "مراجعة الميزانية" },
    story: {
      en: "Finance says infrastructure costs $2,600 a month for 6,000 requests a second. Cut it hard without losing reliability or speed.",
      ar: "الماليات بتقول إن البنية بتكلّف 2,600$ في الشهر علشان 6,000 request في الثانية. قلّلها جامد من غير ما تخسر الاعتمادية أو السرعة.",
    },
    hint: {
      en: "Twenty servers and six databases are far more than needed. A cache lets you shrink the database tier the most.",
      ar: "عشرين سيرفر وست داتابيز أكتر بكتير من اللازم. الـ Cache هيخليك تصغّر الداتابيز أكتر حاجة.",
    },
    traffic: 6000,
    palette: ["loadbalancer", "server", "cache", "database"],
    start: design(
      "The budget review",
      6000,
      [
        node("users", "users", [0, 0], "users", {}, true),
        node("lb", "loadbalancer", [3, 0], "load balancer", { instances: 4 }, true),
        node("app", "server", [6, 0], "app servers", { instances: 20 }, true),
        node("db", "database", [10, 0], "database", { instances: 6 }, true),
      ],
      [edge("users", "lb"), edge("lb", "app"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "cost", max: 1600 }],
      [{ type: "chaos", max: 0.05 }],
      [{ type: "p95", max: 120 }, { type: "cost", max: 1000 }],
    ],
    xp: [150, 220, 360],
  },
  {
    id: "notification-fanout",
    level: "lead",
    title: { en: "Notification fan-out", ar: "توزيع الإشعارات" },
    story: {
      en: "Breaking news: 2,400 push notifications a second, sent synchronously by the API. The single API server drops a third of them.",
      ar: "خبر عاجل: 2,400 Push notification في الثانية، الـ API بيبعتهم بشكل متزامن. السيرفر الوحيد بيوقّع تلتهم.",
    },
    hint: {
      en: "Queue the sends, give the API a spare, and buy exactly enough push workers — the budget is tight.",
      ar: "حط الإرسال في Queue، ادّي الـ API واحد احتياطي، واشتري عدد Push workers مظبوط بالظبط — الميزانية ضيقة.",
    },
    traffic: 2400,
    palette: ["server", "queue", "worker"],
    start: design(
      "Notification fan-out",
      2400,
      [
        node("users", "users", [0, 0], "news desk", {}, true),
        node("api", "server", [4, 0], "notify API", { instances: 1 }, true),
        node("push", "worker", [9, 0], "push workers", { instances: 4 }, true),
      ],
      [edge("users", "api"), edge("api", "push")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 150 }],
      [{ type: "backlog", max: 0 }, { type: "chaos", max: 0.05 }],
      [{ type: "cost", max: 750 }],
    ],
    xp: [150, 220, 360],
  },
  {
    id: "microservices-split",
    level: "lead",
    title: { en: "Microservices day one", ar: "أول يوم Microservices" },
    story: {
      en: "The monolith was split into accounts, catalog and checkout behind a gateway — but each got one server and they all share one database. 9,000 requests a second.",
      ar: "الـ Monolith اتقسم لـ Accounts و Catalog و Checkout ورا Gateway — بس كل واحد خد سيرفر واحد وكلهم شايلين على داتابيز واحدة. 9,000 request في الثانية.",
    },
    hint: {
      en: "Each service gets a third of the traffic. Size each one with a spare, cache the catalog, then scale the shared database.",
      ar: "كل Service بياخد تلت الترافيك. كبّر كل واحد مع احتياطي، اعمل Cache للـ Catalog، وبعدين كبّر الداتابيز المشتركة.",
    },
    traffic: 9000,
    palette: ["gateway", "server", "cache", "database"],
    start: design(
      "Microservices day one",
      9000,
      [
        node("users", "users", [0, 0], "users", {}, true),
        node("gw", "gateway", [3, 0], "API gateway", { instances: 1 }, true),
        node("accounts", "server", [7, -4], "accounts", { instances: 1 }, true),
        node("catalog", "server", [7, 0], "catalog", { instances: 1 }, true),
        node("checkout", "server", [7, 4], "checkout", { instances: 1 }, true),
        node("db", "database", [12, 0], "shared DB", { instances: 1 }, true),
      ],
      [
        edge("users", "gw"), edge("gw", "accounts"), edge("gw", "catalog"), edge("gw", "checkout"),
        edge("accounts", "db"), edge("catalog", "db"), edge("checkout", "db"),
      ],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 180 }],
      [{ type: "chaos", max: 0.05 }],
      [{ type: "cost", max: 2000 }],
    ],
    xp: [150, 220, 360],
  },
  {
    id: "world-cup",
    level: "lead",
    title: { en: "World Cup final", ar: "نهائي كاس العالم" },
    story: {
      en: "20,000 fans a second from every continent, 180 ms from your data center. You're spending $1,550 a month and the app still feels slow.",
      ar: "20,000 مشجع في الثانية من كل قارة، على بُعد 180 ms من الداتا سنتر. بتصرف 1,550$ في الشهر والأبلكيشن لسه تقيل.",
    },
    hint: {
      en: "Serve fans from the edge. Once a CDN absorbs most requests, the origin can be much smaller — but keep a spare of everything.",
      ar: "خدّم المشجعين من الـ Edge. أول ما الـ CDN يشيل معظم الطلبات، الـ Origin يقدر يبقى أصغر بكتير — بس خلي احتياطي من كل حاجة.",
    },
    traffic: 20000,
    palette: ["cdn", "loadbalancer", "server", "cache", "database"],
    start: design(
      "World Cup final",
      20000,
      [
        node("users", "users", [0, 0], "fans", { rtt: 180 }, true),
        node("lb", "loadbalancer", [4, 0], "load balancer", { instances: 2 }, true),
        node("app", "server", [7, 0], "app servers", { instances: 14 }, true),
        node("cache", "cache", [11, -3], "cache", { instances: 2, hitRatio: 0.9 }, true),
        node("db", "database", [11, 3], "database", { instances: 2 }, true),
      ],
      [edge("users", "lb"), edge("lb", "app"), edge("app", "cache"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 200 }],
      [{ type: "p95", max: 100 }, { type: "chaos", max: 0.05 }],
      [{ type: "cost", max: 900 }],
    ],
    xp: [150, 220, 360],
  },

  /* ------------------------------------------------------------- architect */
  {
    id: "url-shortener",
    level: "architect",
    title: { en: "URL shortener at 50k", ar: "URL shortener بـ 50 ألف" },
    story: {
      en: "Design the read path of a URL shortener serving 50,000 redirects a second worldwide. Right now four servers query one database directly.",
      ar: "صمّم مسار القراية لـ URL shortener بيخدّم 50,000 Redirect في الثانية حول العالم. دلوقتي أربع سيرفرات بيسألوا داتابيز واحدة على طول.",
    },
    hint: {
      en: "Redirects are extremely cacheable: edge first, then a cache in front of the database. Survive any single failure for under $1,100.",
      ar: "الـ Redirects سهل جدًا تتعملها Cache: الـ Edge الأول، وبعدين Cache قدام الداتابيز. استحمل أي عطل واحد بأقل من 1,100$.",
    },
    traffic: 50000,
    palette: ["cdn", "loadbalancer", "server", "cache", "database"],
    start: design(
      "URL shortener at 50k",
      50000,
      [
        node("users", "users", [0, 0], "clickers", { rtt: 60 }, true),
        node("app", "server", [5, 0], "redirect service", { instances: 4 }, true),
        node("db", "database", [10, 0], "links DB", { instances: 1 }, true),
      ],
      [edge("users", "app"), edge("app", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 100 }],
      [{ type: "chaos", max: 0.01 }],
      [{ type: "cost", max: 1100 }],
    ],
    xp: [200, 300, 450],
  },
  {
    id: "timeline-at-scale",
    level: "architect",
    title: { en: "Timeline at scale", ar: "الـ Timeline على نطاق كبير" },
    story: {
      en: "30,000 timeline reads a second from users 90 ms away, and today the clients talk straight to the database. Build the whole read path from scratch.",
      ar: "30,000 قراية Timeline في الثانية من مستخدمين على بُعد 90 ms، والنهارده الـ Clients بيكلموا الداتابيز على طول. ابني مسار القراية كله من الأول.",
    },
    hint: {
      en: "Remove the direct wire to the database. Edge, load balancer, app tier with a spare, cache, replicated database.",
      ar: "شيل السلك المباشر للداتابيز. Edge، Load balancer، App tier مع احتياطي، Cache، وداتابيز ليها Replica.",
    },
    traffic: 30000,
    palette: ["cdn", "dns", "loadbalancer", "server", "cache", "database"],
    start: design(
      "Timeline at scale",
      30000,
      [
        node("users", "users", [0, 0], "readers", { rtt: 90 }, true),
        node("db", "database", [12, 0], "timeline DB", { instances: 1 }, true),
      ],
      [edge("users", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 120 }],
      [{ type: "chaos", max: 0.01 }],
      [{ type: "cost", max: 1000 }],
    ],
    xp: [200, 300, 450],
  },
  {
    id: "two-regions",
    level: "architect",
    title: { en: "Two regions, one outage", ar: "منطقتين، وعطل واحد" },
    story: {
      en: "DNS splits 4,000 requests a second between two regions. If a region's load balancer dies, DNS sends everything to the other one. Today neither could survive that.",
      ar: "الـ DNS بيقسم 4,000 request في الثانية على منطقتين. لو الـ Load balancer بتاع منطقة وقع، الـ DNS بيبعت كل حاجة للتانية. النهارده ولا واحدة تستحمل ده.",
    },
    hint: {
      en: "Each region must handle all the traffic on its own. Add app capacity, a cache and a database replica in both.",
      ar: "كل منطقة لازم تستحمل الترافيك كله لوحدها. زوّد الـ App، وحط Cache و Database replica في الاتنين.",
    },
    traffic: 4000,
    palette: ["dns", "loadbalancer", "server", "cache", "database"],
    start: design(
      "Two regions, one outage",
      4000,
      [
        node("users", "users", [0, 0], "users", {}, true),
        node("dns", "dns", [3, 0], "DNS", {}, true),
        node("lbA", "loadbalancer", [6, -4], "LB · region A", { instances: 1 }, true),
        node("appA", "server", [9, -4], "app · region A", { instances: 2 }, true),
        node("dbA", "database", [13, -4], "DB · region A", { instances: 1 }, true),
        node("lbB", "loadbalancer", [6, 4], "LB · region B", { instances: 1 }, true),
        node("appB", "server", [9, 4], "app · region B", { instances: 2 }, true),
        node("dbB", "database", [13, 4], "DB · region B", { instances: 1 }, true),
      ],
      [
        edge("users", "dns"), edge("dns", "lbA"), edge("dns", "lbB"),
        edge("lbA", "appA"), edge("appA", "dbA"), edge("lbB", "appB"), edge("appB", "dbB"),
      ],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 120 }],
      [{ type: "chaos", max: 0.02 }],
      [{ type: "p95", max: 110 }, { type: "cost", max: 1300 }],
    ],
    xp: [200, 300, 450],
  },
  {
    id: "marketplace",
    level: "architect",
    title: { en: "The marketplace", ar: "الـ Marketplace" },
    story: {
      en: "The capstone: 12,000 requests a second through a gateway, half searching and half placing orders. Orders write to the database; search can be cached.",
      ar: "التحدي الأخير: 12,000 request في الثانية عن طريق Gateway، نصهم بيدوّروا ونصهم بيعملوا أوردرات. الأوردرات بتتكتب في الداتابيز؛ والبحث ممكن يتعمله Cache.",
    },
    hint: {
      en: "Search: servers with a spare plus a cache. Orders: an API with a spare that writes to a database big enough to lose one node.",
      ar: "البحث: سيرفرات مع احتياطي و Cache. الأوردرات: API مع احتياطي بيكتب في داتابيز كبيرة كفاية تستحمل وقوع واحدة.",
    },
    traffic: 12000,
    palette: ["gateway", "server", "cache", "queue", "worker", "database"],
    start: design(
      "The marketplace",
      12000,
      [
        node("users", "users", [0, 0], "shoppers", {}, true),
        node("gw", "gateway", [3, 0], "API gateway", { instances: 1 }, true),
        node("search", "server", [7, -4], "search", { instances: 2 }, true),
        node("orders", "server", [7, 4], "orders", { instances: 2 }, true),
        node("db", "database", [12, 0], "marketplace DB", { instances: 1 }, true),
      ],
      [edge("users", "gw"), edge("gw", "search"), edge("gw", "orders"), edge("search", "db"), edge("orders", "db")],
    ),
    tiers: [
      [{ type: "errors", max: 0.01 }, { type: "p95", max: 150 }],
      [{ type: "chaos", max: 0.02 }],
      [{ type: "cost", max: 2000 }],
    ],
    xp: [200, 300, 450],
  },
];
