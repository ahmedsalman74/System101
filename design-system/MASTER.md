# System101 Design System — "Graphite Lab"

System101's own visual identity. Tokens live in `src/app/globals.css` and
are mirrored in `tokens.json`. Components use the semantic Tailwind names
(`bg-surface`, `text-muted`, `bg-primary-soft`, `bg-stage` …), never raw hex.

**Feel:** a calm, modern engineering lab. The stage (3D isometric diagram)
is the hero; UI chrome floats around it as soft cards and pills.

**Not us:** cream/paper backgrounds, olive green, all-monospace "retro
terminal" type, outlined 2D boxes, a separate "In this lesson" dot card
under the canvas. (Those belong to the site that inspired the idea; we
keep the experience, not the look.)

## Color

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f3f5f9` | `#0d1015` | App background (`bg-app` adds one soft violet glow at the top) |
| `--surface` / `--surface-2` | `#ffffff` / `#eef1f6` | `#141920` / `#1c222b` | Cards, panels / hover, chips |
| `--line` / `--line-strong` | `#dde3ec` / `#c3ccd8` | `#262e39` / `#3a4452` | Borders only, never text |
| `--fg` / `--muted` | `#131821` / `#566173` | `#e8edf4` / `#9aa6b4` | Text |
| `--primary` | `#5a48e0` | `#a497ff` | Brand violet: links, icons, current step |
| `--primary-fill` / `-on` | `#5a48e0` / `#fff` | `#6d5df0` / `#fff` | Primary buttons, play button, active lesson |
| `--primary-soft` | `#ebe8ff` | `#221d45` | Tinted chips, key-idea box |
| `--concept` / `-fill` | `#09658f` / `#ddf1fb` | `#6cccf5` / `#11303e` | Concept tag |
| `--success` / `-fill` | `#0a6f4c` / `#dbf5e9` | `#55e2aa` / `#0f3326` | Solution tag, completed, "now" |
| `--warning` / `-fill` | `#9a5600` / `#fff0d6` | `#ffc164` / `#3a2b12` | Trade-off tag |
| `--failure` / `-fill` | `#b02f2f` / `#fde4e4` | `#ff8585` / `#3c1a1d` | Problem / failure tags |

### 3D materials

Each component family has one material colour; faces are lit from the
upper-left with `color-mix`: top = 70% material + white, left = material,
right = 68% material + black.

| Material | Light | Dark | Used by |
|---|---|---|---|
| `--mat-compute` (violet) | `#7462f5` | `#7b68ff` | server, worker, handshake packets |
| `--mat-data` (sky) | `#36aee6` | `#3fb6ec` | database, cache, replication packets |
| `--mat-network` (amber) | `#f2a032` | `#f5a83a` | load balancer, DNS, CDN, gateway, request packets, overloaded state |
| `--mat-queue` (mint) | `#2fc58c` | `#36d398` | queue, response packets, recovering state, LEDs |
| `--mat-client` (slate) | `#98a4b5` | `#8693a6` | laptop, users |
| `--mat-down` (red) | `#ee6262` | `#f26d6d` | failed state, dropped packets |

Stage: `--stage` background, `--stage-line` isometric floor grid,
`--slab-*` for the neutral platform every component stands on,
`--iso-shadow` for soft contact shadows.

## Typography

| Role | Font |
|---|---|
| Display (titles, headings, diagram labels) | **Space Grotesk** 500–700 — `font-display` |
| Body / UI | **Inter** — `font-sans` |
| Arabic (everything, incl. display) | **Readex Pro** — swapped in under `html[lang=ar]` |
| Numbers, metrics, code | JetBrains Mono — `font-mono`, only for data |

Sentence case. No uppercase letter-spaced labels. Technical terms stay in
English inside Arabic copy.

## Shape & depth

- Card radius **18px**, hero stage 28px, buttons 12px, chips 8px, player pill fully round.
- One card shadow (`shadow-card`) and one floating shadow (`shadow-float`) for overlays (player, metric chips, title HUD, menus).
- Floating overlays use `bg-surface/90` + `backdrop-blur`.

## Lesson workspace layout

```
┌ top bar: logo · pill nav · search · language · theme ─────────────────┐
│ explorer   │ STAGE (3D)                             │ guide panel      │
│ (ring +    │ ┌ title HUD ┐            ┌ metric chips ┐│ step n · tag     │
│  modules)  │                                        │ title, body      │
│            │          isometric diagram             │ key idea         │
│            │ legend                                 │ [←] [Next: …  →] │
│            │ (‹ ⏯ ›  ▬▬▬▬▬▭▭  4/7  ↻ ⤢)  ← player    │ you'll learn 2/4 │
└────────────┴────────────────────────────────────────┴──────────────────┘
```

Mobile: title → stage (4:3) → metric chips (scroll) → player → guide → outcomes; explorer in a slide-out sheet.

## 3D component rules

- 2:1 isometric projection (`src/engine/iso.ts`), 1 layout column = 64px, 1 row = 32px.
- Every component = soft contact shadow + neutral slab with a coloured status strip + lit solid shape. No heavy outlines; a hairline `--iso-edge`.
- States: active (material halo pulsing), overloaded (amber material + shake), failed (red material, dimmed, ✕ badge), recovering (mint, dashed halo, ✓), scaling (dashed halo, + badge).
- Packets are lit spheres with a floor shadow (handshake = hollow ring, message = diamond).
- Labels sit under nodes; callouts sit upper-right with a leader line and a status dot. `npm test` fails if anything overlaps.

## Motion

- Step text: 220ms fade + 14px rise. Nodes enter 400ms from 18px above. Callouts 300ms, 150ms delay.
- Packets: 0.95s per hop, slots 1.05s apart, 0.9s rest per cycle.
- `prefers-reduced-motion`: packets freeze mid-wire, no shake/pulse, no slide.

## RTL

Logical properties only (`ms-`, `ps-`, `start-`). Panels are reordered for
Arabic (guide left, explorer right); the diagram stays LTR; ← is "next".

## Accessibility (checked with axe-core, both themes, both languages)

Text ≥ 4.5:1 · visible 2px violet focus ring · icon buttons labelled ·
diagram `role="img"` with lesson + step · guide text `aria-live="polite"` ·
targets ≥ 40px.
