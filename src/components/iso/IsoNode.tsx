"use client";

import { memo } from "react";
import type { NodeKind, NodeState } from "@/content/types";
import { isoBox, isoCylinder, isoEllipse, project } from "@/engine/iso";
import type { Look, Shape as ExtraShape } from "@/lab/library";

/* ------------------------------------------------------------ materials */

const MATERIAL: Record<NodeKind, string> = {
  client: "var(--mat-client)",
  users: "var(--mat-client)",
  server: "var(--mat-compute)",
  worker: "var(--mat-compute)",
  database: "var(--mat-data)",
  cache: "var(--mat-data)",
  loadbalancer: "var(--mat-network)",
  dns: "var(--mat-network)",
  cdn: "var(--mat-network)",
  gateway: "var(--mat-network)",
  queue: "var(--mat-queue)",
};

const STATE_MATERIAL: Partial<Record<NodeState, string>> = {
  overloaded: "var(--mat-network)",
  failed: "var(--mat-down)",
  recovering: "var(--mat-queue)",
};

/** Lit faces of a material: light from the upper-left. */
const faces = (m: string) => ({
  top: `color-mix(in oklab, ${m} 70%, white)`,
  left: m,
  right: `color-mix(in oklab, ${m} 68%, black)`,
  hi: `color-mix(in oklab, ${m} 35%, white)`,
  deep: `color-mix(in oklab, ${m} 45%, black)`,
});
type Faces = ReturnType<typeof faces>;

const EDGE = "var(--iso-edge)";

function Box({
  gx, gy, w, d, h, z0 = 0, f,
}: { gx: number; gy: number; w: number; d: number; h: number; z0?: number; f: Faces }) {
  const b = isoBox(gx, gy, w, d, h, z0);
  return (
    <g strokeLinejoin="round">
      <polygon points={b.left} style={{ fill: f.left }} stroke={EDGE} strokeWidth={0.75} />
      <polygon points={b.right} style={{ fill: f.right }} stroke={EDGE} strokeWidth={0.75} />
      <polygon points={b.top} style={{ fill: f.top, stroke: f.hi }} strokeWidth={1} />
    </g>
  );
}

function Cylinder({
  gx, gy, r, h, z0 = 0, f, rings = 0,
}: { gx: number; gy: number; r: number; h: number; z0?: number; f: Faces; rings?: number }) {
  const c = isoCylinder(gx, gy, r, h, z0);
  const gradId = `cyl-${Math.round(c.base.cx)}-${Math.round(c.base.cy)}`;
  return (
    <g>
      <defs>
        <linearGradient id={gradId} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: f.left }} />
          <stop offset="0.55" style={{ stopColor: f.left }} />
          <stop offset="1" style={{ stopColor: f.right }} />
        </linearGradient>
      </defs>
      <path d={c.body} fill={`url(#${gradId})`} stroke={EDGE} strokeWidth={0.75} />
      {Array.from({ length: rings }, (_, i) => {
        const y = c.base.cy - ((i + 1) * h) / (rings + 1);
        return (
          <path
            key={i}
            d={`M ${c.base.cx - c.base.rx} ${y} A ${c.base.rx} ${c.base.ry} 0 0 0 ${c.base.cx + c.base.rx} ${y}`}
            fill="none"
            style={{ stroke: f.hi }}
            strokeWidth={1.4}
            opacity={0.75}
          />
        );
      })}
      <ellipse cx={c.top.cx} cy={c.top.cy} rx={c.top.rx} ry={c.top.ry} style={{ fill: f.top, stroke: f.hi }} strokeWidth={1} />
    </g>
  );
}

