# System101

Interactive, bilingual (English + Arabic) platform that teaches system design
and backend engineering through animated isometric diagrams.
Brand: **System101 — Complex systems. Simple learning.**

## Stack

Next.js 15 (App Router, Turbopack) · TypeScript · Tailwind CSS v4 ·
next-intl (`/en`, `/ar`) · Motion (`motion/react`) · Radix (`radix-ui`) ·
cmdk · Sonner · Zustand (persisted progress) · react-resizable-panels ·
lucide-react · Vitest · Playwright + axe-core.

Auth.js v5 (Google; dev-only demo login) with JWT sessions. Data in Cloudflare D1
via `src/server/db.ts` (schema in `migrations/`). Hosted on Cloudflare Workers via
OpenNext (`wrangler.jsonc`, `docs/DEPLOY.md`). Server actions in
`src/server/actions.ts`. Setup: `docs/SETUP.md`. Architecture: `docs/ARCHITECTURE.md`.

## Commands

```
npm run dev          # http://localhost:3000 (we usually use -p 3101)
npm run build
npm run typecheck
npm test             # vitest: content integrity + diagram overlap checks
npm run test:e2e     # playwright (needs `npx playwright install chromium` once)
```

## Layout

```
messages/{en,ar}.json        UI strings (keys must match — tested)
src/app/[locale]/            pages: landing, /learn → first lesson, /learn/[slug]
src/content/                 lessons as data (types.ts, index.ts, lessons/*.ts)
src/engine/iso.ts            isometric projection + label geometry
src/components/iso/          IsoCanvas (wires, packets, callouts), IsoNode (shapes/states)
src/components/learn/        LessonWorkspace, CourseExplorer, parts (header, canvas, timeline, explanation)
src/components/layout/       TopBar, Logo, Controls (theme/lang/search), CommandMenu, Providers
src/components/landing/      HeroDemo, HeroCta
src/store/                   progress (persisted), ui
design-system/MASTER.md      visual rules — read before any UI change
docs/                        product + architecture + how to add a lesson
```

## Rules

- **Lessons are data, not components.** Never add a component for one lesson.
  Extend `src/content/types.ts` + the engine if a lesson needs something new.
  How-to: `docs/ADDING_A_LESSON.md`.
- Every user-visible string exists in **both** English and Arabic. Arabic is
  friendly Egyptian-leaning Arabic with technical terms kept in English
  (`الـ Load Balancer`), not a literal translation.
- Identity is "Blueprint Ember" (see design-system/MASTER.md): warm graphite + signal orange (no purple),
  Space Grotesk / Inter / Readex Pro, lit 3D isometric components. Never
  reintroduce the reference site's cream/olive retro-mono look or 2D flat nodes.
- Use semantic colour tokens (`bg-surface`, `text-muted`, `text-primary` …),
  never raw hex in components. `--line*` colours are for borders, not text.
- Use logical CSS (`ms-`, `pe-`, `start-`), never `ml-`/`right-` etc.
  Diagrams stay LTR in both languages.
- Respect `prefers-reduced-motion` for anything that moves.
- After touching lessons or the iso engine run `npm test`: it fails on
  missing translations, broken references, packets on hidden wires and any
  overlapping node / label / callout.
- Lessons 1–4 are free (`FREE_LESSONS`); lessons 5+, `/lab` and `/challenges`
  require sign-in. Never trust client scores: challenges are re-scored on the server.
- The Lab simulation (`src/lab/simulate.ts`) is shared by the Lab, challenges and
  the homepage. After changing it or a challenge, `npm test` proves every challenge
  still starts at 0 stars and has a 3-star solution.
- The UI-UX Pro Max skill is installed for design reviews
  (`python <skill>/scripts/search.py "<query>" --domain ux`).
