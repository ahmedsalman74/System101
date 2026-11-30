import type { Lesson } from "../types";

export const cdn: Lesson = {
  slug: "cdn",
  module: "foundations",
  level: "beginner",
  minutes: 7,
  title: { en: "CDNs and the Edge", ar: "الـ CDN والـ Edge" },
  summary: {
    en: "Light is fast, but not fast enough for users on the other side of the planet. See how edge servers bring your content closer.",
    ar: "الضوء سريع، بس مش كفاية لمستخدم في الناحية التانية من الكوكب. شوف الـ Edge servers بتقرّب المحتوى بتاعك إزاي.",
  },
  outcomes: [
    { en: "Why distance is latency", ar: "ليه المسافة = Latency" },
    { en: "Edge hits and misses", ar: "الـ Hit والـ Miss على الـ Edge" },
    { en: "Cache-Control headers", ar: "الـ Cache-Control headers" },
    { en: "Serving stale when the origin is down", ar: "إزاي تعرض نسخة قديمة لما الـ Origin يقع" },
  ],
  metrics: [
    { id: "rtt", label: { en: "Round trip", ar: "Round trip" } },
    { id: "load", label: { en: "Origin load", ar: "ضغط الـ Origin" } },
    { id: "hit", label: { en: "Edge hit ratio", ar: "Edge hit ratio" } },
  ],
  nodes: [
    { id: "user", kind: "client", at: [0, 0], label: { en: "user in Cairo", ar: "مستخدم في القاهرة" } },
    { id: "edge", kind: "cdn", at: [3.6, 0], label: { en: "edge · Cairo", ar: "edge · القاهرة" } },
    { id: "origin", kind: "server", at: [9.4, 0], label: { en: "origin · Oregon", ar: "origin · أوريجون" } },
  ],
  edges: [
    { id: "u-o", from: "user", to: "origin" },
    { id: "u-e", from: "user", to: "edge" },
    { id: "e-o", from: "edge", to: "origin" },
  ],
  steps: [
    {
      id: "far",
      tag: "problem",
      label: { en: "Far away", ar: "بعيد" },
      title: { en: "Your server is 11,000 km away", ar: "السيرفر بتاعك على بُعد 11,000 كم" },
      body: {
        en: [
          "Your only server sits in Oregon. A user in Cairo loads your page, and every request crosses an ocean and back: about **180 ms per round trip**, no matter how fast your code is.",
          "A page with 30 assets turns that into seconds.",
        ],
        ar: [
          "السيرفر الوحيد بتاعك في أوريجون. مستخدم في القاهرة بيفتح الصفحة، وكل Request بيعدّي محيط ويرجع: حوالي **180 ms لكل Round trip**، مهما كان الكود بتاعك سريع.",
          "صفحة فيها 30 ملف بتحوّل ده لثواني.",
        ],
      },
      show: ["user", "origin"],
      hideEdges: ["u-e", "e-o"],
      states: { origin: "active" },
      flows: [
        { edge: "u-o", kind: "request", at: 0 },
        { edge: "u-o", kind: "response", reverse: true, at: 1 },
      ],
      callouts: [{ node: "origin", text: { en: "≈180 ms RTT", ar: "≈180 ms RTT" }, tone: "warning" }],
      metrics: { rtt: "180 ms", load: "100%", hit: "—" },
    },
    {
      id: "edge",
      tag: "solution",
      label: { en: "Add an edge", ar: "ضيف Edge" },
      title: { en: "Put servers at the edge", ar: "حط سيرفرات على الـ Edge" },
      body: {
        en: [
          "A **CDN** runs hundreds of edge servers around the world. DNS routes the Cairo user to the nearest one — a few milliseconds away.",
          "The edge acts as a cache in front of your **origin** server.",
        ],
        ar: [
          "الـ **CDN** بيشغّل مئات الـ Edge servers حوالين العالم. الـ DNS بيوجّه مستخدم القاهرة لأقرب واحد — على بُعد كام ملّي ثانية.",
          "الـ Edge بيشتغل كـ Cache قدّام سيرفر الـ **Origin** بتاعك.",
        ],
      },
      hideEdges: ["u-o"],
      focus: ["user", "edge"],
      states: { edge: "scaling" },
      metrics: { rtt: "—", load: "100%", hit: "—" },
    },
    {
      id: "miss",
      tag: "concept",
      label: { en: "Edge miss", ar: "Edge miss" },
      title: { en: "First visitor: a miss", ar: "أول زائر: Miss" },
      body: {
        en: [
          "The first request for `/logo.png` misses at the edge. The edge fetches it from the origin over a long-lived, optimised connection, stores a copy, and returns it.",
          "This visitor pays the long trip — once, for everyone nearby.",
        ],
        ar: [
          "أول Request لـ `/logo.png` بيعمل Miss على الـ Edge. الـ Edge بيجيبه من الـ Origin على Connection مفتوحة ومتظبطة، يحفظ نسخة، ويرجّعه.",
          "الزائر ده بيدفع تمن الرحلة الطويلة — مرة واحدة، لكل اللي حواليه.",
        ],
      },
      hideEdges: ["u-o"],
      states: { edge: "active", origin: "active" },
      flows: [
        { edge: "u-e", kind: "request", at: 0 },
        { edge: "e-o", kind: "request", at: 1 },
        { edge: "e-o", kind: "response", reverse: true, at: 2 },
        { edge: "u-e", kind: "response", reverse: true, at: 3 },
      ],
      callouts: [{ node: "edge", text: { en: "MISS", ar: "MISS" }, tone: "warning" }],
      metrics: { rtt: "195 ms", load: "100%", hit: "0%" },
    },
    {
      id: "hit",
      tag: "concept",
      label: { en: "Edge hit", ar: "Edge hit" },
      title: { en: "Everyone else: served nearby", ar: "الباقي: بيتخدموا من قريب" },
      body: {
        en: [
          "Every following request in the region is a **hit**: the edge answers in about 12 ms and the origin never hears about it.",
          "Static assets — images, CSS, JS, video segments — often reach 95%+ hit ratios. The origin's traffic drops to a trickle.",
        ],
        ar: [
          "كل Request بعد كده في نفس المنطقة بيبقى **Hit**: الـ Edge بيرد في حوالي 12 ms والـ Origin مبيعرفش أصلًا.",
          "الملفات الثابتة — صور، CSS، JS، أجزاء الفيديو — غالبًا بتوصل لـ Hit ratio فوق 95%. والترافيك على الـ Origin بيبقى قليل جدًا.",
        ],
      },
      hideEdges: ["u-o"],
      focus: ["user", "edge"],
      states: { edge: "active", origin: "idle" },
      flows: [
        { edge: "u-e", kind: "request", at: 0, count: 3 },
        { edge: "u-e", kind: "response", reverse: true, at: 1, count: 3 },
      ],
      callouts: [{ node: "edge", text: { en: "HIT · 12 ms", ar: "HIT · 12 ms" }, tone: "primary" }],
      metrics: { rtt: "12 ms", load: "4%", hit: "96%" },
    },
    {
      id: "headers",
      tag: "insight",
      label: { en: "Cache rules", ar: "قواعد الـ Cache" },
      title: { en: "You decide what's cached", ar: "إنت اللي بتقرر إيه يتعمله Cache" },
      body: {
        en: [
          "The origin controls caching with headers. `Cache-Control: public, max-age=31536000, immutable` says “keep this for a year” — safe when filenames contain a content hash like `app.3f9a1c.js`.",
          "Personal pages get `private` or `no-store` so one user's data is never served to another.",
        ],
        ar: [
          "الـ Origin بيتحكم في الـ Caching بالـ Headers. `Cache-Control: public, max-age=31536000, immutable` معناها «احتفظ بيه سنة» — وده آمن لما اسم الملف فيه Hash للمحتوى زي `app.3f9a1c.js`.",
          "الصفحات الشخصية بتاخد `private` أو `no-store` علشان داتا مستخدم متتعرضش لمستخدم تاني أبدًا.",
        ],
      },
      hideEdges: ["u-o"],
      states: { edge: "active", origin: "active" },
      flows: [{ edge: "e-o", kind: "response", reverse: true }],
      callouts: [{ node: "origin", text: { en: "max-age=31536000", ar: "max-age=31536000" }, tone: "concept" }],
      metrics: { rtt: "12 ms", load: "4%", hit: "96%" },
    },
    {
      id: "stale",
      tag: "tradeoff",
      label: { en: "Origin down", ar: "الـ Origin وقع" },
      title: { en: "Origin down? Serve stale", ar: "الـ Origin وقع؟ اعرض القديم" },
      body: {
        en: [
          "With `stale-if-error`, the edge keeps serving its last good copy when the origin fails. Many users won't notice the outage at all.",
          "The trade-off is freshness: after you deploy, edges may hold old copies until they expire or you **purge** them. Dynamic, per-user responses still have to travel to the origin.",
        ],
        ar: [
          "بـ `stale-if-error`، الـ Edge بيفضل يعرض آخر نسخة سليمة عنده لما الـ Origin يقع. مستخدمين كتير مش هيحسّوا بالـ Outage أصلًا.",
          "الـ Trade-off هنا الحداثة: بعد ما تعمل Deploy، الـ Edges ممكن تفضل شايلة نسخ قديمة لحد ما تخلص أو تعملها **Purge**. والردود الديناميكية الخاصة بكل مستخدم لسه لازم تروح للـ Origin.",
        ],
      },
      keyIdea: {
        en: "Move bytes closer to users, and let the edge absorb both traffic and outages.",
        ar: "قرّب الداتا من المستخدمين، وسيب الـ Edge يشيل عنك الترافيك والأعطال.",
      },
      hideEdges: ["u-o"],
      states: { edge: "active", origin: "failed" },
      flows: [
        { edge: "e-o", kind: "request", at: 0, dropped: true },
        { edge: "u-e", kind: "response", reverse: true, at: 1, count: 2 },
      ],
      callouts: [{ node: "edge", text: { en: "stale-if-error", ar: "stale-if-error" }, tone: "primary" }],
      metrics: { rtt: "12 ms", load: "0%", hit: "100%" },
    },
  ],
};
