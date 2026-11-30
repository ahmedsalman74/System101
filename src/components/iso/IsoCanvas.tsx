"use client";

import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Callout, Flow, FlowKind, Lesson, NodeState, Step } from "@/content/types";
import { t } from "@/content";
import { calloutAnchor, LABEL_DY, layoutToWorld, project, textWidth, wirePath } from "@/engine/iso";
import { IsoNode } from "./IsoNode";

const SLOT = 1.05; // seconds between sequence slots
const DUR = 0.95; // seconds a packet spends on the wire
const STAGGER = 0.2; // seconds between packets of one burst
const REST = 0.9; // pause at the end of a cycle

/** Packet colours — shared with the legend. */
export const FLOW_COLOR: Record<FlowKind, string> = {
  request: "var(--mat-network)",
  response: "var(--mat-queue)",
  handshake: "var(--mat-compute)",
  replication: "var(--mat-data)",
  event: "var(--fg)",
};

type Packet = {
  key: string;
  edge: string;
  kind: FlowKind;
  reverse: boolean;
  dropped: boolean;
  delay: number;
};

function buildPackets(flows: Flow[] = []): { packets: Packet[]; cycle: number } {
  const packets: Packet[] = [];
  let end = 0;
  flows.forEach((f, fi) => {
    const count = f.count ?? 1;
    for (let k = 0; k < count; k++) {
      const delay = (f.at ?? 0) * SLOT + k * STAGGER;
      end = Math.max(end, delay + DUR);
      packets.push({ key: `${fi}-${k}`, edge: f.edge, kind: f.kind, reverse: !!f.reverse, dropped: !!f.dropped, delay });
    }
  });
  return { packets, cycle: end + REST };
}

const TONE: Record<NonNullable<Callout["tone"]>, { fill: string; text: string; dot: string }> = {
  neutral: { fill: "var(--surface)", text: "var(--fg)", dot: "var(--muted)" },
  primary: { fill: "var(--primary-soft)", text: "var(--fg)", dot: "var(--primary)" },
  warning: { fill: "var(--warning-fill)", text: "var(--fg)", dot: "var(--warning)" },
  failure: { fill: "var(--failure-fill)", text: "var(--fg)", dot: "var(--failure)" },
  concept: { fill: "var(--concept-fill)", text: "var(--fg)", dot: "var(--concept)" },
};

function Pill({
  x, y, text, fill = "var(--surface)", color = "var(--fg)", dot, strong = false,
}: { x: number; y: number; text: string; fill?: string; color?: string; dot?: string; strong?: boolean }) {
  const pad = dot ? 30 : 22;
  const w = textWidth(text) + pad;
  const h = 24;
  const x0 = x - w / 2;
  return (
    <g>
      <rect x={x0} y={y - h / 2} width={w} height={h} rx={8} fill={fill} stroke="var(--line-strong)" strokeWidth={1} />
      {dot && <circle cx={x0 + 12} cy={y} r={3.5} fill={dot} />}
      <text
        x={dot ? x0 + 20 + (w - 28) / 2 : x}
        y={y + 0.5}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={12}
        fontWeight={strong ? 600 : 500}
        fill={color}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {text}
      </text>
    </g>
  );
}

export interface IsoCanvasProps {
  lesson: Lesson;
  step: Step;
  locale: string;
  paused?: boolean;
  speed?: number;
  /** Change to restart the packet animation. */
  replayKey?: number;
  ariaLabel?: string;
  className?: string;
}

