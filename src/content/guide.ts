import type { L10n } from "./types";

/**
 * Long-form, crawlable copy for the SEO pages
 * (/system-design-interview and /system-design-problems).
 * Lesson and challenge links are resolved by slug/id at render time.
 */

export interface GuideSection {
  id: string;
  title: L10n;
  body: L10n[];
  bullets?: L10n[];
  /** Lessons that teach this section. */
  lessons?: string[];
}

export const GUIDE = {
  title: {
    en: "The system design interview: a practical guide",
    ar: "إنترفيو الـ System Design: دليل عملي",
  },
  description: {
    en: "How system design interviews work, a 6-step framework to answer any question, the building blocks you must know, back-of-the-envelope numbers, common mistakes and how to practice — with interactive 3D lessons.",
    ar: "إزاي إنترفيو الـ System Design بيمشي، Framework من 6 خطوات تجاوب بيه على أي سؤال، الـ Building blocks اللي لازم تعرفها، حسابات تقريبية، أخطاء شائعة، وإزاي تتمرّن — بدروس 3D تفاعلية.",
  },
  intro: {
    en: "A system design interview asks you to design a real product — a URL shortener, a chat app, a news feed — in 45 to 60 minutes. There is no single right answer. Interviewers want to see how you clarify a vague problem, make reasonable estimates, choose components, and explain the trade-offs when things grow or break. This guide gives you a repeatable approach and links every idea to an interactive lesson where you can watch it work.",
    ar: "إنترفيو الـ System Design بيطلب منك تصمّم منتج حقيقي — URL shortener، تطبيق شات، News feed — في 45 لـ 60 دقيقة. مفيش إجابة واحدة صح. اللي بيقابلك عايز يشوف إزاي بتوضّح مشكلة مش واضحة، بتعمل تقديرات معقولة، بتختار الـ Components، وبتشرح الـ Trade-offs لما الحاجة تكبر أو تقع. الدليل ده بيديك طريقة تمشي عليها كل مرة، وكل فكرة مربوطة بدرس تفاعلي تشوفها فيه شغالة.",
  },
  sections: [
    {
      id: "what-they-look-for",
      title: { en: "What interviewers look for", ar: "المقابل بيدوّر على إيه" },
      body: [
        {
          en: "Most companies score the same four things, whatever the level:",
          ar: "معظم الشركات بتقيّم نفس الأربع حاجات، مهما كان المستوى:",
        },
      ],
      bullets: [
        { en: "Problem navigation: you ask good questions and agree on scope before drawing boxes.", ar: "فهم المشكلة: بتسأل أسئلة كويسة وبتتفق على الـ Scope قبل ما ترسم أي حاجة." },
        { en: "Solution design: a clear high-level architecture that actually meets the requirements.", ar: "التصميم: Architecture واضحة على مستوى عالي بتحقق المتطلبات فعلًا." },
        { en: "Technical depth: you can go deep on the hard part — data model, caching, consistency, scaling.", ar: "العمق التقني: تقدر تدخل في التفاصيل في الجزء الصعب — الـ Data model، الـ Caching، الـ Consistency، والـ Scaling." },
        { en: "Communication and trade-offs: you explain why, not just what, and you know what each choice costs.", ar: "التواصل والـ Trade-offs: بتشرح ليه مش بس إيه، وعارف كل اختيار بيكلّف إيه." },
      ],
    },
    {
      id: "framework",
      title: { en: "A 6-step framework for any question", ar: "Framework من 6 خطوات لأي سؤال" },
      body: [
        {
          en: "Spend roughly the first 10 minutes on steps 1–3, 15 minutes on the high-level design, and the rest on deep dives and failure handling.",
          ar: "اصرف تقريبًا أول 10 دقايق على الخطوات 1–3، و15 دقيقة على التصميم العام، والباقي على الـ Deep dives والتعامل مع الأعطال.",
        },
      ],
      bullets: [
        { en: "1. Requirements: list the core features (functional) and the targets — users, latency, availability, consistency (non-functional).", ar: "1. المتطلبات: اكتب الـ Features الأساسية (Functional) والأهداف — عدد المستخدمين، الـ Latency، الـ Availability، والـ Consistency (Non-functional)." },
        { en: "2. Estimates: requests per second, read/write ratio, storage per year and bandwidth. Round numbers are fine.", ar: "2. التقديرات: Requests في الثانية، نسبة القراية للكتابة، التخزين في السنة، والـ Bandwidth. الأرقام التقريبية كفاية." },
        { en: "3. API and data model: the main endpoints, the main tables or documents, and how they're keyed.", ar: "3. الـ API والـ Data model: أهم الـ Endpoints، أهم الجداول أو الـ Documents، والـ Keys بتاعتها." },
        { en: "4. High-level design: clients, DNS/CDN, load balancer, stateless app servers, cache, database, queues for slow work.", ar: "4. التصميم العام: Clients، DNS/CDN، Load balancer، App servers من غير State، Cache، Database، و Queues للشغل البطيء." },
        { en: "5. Deep dives: pick the bottleneck — hot keys, sharding, fan-out, consistency — and solve it with numbers.", ar: "5. الـ Deep dives: اختار الـ Bottleneck — Hot keys، Sharding، Fan-out، Consistency — وحلّه بالأرقام." },
        { en: "6. Failure and trade-offs: what happens when a server, a cache or a whole region dies; what you'd change at 10× scale.", ar: "6. الأعطال والـ Trade-offs: إيه اللي يحصل لو سيرفر أو Cache أو Region كاملة وقعت؛ وإيه اللي هتغيّره لو الحجم بقى 10 أضعاف." },
      ],
      lessons: ["request-lifecycle"],
    },
    {
      id: "building-blocks",
      title: { en: "The building blocks you must know", ar: "الـ Building blocks اللي لازم تعرفها" },
      body: [
        {
          en: "Almost every answer is a combination of the same dozen components. Learn what each one is for, what it costs, and how it fails — then the design becomes a matter of putting them together.",
          ar: "تقريبًا كل إجابة عبارة عن تركيبة من نفس الدستة Components. اعرف كل واحد بيعمل إيه، بيكلّف كام، وبيقع إزاي — وساعتها التصميم بيبقى مجرد تركيب.",
        },
      ],
      lessons: ["cdn", "load-balancing", "caching", "database-replication", "consistent-hashing", "message-queues", "pub-sub", "microservices", "rate-limiting", "circuit-breaker", "retries-backoff", "auth-jwt", "cap-theorem"],
    },
    {
      id: "numbers",
      title: { en: "Back-of-the-envelope numbers", ar: "أرقام للحسابات التقريبية" },
      body: [
        {
          en: "You don't need exact figures, just the right order of magnitude. Useful defaults:",
          ar: "مش محتاج أرقام مظبوطة، محتاج بس الحجم التقريبي الصح. أرقام مفيدة تبدأ بيها:",
        },
      ],
      bullets: [
        { en: "1 million requests per day ≈ 12 requests per second (a day has ~86,400 seconds).", ar: "مليون Request في اليوم ≈ 12 Request في الثانية (اليوم فيه حوالي 86,400 ثانية)." },
        { en: "Peak traffic is often 2–5× the daily average.", ar: "الـ Peak غالبًا من 2 لـ 5 أضعاف المتوسط اليومي." },
        { en: "Memory read ~100 ns, SSD read ~100 µs, a round trip within a data center ~0.5 ms, across continents ~150 ms.", ar: "قراية من الميموري ~100 ns، من الـ SSD ~100 µs، Round trip جوه الداتا سنتر ~0.5 ms، وبين القارات ~150 ms." },
        { en: "One app server handles hundreds to a few thousand simple requests per second; one relational database a few thousand queries per second.", ar: "سيرفر واحد بيستحمل من مئات لكام ألف Request بسيط في الثانية؛ والداتابيز العلائقية الواحدة كام ألف Query في الثانية." },
        { en: "A cache hit ratio of 90% cuts database reads by 10×.", ar: "Cache بـ Hit ratio 90% بيقلّل القراية من الداتابيز 10 مرات." },
      ],
    },
    {
      id: "mistakes",
      title: { en: "Common mistakes", ar: "أخطاء شائعة" },
      body: [{ en: "These cost more points than a missing component:", ar: "دول بيخسّروك نقط أكتر من إنك تنسى Component:" }],
      bullets: [
        { en: "Jumping into boxes before agreeing on requirements and scale.", ar: "إنك تبدأ ترسم قبل ما تتفق على المتطلبات والحجم." },
        { en: "Naming technologies (\"use Kafka\") without saying what problem they solve.", ar: "إنك تقول أسماء تكنولوجيا (\"استخدم Kafka\") من غير ما تقول بتحل مشكلة إيه." },
        { en: "Ignoring failure: every component you draw can die — say what happens then.", ar: "إنك تتجاهل الأعطال: أي Component بترسمه ممكن يقع — قول ساعتها إيه اللي هيحصل." },
        { en: "Over-engineering a small system, or under-sizing a large one, because you skipped the estimates.", ar: "إنك تعقّد سيستم صغير، أو تصغّر سيستم كبير، علشان نطّيت التقديرات." },
        { en: "Talking for minutes without checking in with the interviewer.", ar: "إنك تتكلم دقايق من غير ما ترجع للي بيقابلك." },
      ],
    },
    {
      id: "practice",
      title: { en: "How to practice", ar: "إزاي تتمرّن" },
      body: [
        {
          en: "Reading isn't enough — you need to see systems under load. On System101 you can watch each pattern run step by step in 3D, then solve graded practice problems where a simulator checks your design for errors, latency, cost and single points of failure. Start at your level: beginner, intermediate, senior, team lead or architect.",
          ar: "القراية لوحدها مش كفاية — لازم تشوف الأنظمة تحت ضغط. على System101 تقدر تشوف كل Pattern شغال خطوة بخطوة 3D، وبعدين تحل مشاكل عليها تقييم، فيها Simulator بيشيّك تصميمك على الـ Errors والـ Latency والتكلفة والـ Single points of failure. ابدأ من مستواك: مبتدئ، متوسط، Senior، Team lead أو Architect.",
        },
      ],
      lessons: ["url-shortener", "chat-system"],
    },
  ] satisfies GuideSection[],
  faq: [
    {
      q: { en: "How do I prepare for a system design interview?", ar: "أستعد إزاي لإنترفيو System Design؟" },
      a: {
        en: "Learn the core building blocks (load balancers, caches, databases, queues, CDNs), memorise a few latency and capacity numbers, practise a fixed framework — requirements, estimates, API, high-level design, deep dives, failures — and solve problems out loud. System101's lessons and graded practice problems cover all of this for free.",
        ar: "اتعلّم الـ Building blocks الأساسية (Load balancers، Caches، Databases، Queues، CDNs)، احفظ شوية أرقام للـ Latency والقدرة، اتمرّن على Framework ثابت — متطلبات، تقديرات، API، تصميم عام، Deep dives، أعطال — وحل مشاكل بصوت عالي. دروس System101 والتمارين اللي عليها تقييم بتغطي ده كله ببلاش.",
      },
    },
    {
      q: { en: "How long does it take to learn system design?", ar: "تعلّم الـ System Design بياخد قد إيه؟" },
      a: {
        en: "Most engineers get comfortable with the fundamentals in 3–6 weeks of regular practice. Senior and architect-level depth — trade-offs, failure modes, cost — comes from repeatedly designing and stress-testing systems.",
        ar: "معظم المهندسين بيرتاحوا مع الأساسيات في 3 لـ 6 أسابيع تمرين منتظم. العمق بتاع Senior و Architect — الـ Trade-offs والأعطال والتكلفة — بييجي من إنك تصمّم أنظمة وتختبرها تحت ضغط مرة ورا مرة.",
      },
    },
    {
      q: { en: "What are the most common system design interview questions?", ar: "إيه أشهر أسئلة إنترفيو الـ System Design؟" },
      a: {
        en: "Design a URL shortener, a chat or messaging app, a news feed or timeline, a rate limiter, a notification system, a video upload and streaming service, a web crawler, and an e-commerce checkout. They all reuse the same components, which is why practising patterns pays off.",
        ar: "صمّم URL shortener، تطبيق شات، News feed أو Timeline، Rate limiter، سيستم إشعارات، خدمة رفع وعرض فيديو، Web crawler، و Checkout لمتجر. كلهم بيستخدموا نفس الـ Components، وعلشان كده التمرين على الـ Patterns بيفرق.",
      },
    },
    {
      q: { en: "Is System101 free?", ar: "هل System101 ببلاش؟" },
      a: {
        en: "Yes. It's free and open source (MIT). The first four lessons work without an account; a free Google sign-in unlocks the rest, the Design Lab and the challenges.",
        ar: "أيوه. ببلاش ومفتوح المصدر (MIT). أول أربع دروس شغالين من غير حساب؛ وتسجيل دخول مجاني بـ Google بيفتح الباقي والـ Design Lab والتحديات.",
      },
    },
    {
      q: { en: "Can I learn system design in Arabic?", ar: "ينفع أتعلّم System Design بالعربي؟" },
      a: {
        en: "Yes. Every lesson, challenge and page on System101 is available in Arabic (Egyptian Arabic with the English technical terms you'll hear in interviews), with full right-to-left layout.",
        ar: "أيوه. كل درس وتحدي وصفحة على System101 موجودين بالعربي (مصري، مع المصطلحات الإنجليزي اللي هتسمعها في الإنترفيو)، والصفحات كلها من اليمين للشمال.",
      },
    },
  ] as { q: L10n; a: L10n }[],
};

