# Adding a lesson

A lesson is one TypeScript object (`Lesson` in `src/content/types.ts`). The
engine draws, animates and lays it out — no new components needed.

## 1. Create the file

`src/content/lessons/rate-limiting.ts`:

```ts
import type { Lesson } from "../types";

export const rateLimiting: Lesson = {
  slug: "rate-limiting",
  module: "security",           // one of ModuleId
  level: "intermediate",
  minutes: 8,
  title:   { en: "Rate Limiting", ar: "الـ Rate Limiting" },
  summary: { en: "…", ar: "…" },
  outcomes: [{ en: "…", ar: "…" }],             // 3–5 items
  metrics: [{ id: "rps", label: { en: "Traffic", ar: "الترافيك" } }],
  nodes: [
    { id: "users", kind: "users",   at: [0, 0],   label: { en: "users", ar: "المستخدمين" } },
    { id: "gw",    kind: "gateway", at: [3.4, 0], label: { en: "API gateway", ar: "API gateway" } },
    { id: "api",   kind: "server",  at: [7, 0],   label: { en: "API", ar: "API" } },
  ],
  edges: [
    { id: "u-gw",   from: "users", to: "gw" },
    { id: "gw-api", from: "gw",    to: "api" },
  ],
  steps: [ /* see below */ ],
};
```

Register it in `src/content/index.ts`: add it to `lessons` and to its
module's `lessons` array (that order is the course order).

## 2. Layout

`at: [column, row]` is screen-aligned: one column = 64px to the right, one
row = 32px down. Keep nodes that share a column at least **~3.9 rows** apart
and leave room to the right of any node that gets a callout. `npm test`
tells you exactly which step and which boxes overlap.

## 3. Steps

```ts
{
  id: "burst",                      // stable, used for animation keys
  tag: "problem",                   // problem | concept | insight | solution | failure | tradeoff
  label: { en: "Burst", ar: "زحمة" },    // 1–3 words, timeline
  title: { en: "…", ar: "…" },
  body:  { en: ["para 1", "para 2"], ar: ["…", "…"] },   // `code`, **bold**
  keyIdea: { en: "…", ar: "…" },    // optional, one sentence
  show:  ["users", "gw"],           // optional: visible nodes (default all)
  focus: ["gw"],                    // optional: dim everything else
  hideEdges: ["gw-api"],            // optional
  states: { gw: "overloaded" },     // idle | active | overloaded | failed | recovering | scaling
  flows: [                          // packets
    { edge: "u-gw", kind: "request", count: 4 },
    { edge: "u-gw", kind: "response", reverse: true, at: 1 },   // `at` = sequence slot
    { edge: "gw-api", kind: "request", at: 1, dropped: true },
  ],
  callouts: [{ node: "gw", text: { en: "429 Too Many Requests", ar: "429 Too Many Requests" }, tone: "failure" }],
  metrics: { rps: "12,000/s" },
}
```

Good lessons have 6–8 steps: start with a **problem**, introduce the idea,
show it working, break it (**failure**), fix it, end on a **trade-off**
with a key idea.

## 4. Check

```
npm test        # translations, references, overlaps — must be green
npm run dev     # open /en/learn/<slug> and /ar/learn/<slug>
```

New node kinds go in `NodeKind` (types.ts) and the `Shape` switch in
`src/components/iso/IsoNode.tsx`.
