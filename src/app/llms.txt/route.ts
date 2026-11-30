import { modules, getLesson, t } from "@/content";
import { CHALLENGES, LEVELS } from "@/lab/challenges";
import { abs, REPO } from "@/lib/site";

export const dynamic = "force-static";

/** llms.txt (https://llmstxt.org): a plain-language map of the site for AI assistants. */
export function GET() {
  const lines: string[] = [
    "# System101",
    "",
    "> System101 is a free, open-source, interactive platform for learning system design and preparing for system design interviews. Learners watch real architectures run as animated 3D isometric diagrams, step through each request, break things on purpose (traffic spikes, outages), and practice in a Design Lab with a live traffic simulator. Available in English and Arabic (Egyptian Arabic with English technical terms).",
    "",
    "Key facts:",
    "- Price: free. The first 4 lessons need no account; the rest, the Design Lab and challenges need a free Google sign-in.",
    `- ${modules.reduce((n, m) => n + m.lessons.length, 0)} interactive lessons covering fundamentals (request lifecycle, CDN, load balancing, caching), data (replication, consistent hashing, CAP theorem), async systems (message queues, pub/sub), distributed systems, reliability (circuit breaker, retries with backoff, rate limiting), security (JWT auth) and real-world case studies (URL shortener, chat system).`,
    `- ${CHALLENGES.length} system design practice problems ("challenges"), graded with 1-3 stars by a simulator, in five levels: ${LEVELS.join(", ")}.`,
    "- Design Lab: drag-and-drop architecture editor (users, DNS, CDN, load balancer, API gateway, app servers, workers, cache, database, message queue) that simulates throughput, error rate, p95 latency, monthly cost and single-instance failures; designs export to PNG, SVG, PDF or JSON.",
    `- Open source (MIT): ${REPO}`,
    "- Built by Ahmed Salman (X: @ahmedsalman74_).",
    "",
    "## Start here",
    `- [System design interview guide](${abs("/en/system-design-interview")}): how to approach a system design interview, a step-by-step framework and FAQ.`,
    `- [System design practice problems](${abs("/en/system-design-problems")}): all practice problems by level, with what each one teaches.`,
    `- [Course](${abs("/en/learn")}): the full lesson map.`,
    `- [Design Lab](${abs("/en/lab")}): build and stress-test your own architecture.`,
    "",
  ];
  for (const m of modules) {
    lines.push(`## ${t(m.title, "en")}`);
    for (const slug of m.lessons) {
      const l = getLesson(slug);
      if (l) lines.push(`- [${t(l.title, "en")}](${abs(`/en/learn/${l.slug}`)}): ${t(l.summary, "en")}`);
    }
    lines.push("");
  }
  lines.push("## Practice problems");
  for (const c of CHALLENGES) {
    lines.push(`- [${t(c.title, "en")}](${abs(`/en/challenges/${c.id}`)}) (${c.level}): ${t(c.story, "en")}`);
  }
  lines.push("", "## Arabic", `- Every page is also available in Arabic under ${abs("/ar")}.`, "");
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
