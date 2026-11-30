"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle, Cable, CheckCircle2, Hand, Minus, Pause, Play, Plus, Skull, Trash2, Undo2, XCircle, Zap,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { NodeKind } from "@/content/types";
import { t as tx } from "@/content";
import { IsoNode } from "@/components/iso/IsoNode";
import { CATALOG, PALETTE_ORDER } from "@/lab/catalog";
import { chaosTest, simulate, type ChaosResult } from "@/lab/simulate";
import type { Design, Issue, LabNode } from "@/lab/types";
import { isTypingTarget } from "@/lib/hooks";
import { Button, Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { LabCanvas, type Selection, type Tool } from "./LabCanvas";

/* ------------------------------------------------------------- helpers */

export function KindIcon({ kind, className }: { kind: NodeKind; className?: string }) {
  return (
    <svg viewBox="-62 -86 124 112" className={className} aria-hidden>
      <defs>
        <radialGradient id="iso-shadow">
          <stop offset="0" stopColor="var(--iso-shadow)" />
          <stop offset="1" stopColor="var(--iso-shadow)" stopOpacity={0} />
        </radialGradient>
      </defs>
      <IsoNode kind={kind} gx={0} gy={0} state="idle" />
    </svg>
  );
}

const fmt = (locale: string, n: number, digits = 0) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { maximumFractionDigits: digits }).format(n);
const pct = (locale: string, v: number) => `${fmt(locale, v * 100, v < 0.1 && v > 0 ? 1 : 0)}%`;

/* ------------------------------------------------------------- editor */

export interface LabEditorProps {
  initial: Design;
  /** Kinds the palette offers. Default: all. */
  allowed?: NodeKind[];
  /** Fixed traffic (challenges). */
  fixedTraffic?: number;
  /** Rendered above the inspector in the side column. */
  side?: (design: Design) => ReactNode;
  /** Header slots. */
  title: ReactNode;
  actions?: (design: Design) => ReactNode;
  onChange?: (design: Design) => void;
}