export const PROBLEMS = {
  title: {
    en: "System design practice problems, from beginner to architect",
    ar: "تمارين System Design، من مبتدئ لـ Architect",
  },
  description: {
    en: "Practice system design with graded, interactive problems: scale a launch, add caching and CDNs, design async pipelines, survive failures, cut cloud costs and design whole systems like a URL shortener or a two-region setup.",
    ar: "اتمرّن على الـ System Design بمشاكل تفاعلية عليها تقييم: كبّر Launch، حط Caching و CDN، صمّم Async pipelines، استحمل الأعطال، قلّل تكلفة الـ Cloud، وصمّم أنظمة كاملة زي URL shortener أو إعداد بـ Two regions.",
  },
  intro: {
    en: "Each problem is a real production incident. You get a broken architecture, a traffic level and up to three objectives. Fix it in the Design Lab and a simulator grades your design on errors, p95 latency, monthly cost, queue backlog and what happens when any single machine dies. Pick the level that matches the interviews you're preparing for.",
    ar: "كل مشكلة عبارة عن عطل حقيقي في Production. بتاخد Architecture بايظة، حجم ترافيك، ولحد تلات أهداف. صلّحها في الـ Design Lab وفيه Simulator بيقيّم تصميمك على الـ Errors، الـ p95 latency، التكلفة الشهرية، الـ Backlog في الـ Queue، وإيه اللي يحصل لو أي ماكينة وقعت. اختار المستوى اللي يناسب الإنترفيوهات اللي بتحضّر لها.",
  },
  classicsTitle: { en: "Classic interview questions, explained step by step", ar: "أسئلة إنترفيو مشهورة، مشروحة خطوة بخطوة" },
  classics: ["url-shortener", "chat-system", "rate-limiting", "message-queues", "consistent-hashing"],
};
