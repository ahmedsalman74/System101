# System101

**Complex systems. Simple learning.** — an interactive engineering lab that
teaches system design with animated isometric diagrams, in English and Arabic.

```
npm install
cp .env.example .env.local  # add AUTH_SECRET + Google credentials, see docs/SETUP.md
npm run dev -- -p 3101      # open http://localhost:3101
```

| | |
|---|---|
| `npm test` | Content integrity + diagram overlap checks (Vitest) |
| `npm run test:e2e` | Playwright + axe, EN/AR, desktop/mobile (`npx playwright install chromium` first) |
| `npm run build` | Static build of every lesson in both languages |

- Setup (Google sign-in): [docs/SETUP.md](docs/SETUP.md)
- Deploy (Cloudflare Workers + D1, CI): [docs/DEPLOY.md](docs/DEPLOY.md)
- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Product: [docs/PRODUCT.md](docs/PRODUCT.md)
- Roadmap: [docs/ROADMAP.md](docs/ROADMAP.md)
- Design system: [design-system/MASTER.md](design-system/MASTER.md)
- Write a lesson: [docs/ADDING_A_LESSON.md](docs/ADDING_A_LESSON.md)
- Agent instructions: [CLAUDE.md](CLAUDE.md)
