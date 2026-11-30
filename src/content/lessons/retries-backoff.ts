import type { Lesson } from "../types";

export const retriesBackoff: Lesson = {
  slug: "retries-backoff",
  module: "reliability",
  level: "intermediate",
  minutes: 7,
  title: { en: "Retries, Backoff and Jitter", ar: "الـ Retries والـ Backoff والـ Jitter" },
  summary: {
    en: "Retrying hides small glitches — or turns a hiccup into an outage. Learn to retry safely.",
    ar: "إعادة المحاولة بتخبّي الأعطال الصغيرة — أو بتحوّل وقفة بسيطة لـ Outage. اتعلّم تعيد المحاولة بأمان.",
  },
  outcomes: [
    { en: "When retrying helps", ar: "إمتى إعادة المحاولة بتفيد" },
    { en: "Retry storms and amplification", ar: "الـ Retry storms والتضخيم" },
    { en: "Exponential backoff with jitter", ar: "Exponential backoff مع Jitter" },
    { en: "Idempotency keys", ar: "الـ Idempotency keys" },
  ],
  metrics: [
    { id: "rps", label: { en: "Requests to DB", ar: "Requests للداتابيز" } },
    { id: "success", label: { en: "Success", ar: "النجاح" } },
  ],
  nodes: [
    { id: "clients", kind: "users", at: [0, 0], label: { en: "mobile apps", ar: "تطبيقات الموبايل" } },
    { id: "api", kind: "server", at: [5.2, 0], label: { en: "API", ar: "API" } },
    { id: "db", kind: "database", at: [11, 0], label: { en: "database", ar: "database" } },
  ],
  edges: [
    { id: "c-api", from: "clients", to: "api" },
    { id: "api-db", from: "api", to: "db" },
  ],
  steps: [
    {
      id: "blip",
      tag: "concept",
      label: { en: "A blip", ar: "وقفة صغيرة" },
      title: { en: "Most failures are brief", ar: "معظم الأعطال قصيرة" },
      body: {
        en: [
          "A network packet is lost, a server restarts, a lock is busy. Many failures last milliseconds.",
          "Trying the request again a moment later often just works. So clients add a **retry**.",
        ],
        ar: [
          "Packet ضاعت في الشبكة، سيرفر بيعمل Restart، Lock مشغول. أعطال كتير بتاخد ملّي ثواني.",
          "إعادة الـ Request بعد لحظة غالبًا بتنجح وخلاص. فالـ Clients بيضيفوا **Retry**.",
        ],
      },
      states: { api: "active", db: "active" },
      flows: [
        { edge: "c-api", kind: "request", at: 0, dropped: true },
        { edge: "c-api", kind: "request", at: 1 },
        { edge: "api-db", kind: "request", at: 2 },
      ],
      callouts: [{ node: "api", text: { en: "retry #1 → 200 OK", ar: "retry #1 → 200 OK" }, tone: "primary" }],
      metrics: { rps: "1,000/s", success: "99.9%" },
    },
    {
      id: "storm",
      tag: "failure",
      label: { en: "Retry storm", ar: "Retry storm" },
      title: { en: "When everyone retries at once", ar: "لما الكل يعيد في نفس الوقت" },
      body: {
        en: [
          "The database slows down under load. Requests time out, and every client immediately retries — **3 times**. The API retries the database 3 times too.",
          "One user action becomes up to 3 × 3 = **9 database calls**. The overloaded database now gets several times more traffic, exactly when it can least handle it.",
        ],
        ar: [
          "الداتابيز بطّأت تحت الضغط. الطلبات بتعمل Timeout، وكل Client بيعيد على طول — **3 مرات**. والـ API كمان بيعيد على الداتابيز 3 مرات.",
          "ضغطة واحدة من المستخدم بقت لحد 3 × 3 = **9 نداءات للداتابيز**. الداتابيز المضغوطة بقت بتاخد أضعاف الترافيك، في الوقت اللي هي أقل ما تقدر تستحمل.",
        ],
      },
      states: { api: "overloaded", db: "failed" },
      flows: [
        { edge: "c-api", kind: "request", count: 3 },
        { edge: "api-db", kind: "request", count: 3, at: 1, dropped: true },
      ],
      callouts: [{ node: "db", text: { en: "9× amplification", ar: "9× amplification" }, tone: "failure" }],
      metrics: { rps: "9,000/s", success: "12%" },
    },
    {
      id: "backoff",
      tag: "solution",
      label: { en: "Backoff + jitter", ar: "Backoff + jitter" },
      title: { en: "Wait longer each time, randomly", ar: "استنى أكتر كل مرة، وبشكل عشوائي" },
      body: {
        en: [
          "**Exponential backoff**: wait 100 ms, then 200, 400, 800… giving the service time to recover. Cap the number of attempts.",
          "**Jitter**: randomise each wait (e.g. anywhere from 0 to 400 ms). Otherwise thousands of clients retry in lock-step waves and knock the service over again.",
        ],
        ar: [
          "**Exponential backoff**: استنى 100 ms، وبعدين 200، 400، 800… علشان الـ Service تاخد وقت تفوق. وحط حد أقصى للمحاولات.",
          "**Jitter**: خلّي كل انتظار عشوائي (مثلًا أي حاجة من 0 لـ 400 ms). غير كده آلاف الـ Clients بيعيدوا في موجات متزامنة ويوقّعوا الـ Service تاني.",
        ],
      },
      states: { api: "active", db: "recovering" },
      flows: [
        { edge: "c-api", kind: "request", at: 0 },
        { edge: "c-api", kind: "request", at: 2 },
        { edge: "api-db", kind: "request", at: 3 },
      ],
      callouts: [{ node: "clients", text: { en: "wait rand(0, 2ⁿ·100ms)", ar: "wait rand(0, 2ⁿ·100ms)" }, tone: "concept" }],
      metrics: { rps: "1,400/s", success: "97%" },
    },
    {
      id: "idempotency",
      tag: "insight",
      label: { en: "Idempotency", ar: "Idempotency" },
      title: { en: "Only retry what's safe to repeat", ar: "أعد بس اللي آمن يتكرر" },
      body: {
        en: [
          "Retrying `GET /balance` is harmless. Retrying `POST /payments` might charge twice — the first attempt may have succeeded and only the response was lost.",
          "Send an **idempotency key** with the request. The server stores it and returns the original result for any repeat with the same key.",
        ],
        ar: [
          "إعادة `GET /balance` مفيهاش ضرر. إعادة `POST /payments` ممكن تخصم مرتين — المحاولة الأولى يمكن نجحت والرد بس هو اللي ضاع.",
          "ابعت **Idempotency key** مع الـ Request. السيرفر بيحفظه وبيرجّع نفس النتيجة الأولى لأي تكرار بنفس الـ Key.",
        ],
      },
      keyIdea: {
        en: "Retry transient errors with capped, jittered exponential backoff — and only operations that are idempotent.",
        ar: "أعد المحاولة في الأعطال المؤقتة بـ Exponential backoff ليه حد أقصى و Jitter — وبس للعمليات الـ Idempotent.",
      },
      states: { api: "active", db: "active" },
      flows: [
        { edge: "c-api", kind: "request", at: 0 },
        { edge: "c-api", kind: "request", at: 1 },
        { edge: "api-db", kind: "request", at: 2 },
      ],
      callouts: [{ node: "api", text: { en: "Idempotency-Key: 7f3a…", ar: "Idempotency-Key: 7f3a…" }, tone: "primary" }],
      metrics: { rps: "1,050/s", success: "99.9%" },
    },
  ],
};
