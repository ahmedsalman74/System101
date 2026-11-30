"use client";

import { useEffect } from "react";
import type { SiteStats } from "@/server/db";

const KEY = "system101-visitor";
const EVENT = "system101:stats";

function visitorId(): string | null {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/** Sends an anonymous heartbeat every minute while the tab is visible. */
export function Presence() {
  useEffect(() => {
    const id = visitorId();
    if (!id) return;
    const ping = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
        keepalive: true,
        signal: AbortSignal.timeout(8000),
      })
        .then((r) => (r.ok ? (r.json() as Promise<SiteStats>) : null))
        .then((s) => s && window.dispatchEvent(new CustomEvent<SiteStats>(EVENT, { detail: s })))
        .catch(() => {});
    };
    ping();
    const timer = window.setInterval(ping, 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);
  return null;
}

export const STATS_EVENT = EVENT;
