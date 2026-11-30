import type { Lesson } from "../types";

export const consistentHashing: Lesson = {
  slug: "consistent-hashing",
  module: "distributed",
  level: "intermediate",
  minutes: 8,
  title: { en: "Consistent Hashing", ar: "الـ Consistent Hashing" },
  summary: {
    en: "Spread keys across many cache servers so that adding or losing one only moves a small slice of the data.",
    ar: "وزّع الـ Keys على كذا Cache server بطريقة إن زيادة أو وقوع سيرفر ميحرّكش غير جزء صغير من الداتا.",
  },
  outcomes: [
    { en: "Why hash(key) % N breaks when N changes", ar: "ليه hash(key) % N بيبوظ لما N يتغيّر" },
    { en: "How a hash ring assigns keys", ar: "الـ Hash ring بيوزّع الـ Keys إزاي" },
    { en: "Virtual nodes for even load", ar: "الـ Virtual nodes علشان الضغط يتوزّع بالتساوي" },
  ],
  metrics: [
    { id: "servers", label: { en: "Cache servers", ar: "سيرفرات Cache" } },
    { id: "moved", label: { en: "Keys moved", ar: "Keys اتنقلت" } },
    { id: "hit", label: { en: "Hit ratio", ar: "Hit ratio" } },
  ],
  nodes: [
    { id: "app", kind: "server", at: [0, 0], label: { en: "app", ar: "app" } },
    { id: "c1", kind: "cache", at: [4.4, -3.9], label: { en: "cache A", ar: "cache A" } },
    { id: "c2", kind: "cache", at: [4.4, 0], label: { en: "cache B", ar: "cache B" } },
    { id: "c3", kind: "cache", at: [4.4, 3.9], label: { en: "cache C", ar: "cache C" } },
    { id: "c4", kind: "cache", at: [8.4, 0], label: { en: "cache D", ar: "cache D" } },
  ],
  edges: [
    { id: "a1", from: "app", to: "c1", route: "elbow" },
    { id: "a2", from: "app", to: "c2" },
    { id: "a3", from: "app", to: "c3", route: "elbow" },
    { id: "a4", from: "app", to: "c4" },
  ],
  steps: [
    {
      id: "sharding",
      tag: "concept",
      label: { en: "Split the keys", ar: "قسّم الـ Keys" },
      title: { en: "One cache isn't enough", ar: "Cache واحد مش كفاية" },
      body: {
        en: [
          "Your data no longer fits in one Redis, so you run three. Each key must live on exactly one of them, and every app server must agree on which.",
          "The obvious rule: `server = hash(key) % 3`. Fast, simple, and every app computes the same answer.",
        ],
        ar: [
          "الداتا مبقتش تكفي في Redis واحد، فشغّلت تلاتة. كل Key لازم يتخزّن على واحد بس منهم، وكل App server لازم يتفق على أنهي واحد.",
          "القاعدة البديهية: `server = hash(key) % 3`. سريعة وبسيطة، وكل App بيحسب نفس الإجابة.",
        ],
      },
      show: ["app", "c1", "c2", "c3"],
      states: { app: "active", c1: "active", c2: "active", c3: "active" },
      flows: [
        { edge: "a1", kind: "request", at: 0 },
        { edge: "a2", kind: "request", at: 1 },
        { edge: "a3", kind: "request", at: 2 },
      ],
      callouts: [{ node: "app", text: { en: "hash(key) % 3", ar: "hash(key) % 3" }, tone: "concept" }],
      metrics: { servers: "3", moved: "—", hit: "95%" },
    },
    {
      id: "add-one",
      tag: "problem",
      label: { en: "Add a server", ar: "ضيف سيرفر" },
      title: { en: "Adding a fourth server moves almost everything", ar: "سيرفر رابع بينقل تقريبًا كل حاجة" },
      body: {
        en: [
          "Traffic grows, you add cache D, and the rule becomes `% 4`. Suddenly most keys map to a different server than before — about **75%** of them.",
          "All those lookups miss at once and fall through to the database. Scaling the cache just caused a cache stampede.",
        ],
        ar: [
          "الترافيك زاد، ضفت cache D، والقاعدة بقت `% 4`. فجأة معظم الـ Keys بقت رايحة لسيرفر غير اللي كانت عليه — حوالي **75%** منهم.",
          "كل الـ Lookups دي بتعمل Miss مرة واحدة وبتنزل على الداتابيز. يعني تكبير الـ Cache نفسه عمل Cache stampede.",
        ],
      },
      states: { c4: "scaling", c1: "overloaded", c2: "overloaded", c3: "overloaded" },
      flows: [
        { edge: "a1", kind: "request", count: 2, dropped: true },
        { edge: "a2", kind: "request", count: 2, dropped: true },
        { edge: "a4", kind: "request", at: 1 },
      ],
      callouts: [{ node: "app", text: { en: "hash(key) % 4", ar: "hash(key) % 4" }, tone: "failure" }],
      metrics: { servers: "4", moved: "≈75%", hit: "25%" },
    },
    {
      id: "ring",
      tag: "solution",
      label: { en: "Hash ring", ar: "Hash ring" },
      title: { en: "Put servers and keys on a ring", ar: "حط السيرفرات والـ Keys على دايرة" },
      body: {
        en: [
          "Imagine the hash space as a circle. Each server is hashed to a point on it, and so is each key. A key belongs to the **first server clockwise** from it.",
          "The rule no longer mentions N. Where a key lives depends only on its neighbours on the ring.",
        ],
        ar: [
          "تخيّل الـ Hash space كأنها دايرة. كل سيرفر بيتعمله Hash لنقطة عليها، وكل Key كمان. الـ Key بيبقى تبع **أول سيرفر في اتجاه عقارب الساعة** بعده.",
          "القاعدة مبقاش فيها N أصلًا. مكان الـ Key بيعتمد بس على اللي جنبه على الدايرة.",
        ],
      },
      show: ["app", "c1", "c2", "c3"],
      states: { app: "active", c1: "active", c2: "active", c3: "active" },
      flows: [
        { edge: "a2", kind: "request", at: 0 },
        { edge: "a2", kind: "response", reverse: true, at: 1 },
      ],
      callouts: [{ node: "c2", text: { en: "next clockwise", ar: "next clockwise" }, tone: "primary" }],
      metrics: { servers: "3", moved: "—", hit: "95%" },
    },
    {
      id: "add-ring",
      tag: "insight",
      label: { en: "Small moves", ar: "نقل صغير" },
      title: { en: "Now adding a server moves one slice", ar: "دلوقتي السيرفر الجديد بينقل جزء صغير بس" },
      body: {
        en: [
          "Cache D lands between two existing servers and takes over only the keys in its arc — roughly **1/4** of them. Every other key stays put.",
          "Removing a server works the same way: only its keys move, to the next server clockwise.",
        ],
        ar: [
          "cache D بيقع بين سيرفرين موجودين وبياخد بس الـ Keys اللي في القوس بتاعه — تقريبًا **الربع**. أي Key تاني بيفضل مكانه.",
          "شيل سيرفر بنفس الطريقة: الـ Keys بتاعته بس هي اللي بتتنقل، للسيرفر اللي بعده في اتجاه عقارب الساعة.",
        ],
      },
      states: { c4: "recovering", c1: "active", c2: "active", c3: "active" },
      flows: [
        { edge: "a1", kind: "request" },
        { edge: "a2", kind: "request" },
        { edge: "a3", kind: "request" },
        { edge: "a4", kind: "request", at: 1 },
      ],
      metrics: { servers: "4", moved: "≈25%", hit: "88%" },
    },
    {
      id: "vnodes",
      tag: "tradeoff",
      label: { en: "Virtual nodes", ar: "Virtual nodes" },
      title: { en: "Virtual nodes even out the load", ar: "الـ Virtual nodes بتوزّع الضغط بالتساوي" },
      body: {
        en: [
          "With only a few points, arcs are uneven and one server gets far more keys. So each server is placed on the ring **many times** (say 100 virtual nodes), which smooths the split.",
          "Used by DynamoDB, Cassandra and most distributed caches. The cost is a slightly bigger lookup table — a great trade.",
        ],
        ar: [
          "لو النقط قليلة، الأقواس بتبقى مش متساوية وسيرفر واحد بياخد Keys أكتر بكتير. علشان كده كل سيرفر بيتحط على الدايرة **مرات كتير** (مثلًا 100 Virtual node)، وده بيعدّل التوزيع.",
          "بيستخدموه في DynamoDB و Cassandra ومعظم الـ Distributed caches. التمن جدول Lookup أكبر شوية — صفقة ممتازة.",
        ],
      },
      keyIdea: {
        en: "Consistent hashing makes membership changes cheap: only about 1/N of the keys move.",
        ar: "الـ Consistent hashing بيخلّي تغيير السيرفرات رخيص: حوالي 1/N بس من الـ Keys هي اللي بتتنقل.",
      },
      states: { c1: "active", c2: "active", c3: "active", c4: "active" },
      flows: [
        { edge: "a1", kind: "request" },
        { edge: "a2", kind: "request" },
        { edge: "a3", kind: "request" },
        { edge: "a4", kind: "request" },
      ],
      callouts: [{ node: "c4", text: { en: "100 vnodes each", ar: "100 vnodes each" }, tone: "concept" }],
      metrics: { servers: "4", moved: "≈25%", hit: "95%" },
    },
  ],
};
