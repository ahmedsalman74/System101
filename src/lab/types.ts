import type { L10n, NodeKind, NodeState } from "@/content/types";

export interface LabNodeConfig {
  /** Identical copies behind this component (servers, workers, LB pair, DB primary + replicas …). */
  instances?: number;
  /** Cache / CDN hit ratio, 0–1. */
  hitRatio?: number;
  /** Simulate this component being down. */
  failed?: boolean;
  /** Sources only: network round-trip from these users to the first hop, ms. */
  rtt?: number;
}

export interface LabNode {
  id: string;
  kind: NodeKind;
  /** Layout [column, row] like lessons. */
  at: [number, number];
  label: string;
  /** Library item this node was made from (e.g. "aws-lambda"); absent for generic ones. */
  variant?: string;
  config: LabNodeConfig;
  /** Challenges: part of the scenario, can't be deleted. */
  locked?: boolean;
}

export interface LabEdge {
  id: string;
  from: string;
  to: string;
}

export interface Design {
  version: 1;
  name: string;
  /** Incoming requests per second, split across all user/client sources. */
  traffic: number;
  nodes: LabNode[];
  edges: LabEdge[];
}

export interface KindSpec {
  kind: NodeKind;
  name: L10n;
  blurb: L10n;
  /** Requests/second one instance can handle. Infinity = not a bottleneck. */
  capacity: number;
  /** Service time per request, ms. */
  latency: number;
  /** Monthly $ per instance. */
  cost: number;
  role: "source" | "router" | "compute" | "cache" | "store" | "queue";
  /** Health-aware routers skip failed targets. */
  healthAware?: boolean;
  /** Fully managed / globally redundant: not part of single-failure tests. */
  managed?: boolean;
  defaults: LabNodeConfig;
}

export interface NodeResult {
  load: number;
  served: number;
  dropped: number;
  capacity: number;
  utilization: number;
  state: NodeState;
  latency: number;
  backlog: number;
}

export interface SimResult {
  nodes: Record<string, NodeResult>;
  edges: Record<string, { load: number; dropped: boolean }>;
  throughput: number;
  errorRate: number;
  /** Estimated p95 response latency, ms. */
  p95: number;
  cost: number;
  /** Requests/second piling up in queues. */
  backlog: number;
  issues: Issue[];
}

export type Issue =
  | { type: "no-source" }
  | { type: "overloaded"; node: string; utilization: number }
  | { type: "failed"; node: string }
  | { type: "dead-end"; node: string }
  | { type: "backlog"; node: string; rate: number };