function Shape({ kind, gx, gy, f }: { kind: NodeKind; gx: number; gy: number; f: Faces }) {
  const z = 7; // slab height
  switch (kind) {
    case "server":
      return (
        <g>
          {[0, 13, 26].map((dz) => (
            <Box key={dz} gx={gx} gy={gy} w={0.95} d={0.95} h={11} z0={z + dz} f={f} />
          ))}
          {[z + 5.5, z + 18.5, z + 31.5].map((lz) => {
            const a = project(gx - 0.36, gy + 0.475, lz);
            const b = project(gx + 0.05, gy + 0.475, lz);
            const led = project(gx + 0.28, gy + 0.475, lz);
            return (
              <g key={lz}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} style={{ stroke: f.deep }} strokeWidth={2} strokeLinecap="round" />
                <circle cx={led.x} cy={led.y} r={1.9} fill="var(--mat-queue)" />
              </g>
            );
          })}
        </g>
      );
    case "worker": {
      const top = isoBox(gx, gy, 0.85, 0.85, 22, z).topCenter;
      return (
        <g>
          <Box gx={gx} gy={gy} w={0.85} d={0.85} h={22} z0={z} f={f} />
          <g transform={`translate(${top.x} ${top.y}) scale(1 0.5)`}>
            <circle r={9} fill="none" style={{ stroke: f.deep }} strokeWidth={2.2} />
            <path d="M -9 0 L 9 0 M 0 -9 L 0 9" style={{ stroke: f.deep }} strokeWidth={2.2} strokeLinecap="round" />
          </g>
        </g>
      );
    }
    case "database":
      return <Cylinder gx={gx} gy={gy} r={0.46} h={34} z0={z} f={f} rings={2} />;
    case "cache": {
      const c = isoBox(gx, gy, 0.85, 0.85, 24, z).topCenter;
      return (
        <g>
          <Box gx={gx} gy={gy} w={0.85} d={0.85} h={24} z0={z} f={f} />
          <path
            d={`M ${c.x + 2} ${c.y - 7} L ${c.x - 5} ${c.y + 1} L ${c.x} ${c.y + 1} L ${c.x - 2} ${c.y + 7} L ${c.x + 5} ${c.y - 1} L ${c.x} ${c.y - 1} Z`}
            fill="#ffffff"
            opacity={0.95}
          />
        </g>
      );
    }
    case "loadbalancer": {
      const e = isoEllipse(gx, gy, 0.3, z + 13);
      return (
        <g>
          <Cylinder gx={gx} gy={gy} r={0.62} h={13} z0={z} f={f} />
          <g stroke="#ffffff" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.95}>
            <path d={`M ${e.cx - 14} ${e.cy} L ${e.cx + 12} ${e.cy - 6}`} />
            <path d={`M ${e.cx - 14} ${e.cy} L ${e.cx + 14} ${e.cy}`} />
            <path d={`M ${e.cx - 14} ${e.cy} L ${e.cx + 12} ${e.cy + 6}`} />
          </g>
        </g>
      );
    }
    case "queue":
      return (
        <g>
          {[-0.42, 0, 0.42].map((o, i) => (
            <Box key={o} gx={gx + o} gy={gy} w={0.32} d={0.8} h={13 + i * 5} z0={z} f={f} />
          ))}
        </g>
      );
    case "dns":
      return (
        <g>
          <Box gx={gx} gy={gy} w={0.8} d={0.8} h={24} z0={z} f={f} />
          {[z + 8, z + 13, z + 18].map((lz) => {
            const a = project(gx - 0.28, gy + 0.4, lz);
            const b = project(gx + 0.28, gy + 0.4, lz);
            return <line key={lz} x1={a.x} y1={a.y} x2={b.x} y2={b.y} style={{ stroke: f.deep }} strokeWidth={1.6} strokeLinecap="round" />;
          })}
        </g>
      );
    case "cdn": {
      const c = project(gx, gy, z + 32);
      const gid = `globe-${Math.round(c.x)}-${Math.round(c.y)}`;
      return (
        <g>
          <Cylinder gx={gx} gy={gy} r={0.18} h={12} z0={z} f={f} />
          <defs>
            <radialGradient id={gid} cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" style={{ stopColor: f.hi }} />
              <stop offset="0.6" style={{ stopColor: f.left }} />
              <stop offset="1" style={{ stopColor: f.right }} />
            </radialGradient>
          </defs>
          <circle cx={c.x} cy={c.y} r={20} fill={`url(#${gid})`} stroke={EDGE} strokeWidth={0.75} />
          <ellipse cx={c.x} cy={c.y} rx={20} ry={7} fill="none" stroke="#ffffff" strokeWidth={1} opacity={0.7} />
          <ellipse cx={c.x} cy={c.y} rx={8} ry={20} fill="none" stroke="#ffffff" strokeWidth={1} opacity={0.7} />
        </g>
      );
    }
    case "gateway":
      return (
        <g>
          <Box gx={gx - 0.3} gy={gy} w={0.22} d={0.7} h={24} z0={z} f={f} />
          <Box gx={gx + 0.3} gy={gy} w={0.22} d={0.7} h={24} z0={z} f={f} />
          <Box gx={gx} gy={gy} w={0.95} d={0.7} h={7} z0={z + 24} f={f} />
        </g>
      );
    case "client": {
      const A = project(gx - 0.48, gy - 0.3, z + 4);
      const B = project(gx + 0.48, gy - 0.3, z + 4);
      const h = 30;
      const i = 3.5;
      return (
        <g>
          <Box gx={gx} gy={gy} w={0.96} d={0.66} h={4} z0={z} f={f} />
          <polygon
            points={`${A.x},${A.y} ${B.x},${B.y} ${B.x},${B.y - h} ${A.x},${A.y - h}`}
            style={{ fill: f.right }}
            stroke={EDGE}
            strokeWidth={0.75}
            strokeLinejoin="round"
          />
          <polygon
            points={`${A.x + i},${A.y - i + 1.5} ${B.x - i},${B.y - i - 1.5} ${B.x - i},${B.y - h + i} ${A.x + i},${A.y - h + i + 3.5}`}
            fill="var(--mat-compute)"
            opacity={0.9}
          />
        </g>
      );
    }
    case "users":
      return (
        <g>
          {[
            [-0.28, -0.22],
            [0.25, -0.18],
            [0, 0.26],
          ].map(([ox, oy], k) => {
            const head = project(gx + ox, gy + oy, z + 23);
            const pf = k === 2 ? faces("var(--mat-compute)") : f;
            return (
              <g key={k}>
                <Cylinder gx={gx + ox} gy={gy + oy} r={0.15} h={15} z0={z} f={pf} />
                <circle cx={head.x} cy={head.y} r={5.8} style={{ fill: pf.top }} stroke={EDGE} strokeWidth={0.75} />
              </g>
            );
          })}
        </g>
      );
  }
}

