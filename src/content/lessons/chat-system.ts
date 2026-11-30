import type { Lesson } from "../types";

export const chatSystem: Lesson = {
  slug: "chat-system",
  module: "real-world",
  level: "advanced",
  minutes: 11,
  title: { en: "Design a Chat App", ar: "صمّم تطبيق شات" },
  summary: {
    en: "Real-time messages between millions of users: persistent connections, routing between servers, storage and offline delivery.",
    ar: "رسايل لحظية بين ملايين المستخدمين: Connections مفتوحة على طول، توجيه بين السيرفرات، تخزين، وتوصيل للي مش أونلاين.",
  },
  outcomes: [
    { en: "Why polling doesn't scale for chat", ar: "ليه الـ Polling مش بينفع للشات" },
    { en: "WebSocket servers and connection state", ar: "سيرفرات WebSocket وحالة الـ Connections" },
    { en: "Routing messages between servers with pub/sub", ar: "توجيه الرسايل بين السيرفرات بالـ Pub/Sub" },
    { en: "Storing history and delivering to offline users", ar: "تخزين التاريخ والتوصيل للي مش أونلاين" },
  ],
  metrics: [
    { id: "conns", label: { en: "Open connections", ar: "Connections مفتوحة" } },
    { id: "latency", label: { en: "Delivery", ar: "التوصيل" } },
  ],
  nodes: [
    { id: "alice", kind: "client", at: [0, -3.9], label: { en: "Alice", ar: "علياء" } },
    { id: "bob", kind: "client", at: [0, 3.9], label: { en: "Bob", ar: "بلال" } },
    { id: "ws1", kind: "server", at: [4, -3.9], label: { en: "socket server 1", ar: "socket server 1" } },
    { id: "ws2", kind: "server", at: [4, 3.9], label: { en: "socket server 2", ar: "socket server 2" } },
    { id: "bus", kind: "queue", at: [8, 0], label: { en: "pub/sub", ar: "pub/sub" } },
    { id: "db", kind: "database", at: [11.6, 0], label: { en: "messages DB", ar: "messages DB" } },
  ],
  edges: [
    { id: "a-1", from: "alice", to: "ws1" },
    { id: "b-2", from: "bob", to: "ws2" },
    { id: "1-bus", from: "ws1", to: "bus", route: "elbow" },
    { id: "2-bus", from: "ws2", to: "bus", route: "elbow" },
    { id: "bus-db", from: "bus", to: "db" },
  ],
  steps: [
    {
      id: "polling",
      tag: "problem",
      label: { en: "Polling", ar: "Polling" },
      title: { en: "\"Any new messages?\" every second", ar: "«فيه رسايل جديدة؟» كل ثانية" },
      body: {
        en: [
          "The naive way: every app asks the server for new messages once a second. With 10 million online users that's **10 million requests per second**, and almost all of them answer \"no\".",
          "And messages still arrive up to a second late.",
        ],
        ar: [
          "الطريقة الساذجة: كل App يسأل السيرفر على رسايل جديدة كل ثانية. مع 10 مليون مستخدم أونلاين يبقى **10 مليون Request في الثانية**، وتقريبًا كلهم بيردوا «لأ».",
          "وكمان الرسايل لسه بتوصل متأخرة لحد ثانية.",
        ],
      },
      show: ["alice", "ws1"],
      states: { ws1: "overloaded" },
      flows: [
        { edge: "a-1", kind: "request", count: 3 },
        { edge: "a-1", kind: "response", reverse: true, count: 3, at: 1 },
      ],
      callouts: [{ node: "ws1", text: { en: "\"nothing new\" × 10M/s", ar: "\"nothing new\" × 10M/s" }, tone: "failure" }],
      metrics: { conns: "—", latency: "≤ 1 s" },
    },
    {
      id: "websockets",
      tag: "solution",
      label: { en: "WebSockets", ar: "WebSockets" },
      title: { en: "Keep a connection open", ar: "خلّي الـ Connection مفتوحة" },
      body: {
        en: [
          "Each app opens one long-lived **WebSocket** to a socket server. Nothing flows while nobody is talking; when a message arrives the server **pushes** it instantly.",
          "One server can hold hundreds of thousands of idle connections, so a few hundred servers cover millions of users.",
        ],
        ar: [
          "كل App بيفتح **WebSocket** واحد طويل العمر مع Socket server. مفيش حاجة بتتحرك طول ما محدش بيتكلم؛ ولما رسالة توصل السيرفر بيـ **Push** على طول.",
          "سيرفر واحد يقدر يشيل مئات الآلاف من الـ Connections الساكنة، فكام مية سيرفر بيغطّوا ملايين المستخدمين.",
        ],
      },
      show: ["alice", "bob", "ws1", "ws2"],
      states: { ws1: "active", ws2: "active" },
      flows: [
        { edge: "a-1", kind: "handshake" },
        { edge: "b-2", kind: "handshake" },
      ],
      callouts: [{ node: "ws1", text: { en: "300k sockets / server", ar: "300k sockets / server" }, tone: "concept" }],
      metrics: { conns: "10M", latency: "—" },
    },
    {
      id: "routing",
      tag: "problem",
      label: { en: "Different servers", ar: "سيرفرات مختلفة" },
      title: { en: "Alice and Bob are on different servers", ar: "علياء وبلال على سيرفرات مختلفة" },
      body: {
        en: [
          "Alice is connected to server 1, Bob to server 2. Alice sends \"hi\" — server 1 has no connection to Bob and doesn't even know where he is.",
          "We need a way to get a message from whichever server received it to whichever server holds the recipient.",
        ],
        ar: [
          "علياء متوصّلة بسيرفر 1، وبلال بسيرفر 2. علياء بعتت «hi» — سيرفر 1 مالوش Connection مع بلال ومش عارف هو فين أصلًا.",
          "محتاجين طريقة نوصّل بيها الرسالة من السيرفر اللي استلمها للسيرفر اللي شايل المستلم.",
        ],
      },
      show: ["alice", "bob", "ws1", "ws2"],
      states: { ws1: "active", ws2: "idle" },
      flows: [{ edge: "a-1", kind: "request" }],
      callouts: [{ node: "ws1", text: { en: "where is Bob?", ar: "where is Bob?" }, tone: "warning" }],
      metrics: { conns: "10M", latency: "—" },
    },
    {
      id: "pubsub",
      tag: "solution",
      label: { en: "Pub/sub routing", ar: "توجيه بالـ Pub/Sub" },
      title: { en: "Route through a pub/sub bus", ar: "وجّه عن طريق Pub/Sub" },
      body: {
        en: [
          "Each socket server **subscribes** to a channel per connected user (`user:bob`). Server 1 **publishes** Alice's message to `user:bob`; server 2 receives it and pushes it down Bob's socket.",
          "Redis Pub/Sub, NATS or Kafka can play this role. Delivery takes a few milliseconds.",
        ],
        ar: [
          "كل Socket server بيعمل **Subscribe** على Channel لكل مستخدم متوصّل بيه (`user:bob`). سيرفر 1 بيعمل **Publish** لرسالة علياء على `user:bob`؛ وسيرفر 2 بيستلمها ويعمل Push على Socket بلال.",
          "Redis Pub/Sub أو NATS أو Kafka يقدروا يلعبوا الدور ده. التوصيل بياخد كام ملّي ثانية.",
        ],
      },
      hideEdges: ["bus-db"],
      show: ["alice", "bob", "ws1", "ws2", "bus"],
      states: { ws1: "active", ws2: "active", bus: "active" },
      flows: [
        { edge: "a-1", kind: "request", at: 0 },
        { edge: "1-bus", kind: "event", at: 1 },
        { edge: "2-bus", kind: "event", reverse: true, at: 2 },
        { edge: "b-2", kind: "response", reverse: true, at: 3 },
      ],
      callouts: [{ node: "bus", text: { en: "PUBLISH user:bob", ar: "PUBLISH user:bob" }, tone: "concept" }],
      metrics: { conns: "10M", latency: "~40 ms" },
    },
    {
      id: "storage",
      tag: "concept",
      label: { en: "History", ar: "التاريخ" },
      title: { en: "Store every message", ar: "خزّن كل رسالة" },
      body: {
        en: [
          "Messages must survive restarts and sync to all of Bob's devices. Each message is written to a store partitioned by **conversation id** and ordered by a per-conversation sequence number.",
          "Write-heavy and append-only, chat history fits wide-column stores like Cassandra or ScyllaDB well.",
        ],
        ar: [
          "الرسايل لازم تعيش بعد الـ Restarts وتتزامن على كل أجهزة بلال. كل رسالة بتتكتب في Store متقسّم على **Conversation id** ومترتّبة برقم تسلسلي لكل محادثة.",
          "تاريخ الشات كتابته كتير وبيتضاف آخره بس، فبيناسب الـ Wide-column stores زي Cassandra أو ScyllaDB.",
        ],
      },
      states: { ws1: "active", bus: "active", db: "active" },
      flows: [
        { edge: "a-1", kind: "request" },
        { edge: "1-bus", kind: "event", at: 1 },
        { edge: "bus-db", kind: "event", at: 2 },
      ],
      callouts: [{ node: "db", text: { en: "conv:alice-bob #1842", ar: "conv:alice-bob #1842" }, tone: "concept" }],
      metrics: { conns: "10M", latency: "~40 ms" },
    },
    {
      id: "offline",
      tag: "tradeoff",
      label: { en: "Offline", ar: "Offline" },
      title: { en: "When Bob is offline", ar: "لما بلال يبقى Offline" },
      body: {
        en: [
          "Nobody is subscribed to `user:bob`, so the live push goes nowhere — that's fine, because the message is already stored. A push notification goes out instead.",
          "When Bob reconnects, his app asks \"everything after #1840\" and syncs. Trade-offs to discuss: delivery receipts, ordering across devices, group fan-out (a 1,000-member group means 1,000 deliveries), and presence (\"online\" dots) — which is far chattier than messages.",
        ],
        ar: [
          "محدش عامل Subscribe على `user:bob`، فالـ Push اللحظي مش بيروح في حتة — وده عادي، لأن الرسالة متخزّنة خلاص. وبيتبعت بدلها Push notification.",
          "لما بلال يرجع يتوصّل، الـ App بتاعه بيسأل «كل حاجة بعد #1840» ويعمل Sync. Trade-offs تتناقش: علامات الاستلام، الترتيب على كذا جهاز، الـ Fan-out للجروبات (جروب فيه 1,000 عضو يعني 1,000 توصيلة)، والـ Presence (نقطة «أونلاين») — اللي كلامها أكتر بكتير من الرسايل نفسها.",
        ],
      },
      keyIdea: {
        en: "Persistent connections for delivery, pub/sub for routing between servers, and durable storage so nothing depends on being online.",
        ar: "Connections مفتوحة للتوصيل، Pub/Sub للتوجيه بين السيرفرات، وتخزين دائم علشان مفيش حاجة تعتمد إنك تكون أونلاين.",
      },
      states: { ws1: "active", ws2: "idle", bus: "active", db: "active" },
      flows: [
        { edge: "a-1", kind: "request" },
        { edge: "1-bus", kind: "event", at: 1 },
        { edge: "bus-db", kind: "event", at: 2 },
        { edge: "2-bus", kind: "event", reverse: true, at: 2, dropped: true },
      ],
      callouts: [{ node: "ws2", text: { en: "Bob offline → push", ar: "بلال Offline → push" }, tone: "warning" }],
      metrics: { conns: "9.6M", latency: "on reconnect" },
    },
  ],
};
