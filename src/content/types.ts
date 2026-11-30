/**
 * Lesson content model.
 *
 * A lesson is pure data: nodes on an isometric layout grid, edges between
 * them, and an ordered list of steps that say what is visible, which node is
 * in which state, and which packets flow along which edges. The lesson engine
 * (src/components/learn + src/components/iso) turns this into the interactive
 * lesson, so adding a lesson never needs new components.
 */

export type L10n = { en: string; ar: string };

export type NodeKind =
  | "client"
  | "users"
  | "dns"
  | "server"
  | "database"
  | "cache"
  | "loadbalancer"
  | "queue"
  | "worker"
  | "cdn"
  | "gateway";

export type NodeState =
  | "idle"
  | "active"
  | "overloaded"
  | "failed"
  | "recovering"
  | "scaling";

export type FlowKind =
  | "request"
  | "response"
  | "handshake"
  | "replication"
  | "event";

export type StepTag =
  | "problem"
  | "concept"
  | "insight"
  | "tradeoff"
  | "failure"
  | "solution";

export type Level = "beginner" | "intermediate" | "advanced";

export interface LessonNode {
  id: string;
  kind: NodeKind;
  /** Screen-aligned layout position: [column, row]. 1 column ≈ 64px, 1 row ≈ 32px. */
  at: [number, number];
  label: L10n;
}

export interface LessonEdge {
  id: string;
  from: string;
  to: string;
  /** How the wire is drawn on the iso floor. Defaults to "straight". */
  route?: "straight" | "elbow";
}

export interface Flow {
  edge: string;
  kind: FlowKind;
  /** Travel from edge.to back to edge.from. */
  reverse?: boolean;
  /** Sequence slot: flows with a higher slot start later. Default 0. */
  at?: number;
  /** Packets in this burst. Default 1. */
  count?: number;
  /** The packet never arrives (dropped at the far end). */
  dropped?: boolean;
}

export interface Callout {
  node: string;
  text: L10n;
  tone?: "neutral" | "primary" | "warning" | "failure" | "concept";
}

export interface Step {
  id: string;
  tag: StepTag;
  /** Very short label for the timeline (2–3 words). */
  label: L10n;
  title: L10n;
  /** Paragraphs. Supports `code` and **bold**. */
  body: { en: string[]; ar: string[] };
  keyIdea?: L10n;
  /** Visible nodes. Omit to show every node. */
  show?: string[];
  /** Nodes to highlight; everything else is dimmed. */
  focus?: string[];
  states?: Record<string, NodeState>;
  flows?: Flow[];
  callouts?: Callout[];
  /** Edges hidden in this step even if both ends are visible. */
  hideEdges?: string[];
  /** Values for lesson.metrics, by metric id. */
  metrics?: Record<string, string>;
}

export interface MetricDef {
  id: string;
  label: L10n;
}

export type ModuleId =
  | "foundations"
  | "scalability"
  | "data"
  | "async"
  | "distributed"
  | "architecture"
  | "reliability"
  | "security"
  | "real-world";

export interface Lesson {
  slug: string;
  module: ModuleId;
  level: Level;
  minutes: number;
  title: L10n;
  summary: L10n;
  outcomes: L10n[];
  metrics?: MetricDef[];
  nodes: LessonNode[];
  edges: LessonEdge[];
  steps: Step[];
}

export interface CourseModule {
  id: ModuleId;
  number: string;
  title: L10n;
  /** Lesson slugs in order. Empty = on the roadmap, not yet written. */
  lessons: string[];
  /** Planned topics, shown for locked modules. */
  planned?: L10n;
}
