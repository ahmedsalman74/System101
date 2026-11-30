import type { Lesson } from "../types";

export const databaseReplication: Lesson = {
  slug: "database-replication",
  module: "data",
  level: "intermediate",
  minutes: 10,
  title: { en: "Database Replication", ar: "الـ Database Replication" },
  summary: {
    en: "Copy your database to scale reads and survive failures. See how writes flow to replicas, why replicas lag, and how failover works.",
    ar: "انسخ الداتابيز علشان تكبّر القراءة وتستحمل الأعطال. شوف الـ Writes بتوصل للـ Replicas إزاي، ليه الـ Replicas بتتأخر، والـ Failover بيشتغل إزاي.",
  },
  outcomes: [
    { en: "Primary and replica roles", ar: "دور الـ Primary والـ Replica" },
    { en: "Scaling reads with read replicas", ar: "تكبير القراءة بالـ Read replicas" },
    { en: "Replication lag and read-your-writes", ar: "الـ Replication lag ومشكلة read-your-writes" },
    { en: "Failover and synchronous vs asynchronous", ar: "الـ Failover والفرق بين Sync و Async" },
  ],
  metrics: [
    { id: "reads", label: { en: "Reads", ar: "Reads" } },
    { id: "writes", label: { en: "Writes", ar: "Writes" } },
    { id: "lag", label: { en: "Replica lag", ar: "Replica lag" } },
  ],
  nodes: [
    { id: "app", kind: "server", at: [0, 0], label: { en: "app", ar: "app" } },
    { id: "primary", kind: "database", at: [4, -3], label: { en: "primary", ar: "primary" } },
    { id: "r1", kind: "database", at: [4, 3.6], label: { en: "replica 1", ar: "replica 1" } },
    { id: "r2", kind: "database", at: [8.6, -0.8], label: { en: "replica 2", ar: "replica 2" } },
  ],
  edges: [
    { id: "app-p", from: "app", to: "primary", route: "elbow" },
    { id: "app-r1", from: "app", to: "r1", route: "elbow" },
    { id: "app-r2", from: "app", to: "r2" },
    { id: "p-r1", from: "primary", to: "r1" },
    { id: "p-r2", from: "primary", to: "r2", route: "elbow" },
  ],
  steps: [
    {
      id: "single-db",
      tag: "problem",
      label: { en: "One database", ar: "داتابيز واحدة" },
      title: { en: "One database does everything", ar: "داتابيز واحدة بتعمل كل حاجة" },
      body: {
        en: [
          "Most apps read far more than they write — often **10 reads for every write**. All of it hits one database.",
          "It's also a single point of failure: if that machine dies, the whole app is down until someone restores a backup.",
        ],
        ar: [
          "معظم الأبلكيشنز بتقرا أكتر بكتير ما بتكتب — غالبًا **10 Reads لكل Write**. وكل ده رايح على داتابيز واحدة.",
          "وكمان هي Single point of failure: لو الجهاز ده وقع، الأبلكيشن كله واقف لحد ما حد يرجّع Backup.",
        ],
      },
      show: ["app", "primary"],
      states: { primary: "overloaded", app: "active" },
      flows: [
        { edge: "app-p", kind: "request", count: 5 },
        { edge: "app-p", kind: "event", at: 1 },
      ],
      metrics: { reads: "10,000/s", writes: "1,000/s", lag: "—" },
    },
    {
      id: "replicas",
      tag: "solution",
      label: { en: "Add replicas", ar: "ضيف Replicas" },
      title: { en: "Add read replicas", ar: "ضيف Read replicas" },
      body: {
        en: [
          "A **replica** is a full copy of the database that continuously applies changes from the **primary**. The primary accepts writes; replicas only serve reads.",
          "Every write on the primary is recorded in a log (the WAL in PostgreSQL) and streamed to each replica, which replays it.",
        ],
        ar: [
          "الـ **Replica** نسخة كاملة من الداتابيز بتطبّق التغييرات اللي جاية من الـ **Primary** باستمرار. الـ Primary بيستقبل الـ Writes، والـ Replicas بترد على الـ Reads بس.",
          "كل Write على الـ Primary بيتسجّل في Log (الـ WAL في PostgreSQL) ويتبعت لكل Replica، وهي بتعيد تنفيذه.",
        ],
      },
      states: { primary: "active", r1: "scaling", r2: "scaling" },
      flows: [
        { edge: "p-r1", kind: "replication", count: 2 },
        { edge: "p-r2", kind: "replication", count: 2 },
      ],
      hideEdges: ["app-r1", "app-r2"],
      metrics: { reads: "10,000/s", writes: "1,000/s", lag: "20 ms" },
    },
    {
      id: "split",
      tag: "concept",
      label: { en: "Split traffic", ar: "قسّم الترافيك" },
      title: { en: "Writes to primary, reads to replicas", ar: "الـ Writes للـ Primary، والـ Reads للـ Replicas" },
      body: {
        en: [
          "The app now sends `INSERT` and `UPDATE` to the primary and spreads `SELECT` queries across the replicas.",
          "Need more read capacity? Add another replica. The primary's load drops to just the writes plus streaming the log.",
        ],
        ar: [
          "الأبلكيشن دلوقتي بيبعت `INSERT` و `UPDATE` للـ Primary، ويوزّع الـ `SELECT` على الـ Replicas.",
          "محتاج قدرة قراءة أكتر؟ ضيف Replica كمان. الضغط على الـ Primary بقى الـ Writes بس، وبعت الـ Log.",
        ],
      },
      states: { app: "active", primary: "active", r1: "active", r2: "active" },
      flows: [
        { edge: "app-p", kind: "event", at: 0 },
        { edge: "app-r1", kind: "request", at: 0, count: 2 },
        { edge: "app-r2", kind: "request", at: 0, count: 2 },
        { edge: "p-r1", kind: "replication", at: 1 },
        { edge: "p-r2", kind: "replication", at: 1 },
      ],
      metrics: { reads: "10,000/s", writes: "1,000/s", lag: "20 ms" },
    },
    {
      id: "lag",
      tag: "insight",
      label: { en: "Replica lag", ar: "Replica lag" },
      title: { en: "Replicas run slightly behind", ar: "الـ Replicas متأخرة شوية" },
      body: {
        en: [
          "Replication is usually **asynchronous**: the primary confirms your write before replicas have it. Under load the gap can grow from milliseconds to seconds.",
          "Classic bug: a user updates their profile, the page reloads, the read goes to a lagging replica — and their change seems to have vanished. Fix it by reading **your own recent writes** from the primary.",
        ],
        ar: [
          "الـ Replication غالبًا **Asynchronous**: الـ Primary بيأكّد الـ Write قبل ما الـ Replicas توصلها. وتحت الضغط الفرق ممكن يكبر من ملّي ثواني لثواني.",
          "Bug مشهور: المستخدم بيعدّل البروفايل، الصفحة بتعمل Reload، والقراءة بتروح لـ Replica متأخرة — فالتعديل كأنه اختفى. الحل إنك تقرا **الـ Writes الأخيرة بتاعتك** من الـ Primary.",
        ],
      },
      states: { app: "active", primary: "active", r1: "overloaded", r2: "active" },
      flows: [
        { edge: "app-p", kind: "event", at: 0 },
        { edge: "app-r1", kind: "request", at: 1 },
        { edge: "p-r1", kind: "replication", at: 2 },
      ],
      callouts: [{ node: "r1", text: { en: "stale read · 2.1 s behind", ar: "stale read · متأخرة 2.1 s" }, tone: "warning" }],
      metrics: { reads: "10,000/s", writes: "1,000/s", lag: "2.1 s" },
    },
    {
      id: "failover",
      tag: "failure",
      label: { en: "Failover", ar: "Failover" },
      title: { en: "The primary dies: failover", ar: "الـ Primary وقع: Failover" },
      body: {
        en: [
          "The primary's disk fails. Writes stop. A failover process picks the most up-to-date replica and **promotes** it to primary, then points the app at it.",
          "With async replication, any writes the old primary confirmed but hadn't shipped yet are **lost**. That's the price of the speed.",
        ],
        ar: [
          "الهارد بتاع الـ Primary باظ. الـ Writes وقفت. عملية الـ Failover بتختار أحدث Replica و**بترقّيها** لـ Primary، وبعدين بتوجّه الأبلكيشن ليها.",
          "مع الـ Async replication، أي Writes الـ Primary القديم أكّدها ولسه مبعتهاش **بتضيع**. ده تمن السرعة.",
        ],
      },
      states: { primary: "failed", r1: "recovering", r2: "active", app: "active" },
      flows: [
        { edge: "app-p", kind: "event", dropped: true },
        { edge: "app-r1", kind: "event", at: 1 },
        { edge: "app-r2", kind: "request", at: 1 },
      ],
      callouts: [{ node: "r1", text: { en: "promoted → primary", ar: "promoted → primary" }, tone: "primary" }],
      metrics: { reads: "10,000/s", writes: "paused 12 s", lag: "—" },
    },
    {
      id: "sync-async",
      tag: "tradeoff",
      label: { en: "Sync vs async", ar: "Sync و Async" },
      title: { en: "Synchronous or asynchronous?", ar: "Synchronous ولا Asynchronous؟" },
      body: {
        en: [
          "**Synchronous** replication waits for a replica to confirm every write: no data loss on failover, but every write is slower and a stuck replica blocks the primary.",
          "**Asynchronous** is fast and keeps the primary independent, at the cost of lag and possible loss. Many teams run one synchronous replica and the rest async.",
        ],
        ar: [
          "الـ **Synchronous** بيستنى Replica تأكّد كل Write: مفيش داتا بتضيع في الـ Failover، بس كل Write أبطأ، و Replica واقفة ممكن توقّف الـ Primary.",
          "الـ **Asynchronous** سريع وبيخلّي الـ Primary مستقل، بس على حساب الـ Lag واحتمال ضياع داتا. فرق كتير بتشغّل Replica واحدة Sync والباقي Async.",
        ],
      },
      keyIdea: {
        en: "Replication buys read scale and availability; you pay in consistency and complexity.",
        ar: "الـ Replication بيديك قراءة أكتر و Availability أعلى؛ وبتدفع التمن من الـ Consistency والتعقيد.",
      },
      states: { app: "active", primary: "active", r1: "active", r2: "active" },
      flows: [
        { edge: "app-p", kind: "event", at: 0 },
        { edge: "p-r1", kind: "replication", at: 1 },
        { edge: "p-r1", kind: "handshake", reverse: true, at: 2 },
        { edge: "p-r2", kind: "replication", at: 1 },
      ],
      callouts: [
        { node: "r1", text: { en: "sync · ack", ar: "sync · ack" }, tone: "primary" },
        { node: "r2", text: { en: "async", ar: "async" }, tone: "concept" },
      ],
      metrics: { reads: "10,000/s", writes: "1,000/s", lag: "0 / 30 ms" },
    },
  ],
};
