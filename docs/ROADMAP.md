# Roadmap

| Phase | Scope | Status |
|---|---|---|
| 01 Core platform | Blueprint Ember design system, AR/EN + RTL, lesson engine, 3D isometric components | **Done** |
| 02 Full course v1 | 16 lessons across 9 modules; first 4 free, rest with a free account | **Done** |
| 03 Design Lab | Drag-and-drop 3D architectures, live traffic simulation, chaos test, save/load/export | **Done** |
| 04 Challenges | 5 incident challenges, 3-star objectives, server-side scoring, XP, leaderboard | **Done** |
| 05 Accounts | Google sign-in (Auth.js), synced progress, account page | **Done** (needs Google credentials, see SETUP.md) |
| 06 AI Interview | Mock system-design interviews reviewing a Lab design (Claude API) | Coming soon |
| 07 Grow | More lessons (toward ~180), more challenges, quizzes, cheatsheets, shareable designs, PostgreSQL, deploy | Next |

## Next technical steps

- Production database: swap `src/server/db.ts` to PostgreSQL.
- Deploy (Vercel or a Node host) with `AUTH_SECRET`, Google credentials and production redirect URI.
- Share links for Lab designs (read-only), import JSON.
- Lesson quizzes and a "knowledge check" per module.
- CI: `npm run lint && npm run typecheck && npm test && npm run test:e2e`.
