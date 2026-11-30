import { describe, expect, it } from "vitest";
import { lessons, modules, orderedLessons } from "./index";
import type { L10n } from "./types";
import { calloutAnchor, layoutToWorld, nodeBoxes, overlaps, project, PILL_H, type Rect } from "@/engine/iso";
import en from "../../messages/en.json";
import ar from "../../messages/ar.json";

const filled = (l: L10n) => l.en.trim().length > 0 && l.ar.trim().length > 0;

describe("course structure", () => {
  it("every lesson belongs to exactly one module", () => {
    for (const l of lessons) {
      const owners = modules.filter((m) => m.lessons.includes(l.slug));
      expect(owners.map((m) => m.id), l.slug).toEqual([l.module]);
    }
    expect(orderedLessons).toHaveLength(lessons.length);
  });

  it("slugs are unique and url-safe", () => {
    const slugs = lessons.map((l) => l.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });
});

describe.each(lessons.map((l) => [l.slug, l] as const))("lesson %s", (_slug, lesson) => {
  const nodeIds = new Set(lesson.nodes.map((n) => n.id));
  const edgeIds = new Set(lesson.edges.map((e) => e.id));
  const metricIds = new Set((lesson.metrics ?? []).map((m) => m.id));

  it("is fully translated", () => {
    expect(filled(lesson.title)).toBe(true);
    expect(filled(lesson.summary)).toBe(true);
    lesson.outcomes.forEach((o) => expect(filled(o)).toBe(true));
    lesson.nodes.forEach((n) => expect(filled(n.label), n.id).toBe(true));
    for (const s of lesson.steps) {
      expect(filled(s.title), s.id).toBe(true);
      expect(filled(s.label), s.id).toBe(true);
      expect(s.body.en.length, s.id).toBeGreaterThan(0);
      expect(s.body.ar.length, `${s.id}: same number of paragraphs`).toBe(s.body.en.length);
      if (s.keyIdea) expect(filled(s.keyIdea)).toBe(true);
      s.callouts?.forEach((c) => expect(filled(c.text)).toBe(true));
    }
  });

  it("only references nodes, edges and metrics that exist", () => {
    for (const e of lesson.edges) {
      expect(nodeIds.has(e.from), `${e.id}.from`).toBe(true);
      expect(nodeIds.has(e.to), `${e.id}.to`).toBe(true);
    }
    for (const s of lesson.steps) {
      for (const id of [...(s.show ?? []), ...(s.focus ?? []), ...Object.keys(s.states ?? {})]) {
        expect(nodeIds.has(id), `${s.id} → node ${id}`).toBe(true);
      }
      for (const id of s.hideEdges ?? []) expect(edgeIds.has(id), `${s.id} → edge ${id}`).toBe(true);
      for (const id of Object.keys(s.metrics ?? {})) expect(metricIds.has(id), `${s.id} → metric ${id}`).toBe(true);
      for (const c of s.callouts ?? []) expect(nodeIds.has(c.node), `${s.id} → callout ${c.node}`).toBe(true);
    }
  });

  it("only animates packets on wires that are visible in that step", () => {
    for (const s of lesson.steps) {
      const visible = new Set(s.show ?? [...nodeIds]);
      const hidden = new Set(s.hideEdges ?? []);
      for (const f of s.flows ?? []) {
        const edge = lesson.edges.find((e) => e.id === f.edge);
        expect(edge, `${s.id} → flow on ${f.edge}`).toBeDefined();
        expect(visible.has(edge!.from) && visible.has(edge!.to) && !hidden.has(edge!.id), `${s.id}: ${f.edge} is not visible`).toBe(true);
      }
      for (const c of s.callouts ?? []) expect(visible.has(c.node), `${s.id}: callout on hidden ${c.node}`).toBe(true);
    }
  });

  it.each(["en", "ar"] as const)("has no overlapping nodes, labels or callouts (%s)", (lang) => {
    const base = Object.fromEntries(
      lesson.nodes.map((n) => {
        const w = layoutToWorld(n.at);
        return [n.id, project(w.gx, w.gy)];
      }),
    );
    for (const s of lesson.steps) {
      const visible = lesson.nodes.filter((n) => !s.show || s.show.includes(n.id));
      const boxes: { id: string; r: Rect }[] = [];
      for (const n of visible) {
        const b = nodeBoxes(base[n.id], n.label[lang]);
        boxes.push({ id: `${n.id}:body`, r: b.body }, { id: `${n.id}:label`, r: b.label });
      }
      (s.callouts ?? []).forEach((c, i) => {
        const a = calloutAnchor(base[c.node], c.text[lang]);
        boxes.push({ id: `callout${i}@${c.node}`, r: { x0: a.left, x1: a.right, y0: a.y - PILL_H / 2, y1: a.y + PILL_H / 2 } });
      });
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [a, b] = [boxes[i], boxes[j]];
          if (a.id.split(":")[0] === b.id.split(":")[0]) continue; // a node vs its own label
          expect(overlaps(a.r, b.r), `step "${s.id}": ${a.id} overlaps ${b.id}`).toBe(false);
        }
      }
    }
  });
});

describe("ui messages", () => {
  const keys = (o: object, prefix = ""): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

  it("English and Arabic have the same keys", () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort());
  });
});

describe("SEO guide", () => {
  it("links only to lessons that exist", async () => {
    const { GUIDE, PROBLEMS } = await import("./guide");
    const { getLesson } = await import("./index");
    const slugs = [...GUIDE.sections.flatMap((s) => s.lessons ?? []), ...PROBLEMS.classics];
    expect(slugs.filter((s) => !getLesson(s))).toEqual([]);
  });
});
