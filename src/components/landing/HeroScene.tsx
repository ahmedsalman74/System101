"use client";

import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Activity, Flame, ServerCrash } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { t as tx } from "@/content";
import { CATALOG } from "@/lab/catalog";
import { design, edge, node } from "@/lab/build";
import { simulate } from "@/lab/simulate";
import type { Design } from "@/lab/types";
import { LabCanvas } from "@/components/lab/LabCanvas";
import { cn } from "@/lib/utils";

/** The showcase system on the homepage: every major building block, wired together. */
const SCENE: Design = design(
  "System101",
  9000,
  [
    node("users", "users", [0, 0], "users", { rtt: 40 }),
    node("cdn", "cdn", [3, 0], "CDN", { hitRatio: 0.6 }),
    node("lb", "loadbalancer", [6, 0], "load balancer", { instances: 2 }),
    node("app", "server", [9, 0], "app servers", { instances: 3 }),
    node("cache", "cache", [12.5, -5.6], "Redis", { hitRatio: 0.9 }),
    node("db", "database", [12.5, 0], "PostgreSQL", { instances: 2 }),
    node("queue", "queue", [12.5, 5.6], "queue"),
    node("workers", "worker", [16, 5.6], "workers", { instances: 2 }),
  ],
  [edge("users", "cdn"), edge("cdn", "lb"), edge("lb", "app"), edge("app", "cache"), edge("app", "db"), edge("app", "queue"), edge("queue", "workers")],
);

type Mode = "normal" | "spike" | "outage";

function withMode(mode: Mode): Design {
  if (mode === "normal") return SCENE;
  if (mode === "spike") return { ...SCENE, traffic: 26000 };
  return { ...SCENE, nodes: SCENE.nodes.map((n) => (n.id === "db" ? { ...n, config: { ...n.config, failed: true } } : n)) };
}

const TOUR = ["users", "cdn", "lb", "app", "cache", "db", "queue", "workers"];

export function HeroScene() {
  const t = useTranslations("home");
  const locale = useLocale();
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("normal");
  const [spot, setSpot] = useState(3);
  const [paused, setPaused] = useState(false);
  const d = useMemo(() => withMode(mode), [mode]);
  const sim = useMemo(() => simulate(d), [d]);

  useEffect(() => {
    if (reduce || paused) return;
    const id = setInterval(() => setSpot((s) => (s + 1) % TOUR.length), 3200);
    return () => clearInterval(id);
  }, [reduce, paused]);

  const spotNode = d.nodes.find((n) => n.id === TOUR[spot])!;
  const r = sim.nodes[spotNode.id];
  const modes: { id: Mode; Icon: typeof Activity }[] = [
    { id: "normal", Icon: Activity },
    { id: "spike", Icon: Flame },
    { id: "outage", Icon: ServerCrash },
  ];

  return (
    <div
      className="relative overflow-hidden rounded-[32px] border border-line bg-stage shadow-float"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="h-[340px] sm:h-[420px] lg:h-[500px]">
        <LabCanvas
          design={d}
          sim={sim}
          tool="move"
          selection={{ type: "node", id: spotNode.id }}
          playing
          onSelect={(s) => {
            if (s?.type === "node") {
              const i = TOUR.indexOf(s.id);
              if (i >= 0) setSpot(i);
            }
          }}
          onMove={() => {}}
          onConnect={() => {}}
          onDropKind={() => {}}
          ariaLabel={t("sceneLabel")}
        />
      </div>

      {/* scenario switch */}
      <div className="absolute inset-x-0 top-4 mx-auto flex w-fit items-center gap-1 rounded-full lg:start-4 lg:mx-0 border border-line bg-surface/95 p-1 shadow-float backdrop-blur" role="radiogroup" aria-label={t("scenario")}>
        {modes.map(({ id, Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={mode === id}
            onClick={() => setMode(id)}
            className={cn(
              "flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors sm:px-4 sm:text-sm",
              mode === id ? (id === "normal" ? "bg-primary-fill text-primary-on" : "bg-failure text-surface") : "text-fg hover:bg-surface-2",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {t(`modes.${id}`)}
          </button>
        ))}
      </div>

      {/* spotlight caption */}
      <div className="absolute bottom-4 start-4 max-w-[min(360px,calc(100%-2rem))] rounded-2xl border border-line bg-surface/95 p-4 shadow-float backdrop-blur" aria-live="polite">
        <p className="text-[11px] font-semibold text-primary">{t("spotlight")}</p>
        <p className="font-display mt-0.5 text-lg font-bold text-fg">{tx(CATALOG[spotNode.kind].name, locale)}</p>
        <p className="text-sm leading-6 text-muted">{tx(CATALOG[spotNode.kind].blurb, locale)}</p>
        {r && Number.isFinite(r.capacity) && r.load > 0 && (
          <p className={cn("mt-1 font-mono text-xs font-semibold", r.utilization >= 1 ? "text-failure" : r.utilization >= 0.9 ? "text-warning" : "text-success")} dir="ltr">
            {Math.round(r.load).toLocaleString("en-US")}/s · {Math.round(r.utilization * 100)}%
          </p>
        )}
        {r?.state === "failed" && <p className="mt-1 text-xs font-semibold text-failure">{t("down")}</p>}
      </div>

      {/* live numbers */}
      <dl className="absolute end-4 top-4 hidden gap-1.5 lg:flex">
        {[
          { k: "traffic", v: `${(d.traffic / 1000).toFixed(0)}k/s` },
          { k: "errors", v: `${Math.round(sim.errorRate * 1000) / 10}%`, bad: sim.errorRate > 0.01 },
          { k: "p95", v: `${sim.p95} ms`, bad: sim.p95 > 300 },
        ].map((m) => (
          <div key={m.k} className="rounded-xl border border-line bg-surface/95 px-3 py-2 shadow-card backdrop-blur">
            <dt className="text-[11px] font-medium text-muted">{t(`live.${m.k}`)}</dt>
            <dd className={cn("font-mono text-sm font-semibold", m.bad ? "text-failure" : "text-fg")} dir="ltr">
              {m.v}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
