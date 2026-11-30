"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { SiteStats } from "@/server/db";
import { STATS_EVENT } from "@/components/layout/Presence";

/** Live numbers on the homepage, refreshed every 30 seconds. */
export function LiveStats() {
  const t = useTranslations("home.liveStats");
  const locale = useLocale();
  const [stats, setStats] = useState<SiteStats | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/stats", { cache: "no-store", signal: AbortSignal.timeout(8000) })
        .then((r) => (r.ok ? (r.json() as Promise<SiteStats>) : null))
        .then((s) => alive && s && setStats(s))
        .catch(() => {});
    const onPush = (e: Event) => setStats((e as CustomEvent<SiteStats>).detail);
    load();
    const timer = window.setInterval(load, 30_000);
    window.addEventListener(STATS_EVENT, onPush);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener(STATS_EVENT, onPush);
    };
  }, []);

  const fmt = (n: number | undefined) => (n == null ? "—" : new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en").format(n));
  const items = [
    { key: "online", n: stats?.online, live: true },
    { key: "visitors", n: stats?.visitors, live: false },
    { key: "solved", n: stats?.solved, live: false },
  ] as const;

  return (
    <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3" aria-live="polite">
      {items.map((s) => (
        <div key={s.key} className="rounded-2xl border border-line bg-surface px-5 py-4 shadow-card">
          <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted">
            <span
              className={s.live ? "h-1.5 w-1.5 animate-pulse rounded-full bg-success" : "h-1.5 w-1.5 rounded-full bg-primary"}
              aria-hidden
            />
            {t(s.key)}
          </dt>
          <dd className="font-display mt-1 text-3xl font-bold tabular-nums text-fg">{fmt(s.n)}</dd>
        </div>
      ))}
    </dl>
  );
}