export function LabEditor({ initial, allowed, fixedTraffic, side, title, actions, onChange }: LabEditorProps) {
  const t = useTranslations("lab");
  const locale = useLocale();
  const [design, setDesign] = useState<Design>(initial);
  const [selection, setSelection] = useState<Selection>(null);
  const [tool, setTool] = useState<Tool>("move");
  const [playing, setPlaying] = useState(true);
  const [chaos, setChaos] = useState<ChaosResult | null>(null);
  const history = useRef<Design[]>([]);
  const dragStart = useRef<Design | null>(null);

  useEffect(() => {
    setDesign(initial);
    history.current = [];
    setSelection(null);
  }, [initial]);

  const running = useMemo<Design>(
    () => (fixedTraffic != null ? { ...design, traffic: fixedTraffic } : design),
    [design, fixedTraffic],
  );
  const sim = useMemo(() => simulate(running), [running]);

  useEffect(() => {
    onChange?.(design);
    setChaos(null);
  }, [design, onChange]);

  const commit = useCallback((next: Design | ((d: Design) => Design)) => {
    setDesign((d) => {
      history.current.push(d);
      if (history.current.length > 100) history.current.shift();
      return typeof next === "function" ? next(d) : next;
    });
  }, []);

  const undo = useCallback(() => {
    const prev = history.current.pop();
    if (prev) {
      setDesign(prev);
      setSelection(null);
    }
  }, []);

  const freeSpot = (d: Design): [number, number] => {
    const taken = (c: number, r: number) => d.nodes.some((n) => Math.abs(n.at[0] - c) < 2.2 && Math.abs(n.at[1] - r) < 3.5);
    for (let ring = 0; ring < 10; ring++) {
      for (const [c, r] of [[6 + ring * 2.5, 0], [6, -3.5 * ring], [6, 3.5 * ring], [6 + ring * 2.5, -3.5], [6 + ring * 2.5, 3.5]] as [number, number][]) {
        if (c <= 17 && Math.abs(r) <= 7 && !taken(c, r)) return [c, r];
      }
    }
    return [6, 0];
  };

  const addNode = useCallback(
    (kind: NodeKind, at?: [number, number]) => {
      const spec = CATALOG[kind];
      const id = `${kind}-${Math.random().toString(36).slice(2, 7)}`;
      commit((d) => {
        const node: LabNode = { id, kind, at: at ?? freeSpot(d), label: tx(spec.name, locale).toLowerCase(), config: { ...spec.defaults } };
        return { ...d, nodes: [...d.nodes, node] };
      });
      setSelection({ type: "node", id });
    },
    [commit, locale],
  );

  const connect = useCallback(
    (from: string, to: string) => {
      setDesign((d) => {
        if (d.edges.some((e) => (e.from === from && e.to === to) || (e.from === to && e.to === from))) return d;
        history.current.push(d);
        return { ...d, edges: [...d.edges, { id: `${from}-${to}`, from, to }] };
      });
    },
    [],
  );

  const removeSelection = useCallback(() => {
    if (!selection) return;
    if (selection.type === "node") {
      const n = design.nodes.find((m) => m.id === selection.id);
      if (!n || n.locked) return;
      commit((d) => ({
        ...d,
        nodes: d.nodes.filter((m) => m.id !== n.id),
        edges: d.edges.filter((e) => e.from !== n.id && e.to !== n.id),
      }));
    } else {
      commit((d) => ({ ...d, edges: d.edges.filter((e) => e.id !== selection.id) }));
    }
    setSelection(null);
  }, [selection, design.nodes, commit]);

  const updateNode = (id: string, patch: Partial<LabNode> | ((n: LabNode) => Partial<LabNode>)) =>
    commit((d) => ({
      ...d,
      nodes: d.nodes.map((n) => (n.id === id ? { ...n, ...(typeof patch === "function" ? patch(n) : patch) } : n)),
    }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        const el = e.target as HTMLElement;
        if (el.tagName === "INPUT") return;
        e.preventDefault();
        undo();
        return;
      }
      if (isTypingTarget(e)) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeSelection();
      } else if (e.key.toLowerCase() === "c") setTool((x) => (x === "connect" ? "move" : "connect"));
      else if (e.key === "Escape") {
        setTool("move");
        setSelection(null);
      } else if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, removeSelection]);

  const kinds = (allowed ? PALETTE_ORDER.filter((k) => allowed.includes(k)) : PALETTE_ORDER) as NodeKind[];
  const selNode = selection?.type === "node" ? design.nodes.find((n) => n.id === selection.id) : undefined;
  const selEdge = selection?.type === "edge" ? design.edges.find((e) => e.id === selection.id) : undefined;
  const label = (id: string) => design.nodes.find((n) => n.id === id)?.label ?? id;

  const issueText = (i: Issue) => {
    switch (i.type) {
      case "no-source": return t("issue.noSource");
      case "overloaded": return t("issue.overloaded", { node: label(i.node), pct: pct(locale, i.utilization) });
      case "failed": return t("issue.failed", { node: label(i.node) });
      case "dead-end": return t("issue.deadEnd", { node: label(i.node) });
      case "backlog": return t("issue.backlog", { node: label(i.node), n: fmt(locale, i.rate) });
    }
  };

  const toolBtn = (active: boolean) =>
    cn(
      "flex h-10 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors",
      active ? "bg-primary-fill text-primary-on" : "text-fg hover:bg-surface-2",
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* header */}
      <div className="flex flex-wrap items-center gap-3 px-1">
        <div className="min-w-0 flex-1">{title}</div>
        {actions?.(design)}
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[208px_minmax(0,1fr)_320px]">
        {/* palette */}
        <Card className="flex min-h-0 flex-col overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-fg">{t("palette")}</h2>
            <p className="text-xs text-muted">{t("paletteHint")}</p>
          </div>
          <ul className="flex gap-1.5 overflow-x-auto p-2 lg:flex-col lg:overflow-y-auto">
            {kinds.map((k) => (
              <li key={k} className="shrink-0">
                <button
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("application/x-system101-kind", k);
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => addNode(k)}
                  className="flex w-40 cursor-grab items-center gap-2 rounded-xl p-1.5 text-start transition-colors hover:bg-surface-2 active:cursor-grabbing lg:w-full"
                  title={tx(CATALOG[k].blurb, locale)}
                >
                  <span className="h-12 w-12 shrink-0 rounded-lg bg-stage">
                    <KindIcon kind={k} className="h-full w-full" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-fg">{tx(CATALOG[k].name, locale)}</span>
                    <span className="block truncate text-[11px] text-muted">{tx(CATALOG[k].blurb, locale)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        {/* stage */}
        <div className="relative min-h-[420px] overflow-hidden rounded-[var(--radius-card)] border border-line bg-stage shadow-card">
          <LabCanvas
            design={design}
            sim={sim}
            tool={tool}
            selection={selection}
            playing={playing}
            onSelect={setSelection}
            onMove={(id, at, done) => {
              if (!done) {
                dragStart.current ??= design;
                setDesign((d) => ({ ...d, nodes: d.nodes.map((n) => (n.id === id ? { ...n, at } : n)) }));
              } else if (dragStart.current) {
                history.current.push(dragStart.current);
                dragStart.current = null;
              }
            }}
            onConnect={connect}
            onDropKind={(k, at) => addNode(k, at)}
            ariaLabel={t("title")}
            navigable
          />

          {/* tools */}
          <div className="absolute start-3 top-3 flex items-center gap-1 rounded-full border border-line bg-surface/95 p-1 shadow-float backdrop-blur">
            <button type="button" className={toolBtn(tool === "move")} onClick={() => setTool("move")} aria-pressed={tool === "move"}>
              <Hand className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{t("move")}</span>
            </button>
            <button
              type="button"
              className={toolBtn(tool === "connect")}
              onClick={() => setTool((x) => (x === "connect" ? "move" : "connect"))}
              aria-pressed={tool === "connect"}
              title={t("connectHint")}
            >
              <Cable className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{t("connect")}</span>
            </button>
            <span className="mx-0.5 h-6 w-px bg-line" aria-hidden />
            <button type="button" className={toolBtn(false)} onClick={undo} aria-label={t("undo")} title={`${t("undo")} (Ctrl+Z)`}>
              <Undo2 className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              className={cn(toolBtn(false), "disabled:opacity-40")}
              onClick={removeSelection}
              disabled={!selection || !!selNode?.locked}
              aria-label={t("remove")}
              title={t("remove")}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </div>
          {tool === "connect" && (
            <p className="absolute inset-x-0 top-16 mx-auto w-fit rounded-full bg-primary-fill px-3 py-1 text-xs font-semibold text-primary-on shadow-float">
              {t("connectHint")}
            </p>
          )}

          {/* metrics */}
          <dl className="absolute end-3 top-3 flex max-w-[60%] flex-wrap justify-end gap-1.5">
            {[
              { k: "throughput", v: `${fmt(locale, sim.throughput)}/s` },
              { k: "errors", v: pct(locale, sim.errorRate), bad: sim.errorRate > 0.01 },
              { k: "p95", v: `${fmt(locale, sim.p95)} ms`, bad: sim.p95 > 1000 },
              { k: "cost", v: `$${fmt(locale, sim.cost)}` },
              ...(sim.backlog > 0.5 ? [{ k: "backlog", v: `${fmt(locale, sim.backlog)}/s`, bad: true }] : []),
            ].map((m) => (
              <div key={m.k} className="rounded-xl border border-line bg-surface/95 px-2.5 py-1.5 shadow-card backdrop-blur">
                <dt className="text-[11px] font-medium text-muted">{t(`metrics.${m.k}`)}</dt>
                <dd className={cn("font-mono text-[13px] font-semibold tabular-nums", m.bad ? "text-failure" : "text-fg")} dir="ltr">
                  {m.v}
                </dd>
              </div>
            ))}
          </dl>

          {/* traffic */}
          <div className="absolute inset-x-3 bottom-3 mx-auto flex max-w-xl items-center gap-3 rounded-full border border-line bg-surface/95 p-1.5 pe-4 shadow-float backdrop-blur">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary-fill text-primary-on"
              aria-label={playing ? t("pause") : t("play")}
              aria-pressed={!playing}
            >
              {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
            </button>
            <label htmlFor="lab-traffic" className="shrink-0 text-xs font-semibold text-muted">
              {t("traffic")}
            </label>
            {fixedTraffic != null ? (
              <span className="flex-1" />
            ) : (
              <input
                id="lab-traffic"
                type="range"
                min={0}
                max={20000}
                step={100}
                value={design.traffic}
                onChange={(e) => setDesign((d) => ({ ...d, traffic: Number(e.target.value) }))}
                onPointerUp={() => history.current.push(design)}
                className="h-2 min-w-0 flex-1 cursor-pointer accent-[var(--primary-fill)]"
              />
            )}
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-fg" dir="ltr">
              {t("rps", { n: fmt(locale, running.traffic) })}
            </span>
          </div>
        </div>

        {/* side */}
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
          {side?.(design)}

          <Card className="p-4">
            <h2 className="font-display text-sm font-semibold text-fg">{t("inspector")}</h2>
            {selNode ? (
              <NodeInspector
                node={selNode}
                result={sim.nodes[selNode.id]}
                onChange={(patch) => updateNode(selNode.id, patch)}
                onRemove={removeSelection}
              />
            ) : selEdge ? (
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-fg">
                  {t("wire")}: <b>{label(selEdge.from)}</b> → <b>{label(selEdge.to)}</b>
                </p>
                <p className="text-muted">
                  {t("load")}: <span className="font-mono text-fg">{fmt(locale, sim.edges[selEdge.id]?.load ?? 0)}/s</span>
                </p>
                <Button variant="outline" size="sm" onClick={removeSelection}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                  {t("removeWire")}
                </Button>
              </div>
            ) : (
              <p className="mt-2 text-sm leading-6 text-muted">{t("nothingSelected")}</p>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="font-display text-sm font-semibold text-fg">{t("issues")}</h2>
            {sim.issues.length === 0 ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                {t("noIssues")}
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {sim.issues.map((i, k) => (
                  <li key={k}>
                    <button
                      type="button"
                      onClick={() => "node" in i && setSelection({ type: "node", id: i.node })}
                      className="flex w-full items-start gap-2 rounded-lg p-1 text-start text-sm text-fg hover:bg-surface-2"
                    >
                      {i.type === "failed" ? (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-failure" aria-hidden />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                      )}
                      {issueText(i)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-fg">{t("chaos")}</h2>
              <Button variant="outline" size="sm" onClick={() => setChaos(chaosTest(running))}>
                <Skull className="h-4 w-4" aria-hidden />
                {t("chaosRun")}
              </Button>
            </div>
            {chaos &&
              (chaos.worst <= 0.001 ? (
                <p className="mt-3 flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                  {t("chaosSafe")}
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  <p className="text-sm text-fg">
                    {t("chaosWorst", { pct: pct(locale, chaos.worst), node: label(chaos.results[0].node) })}
                  </p>
                  <ul className="space-y-1">
                    {chaos.results
                      .filter((r) => r.errorRate > 0.001)
                      .slice(0, 5)
                      .map((r) => (
                        <li key={r.node} className="flex items-center gap-2 text-xs">
                          <span className="w-24 truncate text-muted">{label(r.node)}</span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                            <span className="block h-full rounded-full bg-failure" style={{ width: `${Math.max(4, r.errorRate * 100)}%` }} />
                          </span>
                          <span className="w-10 text-end font-mono text-fg" dir="ltr">
                            {pct(locale, r.errorRate)}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- inspector */

function NodeInspector({
  node, result, onChange, onRemove,
}: {
  node: LabNode;
  result?: ReturnType<typeof simulate>["nodes"][string];
  onChange: (patch: Partial<LabNode> | ((n: LabNode) => Partial<LabNode>)) => void;
  onRemove: () => void;
}) {
  const t = useTranslations("lab");
  const locale = useLocale();
  const spec = CATALOG[node.kind];
  const isSource = spec.role === "source";
  const instances = node.config.instances ?? 1;
  const [name, setName] = useState(node.label);
  useEffect(() => setName(node.label), [node.id, node.label]);

  return (
    <div className="mt-3 space-y-4">
      <div className="flex items-center gap-3">
        <span className="h-14 w-14 shrink-0 rounded-xl bg-stage">
          <KindIcon kind={node.kind} className="h-full w-full" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">{tx(spec.name, locale)}</p>
          <p className="text-xs leading-5 text-muted">{tx(spec.blurb, locale)}</p>
        </div>
      </div>

      <label className="block">
        <span className="text-xs font-semibold text-muted">{t("name")}</span>
        <input
          value={name}
          maxLength={32}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name !== node.label && onChange({ label: name })}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          className="mt-1 h-10 w-full rounded-xl border border-line bg-surface-2 px-3 text-sm text-fg outline-none focus:border-primary"
        />
      </label>

      {!isSource && (
        <div>
          <span className="text-xs font-semibold text-muted" id={`inst-${node.id}`}>
            {t("instances")}
          </span>
          <div className="mt-1 flex items-center gap-2" role="group" aria-labelledby={`inst-${node.id}`}>
            <Button
              size="icon"
              variant="outline"
              className="h-9 w-9"
              aria-label="−1"
              disabled={instances <= 1}
              onClick={() => onChange((n) => ({ config: { ...n.config, instances: Math.max(1, (n.config.instances ?? 1) - 1) } }))}
            >
              <Minus className="h-4 w-4" aria-hidden />
            </Button>
            <span className="w-10 text-center font-mono text-lg font-semibold text-fg" aria-live="polite">
              {instances}
            </span>
            <Button
              size="icon"
              variant="outline"
              className="h-9 w-9"
              aria-label="+1"
              disabled={instances >= 50}
              onClick={() => onChange((n) => ({ config: { ...n.config, instances: Math.min(50, (n.config.instances ?? 1) + 1) } }))}
            >
              <Plus className="h-4 w-4" aria-hidden />
            </Button>
            {Number.isFinite(spec.capacity) && (
              <span className="ms-auto text-xs text-muted" dir="ltr">
                {fmt(locale, spec.capacity * instances)}/s · ${fmt(locale, spec.cost * instances)}
              </span>
            )}
          </div>
        </div>
      )}

      {spec.role === "cache" && (
        <label className="block">
          <span className="flex justify-between text-xs font-semibold text-muted">
            {t("hitRatio")} <span className="font-mono text-fg">{pct(locale, node.config.hitRatio ?? spec.defaults.hitRatio ?? 0)}</span>
          </span>
          <input
            type="range"
            min={0}
            max={0.99}
            step={0.01}
            value={node.config.hitRatio ?? spec.defaults.hitRatio ?? 0}
            onChange={(e) => onChange((n) => ({ config: { ...n.config, hitRatio: Number(e.target.value) } }))}
            className="mt-2 w-full cursor-pointer accent-[var(--primary-fill)]"
          />
        </label>
      )}

      {isSource && (
        <label className="block">
          <span className="flex justify-between text-xs font-semibold text-muted">
            {t("rtt")} <span className="font-mono text-fg">{fmt(locale, node.config.rtt ?? spec.defaults.rtt ?? 0)} ms</span>
          </span>
          <input
            type="range"
            min={0}
            max={300}
            step={5}
            value={node.config.rtt ?? spec.defaults.rtt ?? 0}
            onChange={(e) => onChange((n) => ({ config: { ...n.config, rtt: Number(e.target.value) } }))}
            className="mt-2 w-full cursor-pointer accent-[var(--primary-fill)]"
          />
        </label>
      )}

      {!isSource && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-surface-2 px-3 py-2.5">
          <span className="flex items-center gap-2 text-sm text-fg">
            <Zap className="h-4 w-4 text-failure" aria-hidden />
            {t("failed")}
          </span>
          <input
            type="checkbox"
            checked={!!node.config.failed}
            onChange={(e) => onChange((n) => ({ config: { ...n.config, failed: e.target.checked } }))}
            className="h-5 w-5 cursor-pointer accent-[var(--mat-down)]"
          />
        </label>
      )}

      {result && !isSource && Number.isFinite(result.capacity) && (
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            [t("load"), `${fmt(locale, result.load)}/s`],
            [t("capacity"), `${fmt(locale, result.capacity)}/s`],
            [t("utilization"), pct(locale, Math.min(result.utilization, 9.99))],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-surface-2 px-1 py-2">
              <dt className="text-[10px] font-semibold text-muted">{k}</dt>
              <dd className="font-mono text-xs font-semibold text-fg" dir="ltr">
                {v}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {node.locked ? (
        <p className="text-xs text-muted">{t("locked")}</p>
      ) : (
        <Button variant="ghost" size="sm" onClick={onRemove} className="text-failure">
          <Trash2 className="h-4 w-4" aria-hidden />
          {t("removeNode")}
        </Button>
      )}
    </div>
  );
}