export function IsoCanvas({
  lesson, step, locale, paused = false, speed = 1, replayKey = 0, ariaLabel, className,
}: IsoCanvasProps) {
  const reduce = useReducedMotion();

  const world = useMemo(
    () => Object.fromEntries(lesson.nodes.map((n) => [n.id, layoutToWorld(n.at)])),
    [lesson],
  );

  // Fixed viewBox for the whole lesson so nothing jumps between steps.
  const box = useMemo(() => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of lesson.nodes) {
      const w = world[n.id];
      const p = project(w.gx, w.gy);
      minX = Math.min(minX, p.x - 80);
      maxX = Math.max(maxX, p.x + 80);
      minY = Math.min(minY, p.y - 112);
      maxY = Math.max(maxY, p.y + 58);
    }
    for (const s of lesson.steps) {
      for (const c of s.callouts ?? []) {
        const w = world[c.node];
        if (!w) continue;
        const a = calloutAnchor(project(w.gx, w.gy), t(c.text, locale));
        maxX = Math.max(maxX, a.right + 4);
        minY = Math.min(minY, a.y - 16);
      }
    }
    const pad = 20;
    return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
  }, [lesson, world, locale]);

  // Floor grid: iso lines spanning the scene.
  const floor = useMemo(() => {
    const gxs = Object.values(world).map((w) => w.gx);
    const gys = Object.values(world).map((w) => w.gy);
    const g0 = Math.floor(Math.min(...gxs)) - 6, g1 = Math.ceil(Math.max(...gxs)) + 6;
    const h0 = Math.floor(Math.min(...gys)) - 6, h1 = Math.ceil(Math.max(...gys)) + 6;
    const lines: string[] = [];
    for (let gx = g0; gx <= g1; gx++) {
      const a = project(gx, h0), b = project(gx, h1);
      lines.push(`M ${a.x} ${a.y} L ${b.x} ${b.y}`);
    }
    for (let gy = h0; gy <= h1; gy++) {
      const a = project(g0, gy), b = project(g1, gy);
      lines.push(`M ${a.x} ${a.y} L ${b.x} ${b.y}`);
    }
    return lines.join(" ");
  }, [world]);

  const visible = useMemo(() => new Set(step.show ?? lesson.nodes.map((n) => n.id)), [step, lesson]);
  const focus = step.focus ? new Set(step.focus) : null;
  const hidden = new Set(step.hideEdges ?? []);
  const edges = lesson.edges.filter((e) => visible.has(e.from) && visible.has(e.to) && !hidden.has(e.id));
  const { packets, cycle } = useMemo(() => buildPackets(step.flows), [step]);

  // Draw back-to-front.
  const nodes = [...lesson.nodes]
    .filter((n) => visible.has(n.id))
    .sort((a, b) => world[a.id].gx + world[a.id].gy - (world[b.id].gx + world[b.id].gy));

  // ---- packet animation (one rAF loop, no React re-renders) ----
  const pathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const packetRefs = useRef<Record<string, SVGGElement | null>>({});
  const clock = useRef({ t: 0, last: 0 });

  useEffect(() => {
    clock.current.t = 0;
  }, [step.id, replayKey]);

  useEffect(() => {
    const place = (p: Packet, progress: number, opacity: number) => {
      const el = packetRefs.current[p.key];
      const path = pathRefs.current[p.edge];
      if (!el || !path) return;
      const len = path.getTotalLength();
      const travel = p.dropped ? Math.min(progress, 0.78) : progress;
      const pt = path.getPointAtLength(len * (p.reverse ? 1 - travel : travel));
      el.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      el.setAttribute("opacity", opacity.toFixed(2));
    };

    if (reduce) {
      packets.forEach((p, i) => place(p, 0.35 + (i % 3) * 0.15, 1));
      return;
    }

    let raf = 0;
    clock.current.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - clock.current.last) / 1000);
      clock.current.last = now;
      if (!paused) clock.current.t += dt * speed;
      const tc = clock.current.t % cycle;
      for (const p of packets) {
        const prog = (tc - p.delay) / DUR;
        if (prog < 0 || prog > 1) {
          place(p, 0, 0);
          continue;
        }
        let op = 1;
        if (prog < 0.08) op = prog / 0.08;
        if (p.dropped && prog > 0.7) op = Math.max(0, 1 - (prog - 0.7) / 0.3);
        else if (prog > 0.94) op = (1 - prog) / 0.06;
        place(p, prog, op);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [packets, cycle, paused, speed, reduce]);

  const nodeState = (id: string): NodeState => step.states?.[id] ?? "idle";
  const kinds: FlowKind[] = ["request", "response", "handshake", "replication", "event"];

  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      className={className}
      role="img"
      aria-label={ariaLabel}
      direction="ltr"
      preserveAspectRatio="xMidYMid meet"
      style={{ overflow: "visible" }}
    >
      <defs>
        <radialGradient id="iso-shadow">
          <stop offset="0" stopColor="var(--iso-shadow)" />
          <stop offset="1" stopColor="var(--iso-shadow)" stopOpacity={0} />
        </radialGradient>
        {kinds.map((k) => (
          <radialGradient key={k} id={`pkt-${k}`} cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" style={{ stopColor: `color-mix(in oklab, ${FLOW_COLOR[k]} 30%, white)` }} />
            <stop offset="1" style={{ stopColor: FLOW_COLOR[k] }} />
          </radialGradient>
        ))}
        <radialGradient id="pkt-dropped" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--mat-down) 30%, white)" }} />
          <stop offset="1" style={{ stopColor: "var(--mat-down)" }} />
        </radialGradient>
      </defs>

      {/* stage floor */}
      <path d={floor} stroke="var(--stage-line)" strokeWidth={1} fill="none" />

      {/* wires: a soft channel with a dashed core */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {edges.map((e) => {
          const d = wirePath(world[e.from], world[e.to], e.route);
          const dim = focus && !(focus.has(e.from) && focus.has(e.to));
          return (
            <g key={e.id} opacity={dim ? 0.3 : 1}>
              <path d={d} stroke="var(--wire)" strokeWidth={7} opacity={0.18} />
              <path
                ref={(el) => {
                  pathRefs.current[e.id] = el;
                }}
                d={d}
                stroke="var(--wire)"
                strokeWidth={1.6}
                strokeDasharray="2 6"
              />
            </g>
          );
        })}
      </g>

      {/* nodes */}
      <AnimatePresence initial={false}>
        {nodes.map((n) => {
          const w = world[n.id];
          const base = project(w.gx, w.gy);
          const dim = focus && !focus.has(n.id);
          return (
            <motion.g
              key={n.id}
              initial={{ opacity: 0, y: -18 }}
              animate={{ opacity: dim ? 0.3 : 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: reduce ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <IsoNode kind={n.kind} gx={w.gx} gy={w.gy} state={nodeState(n.id)} />
              <Pill x={base.x} y={base.y + LABEL_DY} text={t(n.label, locale)} />
            </motion.g>
          );
        })}
      </AnimatePresence>

      {/* packets: small lit spheres with a floor shadow */}
      <g>
        {packets.map((p) => (
          <g
            key={`${step.id}-${p.key}`}
            ref={(el) => {
              packetRefs.current[p.key] = el;
            }}
            opacity={0}
          >
            <ellipse cx={0} cy={6} rx={6} ry={2.5} fill="var(--iso-shadow)" />
            {p.kind === "event" ? (
              <rect x={-5} y={-11} width={10} height={10} rx={2.5} transform="rotate(45 0 -6)" fill={`url(#pkt-${p.dropped ? "dropped" : p.kind})`} />
            ) : p.kind === "handshake" ? (
              <circle cy={-5} r={5} fill="var(--surface)" style={{ stroke: p.dropped ? "var(--mat-down)" : FLOW_COLOR.handshake }} strokeWidth={2.5} />
            ) : (
              <circle cy={-5} r={6} fill={`url(#pkt-${p.dropped ? "dropped" : p.kind})`} />
            )}
          </g>
        ))}
      </g>

      {/* callouts */}
      <AnimatePresence>
        {(step.callouts ?? [])
          .filter((c) => visible.has(c.node))
          .map((c, i) => {
            const w = world[c.node];
            const base = project(w.gx, w.gy, 0);
            const text = t(c.text, locale);
            const anchor = calloutAnchor(base, text);
            const tone = TONE[c.tone ?? "neutral"];
            return (
              <motion.g
                key={`${step.id}-${c.node}-${i}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.3, delay: reduce ? 0 : 0.15 }}
              >
                <path
                  d={`M ${base.x + 30} ${base.y - 34} L ${anchor.left - 4} ${anchor.y}`}
                  stroke="var(--line-strong)"
                  strokeWidth={1.25}
                  fill="none"
                />
                <circle cx={base.x + 30} cy={base.y - 34} r={2.5} fill={tone.dot} />
                <Pill x={anchor.cx} y={anchor.y} text={text} fill={tone.fill} color={tone.text} dot={tone.dot} strong />
              </motion.g>
            );
          })}
      </AnimatePresence>
    </svg>
  );
}
