import type { Lesson } from "../types";

export const loadBalancing: Lesson = {
  slug: "load-balancing",
  module: "scalability",
  level: "beginner",
  minutes: 9,
  title: { en: "Load Balancing", ar: "توزيع الأحمال" },
  summary: {
    en: "One server can't take all the traffic. Learn how a load balancer spreads requests, survives a dead server and makes scaling out possible.",
    ar: "سيرفر واحد مش هيستحمل كل الترافيك. اتعلّم الـ Load Balancer بيوزّع الطلبات إزاي، بيتعامل مع سيرفر واقع إزاي، وبيخلّي الـ Scale out ممكن.",
  },
  outcomes: [
    { en: "Why one big server eventually stops being enough", ar: "ليه سيرفر واحد كبير في الآخر مش هيكفي" },
    { en: "How round robin spreads requests", ar: "الـ Round robin بيوزّع الطلبات إزاي" },
    { en: "How health checks route around failures", ar: "الـ Health checks بتتفادى الأعطال إزاي" },
    { en: "Choosing a balancing algorithm", ar: "إزاي تختار خوارزمية التوزيع" },
  ],
  metrics: [
    { id: "rps", label: { en: "Traffic", ar: "الترافيك" } },
    { id: "perServer", label: { en: "Per server", ar: "لكل سيرفر" } },
    { id: "latency", label: { en: "p95 latency", ar: "p95 latency" } },
    { id: "errors", label: { en: "Errors", ar: "الأخطاء" } },
  ],
  nodes: [
    { id: "users", kind: "users", at: [0, 0], label: { en: "users", ar: "المستخدمين" } },
    { id: "lb", kind: "loadbalancer", at: [3.2, 0], label: { en: "load balancer", ar: "load balancer" } },
    { id: "s1", kind: "server", at: [7.6, -3.9], label: { en: "server 1", ar: "server 1" } },
    { id: "s2", kind: "server", at: [7.6, 0], label: { en: "server 2", ar: "server 2" } },
    { id: "s3", kind: "server", at: [7.6, 3.9], label: { en: "server 3", ar: "server 3" } },
  ],
  edges: [
    { id: "direct", from: "users", to: "s2" },
    { id: "u-lb", from: "users", to: "lb" },
    { id: "lb-s1", from: "lb", to: "s1", route: "elbow" },
    { id: "lb-s2", from: "lb", to: "s2" },
    { id: "lb-s3", from: "lb", to: "s3", route: "elbow" },
  ],
  steps: [
    {
      id: "one-server",
      tag: "problem",
      label: { en: "One server", ar: "سيرفر واحد" },
      title: { en: "One server, too many users", ar: "سيرفر واحد، ومستخدمين كتير" },
      body: {
        en: [
          "Your app runs on a single server that comfortably handles about **1,500 requests per second**. A sale starts and traffic jumps to 4,500.",
          "Requests queue up, response times explode and the server starts returning errors. A bigger machine would help for a while — but there is always a biggest machine.",
        ],
        ar: [
          "الأبلكيشن شغال على سيرفر واحد بيستحمل براحته حوالي **1,500 request في الثانية**. بدأ عرض والترافيك نط لـ 4,500.",
          "الطلبات بتتكوّم، وقت الرد بيضرب، والسيرفر بيبدأ يرجّع Errors. جهاز أكبر هيساعد شوية — بس دايمًا فيه أكبر جهاز ممكن تشتريه.",
        ],
      },
      keyIdea: {
        en: "Scaling up (bigger machine) has a ceiling. Scaling out (more machines) needs something to split the traffic.",
        ar: "الـ Scale up (جهاز أكبر) ليه سقف. الـ Scale out (أجهزة أكتر) محتاج حاجة تقسّم الترافيك.",
      },
      show: ["users", "s2"],
      hideEdges: ["u-lb", "lb-s2"],
      states: { s2: "overloaded" },
      flows: [{ edge: "direct", kind: "request", count: 6 }],
      callouts: [{ node: "s2", text: { en: "CPU 100%", ar: "CPU 100%" }, tone: "failure" }],
      metrics: { rps: "4,500/s", perServer: "4,500/s", latency: "2.4 s", errors: "38%" },
    },
    {
      id: "add-lb",
      tag: "solution",
      label: { en: "Add a balancer", ar: "ضيف Balancer" },
      title: { en: "Put a load balancer in front", ar: "حط Load Balancer قدّام" },
      body: {
        en: [
          "Start two more identical servers, then put a **load balancer** in front of them. Users now talk to one address — the balancer — and never to a server directly.",
          "The balancer forwards each request to one of the servers behind it. To the outside world it still looks like a single machine.",
        ],
        ar: [
          "شغّل سيرفرين كمان زي الأول بالظبط، وحط **Load Balancer** قدّامهم. المستخدمين دلوقتي بيكلّموا عنوان واحد — الـ Balancer — ومش بيكلّموا أي سيرفر مباشرة.",
          "الـ Balancer بيحوّل كل Request لسيرفر من اللي وراه. وبالنسبة للعالم برّه، لسه شكله جهاز واحد.",
        ],
      },
      hideEdges: ["direct"],
      states: { lb: "active", s1: "scaling", s3: "scaling" },
      focus: ["lb", "s1", "s3"],
      metrics: { rps: "4,500/s" },
    },
    {
      id: "round-robin",
      tag: "concept",
      label: { en: "Round robin", ar: "Round robin" },
      title: { en: "Round robin: take turns", ar: "Round robin: كل واحد بدوره" },
      body: {
        en: [
          "The simplest strategy is **round robin**: request 1 goes to server 1, request 2 to server 2, request 3 to server 3, then back to the start.",
          "With identical servers and similar requests, each one gets a third of the traffic — 1,500 per second, right at its comfortable limit.",
        ],
        ar: [
          "أبسط طريقة هي **Round robin**: الـ Request الأول لسيرفر 1، التاني لسيرفر 2، التالت لسيرفر 3، وبعدين نرجع من الأول.",
          "لو السيرفرات زي بعض والطلبات شبه بعض، كل سيرفر بياخد تلت الترافيك — 1,500 في الثانية، على قد طاقته بالظبط.",
        ],
      },
      hideEdges: ["direct"],
      states: { lb: "active", s1: "active", s2: "active", s3: "active" },
      flows: [
        { edge: "u-lb", kind: "request", at: 0 },
        { edge: "lb-s1", kind: "request", at: 1 },
        { edge: "u-lb", kind: "request", at: 1 },
        { edge: "lb-s2", kind: "request", at: 2 },
        { edge: "u-lb", kind: "request", at: 2 },
        { edge: "lb-s3", kind: "request", at: 3 },
      ],
      metrics: { rps: "4,500/s", perServer: "1,500/s", latency: "120 ms", errors: "0%" },
    },
    {
      id: "server-dies",
      tag: "failure",
      label: { en: "A server dies", ar: "سيرفر وقع" },
      title: { en: "Server 3 crashes", ar: "سيرفر 3 وقع" },
      body: {
        en: [
          "Server 3 runs out of memory and dies. The balancer doesn't know yet, so it keeps sending every third request into the void.",
          "A third of your users now see errors, even though two healthy servers are sitting right there.",
        ],
        ar: [
          "سيرفر 3 الميموري بتاعته خلصت ووقع. الـ Balancer لسه ميعرفش، فبيفضل يبعت كل تالت Request في الفراغ.",
          "تلت المستخدمين بقوا بيشوفوا Errors، مع إن فيه سيرفرين سليمين قاعدين جنبه.",
        ],
      },
      hideEdges: ["direct"],
      states: { lb: "active", s1: "active", s2: "active", s3: "failed" },
      flows: [
        { edge: "lb-s1", kind: "request", at: 0 },
        { edge: "lb-s2", kind: "request", at: 1 },
        { edge: "lb-s3", kind: "request", at: 2, dropped: true },
      ],
      callouts: [{ node: "s3", text: { en: "connection refused", ar: "connection refused" }, tone: "failure" }],
      metrics: { rps: "4,500/s", perServer: "1,500/s", latency: "130 ms", errors: "33%" },
    },
    {
      id: "health-checks",
      tag: "solution",
      label: { en: "Health checks", ar: "Health checks" },
      title: { en: "Health checks route around it", ar: "الـ Health checks بتتفاداه" },
      body: {
        en: [
          "The balancer pings every server every few seconds: `GET /health`. Server 3 stops answering, so after a couple of misses it's taken **out of rotation**.",
          "Errors drop to zero. But now two servers carry 2,250 requests per second each — more than they're built for — so latency climbs.",
        ],
        ar: [
          "الـ Balancer بيعمل Ping لكل سيرفر كل كام ثانية: `GET /health`. سيرفر 3 بطّل يرد، فبعد كام مرة بيتشال **من الدور**.",
          "الـ Errors بقت صفر. بس دلوقتي سيرفرين شايلين 2,250 request في الثانية كل واحد — أكتر من طاقتهم — فالـ Latency بتعلى.",
        ],
      },
      hideEdges: ["direct"],
      states: { lb: "active", s1: "overloaded", s2: "overloaded", s3: "failed" },
      flows: [
        { edge: "lb-s1", kind: "handshake", at: 0 },
        { edge: "lb-s2", kind: "handshake", at: 0 },
        { edge: "lb-s3", kind: "handshake", at: 0, dropped: true },
        { edge: "lb-s1", kind: "request", at: 1, count: 2 },
        { edge: "lb-s2", kind: "request", at: 1, count: 2 },
      ],
      callouts: [{ node: "lb", text: { en: "GET /health", ar: "GET /health" }, tone: "concept" }],
      metrics: { rps: "4,500/s", perServer: "2,250/s", latency: "640 ms", errors: "0%" },
    },
    {
      id: "auto-scaling",
      tag: "solution",
      label: { en: "Replace it", ar: "بدّله" },
      title: { en: "Auto-scaling replaces the server", ar: "الـ Auto-scaling بيبدّل السيرفر" },
      body: {
        en: [
          "An **auto-scaling group** notices one instance is missing and boots a fresh one from the same image. Once it passes health checks, the balancer adds it back.",
          "Because servers are interchangeable, losing one is a routine event, not an outage.",
        ],
        ar: [
          "الـ **Auto-scaling group** بيلاحظ إن فيه Instance ناقصة، فبيشغّل واحدة جديدة من نفس الـ Image. أول ما تعدّي الـ Health checks، الـ Balancer بيرجّعها للدور.",
          "ولأن السيرفرات زي بعض وممكن تتبدّل، وقوع واحد بقى حدث عادي، مش Outage.",
        ],
      },
      keyIdea: {
        en: "Design servers to be disposable: stateless, identical, and replaceable without anyone noticing.",
        ar: "صمّم السيرفرات إنها تتبدّل بسهولة: Stateless، زي بعض، وتتغيّر من غير ما حد يحس.",
      },
      hideEdges: ["direct"],
      states: { lb: "active", s1: "active", s2: "active", s3: "recovering" },
      flows: [
        { edge: "lb-s1", kind: "request", at: 0 },
        { edge: "lb-s2", kind: "request", at: 1 },
        { edge: "lb-s3", kind: "request", at: 2 },
      ],
      metrics: { rps: "4,500/s", perServer: "1,500/s", latency: "120 ms", errors: "0%" },
    },
    {
      id: "algorithms",
      tag: "tradeoff",
      label: { en: "Algorithms", ar: "الخوارزميات" },
      title: { en: "Which algorithm?", ar: "أنهي خوارزمية؟" },
      body: {
        en: [
          "**Round robin** is simple but blind: a slow request counts the same as a fast one. **Least connections** sends work to the least busy server, which handles uneven requests better.",
          "**IP hash** or sticky sessions keep a user on the same server — handy for local caches, but they make servers less interchangeable. Prefer keeping session state in a shared store instead.",
        ],
        ar: [
          "الـ **Round robin** بسيط بس أعمى: Request بطيء بيتحسب زي السريع. **Least connections** بيبعت الشغل لأقل سيرفر مشغول، وده أحسن لو الطلبات مش زي بعض.",
          "الـ **IP hash** أو الـ Sticky sessions بيخلّوا المستخدم على نفس السيرفر — مفيد لو فيه Cache محلي، بس بيخلّي السيرفرات أصعب في التبديل. الأفضل تحط الـ Session state في Store مشترك.",
        ],
      },
      hideEdges: ["direct"],
      states: { lb: "active", s1: "active", s2: "active", s3: "active" },
      flows: [
        { edge: "lb-s1", kind: "request", at: 0, count: 2 },
        { edge: "lb-s2", kind: "request", at: 0 },
        { edge: "lb-s3", kind: "request", at: 0, count: 3 },
      ],
      callouts: [{ node: "lb", text: { en: "least connections", ar: "least connections" }, tone: "primary" }],
      metrics: { rps: "4,500/s", perServer: "≈1,500/s", latency: "110 ms", errors: "0%" },
    },
  ],
};