/** Shapes for library components that aren't one of the 11 base kinds. */
function ExtraShapeView({ shape, gx, gy, f }: { shape: ExtraShape; gx: number; gy: number; f: Faces }) {
  const z = 7;
  switch (shape) {
    case "function": {
      const top = isoBox(gx, gy, 0.8, 0.8, 26, z).topCenter;
      return (
        <g>
          <Box gx={gx} gy={gy} w={0.8} d={0.8} h={26} z0={z} f={f} />
          <path
            d={`M ${top.x - 7} ${top.y - 3} L ${top.x - 1} ${top.y - 3} L ${top.x - 4} ${top.y + 4} L ${top.x + 7} ${top.y - 5} L ${top.x + 1} ${top.y - 5} L ${top.x + 4} ${top.y - 10} Z`}
            style={{ fill: f.deep }}
          />
        </g>
      );
    }
    case "bucket": {
      const rim = isoEllipse(gx, gy, 0.56, z + 26);
      return (
        <g>
          <Cylinder gx={gx} gy={gy} r={0.42} h={26} z0={z} f={f} rings={1} />
          <ellipse cx={rim.cx} cy={rim.cy} rx={rim.rx} ry={rim.ry} style={{ fill: f.hi, stroke: f.right }} strokeWidth={1.2} />
          <ellipse cx={rim.cx} cy={rim.cy + 1} rx={rim.rx * 0.78} ry={rim.ry * 0.7} style={{ fill: f.right }} opacity={0.55} />
        </g>
      );
    }
    case "container":
      return (
        <g>
          {[
            [-0.24, -0.24, 0], [0.24, -0.24, 0], [-0.24, 0.24, 0], [0.24, 0.24, 0], [0, 0, 13],
          ].map(([ox, oy, dz], k) => (
            <Box key={k} gx={gx + ox} gy={gy + oy} w={0.42} d={0.42} h={12} z0={z + dz} f={f} />
          ))}
        </g>
      );
    case "stream":
      return (
        <g>
          {[-0.36, 0, 0.36].map((o, k) => (
            <Box key={o} gx={gx + o} gy={gy} w={0.26} d={1.15} h={8 + (k === 1 ? 6 : 0)} z0={z + (k === 1 ? 0 : 3)} f={f} />
          ))}
        </g>
      );
    case "warehouse":
      return (
        <g>
          {[0, 9, 18].map((dz, k) => (
            <Cylinder key={dz} gx={gx} gy={gy} r={0.58 - k * 0.06} h={8} z0={z + dz} f={f} />
          ))}
        </g>
      );
    case "search": {
      const ring = isoEllipse(gx, gy, 0.62, z + 22);
      return (
        <g>
          <Cylinder gx={gx} gy={gy} r={0.4} h={28} z0={z} f={f} rings={2} />
          <ellipse cx={ring.cx} cy={ring.cy} rx={ring.rx} ry={ring.ry} fill="none" style={{ stroke: f.deep }} strokeWidth={3} />
        </g>
      );
    }
    case "shield": {
      const a = project(gx - 0.4, gy, z + 2);
      const c = project(gx + 0.4, gy, z + 2);
      const t = project(gx, gy, z + 34);
      const mid = project(gx, gy, z + 2);
      return (
        <g strokeLinejoin="round">
          <Box gx={gx} gy={gy} w={0.9} d={0.5} h={4} z0={z} f={f} />
          <path d={`M ${a.x} ${a.y - 24} Q ${a.x} ${a.y} ${mid.x} ${mid.y + 4} L ${mid.x} ${t.y} Z`} style={{ fill: f.left }} stroke={EDGE} strokeWidth={0.75} />
          <path d={`M ${c.x} ${c.y - 24} Q ${c.x} ${c.y} ${mid.x} ${mid.y + 4} L ${mid.x} ${t.y} Z`} style={{ fill: f.right }} stroke={EDGE} strokeWidth={0.75} />
          <path d={`M ${a.x} ${a.y - 24} Q ${mid.x} ${t.y - 6} ${mid.x} ${t.y} Q ${mid.x} ${t.y - 6} ${c.x} ${c.y - 24}`} fill="none" style={{ stroke: f.hi }} strokeWidth={1.5} />
        </g>
      );
    }
  }
}

