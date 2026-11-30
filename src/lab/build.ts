import type { NodeKind } from "@/content/types";
import type { Design, LabEdge, LabNode, LabNodeConfig } from "./types";
import { getItem } from "./library";

/** Small helpers for writing designs by hand (templates, challenges, tests). */
export const node = (
  id: string,
  kind: NodeKind,
  at: [number, number],
  label: string,
  config: LabNodeConfig = {},
  locked = false,
): LabNode => ({ id, kind, at, label, config, ...(locked ? { locked } : {}) });

export const edge = (from: string, to: string): LabEdge => ({ id: `${from}-${to}`, from, to });

export const design = (name: string, traffic: number, nodes: LabNode[], edges: LabEdge[]): Design => ({
  version: 1,
  name,
  traffic,
  nodes,
  edges,
});

/** Deep copy so callers can mutate freely. */
export const clone = <T,>(d: T): T => JSON.parse(JSON.stringify(d)) as T;

/** Validates untrusted JSON (saved designs, imports, challenge submissions). */
export function parseDesign(raw: unknown): Design | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Partial<Design>;
  if (!Array.isArray(d.nodes) || !Array.isArray(d.edges)) return null;
  if (d.nodes.length > 150 || d.edges.length > 400) return null;
  const kinds = new Set<string>([
    "client", "users", "dns", "server", "database", "cache", "loadbalancer", "queue", "worker", "cdn", "gateway",
  ]);
  const nodes: LabNode[] = [];
  for (const n of d.nodes as LabNode[]) {
    if (!n || typeof n.id !== "string" || !kinds.has(n.kind)) return null;
    if (!Array.isArray(n.at) || n.at.length !== 2 || !n.at.every((v) => Number.isFinite(v))) return null;
    const c = (n.config ?? {}) as LabNodeConfig;
    nodes.push({
      id: n.id.slice(0, 40),
      kind: n.kind,
      at: [Math.max(-24, Math.min(48, n.at[0])), Math.max(-24, Math.min(24, n.at[1]))],
      label: String(n.label ?? "").slice(0, 32),
      ...(typeof n.variant === "string" && getItem(n.variant)?.kind === n.kind && n.variant !== n.kind ? { variant: n.variant } : {}),
      config: {
        instances: c.instances == null ? undefined : Math.max(1, Math.min(50, Math.round(Number(c.instances) || 1))),
        hitRatio: c.hitRatio == null ? undefined : Math.max(0, Math.min(0.99, Number(c.hitRatio) || 0)),
        failed: !!c.failed,
        rtt: c.rtt == null ? undefined : Math.max(0, Math.min(400, Number(c.rtt) || 0)),
      },
      ...(n.locked ? { locked: true } : {}),
    });
  }
  const ids = new Set(nodes.map((n) => n.id));
  const edges: LabEdge[] = (d.edges as LabEdge[])
    .filter((e) => e && ids.has(e.from) && ids.has(e.to) && e.from !== e.to)
    .map((e) => ({ id: String(e.id).slice(0, 90), from: e.from, to: e.to }));
  return {
    version: 1,
    name: String(d.name ?? "Untitled").slice(0, 60),
    traffic: Math.max(0, Math.min(200_000, Number(d.traffic) || 0)),
    nodes,
    edges,
  };
}
