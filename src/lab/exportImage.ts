/**
 * Export the Design Lab canvas as SVG, PNG or PDF, entirely in the browser.
 *
 * The live canvas uses CSS variables and color-mix(), which a standalone file
 * can't resolve, so every element's computed paint is baked into inline styles
 * (as plain rgb()) on a clone. Selection rings, packets and the floor grid are
 * left out; the view is fitted to the design.
 */

export type ExportFormat = "svg" | "png" | "pdf";

const PAINT = ["fill", "stroke", "stop-color", "opacity", "fill-opacity", "stroke-opacity", "stop-opacity"] as const;
const TEXT = ["font-family", "font-size", "font-weight"] as const;

/** Any CSS color → rgb()/rgba(), by painting one pixel. */
function makeColorResolver() {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const cache = new Map<string, string>();
  return (value: string) => {
    if (!value || value === "none" || value.startsWith("url(")) return value;
    const hit = cache.get(value);
    if (hit) return hit;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const out = a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
    cache.set(value, out);
    return out;
  };
}

function bake(src: Element, dst: Element, color: (v: string) => string) {
  const cs = getComputedStyle(src);
  const style: string[] = [];
  for (const p of PAINT) {
    const v = cs.getPropertyValue(p);
    dst.removeAttribute(p);
    if (!v) continue;
    style.push(`${p}:${p.endsWith("color") || p === "fill" || p === "stroke" ? color(v) : v}`);
  }
  if (src.tagName === "text") {
    for (const p of TEXT) style.push(`${p}:${cs.getPropertyValue(p)}`);
  }
  dst.setAttribute("style", style.join(";"));
  const a = src.children;
  const b = dst.children;
  for (let i = 0; i < a.length; i++) if (b[i]) bake(a[i], b[i], color);
}

/** Standalone SVG markup of the design, fitted with a margin. */
export function designToSvg(svg: SVGSVGElement): { markup: string; width: number; height: number } {
  const content = svg.querySelector<SVGGElement>('[data-export="content"]');
  const box = content?.getBBox() ?? { x: 0, y: 0, width: 800, height: 500 };
  const pad = 48;
  const x = box.x - pad, y = box.y - pad;
  const width = Math.ceil(box.width + pad * 2), height = Math.ceil(box.height + pad * 2);

  const color = makeColorResolver();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  bake(svg, clone, color);
  clone.querySelectorAll('[data-export="skip"]').forEach((n) => n.remove());

  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("viewBox", `${x} ${y} ${width} ${height}`);
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  for (const a of ["class", "role", "tabindex", "data-lab-canvas", "aria-label"]) clone.removeAttribute(a);
  clone.setAttribute("style", "");

  const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  bg.setAttribute("x", String(x));
  bg.setAttribute("y", String(y));
  bg.setAttribute("width", String(width));
  bg.setAttribute("height", String(height));
  bg.setAttribute("fill", color(getComputedStyle(document.documentElement).getPropertyValue("--stage").trim() || "#ffffff"));
  clone.insertBefore(bg, clone.firstChild);

  const markup = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
  return { markup, width, height };
}

async function rasterize(markup: string, width: number, height: number, scale: number) {
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("export failed"))), type, quality));

/** Minimal one-page PDF that embeds a JPEG (no dependencies). */
export function jpegToPdf(jpeg: Uint8Array, pxW: number, pxH: number, pageW: number, pageH: number): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array) => {
    const bytes = typeof chunk === "string" ? enc.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const obj = (n: number, body: string | (() => void)) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    if (typeof body === "string") push(body);
    else body();
    push("\nendobj\n");
  };
  const content = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;

  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, () => {
    push(`<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
    push(jpeg);
    push("\nendstream");
  });
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = length;
  push(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function exportDesign(format: ExportFormat, baseName: string) {
  const svg = document.querySelector<SVGSVGElement>("svg[data-lab-canvas]");
  if (!svg) throw new Error("canvas not found");
  const name = (baseName || "design").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "design";
  const { markup, width, height } = designToSvg(svg);

  if (format === "svg") {
    download(new Blob([markup], { type: "image/svg+xml" }), `${name}.svg`);
    return;
  }
  if (format === "png") {
    const canvas = await rasterize(markup, width, height, 2);
    download(await toBlob(canvas, "image/png"), `${name}.png`);
    return;
  }
  // PDF: page in points (72/in) at the design's size, image at 2x for sharpness.
  const canvas = await rasterize(markup, width, height, 2);
  const jpeg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", 0.92)).arrayBuffer());
  download(jpegToPdf(jpeg, canvas.width, canvas.height, Math.round(width * 0.75), Math.round(height * 0.75)), `${name}.pdf`);
}
