"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Maximize, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useReducedMotion } from "motion/react";
import { IsoNode } from "@/components/iso/IsoNode";
import { layoutToWorld, project, textWidth, wirePath } from "@/engine/iso";
import type { Design, SimResult } from "@/lab/types";
import { itemOf } from "@/lab/library";

/** Default stage. Layout units map straight to screen (64px × 32px). */
export const VIEW = { x: -290, y: -390, w: 1540, h: 720 };
/** Where components may be placed: big enough for large designs. */
const COL = [-24, 48] as const;
const ROW = [-24, 24] as const;
/** Zoom limits, as viewBox widths. */
const MIN_W = 320;
const MAX_W = 9000;

type View = { x: number; y: number; w: number; h: number };

const snap = (v: number, step = 0.5) => Math.round(v / step) * step;
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));

export type Tool = "move" | "connect";
export type Selection = { type: "node"; id: string } | { type: "edge"; id: string } | null;

interface Props {
  design: Design;
  sim: SimResult;
  tool: Tool;
  selection: Selection;
  playing: boolean;
  onSelect: (s: Selection) => void;
  onMove: (id: string, at: [number, number], commit: boolean) => void;
  onConnect: (from: string, to: string) => void;
  /** A palette item (library id) dropped on the stage. */
  onDropItem: (itemId: string, at: [number, number]) => void;
  ariaLabel: string;
  /** Editor only: pan (Space + drag, middle mouse, touch), zoom (wheel, buttons, keys). */
  navigable?: boolean;
}

const pct = (u: number) => `${Math.round(u * 100)}%`;

