import type { MetadataRoute } from "next";
import { abs, SITE_URL } from "@/lib/site";

/** Open to every search engine and AI crawler; only private pages are excluded. */
export default function robots(): MetadataRoute.Robots {
  const disallow = ["/api/", "/en/account", "/ar/account", "/en/signin", "/ar/signin"];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      ...["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "Bingbot"].map(
        (userAgent) => ({ userAgent, allow: "/", disallow }),
      ),
    ],
    sitemap: abs("/sitemap.xml"),
    host: SITE_URL,
  };
}
