import type { Lesson } from "../types";

export const authJwt: Lesson = {
  slug: "auth-jwt",
  module: "security",
  level: "intermediate",
  minutes: 8,
  title: { en: "Sessions vs JWT", ar: "الـ Sessions والـ JWT" },
  summary: {
    en: "How servers know who you are on every request — server-side sessions, signed tokens, and the trade-offs between them.",
    ar: "السيرفرات بتعرف إنت مين في كل Request إزاي — Sessions على السيرفر، Tokens متوقّعة، والـ Trade-offs بينهم.",
  },
  outcomes: [
    { en: "Server-side sessions and their lookup cost", ar: "الـ Sessions على السيرفر وتمن الـ Lookup" },
    { en: "What's inside a JWT and how it's verified", ar: "إيه اللي جوه الـ JWT وبيتأكدوا منه إزاي" },
    { en: "Short-lived access tokens and refresh tokens", ar: "Access tokens قصيرة العمر و Refresh tokens" },
    { en: "Why revoking JWTs is hard", ar: "ليه إلغاء الـ JWT صعب" },
  ],
  metrics: [
    { id: "lookups", label: { en: "Session lookups", ar: "Session lookups" } },
    { id: "verify", label: { en: "Auth cost", ar: "تكلفة الـ Auth" } },
  ],
  nodes: [
    { id: "client", kind: "client", at: [0, 0], label: { en: "your browser", ar: "المتصفح بتاعك" } },
    { id: "auth", kind: "gateway", at: [4, -3.9], label: { en: "auth service", ar: "auth service" } },
    { id: "api", kind: "server", at: [4, 3.9], label: { en: "API", ar: "API" } },
    { id: "sess", kind: "database", at: [9.6, 3.9], label: { en: "sessions DB", ar: "sessions DB" } },
  ],
  edges: [
    { id: "c-auth", from: "client", to: "auth", route: "elbow" },
    { id: "c-api", from: "client", to: "api", route: "elbow" },
    { id: "api-sess", from: "api", to: "sess" },
  ],
  steps: [
    {
      id: "sessions",
      tag: "concept",
      label: { en: "Sessions", ar: "Sessions" },
      title: { en: "Classic sessions: a ticket number", ar: "الـ Sessions الكلاسيك: رقم تذكرة" },
      body: {
        en: [
          "You log in, the server creates a session row (`sid → user 42`) and gives your browser a cookie with the random `sid`.",
          "On every request the API looks the `sid` up in the sessions store to find out who you are.",
        ],
        ar: [
          "بتسجّل دخول، السيرفر بيعمل Row للـ Session (`sid → user 42`) وبيدّي المتصفح Cookie فيها الـ `sid` العشوائي.",
          "في كل Request الـ API بيدوّر على الـ `sid` في الـ Sessions store علشان يعرف إنت مين.",
        ],
      },
      show: ["client", "api", "sess"],
      states: { api: "active", sess: "active" },
      flows: [
        { edge: "c-api", kind: "request" },
        { edge: "api-sess", kind: "request", at: 1 },
        { edge: "api-sess", kind: "response", reverse: true, at: 2 },
      ],
      callouts: [{ node: "client", text: { en: "Cookie: sid=9f2c…", ar: "Cookie: sid=9f2c…" }, tone: "concept" }],
      metrics: { lookups: "1 per request", verify: "1 DB call" },
    },
    {
      id: "scale",
      tag: "problem",
      label: { en: "At scale", ar: "على نطاق كبير" },
      title: { en: "Every service asks the same database", ar: "كل Service بتسأل نفس الداتابيز" },
      body: {
        en: [
          "With 30 services and 50,000 requests a second, the sessions store becomes a hot, critical dependency. If it's slow, everything is slow; if it's down, nobody is logged in.",
          "Could a request carry proof of identity that any service can check on its own?",
        ],
        ar: [
          "مع 30 Service و 50,000 Request في الثانية، الـ Sessions store بقى Dependency سخنة وحرجة. لو بطيء، كل حاجة بطيئة؛ لو وقع، محدش مسجّل دخول.",
          "ينفع الـ Request يشيل إثبات هوية أي Service تقدر تتأكد منه لوحدها؟",
        ],
      },
      show: ["client", "api", "sess"],
      states: { api: "active", sess: "overloaded" },
      flows: [
        { edge: "c-api", kind: "request", count: 3 },
        { edge: "api-sess", kind: "request", count: 3, at: 1 },
      ],
      callouts: [{ node: "sess", text: { en: "50,000 lookups/s", ar: "50,000 lookups/s" }, tone: "failure" }],
      metrics: { lookups: "50,000/s", verify: "1 DB call" },
    },
    {
      id: "jwt",
      tag: "solution",
      label: { en: "JWT", ar: "JWT" },
      title: { en: "A signed token: JWT", ar: "Token متوقّع: الـ JWT" },
      body: {
        en: [
          "At login the auth service issues a **JWT**: a small JSON payload (`sub: 42, role: \"student\", exp: 10:15`) plus a **signature** made with the auth service's private key.",
          "The browser sends it with each request: `Authorization: Bearer eyJ…`.",
        ],
        ar: [
          "عند تسجيل الدخول الـ Auth service بيطلّع **JWT**: JSON صغير (`sub: 42, role: \"student\", exp: 10:15`) ومعاه **توقيع** معمول بالمفتاح الخاص بتاع الـ Auth service.",
          "المتصفح بيبعته مع كل Request: `Authorization: Bearer eyJ…`.",
        ],
      },
      show: ["client", "auth", "api"],
      states: { auth: "active" },
      flows: [
        { edge: "c-auth", kind: "request" },
        { edge: "c-auth", kind: "response", reverse: true, at: 1 },
      ],
      callouts: [{ node: "auth", text: { en: "sign(payload, privateKey)", ar: "sign(payload, privateKey)" }, tone: "concept" }],
      metrics: { lookups: "—", verify: "—" },
    },
    {
      id: "verify",
      tag: "insight",
      label: { en: "Verify locally", ar: "تحقق محلي" },
      title: { en: "Any service can verify it alone", ar: "أي Service تقدر تتحقق لوحدها" },
      body: {
        en: [
          "The API checks the signature with the auth service's **public key** and reads the user id straight from the token. No database call at all.",
          "Changing even one character of the payload breaks the signature, so clients can't forge `role: \"admin\"`.",
        ],
        ar: [
          "الـ API بيتأكد من التوقيع بالـ **Public key** بتاع الـ Auth service وبيقرا الـ User id من الـ Token على طول. من غير أي نداء للداتابيز.",
          "تغيير حرف واحد بس في الـ Payload بيبوّظ التوقيع، فالـ Client ميقدرش يزوّر `role: \"admin\"`.",
        ],
      },
      show: ["client", "auth", "api", "sess"],
      states: { api: "active", sess: "idle" },
      flows: [{ edge: "c-api", kind: "request", count: 3 }],
      hideEdges: ["api-sess"],
      callouts: [{ node: "api", text: { en: "verify(sig, publicKey) ✓", ar: "verify(sig, publicKey) ✓" }, tone: "primary" }],
      metrics: { lookups: "0", verify: "~0.05 ms CPU" },
    },
    {
      id: "revocation",
      tag: "tradeoff",
      label: { en: "Revocation", ar: "الإلغاء" },
      title: { en: "The catch: you can't easily take it back", ar: "المشكلة: مش سهل تسحبه" },
      body: {
        en: [
          "A JWT stays valid until it expires — even after the user logs out or is banned. So keep access tokens **short-lived** (5–15 minutes) and issue a long-lived **refresh token** that the auth service *can* revoke.",
          "Sessions are simpler to revoke and great for a single web app; JWTs shine when many services must authenticate without a shared store. Never put secrets in a JWT — anyone can read the payload.",
        ],
        ar: [
          "الـ JWT بيفضل صالح لحد ما يخلص — حتى بعد ما المستخدم يعمل Logout أو يتعمله Ban. علشان كده خلّي الـ Access tokens **قصيرة العمر** (5–15 دقيقة) وطلّع **Refresh token** طويل العمر الـ Auth service *تقدر* تلغيه.",
          "الـ Sessions أسهل في الإلغاء وممتازة لـ Web app واحد؛ والـ JWT بيلمع لما Services كتير محتاجة تعمل Auth من غير Store مشترك. ومتحطش أسرار في الـ JWT — أي حد يقدر يقرا الـ Payload.",
        ],
      },
      keyIdea: {
        en: "Sessions: easy to revoke, one lookup per request. JWTs: no lookups, hard to revoke — keep them short-lived.",
        ar: "الـ Sessions: سهلة الإلغاء، Lookup في كل Request. الـ JWT: من غير Lookups، صعب الإلغاء — خليه قصير العمر.",
      },
      show: ["client", "auth", "api", "sess"],
      states: { auth: "active", api: "active" },
      hideEdges: ["api-sess"],
      flows: [
        { edge: "c-auth", kind: "request" },
        { edge: "c-auth", kind: "response", reverse: true, at: 1 },
        { edge: "c-api", kind: "request", at: 2 },
      ],
      callouts: [{ node: "auth", text: { en: "refresh → new 15-min token", ar: "refresh → new 15-min token" }, tone: "warning" }],
      metrics: { lookups: "1 per 15 min", verify: "~0.05 ms CPU" },
    },
  ],
};
