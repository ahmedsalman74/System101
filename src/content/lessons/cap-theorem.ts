import type { Lesson } from "../types";

export const capTheorem: Lesson = {
  slug: "cap-theorem",
  module: "distributed",
  level: "intermediate",
  minutes: 8,
  title: { en: "The CAP Theorem", ar: "نظرية CAP" },
  summary: {
    en: "When the network splits your database in two, you must choose: stay consistent or stay available. See both choices play out.",
    ar: "لما الشبكة تقسم الداتابيز نصّين، لازم تختار: تفضل Consistent ولا تفضل Available. شوف الاختيارين بيحصل فيهم إيه.",
  },
  outcomes: [
    { en: "What a network partition is", ar: "يعني إيه Network partition" },
    { en: "Choosing consistency (CP) vs availability (AP)", ar: "تختار Consistency (CP) ولا Availability (AP)" },
    { en: "Why latency is the everyday version of CAP", ar: "ليه الـ Latency هي النسخة اليومية من CAP" },
  ],
  metrics: [
    { id: "link", label: { en: "Link", ar: "الوصلة" } },
    { id: "eu", label: { en: "EU balance", ar: "رصيد EU" } },
    { id: "us", label: { en: "US balance", ar: "رصيد US" } },
  ],
  nodes: [
    { id: "ua", kind: "client", at: [0, -3.9], label: { en: "user in Paris", ar: "مستخدم في باريس" } },
    { id: "ub", kind: "client", at: [0, 3.9], label: { en: "user in Ohio", ar: "مستخدم في أوهايو" } },
    { id: "eu", kind: "database", at: [4.6, -3.9], label: { en: "replica EU", ar: "replica EU" } },
    { id: "us", kind: "database", at: [4.6, 3.9], label: { en: "replica US", ar: "replica US" } },
  ],
  edges: [
    { id: "a-eu", from: "ua", to: "eu" },
    { id: "b-us", from: "ub", to: "us" },
    { id: "sync", from: "eu", to: "us" },
  ],
  steps: [
    {
      id: "replicas",
      tag: "concept",
      label: { en: "Two replicas", ar: "نسختين" },
      title: { en: "One account, two data centers", ar: "حساب واحد، داتا سنترين" },
      body: {
        en: [
          "A bank keeps a copy of every account in Europe and in the US so customers get fast answers and survive a data-center outage.",
          "Every write in one region is sent to the other. Both show the same balance: **$100**.",
        ],
        ar: [
          "بنك بيحتفظ بنسخة من كل حساب في أوروبا وفي أمريكا علشان العملاء ياخدوا رد سريع ويستحملوا وقوع داتا سنتر.",
          "أي Write في منطقة بيتبعت للتانية. الاتنين بيعرضوا نفس الرصيد: **$100**.",
        ],
      },
      states: { eu: "active", us: "active" },
      flows: [
        { edge: "a-eu", kind: "request" },
        { edge: "sync", kind: "replication", at: 1 },
      ],
      metrics: { link: "OK", eu: "$100", us: "$100" },
    },
    {
      id: "partition",
      tag: "failure",
      label: { en: "Partition", ar: "Partition" },
      title: { en: "The link between them breaks", ar: "الوصلة بينهم وقعت" },
      body: {
        en: [
          "An undersea cable is cut. Both data centers are up and both still serve their users — but they **can't talk to each other**. That's a network partition.",
          "Partitions aren't optional in distributed systems; they will happen. The question is what you do during one.",
        ],
        ar: [
          "كابل تحت البحر اتقطع. الداتا سنترين شغالين والاتنين لسه بيخدموا المستخدمين — بس **مش قادرين يكلّموا بعض**. ده اسمه Network partition.",
          "الـ Partitions مش اختيارية في الأنظمة الموزّعة؛ هتحصل. السؤال إنت هتعمل إيه وقتها.",
        ],
      },
      states: { eu: "active", us: "active" },
      flows: [{ edge: "sync", kind: "replication", dropped: true }],
      callouts: [{ node: "eu", text: { en: "link down", ar: "link down" }, tone: "failure" }],
      metrics: { link: "DOWN", eu: "$100", us: "$100" },
    },
    {
      id: "cp",
      tag: "concept",
      label: { en: "Choose C", ar: "اختار C" },
      title: { en: "Option 1: stay consistent (CP)", ar: "اختيار 1: خليك Consistent (CP)" },
      body: {
        en: [
          "The US replica can't confirm with Europe, so it **refuses writes** (or even reads) until the link is back. Nobody ever sees a wrong balance.",
          "The price: customers in Ohio get errors. Banks and stock exchanges often choose this.",
        ],
        ar: [
          "الـ US replica مش قادرة تتأكد من أوروبا، فـ **بترفض الـ Writes** (أو حتى الـ Reads) لحد ما الوصلة ترجع. محدش هيشوف رصيد غلط أبدًا.",
          "التمن: العملاء في أوهايو بيشوفوا Errors. البنوك والبورصات غالبًا بيختاروا ده.",
        ],
      },
      states: { eu: "active", us: "failed" },
      flows: [
        { edge: "a-eu", kind: "request" },
        { edge: "b-us", kind: "request", dropped: true },
      ],
      callouts: [{ node: "us", text: { en: "503 — try later", ar: "503 — try later" }, tone: "failure" }],
      metrics: { link: "DOWN", eu: "$100", us: "unavailable" },
    },
    {
      id: "ap",
      tag: "concept",
      label: { en: "Choose A", ar: "اختار A" },
      title: { en: "Option 2: stay available (AP)", ar: "اختيار 2: خليك Available (AP)" },
      body: {
        en: [
          "Both replicas keep accepting writes. Paris withdraws $30, Ohio withdraws $50 — each side thinks the other didn't happen.",
          "Everyone gets an answer, but the replicas now **disagree**. When the link returns they must reconcile, and sometimes a human has to.",
        ],
        ar: [
          "الـ Replicas الاتنين بيفضلوا يقبلوا Writes. باريس سحبت $30، وأوهايو سحبت $50 — كل ناحية فاكرة إن التانية محصلش فيها حاجة.",
          "كل الناس بتاخد رد، بس الـ Replicas دلوقتي **مختلفين**. لما الوصلة ترجع لازم يتصالحوا، وساعات محتاجين بني آدم يتدخل.",
        ],
      },
      states: { eu: "active", us: "active" },
      flows: [
        { edge: "a-eu", kind: "request" },
        { edge: "b-us", kind: "request" },
        { edge: "sync", kind: "replication", dropped: true, at: 1 },
      ],
      callouts: [
        { node: "eu", text: { en: "$70", ar: "$70" }, tone: "warning" },
        { node: "us", text: { en: "$50", ar: "$50" }, tone: "warning" },
      ],
      metrics: { link: "DOWN", eu: "$70", us: "$50" },
    },
    {
      id: "pacelc",
      tag: "tradeoff",
      label: { en: "Everyday CAP", ar: "CAP كل يوم" },
      title: { en: "Even without failures, it's a trade", ar: "حتى من غير أعطال، دي مقايضة" },
      body: {
        en: [
          "Partitions are rare, but distance is constant. Waiting for the other replica on every write keeps data consistent but adds a transatlantic round trip (~80 ms).",
          "So the real question is usually: **consistency or latency?** (the PACELC extension). Shopping carts pick speed; payments pick correctness.",
        ],
        ar: [
          "الـ Partitions نادرة، بس المسافة موجودة على طول. إنك تستنى الـ Replica التانية في كل Write بيخلّي الداتا Consistent بس بيزوّد Round trip عبر المحيط (~80 ms).",
          "فالسؤال الحقيقي غالبًا: **Consistency ولا Latency؟** (امتداد PACELC). سلة المشتريات بتختار السرعة؛ والمدفوعات بتختار الصح.",
        ],
      },
      keyIdea: {
        en: "During a partition you can be consistent or available, not both. The rest of the time you trade consistency for latency.",
        ar: "وقت الـ Partition تقدر تبقى Consistent أو Available، مش الاتنين. وباقي الوقت بتقايض الـ Consistency بالـ Latency.",
      },
      states: { eu: "active", us: "active" },
      flows: [
        { edge: "a-eu", kind: "request" },
        { edge: "sync", kind: "replication", at: 1 },
        { edge: "sync", kind: "handshake", reverse: true, at: 2 },
      ],
      callouts: [{ node: "us", text: { en: "+80 ms per write", ar: "+80 ms per write" }, tone: "concept" }],
      metrics: { link: "OK", eu: "$20", us: "$20" },
    },
  ],
};
