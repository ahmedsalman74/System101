# Contributing to System101

Thanks for helping people learn system design. Lessons, challenges, Arabic
translations, bug fixes and design ideas are all welcome.

## Ways to help

- **Report a bug or suggest a feature**: open an issue using one of the templates.
- **Write a lesson**: follow [docs/ADDING_A_LESSON.md](docs/ADDING_A_LESSON.md).
  Every lesson needs English and Arabic text.
- **Add a challenge**: add it to `src/lab/moreChallenges.ts` with a `level`
  (`beginner`, `intermediate`, `senior`, `lead`, `architect`) and add a
  3-star reference solution to `SOLUTIONS` in `src/lab/lab.test.ts`. The tests
  check that it starts at 0 stars and that the solution earns 3.
- **Add a Design Lab component**: add it to a collection in `src/lab/library.ts`
  (generic, open source, AWS, Google Cloud, Azure, Cloudflare — or a new one).
  Pick the simulated `kind` it behaves like, a 3D `look` (shape, material,
  short tag) and any `spec` overrides (capacity, latency, cost). Use product
  names only; never vendor logos.
- **Improve Arabic**: the Arabic copy is Egyptian Arabic with English technical
  terms (`messages/ar.json` and the `ar` fields in `src/content`).
- **Fix an issue** labelled `good first issue` or `help wanted`.

## Development

```
npm install
cp .env.example .env.local      # AUTH_DEV_LOGIN=true gives you a demo sign-in
npm run db:migrate:local        # local D1 database
npm run dev -- -p 3101          # http://localhost:3101
```

Before opening a pull request:

```
npm run lint
npm run typecheck
npm test
npm run test:e2e                # needs: npx playwright install chromium
```

## Pull requests

1. Fork the repo and create a branch from `master` (`feat/…`, `fix/…`, `lesson/…`).
2. Keep each pull request focused on one change.
3. Fill in the pull request template. Add screenshots for UI changes, in both
   light and dark mode and in Arabic (RTL) when the layout is affected.
4. CI (lint, types, unit tests, build, Playwright + axe accessibility) must pass.
5. A maintainer reviews and merges. Merges to `master` deploy automatically.

## Guidelines

- The 3D isometric components are the product's identity: no flat 2D icons in
  diagrams.
- Use the design tokens in `src/app/globals.css` (`bg-surface`, `text-muted`,
  …), never raw hex values in components.
- Text must meet WCAG AA contrast, controls must be keyboard reachable and
  labelled. The e2e suite runs axe on every page.
- Never commit secrets. `.env*` files are ignored.

By contributing you agree that your work is released under the
[MIT License](LICENSE) and that you'll follow the
[Code of Conduct](CODE_OF_CONDUCT.md).
