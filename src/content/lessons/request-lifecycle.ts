import type { Lesson } from "../types";

export const requestLifecycle: Lesson = {
  slug: "request-lifecycle",
  module: "foundations",
  level: "beginner",
  minutes: 8,
  title: { en: "Life of a Request", ar: "رحلة الـ Request" },
  summary: {
    en: "Follow one page load from the moment you press Enter until pixels appear — and see where the milliseconds go.",
    ar: "تابع تحميل صفحة واحدة من لحظة ما تدوس Enter لحد ما الصفحة تظهر — وشوف الوقت بيروح فين.",
  },
  outcomes: [
    { en: "What DNS does and why answers are cached", ar: "الـ DNS بيعمل إيه وليه الإجابات بتتعمل لها Cache" },
    { en: "Why opening a connection costs round trips", ar: "ليه فتح Connection بياخد كذا Round Trip" },
    { en: "The path: browser → server → database → back", ar: "المسار: المتصفح ← السيرفر ← الداتابيز ← والرجوع" },
    { en: "Where page-load time actually goes", ar: "وقت تحميل الصفحة بيروح فين فعلًا" },
  ],
  metrics: [
    { id: "dns", label: { en: "DNS", ar: "DNS" } },
    { id: "connect", label: { en: "Connect", ar: "Connect" } },
    { id: "server", label: { en: "Server + DB", ar: "Server + DB" } },
    { id: "download", label: { en: "Download", ar: "Download" } },
    { id: "total", label: { en: "Total", ar: "الإجمالي" } },
  ],
  nodes: [
    { id: "client", kind: "client", at: [0, 0], label: { en: "you", ar: "إنت" } },
    { id: "dns", kind: "dns", at: [2.8, -4.2], label: { en: "DNS resolver", ar: "DNS resolver" } },
    { id: "server", kind: "server", at: [5, 0], label: { en: "web server", ar: "web server" } },
    { id: "db", kind: "database", at: [8.6, 0], label: { en: "database", ar: "database" } },
  ],
  edges: [
    { id: "c-dns", from: "client", to: "dns", route: "elbow" },
    { id: "c-srv", from: "client", to: "server" },
    { id: "srv-db", from: "server", to: "db" },
  ],
  steps: [
    {
      id: "enter",
      tag: "problem",
      label: { en: "Press Enter", ar: "دوس Enter" },
      title: { en: "“The site feels slow”", ar: "«الموقع تقيل»" },
      body: {
        en: [
          "Before you can make anything faster, you need to know **where the time goes**. So let's follow a single page load, hop by hop.",
          "You type `shop.example` and press Enter. About a fifth of a second later the page shows up. A lot happens in between.",
        ],
        ar: [
          "قبل ما تسرّع أي حاجة، لازم تعرف **الوقت بيروح فين**. فخلينا نتابع تحميل صفحة واحدة، خطوة بخطوة.",
          "بتكتب `shop.example` وتدوس Enter. بعد حوالي خُمس ثانية الصفحة بتظهر. بس في النص بيحصل حاجات كتير.",
        ],
      },
      keyIdea: {
        en: "A web request is a conversation between several machines, and every message costs time.",
        ar: "الـ Request عبارة عن حوار بين كذا جهاز، وكل رسالة في الحوار ليها تمن من الوقت.",
      },
      show: ["client"],
      states: { client: "active" },
      callouts: [{ node: "client", text: { en: "https://shop.example", ar: "https://shop.example" } }],
    },
    {
      id: "dns",
      tag: "concept",
      label: { en: "Find address", ar: "دوّر على العنوان" },
      title: { en: "Find the address with DNS", ar: "دوّر على العنوان بالـ DNS" },
      body: {
        en: [
          "Computers don't route by names, they route by IP addresses. Your browser asks a **DNS resolver**: “what's the IP of `shop.example`?”",
          "The resolver answers with something like `203.0.113.7`. That question-and-answer is one full round trip over the network.",
        ],
        ar: [
          "الأجهزة مش بتتواصل بالأسماء، بتتواصل بالـ IP. المتصفح بيسأل **DNS resolver**: «إيه الـ IP بتاع `shop.example`؟»",
          "الـ Resolver بيرد بحاجة زي `203.0.113.7`. السؤال والجواب دول Round Trip كاملة على الشبكة.",
        ],
      },
      show: ["client", "dns"],
      focus: ["client", "dns"],
      states: { dns: "active" },
      flows: [
        { edge: "c-dns", kind: "request", at: 0 },
        { edge: "c-dns", kind: "response", reverse: true, at: 1 },
      ],
      callouts: [{ node: "dns", text: { en: "203.0.113.7", ar: "203.0.113.7" }, tone: "concept" }],
      metrics: { dns: "40 ms" },
    },
    {
      id: "dns-cache",
      tag: "insight",
      label: { en: "Cached answer", ar: "إجابة محفوظة" },
      title: { en: "The answer gets cached", ar: "الإجابة بتتحفظ في Cache" },
      body: {
        en: [
          "DNS answers come with a **TTL** (time to live). Until it expires, your browser and OS reuse the answer and skip the trip entirely.",
          "That's why the second visit to a site often feels snappier: one round trip is already gone.",
        ],
        ar: [
          "إجابات الـ DNS جاية معاها **TTL** (مدة صلاحية). لحد ما تخلص، المتصفح والـ OS بيستخدموا نفس الإجابة من غير ما يسألوا تاني.",
          "علشان كده الزيارة التانية للموقع بتحس إنها أسرع: Round Trip كاملة اتشالت.",
        ],
      },
      show: ["client", "dns"],
      focus: ["client"],
      callouts: [{ node: "client", text: { en: "cached · TTL 300s", ar: "cached · TTL 300s" }, tone: "primary" }],
      metrics: { dns: "0 ms" },
    },
    {
      id: "connect",
      tag: "concept",
      label: { en: "Connect", ar: "Connect" },
      title: { en: "Open a connection", ar: "افتح Connection" },
      body: {
        en: [
          "Now the browser knows where to go. Before sending anything it opens a **TCP connection** with a three-way handshake: SYN, SYN-ACK, ACK.",
          "With HTTPS, a TLS handshake follows to agree on encryption keys. Each exchange is another trip across the network, before a single byte of your page moves.",
        ],
        ar: [
          "المتصفح عرف هيروح فين. قبل ما يبعت أي حاجة بيفتح **TCP connection** بـ Handshake من تلات رسايل: SYN و SYN-ACK و ACK.",
          "ولو HTTPS، بييجي بعدها TLS handshake علشان يتفقوا على مفاتيح التشفير. كل تبادل ده رحلة تانية على الشبكة، قبل ما أي Byte من الصفحة يتحرك.",
        ],
      },
      show: ["client", "dns", "server"],
      focus: ["client", "server"],
      states: { server: "active" },
      flows: [
        { edge: "c-srv", kind: "handshake", at: 0 },
        { edge: "c-srv", kind: "handshake", reverse: true, at: 1 },
        { edge: "c-srv", kind: "handshake", at: 2 },
      ],
      metrics: { dns: "0 ms", connect: "60 ms" },
    },
    {
      id: "request",
      tag: "concept",
      label: { en: "Send request", ar: "ابعت الـ Request" },
      title: { en: "Send the HTTP request", ar: "ابعت الـ HTTP request" },
      body: {
        en: [
          "Over the open connection the browser sends `GET /` with headers: cookies, accepted formats, the language you prefer.",
          "The web server parses it, runs your application code and figures out what it needs to build the page.",
        ],
        ar: [
          "على الـ Connection المفتوحة المتصفح بيبعت `GET /` ومعاه Headers: الكوكيز، الفورمات المقبولة، واللغة اللي بتفضّلها.",
          "الـ Web server بيقرا الـ Request، يشغّل كود الأبلكيشن، ويحدد محتاج إيه علشان يبني الصفحة.",
        ],
      },
      show: ["client", "dns", "server"],
      focus: ["client", "server"],
      states: { server: "active" },
      flows: [{ edge: "c-srv", kind: "request", count: 1 }],
      callouts: [{ node: "server", text: { en: "GET /", ar: "GET /" } }],
      metrics: { dns: "0 ms", connect: "60 ms" },
    },
    {
      id: "database",
      tag: "concept",
      label: { en: "Query data", ar: "اسأل الداتابيز" },
      title: { en: "The server asks the database", ar: "السيرفر بيسأل الداتابيز" },
      body: {
        en: [
          "The page needs products and prices, and those live in the **database**. The server sends a query and waits for rows to come back.",
          "This is often the slowest hop. A missing index can turn a 5 ms query into a 500 ms one.",
        ],
        ar: [
          "الصفحة محتاجة المنتجات والأسعار، ودول موجودين في **الداتابيز**. السيرفر بيبعت Query ويستنى الـ Rows ترجع.",
          "دي غالبًا أبطأ خطوة. Index ناقص ممكن يحوّل Query بتاخد 5 ms لـ Query بتاخد 500 ms.",
        ],
      },
      show: ["client", "dns", "server", "db"],
      focus: ["server", "db"],
      states: { server: "active", db: "active" },
      flows: [
        { edge: "srv-db", kind: "request", at: 0 },
        { edge: "srv-db", kind: "response", reverse: true, at: 1 },
      ],
      callouts: [{ node: "db", text: { en: "SELECT * FROM products", ar: "SELECT * FROM products" }, tone: "concept" }],
      metrics: { dns: "0 ms", connect: "60 ms", server: "90 ms" },
    },
    {
      id: "response",
      tag: "concept",
      label: { en: "Response", ar: "الـ Response" },
      title: { en: "The response travels back", ar: "الـ Response بيرجع" },
      body: {
        en: [
          "The server renders HTML and streams it back over the same connection. Your browser starts painting as soon as the first bytes arrive.",
          "Then it discovers CSS, JavaScript and images — and fetches those too, reusing the connection it already paid for.",
        ],
        ar: [
          "السيرفر بيجهّز الـ HTML ويبعته على نفس الـ Connection. المتصفح بيبدأ يرسم أول ما أول Bytes توصل.",
          "بعدها بيكتشف ملفات الـ CSS والـ JavaScript والصور — ويجيبهم هما كمان، على نفس الـ Connection اللي دفع تمنها خلاص.",
        ],
      },
      show: ["client", "dns", "server", "db"],
      focus: ["client", "server"],
      states: { client: "active" },
      flows: [{ edge: "c-srv", kind: "response", reverse: true, count: 3 }],
      metrics: { dns: "0 ms", connect: "60 ms", server: "90 ms", download: "35 ms", total: "185 ms" },
    },
    {
      id: "budget",
      tag: "tradeoff",
      label: { en: "Time budget", ar: "ميزانية الوقت" },
      title: { en: "Where did the time go?", ar: "الوقت راح فين؟" },
      body: {
        en: [
          "Add it up: connecting and waiting on the database are most of the 185 ms. Rendering HTML barely registers.",
          "That tells you where to look: **reuse connections**, **cache** answers you've already computed, put servers **closer** to users, and fix slow queries before buying bigger machines.",
        ],
        ar: [
          "اجمعهم: فتح الـ Connection واستنى الداتابيز هما معظم الـ 185 ms. تجهيز الـ HTML تقريبًا مالوش وزن.",
          "وده بيقولك تدوّر فين: **استخدم الـ Connections تاني**، اعمل **Cache** للإجابات اللي حسبتها قبل كده، قرّب السيرفرات من المستخدمين، وصلّح الـ Queries البطيئة قبل ما تشتري أجهزة أكبر.",
        ],
      },
      keyIdea: {
        en: "Latency is dominated by round trips and waiting, not by computation.",
        ar: "الـ Latency أغلبها Round Trips وانتظار، مش حسابات.",
      },
      show: ["client", "dns", "server", "db"],
      states: { db: "overloaded" },
      callouts: [
        { node: "server", text: { en: "connect 60 ms", ar: "connect 60 ms" }, tone: "warning" },
        { node: "db", text: { en: "query 90 ms", ar: "query 90 ms" }, tone: "failure" },
      ],
      metrics: { dns: "0 ms", connect: "60 ms", server: "90 ms", download: "35 ms", total: "185 ms" },
    },
  ],
};
