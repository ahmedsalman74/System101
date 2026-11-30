import type { Lesson } from "../types";

export const pubSub: Lesson = {
  slug: "pub-sub",
  module: "architecture",
  level: "intermediate",
  minutes: 8,
  title: { en: "Events and Pub/Sub", ar: "الـ Events والـ Pub/Sub" },
  summary: {
    en: "Let services react to events instead of calling each other. Add new features without touching the code that produced the event.",
    ar: "خلّي الـ Services تتفاعل مع Events بدل ما تنادي بعض. ضيف Features جديدة من غير ما تلمس الكود اللي طلّع الـ Event.",
  },
  outcomes: [
    { en: "Why chains of synchronous calls are fragile", ar: "ليه سلسلة الـ Synchronous calls هشة" },
    { en: "Topics, publishers and subscribers", ar: "الـ Topics والـ Publishers والـ Subscribers" },
    { en: "Fan-out and replaying missed events", ar: "الـ Fan-out وإعادة تشغيل الـ Events الفايتة" },
  ],
  metrics: [
    { id: "latency", label: { en: "Checkout latency", ar: "Latency الـ Checkout" } },
    { id: "consumers", label: { en: "Subscribers", ar: "Subscribers" } },
  ],
  nodes: [
    { id: "orders", kind: "server", at: [0, 0], label: { en: "orders", ar: "orders" } },
    { id: "topic", kind: "queue", at: [4, 0], label: { en: "order-placed topic", ar: "order-placed topic" } },
    { id: "email", kind: "worker", at: [8.4, -3.9], label: { en: "email", ar: "email" } },
    { id: "stock", kind: "worker", at: [8.4, 0], label: { en: "inventory", ar: "inventory" } },
    { id: "stats", kind: "worker", at: [8.4, 3.9], label: { en: "analytics", ar: "analytics" } },
  ],
  edges: [
    { id: "o-t", from: "orders", to: "topic" },
    { id: "t-e", from: "topic", to: "email", route: "elbow" },
    { id: "t-s", from: "topic", to: "stock" },
    { id: "t-a", from: "topic", to: "stats", route: "elbow" },
    { id: "o-e", from: "orders", to: "email" },
    { id: "o-s", from: "orders", to: "stock" },
  ],
  steps: [
    {
      id: "coupled",
      tag: "problem",
      label: { en: "Call everyone", ar: "نادي الكل" },
      title: { en: "Orders calls everyone, in order", ar: "orders بتنادي الكل، واحد ورا التاني" },
      body: {
        en: [
          "When an order is placed, the orders service calls email, then inventory, and waits for each. Checkout is as slow as the slowest of them combined.",
          "Worse, orders now has to know about every team that cares about orders. Adding analytics means changing and redeploying checkout.",
        ],
        ar: [
          "لما طلب يتعمل، orders service بتنادي email، وبعدين inventory، وبتستنى كل واحدة. الـ Checkout بيبقى بطيء قد مجموع أبطأهم.",
          "والأوحش، orders بقت لازم تعرف كل فريق مهتم بالطلبات. علشان تضيف analytics لازم تعدّل وتعمل Deploy للـ Checkout.",
        ],
      },
      show: ["orders", "email", "stock"],
      states: { orders: "overloaded", email: "active", stock: "active" },
      flows: [
        { edge: "o-e", kind: "request", at: 0 },
        { edge: "o-e", kind: "response", reverse: true, at: 1 },
        { edge: "o-s", kind: "request", at: 2 },
        { edge: "o-s", kind: "response", reverse: true, at: 3 },
      ],
      metrics: { latency: "900 ms", consumers: "2" },
    },
    {
      id: "publish",
      tag: "solution",
      label: { en: "Publish", ar: "Publish" },
      title: { en: "Publish an event instead", ar: "انشر Event بدل كده" },
      body: {
        en: [
          "Orders just **publishes** a fact — `order.placed {id: 812, total: 49}` — to a topic and returns. It doesn't know or care who listens.",
          "Checkout latency drops to the time it takes to write one message.",
        ],
        ar: [
          "orders بتعمل **Publish** لحقيقة بس — `order.placed {id: 812, total: 49}` — على Topic وبترجع. مش عارفة ولا فارق معاها مين بيسمع.",
          "الـ Latency بتاعة الـ Checkout بتنزل لوقت كتابة رسالة واحدة.",
        ],
      },
      show: ["orders", "topic"],
      states: { orders: "active", topic: "active" },
      flows: [{ edge: "o-t", kind: "event", count: 2 }],
      callouts: [{ node: "topic", text: { en: "order.placed", ar: "order.placed" }, tone: "concept" }],
      metrics: { latency: "40 ms", consumers: "0" },
    },
    {
      id: "fanout",
      tag: "concept",
      label: { en: "Fan-out", ar: "Fan-out" },
      title: { en: "Every subscriber gets a copy", ar: "كل Subscriber بياخد نسخة" },
      body: {
        en: [
          "Email, inventory and analytics each **subscribe** to the topic. Each one receives every event and processes it at its own pace.",
          "Unlike a work queue (one consumer per message), pub/sub delivers each message to **every** subscriber group.",
        ],
        ar: [
          "email و inventory و analytics كل واحد فيهم عامل **Subscribe** على الـ Topic. كل واحد بيستلم كل Event وبيشتغل عليه بسرعته.",
          "عكس الـ Work queue (Consumer واحد لكل رسالة)، الـ Pub/Sub بيوصّل كل رسالة لـ **كل** مجموعة Subscribers.",
        ],
      },
      hideEdges: ["o-e", "o-s"],
      states: { topic: "active", email: "active", stock: "active", stats: "active" },
      flows: [
        { edge: "o-t", kind: "event" },
        { edge: "t-e", kind: "event", at: 1 },
        { edge: "t-s", kind: "event", at: 1 },
        { edge: "t-a", kind: "event", at: 1 },
      ],
      metrics: { latency: "40 ms", consumers: "3" },
    },
    {
      id: "replay",
      tag: "failure",
      label: { en: "Catch up", ar: "Catch up" },
      title: { en: "A subscriber goes down, then catches up", ar: "Subscriber وقع، وبعدين لحق" },
      body: {
        en: [
          "Analytics is down for an hour. Checkout doesn't notice. The topic (Kafka, Pub/Sub, SNS+SQS…) **retains** the events.",
          "When analytics comes back it reads from where it stopped — its **offset** — and processes the backlog. Nothing is lost.",
        ],
        ar: [
          "analytics وقعت ساعة. الـ Checkout محسّش. الـ Topic (Kafka أو Pub/Sub أو SNS+SQS…) **بيحتفظ** بالـ Events.",
          "لما analytics ترجع بتقرا من المكان اللي وقفت عنده — الـ **Offset** بتاعها — وبتخلّص اللي فات. مفيش حاجة بتضيع.",
        ],
      },
      hideEdges: ["o-e", "o-s"],
      states: { topic: "active", email: "active", stock: "active", stats: "recovering" },
      flows: [
        { edge: "t-e", kind: "event" },
        { edge: "t-s", kind: "event" },
        { edge: "t-a", kind: "event", count: 3, at: 1 },
      ],
      callouts: [{ node: "stats", text: { en: "offset 10,412 → 12,980", ar: "offset 10,412 → 12,980" }, tone: "primary" }],
      metrics: { latency: "40 ms", consumers: "3" },
    },
    {
      id: "tradeoffs",
      tag: "tradeoff",
      label: { en: "Trade-offs", ar: "Trade-offs" },
      title: { en: "Loose coupling, eventual consistency", ar: "ارتباط خفيف، و Eventual consistency" },
      body: {
        en: [
          "New features plug in by subscribing — no changes to orders. But the system is now **eventually consistent**: for a moment the order exists while stock isn't reserved yet.",
          "You also need to think about **ordering** (use a partition key like `orderId`), duplicate delivery (idempotent consumers) and tracing a flow across services.",
        ],
        ar: [
          "الـ Features الجديدة بتدخل بإنها تعمل Subscribe — من غير تعديل في orders. بس السيستم بقى **Eventually consistent**: للحظة الطلب موجود والمخزون لسه متحجزش.",
          "ومحتاج تفكر في **الترتيب** (استخدم Partition key زي `orderId`)، والتوصيل المكرّر (Consumers تبقى Idempotent)، وتتبّع العملية عبر الـ Services.",
        ],
      },
      keyIdea: {
        en: "Publish facts, not commands: producers stay simple and new consumers join without anyone else changing.",
        ar: "انشر حقايق مش أوامر: الـ Producer بيفضل بسيط، والـ Consumers الجديدة بتنضم من غير ما حد تاني يتغيّر.",
      },
      hideEdges: ["o-e", "o-s"],
      states: { orders: "active", topic: "active", email: "active", stock: "active", stats: "active" },
      flows: [
        { edge: "o-t", kind: "event", count: 2 },
        { edge: "t-e", kind: "event", at: 1 },
        { edge: "t-s", kind: "event", at: 1 },
        { edge: "t-a", kind: "event", at: 1 },
      ],
      metrics: { latency: "40 ms", consumers: "3" },
    },
  ],
};