export interface IsoNodeProps {
  kind: NodeKind;
  gx: number;
  gy: number;
  state: NodeState;
  /** Library component appearance (shape, material, provider tag). */
  look?: Look;
}

const SLAB: Faces = {
  top: "var(--slab-top)",
  left: "var(--slab-left)",
  right: "var(--slab-right)",
  hi: "var(--slab-top)",
  deep: "var(--slab-right)",
};

export const IsoNode = memo(function IsoNode({ kind, gx, gy, state, look }: IsoNodeProps) {
  const mat = STATE_MATERIAL[state] ?? look?.material ?? MATERIAL[kind];
  const f = faces(mat);
  const halo = isoEllipse(gx, gy, 1.02, 0);
  const shadow = isoEllipse(gx + 0.12, gy + 0.12, 0.95, 0);
  const badgeAt = project(gx + 0.55, gy - 0.55, 54);
  const showHalo = state !== "idle";

  return (
    <g className={state === "overloaded" ? "iso-shake" : undefined}>
      <ellipse cx={shadow.cx} cy={shadow.cy + 3} rx={shadow.rx} ry={shadow.ry} fill="url(#iso-shadow)" />
      {showHalo && (
        <ellipse
          className={state === "failed" ? undefined : "iso-pulse"}
          cx={halo.cx}
          cy={halo.cy}
          rx={halo.rx}
          ry={halo.ry}
          style={{ fill: `color-mix(in oklab, ${mat} 22%, transparent)`, stroke: mat }}
          strokeWidth={1.5}
          strokeDasharray={state === "scaling" || state === "recovering" ? "5 5" : undefined}
        />
      )}
      <Box gx={gx} gy={gy} w={1.5} d={1.5} h={7} f={SLAB} />
      {/* status strip along the slab's front-left edge */}
      {(() => {
        const a = project(gx - 0.6, gy + 0.75, 3.5);
        const b = project(gx + 0.6, gy + 0.75, 3.5);
        return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} style={{ stroke: look?.accent && state === "idle" ? look.accent : mat }} strokeWidth={2.5} strokeLinecap="round" opacity={0.9} />;
      })()}
      <g opacity={state === "failed" ? 0.6 : state === "scaling" ? 0.85 : 1}>
        {look?.shape ? <ExtraShapeView shape={look.shape} gx={gx} gy={gy} f={f} /> : <Shape kind={kind} gx={gx} gy={gy} f={f} />}
      </g>
      {look?.glyph && (() => {
        const p = project(gx - 0.1, gy + 0.75, 4);
        const w = Math.max(16, look.glyph.length * 6.4 + 8);
        return (
          <g transform={`translate(${p.x} ${p.y})`} pointerEvents="none">
            <rect x={-w / 2} y={-8} width={w} height={14} rx={4} style={{ fill: look.accent ?? "var(--surface)" }} stroke="var(--iso-edge)" strokeWidth={0.75} />
            <text textAnchor="middle" dominantBaseline="middle" y={-1} fontSize={9} fontWeight={700} style={{ fill: look.ink ?? "var(--fg)", fontFamily: "var(--font-mono)" }}>
              {look.glyph}
            </text>
          </g>
        );
      })()}
      {(state === "failed" || state === "scaling" || state === "recovering") && (
        <g transform={`translate(${badgeAt.x} ${badgeAt.y})`}>
          <circle r={9.5} style={{ fill: mat }} stroke="var(--surface)" strokeWidth={2} />
          {state === "failed" && (
            <path d="M -3.5 -3.5 L 3.5 3.5 M 3.5 -3.5 L -3.5 3.5" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
          )}
          {state === "scaling" && <path d="M -4 0 L 4 0 M 0 -4 L 0 4" stroke="#fff" strokeWidth={2} strokeLinecap="round" />}
          {state === "recovering" && (
            <path d="M -4 0.5 L -1 3.5 L 4.5 -3" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </g>
      )}
    </g>
  );
});
