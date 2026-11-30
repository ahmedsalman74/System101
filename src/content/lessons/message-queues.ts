import type { Lesson } from "../types";

export const messageQueues: Lesson = {
  slug: "message-queues",
  module: "async",
  level: "intermediate",
  minutes: 9,
  title: { en: "Message Queues", ar: "الـ Message Queues" },
  summary: {
    en: "Stop making users wait for slow work. Learn how a queue decouples producers from workers, absorbs spikes and survives crashes.",
    ar: "بطّل تخلّي المستخدم يستنى شغل بطيء. اتعلّم الـ Queue بيفصل الـ Producer عن الـ Workers إزاي، وبيمتص الزحمة، وبيستحمل الـ Crashes.",
  },
  outcomes: [
    { en: "Synchronous vs queued work", ar: "الشغل الـ Synchronous مقابل الشغل في Queue" },
    { en: "Producers, consumers and backlogs", ar: "الـ Producers والـ Consumers والـ Backlog" },
    { en: "At-least-once delivery and idempotency", ar: "الـ At-least-once delivery والـ Idempotency" },
    { en: "Dead-letter queues", ar: "الـ Dead-letter queues" },
  ],
  metrics: [
    { id: "response", label: { en: "API response", ar: "رد الـ API" } },
    { id: "backlog", label: { en: "Backlog", ar: "Backlog" } },
    { id: "workers", label: { en: "Workers", ar: "Workers" } },
  ],
  nodes: [
    { id: "user", kind: "client", at: [0, 0], label: { en: "user", ar: "المستخدم" } },
    { id: "api", kind: "server", at: [3.2, 0], label: { en: "API", ar: "API" } },
    { id: "queue", kind: "queue", at: [6.6, 0], label: { en: "queue", ar: "queue" } },
    { id: "w1", kind: "worker", at: [10.4, -3.9], label: { en: "worker 1", ar: "worker 1" } },
    { id: "w2", kind: "worker", at: [10.4, 0], label: { en: "worker 2", ar: "worker 2" } },
    { id: "w3", kind: "worker", at: [10.4, 3.9], label: { en: "worker 3", ar: "worker 3" } },
  ],
  edges: [
    { id: "u-api", from: "user", to: "api" },
    { id: "api-q", from: "api", to: "queue" },
    { id: "q-w1", from: "queue", to: "w1", route: "elbow" },
    { id: "q-w2", from: "queue", to: "w2" },
    { id: "q-w3", from: "queue", to: "w3", route: "elbow" },
  ],
  steps: [
    {
      id: "waiting",
      tag: "problem",
      label: { en: "Waiting", ar: "مستني" },
      title: { en: "The user waits for slow work", ar: "المستخدم مستني شغل بطيء" },
      body: {
        en: [
          "When someone signs up, your API creates the account, resizes their avatar and sends a welcome email — all **before** replying.",
          "The email provider takes 2 seconds on a good day. The user stares at a spinner, and if the provider is down, signup fails entirely.",
        ],
        ar: [
          "لما حد يعمل Sign up، الـ API بيعمل الحساب، ويصغّر الصورة، ويبعت إيميل ترحيب — كل ده **قبل** ما يرد.",
          "خدمة الإيميل بتاخد ثانيتين في أحسن الأحوال. المستخدم قاعد يبص على Spinner، ولو الخدمة واقعة، الـ Sign up كله بيفشل.",
        ],
      },
      show: ["user", "api"],
      states: { api: "overloaded" },
      flows: [
        { edge: "u-api", kind: "request", at: 0 },
        { edge: "u-api", kind: "response", reverse: true, at: 3 },
      ],
      callouts: [{ node: "api", text: { en: "sending email… 2.1 s", ar: "sending email… 2.1 s" }, tone: "warning" }],
      metrics: { response: "2,400 ms", backlog: "—", workers: "—" },
    },
    {
      id: "enqueue",
      tag: "solution",
      label: { en: "Enqueue", ar: "حطّه في Queue" },
      title: { en: "Put the job on a queue", ar: "حط الـ Job في Queue" },
      body: {
        en: [
          "Instead of sending the email itself, the API writes a small message — `{type: \"welcome-email\", userId: 42}` — to a **queue** and replies right away.",
          "The queue (RabbitMQ, SQS, Kafka, BullMQ on Redis…) stores messages durably until something picks them up.",
        ],
        ar: [
          "بدل ما الـ API يبعت الإيميل بنفسه، بيكتب رسالة صغيرة — `{type: \"welcome-email\", userId: 42}` — في **Queue** ويرد على طول.",
          "الـ Queue (زي RabbitMQ أو SQS أو Kafka أو BullMQ على Redis…) بيحفظ الرسايل بأمان لحد ما حد ياخدها.",
        ],
      },
      show: ["user", "api", "queue"],
      states: { api: "active", queue: "active" },
      flows: [
        { edge: "u-api", kind: "request", at: 0 },
        { edge: "api-q", kind: "event", at: 1 },
        { edge: "u-api", kind: "response", reverse: true, at: 1 },
      ],
      metrics: { response: "40 ms", backlog: "1", workers: "—" },
    },
    {
      id: "consume",
      tag: "concept",
      label: { en: "Workers", ar: "Workers" },
      title: { en: "Workers consume in the background", ar: "الـ Workers بيشتغلوا في الخلفية" },
      body: {
        en: [
          "**Workers** pull messages off the queue, do the slow work and then **acknowledge** the message so the queue deletes it.",
          "The API and the workers no longer know about each other. You can deploy, scale or restart either side independently.",
        ],
        ar: [
          "الـ **Workers** بيسحبوا الرسايل من الـ Queue، يعملوا الشغل البطيء، وبعدين يعملوا **Acknowledge** علشان الـ Queue يمسح الرسالة.",
          "الـ API والـ Workers مبقوش يعرفوا بعض. تقدر تعمل Deploy أو Scale أو Restart لأي طرف لوحده.",
        ],
      },
      states: { api: "active", queue: "active", w1: "active", w2: "active", w3: "active" },
      flows: [
        { edge: "api-q", kind: "event", at: 0, count: 2 },
        { edge: "q-w1", kind: "event", at: 1 },
        { edge: "q-w2", kind: "event", at: 2 },
        { edge: "q-w3", kind: "event", at: 3 },
      ],
      metrics: { response: "40 ms", backlog: "3", workers: "3" },
    },
    {
      id: "spike",
      tag: "insight",
      label: { en: "Traffic spike", ar: "زحمة" },
      title: { en: "A spike becomes a backlog, not an outage", ar: "الزحمة بتبقى Backlog، مش Outage" },
      body: {
        en: [
          "A marketing email goes out and 50,000 people sign up in ten minutes. The API keeps replying in 40 ms; the queue simply grows.",
          "Workers chew through the **backlog** at their own pace. Emails arrive a few minutes late, but nothing falls over.",
        ],
        ar: [
          "اتبعت إيميل تسويق و 50,000 واحد عملوا Sign up في عشر دقايق. الـ API لسه بيرد في 40 ms؛ الـ Queue بس بيكبر.",
          "الـ Workers بيخلّصوا الـ **Backlog** على مهلهم. الإيميلات بتوصل متأخرة كام دقيقة، بس مفيش حاجة بتقع.",
        ],
      },
      states: { api: "active", queue: "overloaded", w1: "active", w2: "active", w3: "active" },
      flows: [
        { edge: "u-api", kind: "request", at: 0, count: 5 },
        { edge: "api-q", kind: "event", at: 1, count: 5 },
        { edge: "q-w1", kind: "event", at: 2 },
        { edge: "q-w2", kind: "event", at: 2 },
        { edge: "q-w3", kind: "event", at: 2 },
      ],
      callouts: [{ node: "queue", text: { en: "backlog 12,400", ar: "backlog 12,400" }, tone: "warning" }],
      metrics: { response: "40 ms", backlog: "12,400", workers: "3" },
    },
    {
      id: "crash",
      tag: "failure",
      label: { en: "Worker crash", ar: "Worker وقع" },
      title: { en: "A worker crashes mid-job", ar: "Worker وقع في نص الشغل" },
      body: {
        en: [
          "Worker 2 sends the email, then crashes **before** acknowledging. The queue never got the ack, so after a timeout it hands the same message to worker 3.",
          "That's **at-least-once delivery**: nothing is lost, but a message can run twice. The user might get two welcome emails.",
        ],
        ar: [
          "Worker 2 بعت الإيميل، وبعدين وقع **قبل** ما يعمل Acknowledge. الـ Queue موصلوش الـ Ack، فبعد Timeout بيدّي نفس الرسالة لـ Worker 3.",
          "ده اسمه **At-least-once delivery**: مفيش حاجة بتضيع، بس الرسالة ممكن تتنفّذ مرتين. والمستخدم ممكن يوصله إيميلين ترحيب.",
        ],
      },
      states: { queue: "active", w1: "active", w2: "failed", w3: "active" },
      flows: [
        { edge: "q-w2", kind: "event", at: 0 },
        { edge: "q-w2", kind: "handshake", reverse: true, at: 1, dropped: true },
        { edge: "q-w3", kind: "event", at: 2 },
      ],
      callouts: [{ node: "w3", text: { en: "redelivered", ar: "redelivered" }, tone: "warning" }],
      metrics: { response: "40 ms", backlog: "8,900", workers: "2" },
    },
    {
      id: "idempotency",
      tag: "tradeoff",
      label: { en: "Idempotency", ar: "Idempotency" },
      title: { en: "Make jobs safe to repeat", ar: "خلّي الشغل آمن لو اتكرر" },
      body: {
        en: [
          "Design every job to be **idempotent**: running it twice has the same effect as once. Record `welcome-email:42` as done and skip it if you see it again.",
          "Messages that keep failing go to a **dead-letter queue** after a few retries, so one poison message can't block the line. You trade instant results for resilience.",
        ],
        ar: [
          "صمّم كل Job إنه يبقى **Idempotent**: تشغيله مرتين زي تشغيله مرة. سجّل `welcome-email:42` إنه خلص، ولو شفته تاني عدّيه.",
          "الرسايل اللي بتفشل على طول بتروح **Dead-letter queue** بعد كام محاولة، علشان رسالة واحدة بايظة متعطّلش الطابور. بتتنازل عن النتيجة الفورية مقابل إن السيستم يستحمل.",
        ],
      },
      keyIdea: {
        en: "Queues turn “do it now or fail” into “do it soon, reliably” — if every job is safe to run twice.",
        ar: "الـ Queues بتحوّل «اعمله دلوقتي أو افشل» لـ «اعمله قريب، وبثبات» — بشرط إن كل Job آمن لو اتنفّذ مرتين.",
      },
      states: { queue: "active", w1: "active", w2: "recovering", w3: "active" },
      flows: [
        { edge: "q-w1", kind: "event", at: 0 },
        { edge: "q-w3", kind: "event", at: 0 },
        { edge: "q-w1", kind: "handshake", reverse: true, at: 1 },
        { edge: "q-w3", kind: "handshake", reverse: true, at: 1 },
      ],
      callouts: [{ node: "w3", text: { en: "already sent → skip", ar: "already sent → skip" }, tone: "primary" }],
      metrics: { response: "40 ms", backlog: "120", workers: "3" },
    },
  ],
};
