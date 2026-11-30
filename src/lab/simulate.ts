import type { NodeState } from "@/content/types";
import { CATALOG } from "./catalog";
import { nodeSpec } from "./library";
import type { Design, Issue, LabNode, NodeResult, SimResult } from "./types";

/**
 * Steady-state traffic model for a design. Deterministic, synchronous and
 * cheap (runs on every edit). Educational, not a benchmark:
 * - sources split the traffic evenly;
 * - a component serves up to capacity × instances; the rest is dropped (errors);
 * - health-aware routers (LB, gateway, DNS) skip failed targets, everything else doesn't;
 * - callers try caches first and only send misses to the rest (cache-aside);
 * - caches with their own upstream (CDN → origin) forward misses themselves;
 * - queues pass on what consumers can take and buffer the rest (backlog, not errors);
 * - latency grows sharply as utilisation approaches 100%.
 */

interface Options {
  /** Remove one instance of this node (chaos test). */
  failInstance?: string;
}

const HOP_MS = 1;

export function instancesOf(n: LabNode): number {
  return Math.max(1, Math.round(n.config.instances ?? CATALOG[n.kind].defaults.instances ?? 1));
}

export function simulate(design: Design, opts: Options = {}): SimResult {
  const nodes = new Map(design.nodes.map((n) => [n.id, n]));
  const out = new Map<string, string[]>();
  const incoming = new Map<string, number>();
  for (const n of design.nodes) {
    out.set(n.id, []);
    incoming.set(n.id, 0);
  }
  const edgeId = new Map<string, string>();
  for (const e of design.edges) {
    if (!nodes.has(e.from) || !nodes.has(e.to) || e.from === e.to) continue;
    out.get(e.from)!.push(e.to);
    incoming.set(e.to, (incoming.get(e.to) ?? 0) + 1);
    edgeId.set(`${e.from}>${e.to}`, e.id);
  }

  const spec = (id: string) => nodeSpec(nodes.get(id)!);
  const inst = (id: string) => {
    const n = nodes.get(id)!;
    if (spec(id).role === "source") return 1;
    return instancesOf(n) - (opts.failInstance === id ? 1 : 0);
  };
  const failed = (id: string) => !!nodes.get(id)!.config.failed || inst(id) <= 0;
  const cap = (id: string) => (failed(id) ? 0 : spec(id).capacity * inst(id));
  const hit = (id: string) => Math.min(1, Math.max(0, nodes.get(id)!.config.hitRatio ?? spec(id).defaults.hitRatio ?? 0));
  const isCache = (id: string) => spec(id).role === "cache";

  const sources = design.nodes.filter((n) => CATALOG[n.kind].role === "source").map((n) => n.id);
  const load = new Map<string, number>(design.nodes.map((n) => [n.id, 0]));
  const dropped = new Map<string, number>(design.nodes.map((n) => [n.id, 0]));
  const backlog = new Map<string, number>(design.nodes.map((n) => [n.id, 0]));
  const edgeLoad = new Map<string, { load: number; dropped: boolean }>();
  for (const e of design.edges) edgeLoad.set(e.id, { load: 0, dropped: false });

  const send = (from: string, to: string, amount: number) => {
    const id = edgeId.get(`${from}>${to}`);
    if (id) edgeLoad.set(id, { load: (edgeLoad.get(id)?.load ?? 0) + amount, dropped: failed(to) });
    load.set(to, (load.get(to) ?? 0) + amount);
  };

  for (const s of sources) load.set(s, design.traffic / sources.length);

  // Topological order (Kahn). Nodes stuck in cycles are processed last.
  const order: string[] = [];
  const indeg = new Map(incoming);
  const ready = design.nodes.filter((n) => (indeg.get(n.id) ?? 0) === 0).map((n) => n.id);
  while (ready.length) {
    const id = ready.shift()!;
    order.push(id);
    for (const t of out.get(id)!) {
      indeg.set(t, indeg.get(t)! - 1);
      if (indeg.get(t) === 0) ready.push(t);
    }
  }
  for (const n of design.nodes) if (!order.includes(n.id)) order.push(n.id);

  for (const id of order) {
    const L = load.get(id)!;
    const role = spec(id).role;
    const targets = out.get(id)!;
    let served: number;
    if (role === "source") served = L;
    else if (failed(id)) {
      dropped.set(id, L);
      continue;
    } else {
      served = Math.min(L, cap(id));
      dropped.set(id, L - served);
    }
    if (served <= 0) continue;

    if (role === "store") {
      // Store → store wires are replication: show traffic, add no load.
      for (const t of targets) {
        const eid = edgeId.get(`${id}>${t}`);
        if (eid) edgeLoad.set(eid, { load: served * 0.1, dropped: failed(t) });
      }
      continue;
    }

    if (targets.length === 0) {
      if (role === "source" || role === "router") dropped.set(id, (dropped.get(id) ?? 0) + served);
      continue;
    }

    if (role === "queue") {
      const consumers = targets.filter((t) => !failed(t));
      const total = consumers.reduce((s, t) => s + cap(t), 0);
      const pass = Math.min(served, total);
      backlog.set(id, served - pass);
      for (const t of consumers) send(id, t, total ? (pass * cap(t)) / total : 0);
      for (const t of targets.filter(failed)) send(id, t, 0);
      continue;
    }

    if (role === "cache") {
      // Read-through cache (CDN → origin): forward misses upstream.
      const misses = served * (1 - hit(id));
      const live = targets.filter((t) => !failed(t));
      const pool = live.length ? live : targets;
      for (const t of pool) send(id, t, misses / pool.length);
      continue;
    }

    if (role === "router" && spec(id).healthAware) {
      const healthy = targets.filter((t) => !failed(t));
      if (healthy.length === 0) {
        dropped.set(id, (dropped.get(id) ?? 0) + served);
        for (const t of targets) send(id, t, 0);
        continue;
      }
      for (const t of healthy) send(id, t, served / healthy.length);
      for (const t of targets.filter(failed)) send(id, t, 0);
      continue;
    }

    // Generic caller (users, servers, workers, non-health-aware routers): caches first, misses to the rest.
    const caches = targets.filter(isCache);
    const rest = targets.filter((t) => !isCache(t));
    const liveCaches = caches.filter((t) => !failed(t));
    let downstream = served;
    if (liveCaches.length) {
      for (const t of liveCaches) send(id, t, served / liveCaches.length);
      const avgHit = liveCaches.reduce((s, t) => s + hit(t), 0) / liveCaches.length;
      downstream = served * (1 - avgHit);
    }
    for (const t of caches.filter(failed)) send(id, t, 0);
    for (const t of rest) send(id, t, downstream / rest.length);
  }

  // ---- utilisation, state, per-node latency
  const results: Record<string, NodeResult> = {};
  const own = new Map<string, number>();
  for (const n of design.nodes) {
    const L = load.get(n.id)!;
    const c = cap(n.id);
    const s = nodeSpec(n);
    const util = s.role === "source" || !Number.isFinite(c) ? 0 : c > 0 ? L / c : L > 0 ? Infinity : 0;
    let state: NodeState = "idle";
    if (failed(n.id) && s.role !== "source") state = "failed";
    else if (util >= 0.9) state = "overloaded";
    else if (L > 0) state = "active";
    const u = Math.min(util, 1);
    const lat = util >= 1 ? s.latency * 20 : s.latency * (1 + 3 * Math.pow(u, 6));
    own.set(n.id, lat);
    results[n.id] = {
      load: L,
      served: L - dropped.get(n.id)!,
      dropped: dropped.get(n.id)!,
      capacity: c,
      utilization: Number.isFinite(util) ? util : 99,
      state,
      latency: lat,
      backlog: backlog.get(n.id)!,
    };
  }

  // ---- response latency (expected), following where load actually went
  const farRtt = Math.max(0, ...sources.map((s) => nodes.get(s)!.config.rtt ?? CATALOG[nodes.get(s)!.kind].defaults.rtt ?? 0));
  const memo = new Map<string, number>();
  const visiting = new Set<string>();
  const respond = (id: string): number => {
    if (memo.has(id)) return memo.get(id)!;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const role = spec(id).role;
    const targets = out.get(id)!.filter((t) => !failed(t));
    const weighted = (list: string[]) => {
      const total = list.reduce((s, t) => s + (edgeLoad.get(edgeId.get(`${id}>${t}`)!)?.load ?? 0), 0);
      if (!list.length) return 0;
      if (total <= 0) return list.reduce((s, t) => s + respond(t), 0) / list.length;
      return list.reduce((s, t) => s + (respond(t) * (edgeLoad.get(edgeId.get(`${id}>${t}`)!)?.load ?? 0)) / total, 0);
    };
    let r = own.get(id)!;
    if (role === "queue" || role === "store") {
      // async boundary / terminal
    } else if (role === "cache") {
      if (targets.length) r += (1 - hit(id)) * (HOP_MS + farRtt * 0.6 + weighted(targets));
    } else if (role === "source") {
      const rtt = nodes.get(id)!.config.rtt ?? CATALOG[nodes.get(id)!.kind].defaults.rtt ?? 0;
      const ts = out.get(id)!;
      r = ts.length ? ts.reduce((s, t) => s + (spec(t).kind === "cdn" ? Math.min(rtt, 10) : rtt) + respond(t), 0) / ts.length : 0;
    } else {
      const caches = targets.filter(isCache);
      const rest = targets.filter((t) => !isCache(t));
      if (caches.length) {
        const avgHit = caches.reduce((s, t) => s + hit(t), 0) / caches.length;
        r += HOP_MS + weighted(caches) + (1 - avgHit) * (rest.length ? HOP_MS + weighted(rest) : 0);
      } else if (rest.length) r += HOP_MS + weighted(rest);
    }
    visiting.delete(id);
    memo.set(id, r);
    return r;
  };
  const mean = sources.length ? sources.reduce((s, id) => s + respond(id), 0) / sources.length : 0;

  const totalDropped = [...dropped.values()].reduce((a, b) => a + b, 0);
  const errorRate = design.traffic > 0 ? Math.min(1, totalDropped / design.traffic) : 0;
  const cost = design.nodes.reduce((s, n) => (CATALOG[n.kind].role === "source" ? s : s + nodeSpec(n).cost * instancesOf(n)), 0);
  const totalBacklog = [...backlog.values()].reduce((a, b) => a + b, 0);

  const issues: Issue[] = [];
  if (!sources.length) issues.push({ type: "no-source" });
  for (const n of design.nodes) {
    const r = results[n.id];
    const role = CATALOG[n.kind].role;
    if (r.state === "failed") issues.push({ type: "failed", node: n.id });
    else if (r.utilization >= 1) issues.push({ type: "overloaded", node: n.id, utilization: r.utilization });
    if ((role === "source" || role === "router") && out.get(n.id)!.length === 0) issues.push({ type: "dead-end", node: n.id });
    if (r.backlog > 0.5) issues.push({ type: "backlog", node: n.id, rate: r.backlog });
  }

  return {
    nodes: results,
    edges: Object.fromEntries(edgeLoad),
    throughput: Math.max(0, design.traffic - totalDropped),
    errorRate,
    p95: Math.round(mean * 1.6),
    cost,
    backlog: totalBacklog,
    issues,
  };
}

export interface ChaosResult {
  /** Worst error rate when any single instance fails. */
  worst: number;
  results: { node: string; errorRate: number }[];
}

/** Kill one instance of every non-managed component, one at a time. */
export function chaosTest(design: Design): ChaosResult {
  const results = design.nodes
    .filter((n) => !nodeSpec(n).managed && !n.config.failed)
    .map((n) => ({ node: n.id, errorRate: simulate(design, { failInstance: n.id }).errorRate }))
    .sort((a, b) => b.errorRate - a.errorRate);
  return { worst: results[0]?.errorRate ?? 0, results };
}
