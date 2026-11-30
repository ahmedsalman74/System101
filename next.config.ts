import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default withNextIntl(nextConfig);

// `next dev` gets the Worker's bindings (local D1 `DB`) through wrangler.
if (process.env.NODE_ENV === "development") void initOpenNextCloudflareForDev();
