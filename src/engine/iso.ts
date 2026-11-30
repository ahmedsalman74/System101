/**
 * Isometric projection helpers (2:1 dimetric, the classic "pixel iso").
 *
 * World space: (gx, gy) on the floor, z up (in screen pixels).
 * Layout space used by lesson authors: [column, row], screen-aligned.
 */

export const TILE_W = 64; // width of one floor tile on screen
export const TILE_H = 32; // height of one floor tile on screen

export type Pt = { x: number; y: number };

/** Layout [col,row] → iso floor (gx, gy). One column moves 64px right, one row 32px down. */
export function layoutToWorld([col, row]: [number, number]): { gx: number; gy: number } {
  return { gx: col + row, gy: row - col };
}

export function project(gx: number, gy: number, z = 0): Pt {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2) - z,
  };
}

const pts = (list: Pt[]) => list.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/**
 * A box centred on (cx, cy) with footprint w × d tiles and height h px,
 * sitting at elevation z0. Returns the three visible faces as polygon points.
 */
export function isoBox(cx: number, cy: number, w: number, d: number, h: number, z0 = 0) {
  const A = { gx: cx - w / 2, gy: cy - d / 2 }; // back
  const B = { gx: cx + w / 2, gy: cy - d / 2 }; // right
  const C = { gx: cx + w / 2, gy: cy + d / 2 }; // front
  const D = { gx: cx - w / 2, gy: cy + d / 2 }; // left
  const top = (p: { gx: number; gy: number }) => project(p.gx, p.gy, z0 + h);
  const bot = (p: { gx: number; gy: number }) => project(p.gx, p.gy, z0);
  return {
    top: pts([top(A), top(B), top(C), top(D)]),
    left: pts([top(D), top(C), bot(C), bot(D)]),
    right: pts([top(C), top(B), bot(B), bot(C)]),
    topCenter: project(cx, cy, z0 + h),
  };
}

/** A vertical cylinder of radius r (tiles) and height h (px). Returns SVG path data. */
export function isoCylinder(cx: number, cy: number, r: number, h: number, z0 = 0) {
  const c = project(cx, cy, z0);
  const rx = r * (TILE_W / 2) * Math.SQRT2;
  const ry = r * (TILE_H / 2) * Math.SQRT2;
  const yTop = c.y - h;
  const yBot = c.y;
  const body = [
    `M ${c.x - rx} ${yTop}`,
    `L ${c.x - rx} ${yBot}`,
    `A ${rx} ${ry} 0 0 0 ${c.x + rx} ${yBot}`,
    `L ${c.x + rx} ${yTop}`,
    "Z",
  ].join(" ");
  return { body, top: { cx: c.x, cy: yTop, rx, ry }, base: { cx: c.x, cy: yBot, rx, ry } };
}

/** Ellipse ring on a horizontal plane at height z. */
export function isoEllipse(cx: number, cy: number, r: number, z = 0) {
  const c = project(cx, cy, z);
  return { cx: c.x, cy: c.y, rx: r * (TILE_W / 2) * Math.SQRT2, ry: r * (TILE_H / 2) * Math.SQRT2 };
}

/** Rough text width for mono 12px labels; good enough for pill sizing. */
export function textWidth(s: string, size = 12) {
  let w = 0;
  for (const ch of s) w += /[؀-ۿ]/.test(ch) ? size * 0.55 : size * 0.62;
  return w;
}

export const PILL_H = 24;
/** Node label pill sits this far below the node's floor point. */
export const LABEL_DY = 40;

/** Callouts sit to the upper-right of their node so they never cover the node above. */
export function calloutAnchor(base: Pt, text: string) {
  const w = textWidth(text) + 30; // matches the callout pill (status dot + padding)
  const left = base.x + 54;
  return { left, cx: left + w / 2, right: left + w, y: base.y - 58 };
}

/** Screen-space boxes a node occupies: its body and its label pill. */
export function nodeBoxes(base: Pt, label: string) {
  const lw = textWidth(label) + 22;
  return {
    body: { x0: base.x - 48, x1: base.x + 48, y0: base.y - 62, y1: base.y + 24 },
    label: { x0: base.x - lw / 2, x1: base.x + lw / 2, y0: base.y + LABEL_DY - PILL_H / 2, y1: base.y + LABEL_DY + PILL_H / 2 },
  };
}

export type Rect = { x0: number; x1: number; y0: number; y1: number };
export const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Wire between two floor points, either straight or as an iso elbow (gx first, then gy). */
export function wirePath(
  a: { gx: number; gy: number },
  b: { gx: number; gy: number },
  route: "straight" | "elbow" = "straight",
  z = 6,
): string {
  const p0 = project(a.gx, a.gy, z);
  const p2 = project(b.gx, b.gy, z);
  if (route === "straight") return `M ${p0.x} ${p0.y} L ${p2.x} ${p2.y}`;
  // Elbow: travel along the screen-horizontal axis first, then along the iso axis.
  // Pick the corner so both legs follow iso grid directions.
  const dx = p2.x - p0.x;
  const dy = p2.y - p0.y;
  // leg 2 follows an iso diagonal (slope ±0.5); solve for the corner
  const sign = Math.sign(dx) * Math.sign(dy) || 1;
  const leg2dx = (dy * 2) * sign; // |dx| needed to cover dy at slope 0.5
  const corner = { x: p2.x - leg2dx, y: p0.y };
  if (Math.abs(leg2dx) > Math.abs(dx)) return `M ${p0.x} ${p0.y} L ${p2.x} ${p2.y}`;
  return `M ${p0.x} ${p0.y} L ${corner.x} ${corner.y} L ${p2.x} ${p2.y}`;
}