export function LabCanvas({ design, sim, tool, selection, playing, onSelect, onMove, onConnect, onDropItem, ariaLabel, navigable = false }: Props) {
  const tl = useTranslations("lab");
  const svgRef = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const [wire, setWire] = useState<{ from: string; x: number; y: number } | null>(null);
  // Camera: null = auto-fit to the design; set once the user pans or zooms.
  const [cam, setCam] = useState<View | null>(null);
  const [space, setSpace] = useState(false);
  const pan = useRef<{ x: number; y: number; view: View; scale: number } | null>(null);
  const [panning, setPanning] = useState(false);

  const toSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };
  const toLayout = (x: number, y: number): [number, number] => [clamp(snap(x / 64), COL), clamp(snap(y / 32), ROW)];

  const base = (at: [number, number]) => {
    const w = layoutToWorld(at);
    return project(w.gx, w.gy);
  };

  const nodeAt = (x: number, y: number) =>
    [...design.nodes].reverse().find((n) => {
      const b = base(n.at);
      return x > b.x - 56 && x < b.x + 56 && y > b.y - 84 && y < b.y + 34;
    });

  // ---------- pointer handling
  const onNodeDown = (e: ReactPointerEvent, id: string) => {
    if (wantsPan(e)) return; // let the stage start a pan
    e.stopPropagation();
    const p = toSvg(e.clientX, e.clientY);
    svgRef.current?.setPointerCapture(e.pointerId);
    if (tool === "connect") {
      setWire({ from: id, x: p.x, y: p.y });
      return;
    }
    const n = design.nodes.find((m) => m.id === id)!;
    const b = base(n.at);
    onSelect({ type: "node", id });
    setDrag({ id, dx: p.x - b.x, dy: p.y - b.y, moved: false });
  };

  const onPortDown = (e: ReactPointerEvent, id: string) => {
    e.stopPropagation();
    const p = toSvg(e.clientX, e.clientY);
    svgRef.current?.setPointerCapture(e.pointerId);
    setWire({ from: id, x: p.x, y: p.y });
  };

  const onMoveEvt = (e: ReactPointerEvent) => {
    if (pan.current) {
      const p = pan.current;
      setCam({ ...p.view, x: p.view.x - (e.clientX - p.x) * p.scale, y: p.view.y - (e.clientY - p.y) * p.scale });
      return;
    }
    if (!drag && !wire) return;
    const p = toSvg(e.clientX, e.clientY);
    if (wire) setWire({ ...wire, x: p.x, y: p.y });
    if (drag) {
      const at = toLayout(p.x - drag.dx, p.y - drag.dy);
      const n = design.nodes.find((m) => m.id === drag.id);
      if (n && (n.at[0] !== at[0] || n.at[1] !== at[1])) {
        onMove(drag.id, at, false);
        if (!drag.moved) setDrag({ ...drag, moved: true });
      }
    }
  };

  const onUp = (e: ReactPointerEvent) => {
    if (pan.current) {
      pan.current = null;
      setPanning(false);
      return;
    }
    if (wire) {
      const p = toSvg(e.clientX, e.clientY);
      const target = nodeAt(p.x, p.y);
      if (target && target.id !== wire.from) onConnect(wire.from, target.id);
      else if (!target) onSelect({ type: "node", id: wire.from });
      setWire(null);
    }
    if (drag) {
      if (drag.moved) {
        const n = design.nodes.find((m) => m.id === drag.id)!;
        onMove(drag.id, n.at, true);
        setFitKey((k) => k + 1);
      }
      setDrag(null);
    }
  };

  // ---------- packets (one rAF loop, no re-renders)
  const paths = useRef<Record<string, SVGPathElement | null>>({});
  const dots = useRef<Record<string, SVGGElement | null>>({});
  const packets = useMemo(() => {
    const list: { key: string; edge: string; delay: number; dropped: boolean }[] = [];
    const peak = Math.max(1, ...Object.values(sim.edges).map((e) => e.load));
    for (const e of design.edges) {
      const r = sim.edges[e.id];
      if (!r) continue;
      const n = r.load > 0 ? Math.max(1, Math.min(3, Math.round((r.load / peak) * 3))) : r.dropped ? 1 : 0;
      for (let k = 0; k < n; k++) list.push({ key: `${e.id}#${k}`, edge: e.id, delay: k / n, dropped: r.dropped });
    }
    return list;
  }, [design.edges, sim.edges]);

  useEffect(() => {
    if (reduce) {
      for (const p of packets) {
        const path = paths.current[p.edge];
        const el = dots.current[p.key];
        if (!path || !el) continue;
        const pt = path.getPointAtLength(path.getTotalLength() * (0.3 + p.delay * 0.5));
        el.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
        el.setAttribute("opacity", "1");
      }
      return;
    }
    let raf = 0;
    let t = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playing) t += dt;
      for (const p of packets) {
        const path = paths.current[p.edge];
        const el = dots.current[p.key];
        if (!path || !el) continue;
        const prog = (t * 0.7 + p.delay) % 1;
        const travel = p.dropped ? Math.min(prog, 0.75) : prog;
        const pt = path.getPointAtLength(path.getTotalLength() * travel);
        el.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
        const op = p.dropped ? (prog > 0.6 ? Math.max(0, 1 - (prog - 0.6) / 0.25) : 1) : prog < 0.06 ? prog / 0.06 : prog > 0.94 ? (1 - prog) / 0.06 : 1;
        el.setAttribute("opacity", op.toFixed(2));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [packets, playing, reduce]);

  // ---------- floor grid (large, so panning never reaches the edge)
  const floor = useMemo(() => {
    const lines: string[] = [];
    for (let x = -6000; x <= 8000; x += 64) {
      lines.push(`M ${x - 7000} -3500 L ${x + 7000} 3500`);
      lines.push(`M ${x + 7000} -3500 L ${x - 7000} 3500`);
    }
    return lines.join(" ");
  }, []);

  // Fit the view to the design (with room around it to drop new components).
  // Recomputed when components are added/removed or a drag ends — never mid-drag.
  const [fitKey, setFitKey] = useState(0);
  const fit = useMemo<View>(() => {
    if (!design.nodes.length) return VIEW;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const n of design.nodes) {
      const b = base(n.at);
      x0 = Math.min(x0, b.x - 150);
      x1 = Math.max(x1, b.x + 190);
      y0 = Math.min(y0, b.y - 150);
      y1 = Math.max(y1, b.y + 110);
    }
    const minW = 900, minH = 480;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const w = Math.max(minW, x1 - x0), h = Math.max(minH, y1 - y0);
    return { x: cx - w / 2, y: cy - h / 2, w, h };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design.nodes.length, fitKey]);
  const view = cam ?? fit;
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  });
  const zoomPct = Math.round((fit.w / view.w) * 100);

  /** Zoom by `k` (>1 zooms out) around an SVG point (default: center). */
  const zoomBy = useCallback((k: number, at?: { x: number; y: number }) => {
    const v = viewRef.current;
    const w = Math.max(MIN_W, Math.min(MAX_W, v.w * k));
    const f = w / v.w;
    const c = at ?? { x: v.x + v.w / 2, y: v.y + v.h / 2 };
    const next = { x: c.x - (c.x - v.x) * f, y: c.y - (c.y - v.y) * f, w, h: v.h * f };
    viewRef.current = next;
    setCam(next);
  }, []);

  const panBy = useCallback((fx: number, fy: number) => {
    const v = viewRef.current;
    setCam({ ...v, x: v.x + v.w * fx, y: v.y + v.h * fy });
  }, []);

  // Space held = pan mode (ignored while typing in a field).
  useEffect(() => {
    if (!navigable) return;
    const typing = (t: EventTarget | null) =>
      t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !typing(e.target)) {
        e.preventDefault();
        setSpace(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpace(false);
    };
    const blur = () => setSpace(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [navigable]);

  // Wheel / trackpad pinch = zoom around the cursor.
  useEffect(() => {
    const svg = svgRef.current;
    if (!navigable || !svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
      zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), { x: p.x, y: p.y });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [navigable, zoomBy]);

  function wantsPan(e: ReactPointerEvent) {
    return navigable && (space || e.button === 1);
  }

  const startPan = (e: ReactPointerEvent) => {
    const svg = svgRef.current!;
    const r = svg.getBoundingClientRect();
    const v = viewRef.current;
    pan.current = { x: e.clientX, y: e.clientY, view: v, scale: Math.max(v.w / r.width, v.h / r.height) };
    svg.setPointerCapture(e.pointerId);
    setPanning(true);
  };

  const sorted = [...design.nodes].sort((a, b) => {
    const wa = layoutToWorld(a.at), wb = layoutToWorld(b.at);
    return wa.gx + wa.gy - (wb.gx + wb.gy);
  });
  const selectedNode = selection?.type === "node" ? selection.id : null;
  const selectedEdge = selection?.type === "edge" ? selection.id : null;
  const byId = new Map(design.nodes.map((n) => [n.id, n]));

  return (
    <>
    <svg
      ref={svgRef}
      data-lab-canvas=""
      tabIndex={navigable ? 0 : undefined}
      viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
      preserveAspectRatio="xMidYMid meet"
      role="application"
      aria-label={ariaLabel}
      direction="ltr"
      className="h-full w-full touch-none select-none"
      style={{
        cursor: panning ? "grabbing" : space ? "grab" : tool === "connect" ? "crosshair" : drag ? "grabbing" : "default",
      }}
      onPointerDown={(e) => {
        if (wantsPan(e) || (navigable && e.pointerType === "touch")) {
          e.preventDefault();
          startPan(e);
          return;
        }
        onSelect(null);
      }}
      onKeyDown={(e) => {
        if (!navigable || e.target !== e.currentTarget) return;
        const k: Record<string, () => void> = {
          ArrowLeft: () => panBy(-0.1, 0),
          ArrowRight: () => panBy(0.1, 0),
          ArrowUp: () => panBy(0, -0.1),
          ArrowDown: () => panBy(0, 0.1),
          "+": () => zoomBy(0.8),
          "=": () => zoomBy(0.8),
          "-": () => zoomBy(1.25),
          "0": () => setCam(null),
        };
        if (k[e.key]) {
          e.preventDefault();
          k[e.key]();
        }
      }}
      onPointerMove={onMoveEvt}
      onPointerUp={onUp}
      onPointerCancel={() => {
        setDrag(null);
        setWire(null);
        pan.current = null;
        setPanning(false);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData("application/x-system101-item");
        if (!id) return;
        const p = toSvg(e.clientX, e.clientY);
        onDropItem(id, toLayout(p.x, p.y + 10));
      }}
    >
      <defs>
        <radialGradient id="iso-shadow">
          <stop offset="0" stopColor="var(--iso-shadow)" />
          <stop offset="1" stopColor="var(--iso-shadow)" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="lab-pkt" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--mat-network) 30%, white)" }} />
          <stop offset="1" style={{ stopColor: "var(--mat-network)" }} />
        </radialGradient>
        <radialGradient id="lab-pkt-bad" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--mat-down) 30%, white)" }} />
          <stop offset="1" style={{ stopColor: "var(--mat-down)" }} />
        </radialGradient>
      </defs>
      <rect x={-20000} y={-20000} width={40000} height={40000} fill="transparent" data-export="skip" />
      <path d={floor} stroke="var(--stage-line)" strokeWidth={1} fill="none" pointerEvents="none" data-export="skip" />

      <g data-export="content">
      {/* wires */}
      <g fill="none" strokeLinecap="round">
        {design.edges.map((e) => {
          const a = byId.get(e.from), b = byId.get(e.to);
          if (!a || !b) return null;
          const d = wirePath(layoutToWorld(a.at), layoutToWorld(b.at));
          const sel = selectedEdge === e.id;
          const r = sim.edges[e.id];
          return (
            <g key={e.id}>
              <path
                d={d}
                stroke="transparent"
                strokeWidth={16}
                style={{ cursor: "pointer" }}
                onPointerDown={(ev) => {
                  ev.stopPropagation();
                  onSelect({ type: "edge", id: e.id });
                }}
              />
              <path d={d} stroke={sel ? "var(--primary)" : "var(--wire)"} strokeWidth={sel ? 8 : 7} opacity={sel ? 0.35 : 0.18} pointerEvents="none" />
              <path
                ref={(el) => {
                  paths.current[e.id] = el;
                }}
                d={d}
                stroke={r?.dropped ? "var(--mat-down)" : sel ? "var(--primary)" : "var(--wire)"}
                strokeWidth={1.6}
                strokeDasharray="2 6"
                pointerEvents="none"
              />
            </g>
          );
        })}
        {wire &&
          (() => {
            const from = byId.get(wire.from);
            if (!from) return null;
            const b = base(from.at);
            return <path d={`M ${b.x} ${b.y - 6} L ${wire.x} ${wire.y}`} stroke="var(--primary)" strokeWidth={2.5} strokeDasharray="6 5" pointerEvents="none" />;
          })()}
      </g>

      {/* nodes */}
      {sorted.map((n) => {
        const w = layoutToWorld(n.at);
        const b = project(w.gx, w.gy);
        const r = sim.nodes[n.id];
        const sel = selectedNode === n.id;
        const label = n.label || n.kind;
        const lw = textWidth(label) + 22;
        const inst = n.config.instances ?? 1;
        return (
          <g key={n.id} onPointerDown={(e) => onNodeDown(e, n.id)} style={{ cursor: tool === "connect" ? "crosshair" : "grab" }}>
            {sel && (
              <ellipse cx={b.x} cy={b.y} rx={62} ry={31} fill="none" stroke="var(--primary)" strokeWidth={2} strokeDasharray="6 4" data-export="skip" />
            )}
            <IsoNode kind={n.kind} gx={w.gx} gy={w.gy} state={r?.state ?? "idle"} look={itemOf(n).look} />
            {inst > 1 && (
              <g transform={`translate(${b.x - 46} ${b.y - 44})`}>
                <rect x={-13} y={-10} width={26} height={20} rx={6} fill="var(--surface)" stroke="var(--line-strong)" />
                <text textAnchor="middle" dominantBaseline="middle" fontSize={11} fontWeight={600} fill="var(--fg)" style={{ fontFamily: "var(--font-mono)" }}>
                  ×{inst}
                </text>
              </g>
            )}
            {r && r.load > 0 && Number.isFinite(r.capacity) && r.capacity > 0 && (
              <g transform={`translate(${b.x} ${b.y - 92})`}>
                <rect
                  x={-22}
                  y={-10}
                  width={44}
                  height={20}
                  rx={10}
                  fill={r.utilization >= 1 ? "var(--failure-fill)" : r.utilization >= 0.9 ? "var(--warning-fill)" : "var(--surface)"}
                  stroke="var(--line-strong)"
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill={r.utilization >= 1 ? "var(--failure)" : r.utilization >= 0.9 ? "var(--warning)" : "var(--fg)"}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {pct(r.utilization)}
                </text>
              </g>
            )}
            <g transform={`translate(${b.x} ${b.y + 40})`}>
              <rect x={-lw / 2} y={-12} width={lw} height={24} rx={8} fill={sel ? "var(--primary-soft)" : "var(--surface)"} stroke={sel ? "var(--primary)" : "var(--line-strong)"} />
              <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fontWeight={500} fill="var(--fg)" style={{ fontFamily: "var(--font-display)" }}>
                {label}
              </text>
            </g>
            <rect x={b.x - 56} y={b.y - 84} width={112} height={118} fill="transparent" />
            {sel && tool === "move" && (
              <g
                transform={`translate(${b.x + 54} ${b.y - 18})`}
                data-export="skip"
                onPointerDown={(e) => onPortDown(e, n.id)}
                style={{ cursor: "crosshair" }}
              >
                <circle r={11} fill="var(--primary-fill)" stroke="var(--surface)" strokeWidth={2} />
                <path d="M -4 0 L 4 0 M 1 -3 L 4 0 L 1 3" stroke="var(--primary-on)" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );
      })}

      </g>

      {/* packets */}
      <g pointerEvents="none" data-export="skip">
        {packets.map((p) => (
          <g
            key={p.key}
            ref={(el) => {
              dots.current[p.key] = el;
            }}
            opacity={0}
          >
            <ellipse cy={6} rx={6} ry={2.5} fill="var(--iso-shadow)" />
            <circle cy={-5} r={6} fill={p.dropped ? "url(#lab-pkt-bad)" : "url(#lab-pkt)"} />
          </g>
        ))}
      </g>
    </svg>
    {navigable && (
      <div title={tl("panHint")} className="absolute end-3 top-1/2 flex -translate-y-1/2 flex-col items-center gap-1 rounded-2xl border border-line bg-surface/95 p-1 shadow-float backdrop-blur">
        <button type="button" className={zoomBtn} onClick={() => zoomBy(0.8)} aria-label={tl("zoomIn")} title={`${tl("zoomIn")} (+)`}>
          <Plus className="h-4 w-4" aria-hidden />
        </button>
        <span className="font-mono text-[11px] tabular-nums text-muted" aria-live="polite">{zoomPct}%</span>
        <button type="button" className={zoomBtn} onClick={() => zoomBy(1.25)} aria-label={tl("zoomOut")} title={`${tl("zoomOut")} (-)`}>
          <Minus className="h-4 w-4" aria-hidden />
        </button>
        <span className="my-0.5 h-px w-6 bg-line" aria-hidden />
        <button type="button" className={zoomBtn} onClick={() => setCam(null)} aria-label={tl("fitView")} title={`${tl("fitView")} (0)`}>
          <Maximize className="h-4 w-4" aria-hidden />
        </button>
      </div>
    )}
    </>
  );
}

const zoomBtn = "flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-fg transition-colors hover:bg-surface-2";
