# Architecture

```
src/
  app/[locale]/            pages (next-intl: /en, /ar)
    page.tsx               homepage (interactive 3D hero)
    learn/[slug]           lesson workspace; lessons 5+ gated by auth()
    lab/                   Design Lab (members)
    challenges/, [id]      challenge list + play (members)
    signin/, account/, interview/
  app/api/auth/[...nextauth]   Auth.js route handlers
  auth.ts                  Auth.js v5 config (Google + dev-only demo login, JWT sessions)
  server/db.ts             data layer on Cloudflare D1 (users, lesson_progress, designs, challenge_results)
  server/actions.ts        server actions: sign in/out, progress sync, designs CRUD, challenge submit
  content/                 lessons as data + course modules (FREE_LESSONS)
  lab/                     simulation engine (no React)
    catalog.ts             every component: capacity, latency, cost, role
    simulate.ts            steady-state traffic model + chaos test
    challenges.ts          challenge definitions + evaluate()
    templates.ts, build.ts design helpers, parseDesign() validator
  engine/iso.ts            isometric projection + label geometry
  components/iso/          IsoNode (3D shapes), IsoCanvas (lesson stage)
  components/lab/          LabCanvas (interactive stage), LabEditor, LabApp, LabPreview
  components/challenges/   ChallengePlay
  components/learn/        lesson workspace
  components/landing/      HeroScene, LessonMini, HeroCta
```

## Key decisions

- **One component library, three uses.** `IsoNode` draws the same 3D
  components in lessons (`IsoCanvas`, scripted steps), in the Lab and
  challenges (`LabCanvas`, simulated), and on the homepage.
- **Simulation is pure and shared.** `simulate()` runs on every edit in the
  browser for instant feedback. Challenge submissions are re-validated
  (`parseDesign`) and re-scored on the server (`evaluate`) — the client's
  score is never trusted. XP is awarded only for improvement.
- **Sessions are JWTs** (no session table). The user row is upserted on
  sign-in; user ids are `provider:accountId`.
- **Cloudflare Workers + D1.** OpenNext builds the app into a Worker; D1 is the
  database (schema in `migrations/`). `next dev` gets a local D1 through wrangler.
  The data layer is one file (`server/db.ts`), so another database only touches it.
- **Progress works offline-first.** Zustand + localStorage for everyone;
  `ProgressSync` merges with the account when signed in.

## Tests

- `src/content/content.test.ts` — translations, references, and
  geometry: no node / label / callout overlaps in any lesson step, either language.
- `src/lab/lab.test.ts` — simulation rules, chaos test, templates, and every
  challenge: starts at 0 stars, has a reference 3-star solution, rejects
  deleted scenario components.
- `e2e/` — Playwright + axe (run `npx playwright install chromium` once).
