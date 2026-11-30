import type { Lesson } from "../types";

export const microservices: Lesson = {
  slug: "microservices",
  module: "architecture",
  level: "intermediate",
  minutes: 9,
  title: { en: "From Monolith to Microservices", ar: "من Monolith لـ Microservices" },
  summary: {
    en: "Split one big application into services that deploy, scale and fail independently — and learn what that costs.",
    ar: "قسّم أبلكيشن كبير لـ Services كل واحدة بتعمل Deploy و Scale وبتقع لوحدها — واعرف ده بيكلّف إيه.",
  },
  outcomes: [
    { en: "Why monoliths get hard to change", ar: "ليه الـ Monolith بيبقى صعب يتغيّر" },
    { en: "API gateways and service ownership", ar: "الـ API gateway وملكية كل Service" },
    { en: "Database per service", ar: "داتابيز لكل Service" },
    { en: "The hidden costs: network calls and data consistency", ar: "التكاليف المستخبية: الـ Network calls وتماسك الداتا" },
  ],
  metrics: [
    { id: "deploys", label: { en: "Deploys / day", ar: "Deploys / يوم" } },
    { id: "blast", label: { en: "Blast radius", ar: "مدى الضرر" } },
  ],
  nodes: [
    { id: "users", kind: "users", at: [0, 0], label: { en: "users", ar: "المستخدمين" } },
    { id: "mono", kind: "server", at: [3.4, 4.2], label: { en: "monolith", ar: "monolith" } },
    { id: "gw", kind: "gateway", at: [3.4, 0], label: { en: "API gateway", ar: "API gateway" } },
    { id: "acc", kind: "server", at: [7.4, -3.9], label: { en: "accounts", ar: "accounts" } },
    { id: "ord", kind: "server", at: [7.4, 0], label: { en: "orders", ar: "orders" } },
    { id: "pay", kind: "server", at: [7.4, 3.9], label: { en: "payments", ar: "payments" } },
    { id: "accdb", kind: "database", at: [11, -3.9], label: { en: "accounts DB", ar: "accounts DB" } },
    { id: "orddb", kind: "database", at: [11, 0], label: { en: "orders DB", ar: "orders DB" } },
  ],
  edges: [
    { id: "u-mono", from: "users", to: "mono", route: "elbow" },
    { id: "u-gw", from: "users", to: "gw" },
    { id: "gw-acc", from: "gw", to: "acc", route: "elbow" },
    { id: "gw-ord", from: "gw", to: "ord" },
    { id: "gw-pay", from: "gw", to: "pay", route: "elbow" },
    { id: "acc-db", from: "acc", to: "accdb" },
    { id: "ord-db", from: "ord", to: "orddb" },
    { id: "ord-pay", from: "ord", to: "pay" },
  ],
  steps: [
    {
      id: "monolith",
      tag: "problem",
      label: { en: "The monolith", ar: "الـ Monolith" },
      title: { en: "Everything in one deployable", ar: "كل حاجة في حتة واحدة" },
      body: {
        en: [
          "Accounts, orders, payments and search all live in one codebase and ship as one app. At first that's great: one repo, one deploy, simple calls.",
          "With 60 engineers it hurts. Every release bundles everyone's changes, a bug in search can crash checkout, and you can't scale just the busy part.",
        ],
        ar: [
          "الـ Accounts والـ Orders والـ Payments والبحث كلهم في Codebase واحد وبيتعملهم Deploy كأبلكيشن واحد. في الأول ده حلو: Repo واحد، Deploy واحد، ونداءات بسيطة.",
          "لما يبقوا 60 مهندس بيوجع. كل Release فيها تعديلات الكل، Bug في البحث ممكن يوقّع الـ Checkout، ومتقدرش تعمل Scale للجزء المزحوم بس.",
        ],
      },
      show: ["users", "mono"],
      states: { mono: "overloaded" },
      flows: [{ edge: "u-mono", kind: "request", count: 4 }],
      callouts: [{ node: "mono", text: { en: "1 deploy / week", ar: "1 deploy / week" }, tone: "warning" }],
      metrics: { deploys: "0.2", blast: "100%" },
    },
    {
      id: "split",
      tag: "solution",
      label: { en: "Split services", ar: "قسّم الـ Services" },
      title: { en: "Split along business boundaries", ar: "قسّم على حدود البيزنس" },
      body: {
        en: [
          "Pull each business capability into its own **service** with its own team, repo and deploy pipeline: accounts, orders, payments.",
          "Split by what the business does, not by technical layer. A service should be able to change without coordinating with the others.",
        ],
        ar: [
          "طلّع كل قدرة بيزنس في **Service** لوحدها، ليها فريقها والـ Repo والـ Deploy pipeline بتوعها: accounts و orders و payments.",
          "قسّم على حسب البيزنس بيعمل إيه، مش على حسب الطبقات التقنية. الـ Service المفروض تتغيّر من غير ما تنسّق مع الباقيين.",
        ],
      },
      show: ["users", "acc", "ord", "pay"],
      states: { acc: "scaling", ord: "scaling", pay: "scaling" },
      metrics: { deploys: "—", blast: "—" },
    },
    {
      id: "gateway",
      tag: "concept",
      label: { en: "Gateway", ar: "Gateway" },
      title: { en: "One front door: the API gateway", ar: "باب واحد: الـ API gateway" },
      body: {
        en: [
          "Clients shouldn't know there are twelve services. An **API gateway** receives every request, handles auth and rate limits once, and routes `/orders` to orders, `/me` to accounts.",
          "Services can now move, split or merge behind it without breaking any app.",
        ],
        ar: [
          "الـ Clients مش المفروض يعرفوا إن فيه 12 Service. الـ **API gateway** بيستقبل كل Request، بيعمل الـ Auth والـ Rate limits مرة واحدة، وبيوجّه `/orders` لـ orders و `/me` لـ accounts.",
          "الـ Services دلوقتي تقدر تتنقل أو تتقسم أو تتدمج وراه من غير ما أي App يبوظ.",
        ],
      },
      show: ["users", "gw", "acc", "ord", "pay"],
      states: { gw: "active", acc: "active", ord: "active", pay: "active" },
      flows: [
        { edge: "u-gw", kind: "request", count: 2 },
        { edge: "gw-acc", kind: "request", at: 1 },
        { edge: "gw-ord", kind: "request", at: 1 },
        { edge: "gw-pay", kind: "request", at: 1 },
      ],
      callouts: [{ node: "gw", text: { en: "/orders → orders", ar: "/orders → orders" }, tone: "concept" }],
      metrics: { deploys: "25", blast: "—" },
    },
    {
      id: "own-data",
      tag: "concept",
      label: { en: "Own your data", ar: "داتا لكل Service" },
      title: { en: "Each service owns its data", ar: "كل Service ليها الداتا بتاعتها" },
      body: {
        en: [
          "If orders reads the accounts tables directly, the two are still glued together. So each service gets **its own database**, and others ask through its API.",
          "Orders needs a payment? It calls the payments service instead of writing to a payments table.",
        ],
        ar: [
          "لو orders بتقرا جداول accounts مباشرة، يبقى الاتنين لسه لازقين في بعض. علشان كده كل Service ليها **داتابيز لوحدها**، والباقيين بيسألوا عن طريق الـ API بتاعها.",
          "orders محتاجة دفع؟ بتنادي payments service بدل ما تكتب في جدول payments.",
        ],
      },
      hideEdges: ["u-mono"],
      show: ["users", "gw", "acc", "ord", "pay", "accdb", "orddb"],
      states: { acc: "active", ord: "active", pay: "active", accdb: "active", orddb: "active" },
      flows: [
        { edge: "acc-db", kind: "request" },
        { edge: "ord-db", kind: "request" },
        { edge: "ord-pay", kind: "request", at: 1 },
      ],
      metrics: { deploys: "25", blast: "—" },
    },
    {
      id: "isolation",
      tag: "insight",
      label: { en: "Failure isolation", ar: "عزل الأعطال" },
      title: { en: "A failure stays in its box", ar: "العطل بيفضل في مكانه" },
      body: {
        en: [
          "The payments service crashes. Browsing, logging in and viewing past orders still work — only checkout is affected.",
          "In the monolith, the same bug would have taken down the whole site.",
        ],
        ar: [
          "payments service وقعت. التصفّح وتسجيل الدخول وعرض الطلبات القديمة لسه شغالين — الـ Checkout بس هو اللي اتأثر.",
          "في الـ Monolith، نفس الـ Bug كان هيوقّع الموقع كله.",
        ],
      },
      show: ["users", "gw", "acc", "ord", "pay", "accdb", "orddb"],
      states: { acc: "active", ord: "active", pay: "failed", accdb: "active", orddb: "active" },
      flows: [
        { edge: "gw-acc", kind: "request" },
        { edge: "gw-ord", kind: "request" },
        { edge: "gw-pay", kind: "request", dropped: true },
      ],
      metrics: { deploys: "25", blast: "15%" },
    },
    {
      id: "costs",
      tag: "tradeoff",
      label: { en: "The costs", ar: "التكاليف" },
      title: { en: "Microservices aren't free", ar: "الـ Microservices مش ببلاش" },
      body: {
        en: [
          "Function calls became **network calls** that are slower and can fail. A checkout that touches three services needs a distributed transaction (a **saga**) instead of one database commit.",
          "You also need service discovery, tracing and on-call for each service. Many teams are better off with a well-structured monolith until the pain is real.",
        ],
        ar: [
          "الـ Function calls بقت **Network calls** أبطأ وممكن تفشل. Checkout بيلمس تلات Services محتاج Distributed transaction (**Saga**) بدل Commit واحد في الداتابيز.",
          "ومحتاج كمان Service discovery و Tracing و On-call لكل Service. فرق كتير أحسن لها Monolith متنظّم كويس لحد ما الوجع يبقى حقيقي.",
        ],
      },
      keyIdea: {
        en: "Split services to let teams move independently — and accept network failures and eventual consistency as the price.",
        ar: "قسّم الـ Services علشان الفرق تتحرك لوحدها — واقبل أعطال الشبكة والـ Eventual consistency كتمن.",
      },
      show: ["users", "gw", "acc", "ord", "pay", "accdb", "orddb"],
      states: { ord: "active", pay: "active" },
      flows: [
        { edge: "ord-pay", kind: "request" },
        { edge: "ord-pay", kind: "response", reverse: true, at: 1 },
      ],
      callouts: [{ node: "pay", text: { en: "saga: reserve → pay → confirm", ar: "saga: reserve → pay → confirm" }, tone: "concept" }],
      metrics: { deploys: "25", blast: "15%" },
    },
  ],
};
