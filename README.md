# System101

[![CI](https://github.com/ahmedsalman74/System101/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmedsalman74/System101/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-orange.svg)](LICENSE)

**Complex systems. Simple learning.** — a free, open-source lab for learning
system design and preparing for system design interviews. Watch real
architectures run as animated 3D isometric diagrams, practice 20 graded
problems from beginner to architect, and build your own designs in the Design
Lab. In English and Arabic.

**Live:** https://system101.system101.workers.dev · Built by
[@ahmedsalman74_](https://x.com/ahmedsalman74_)

- 16 interactive lessons: load balancing, caching, replication, queues,
  consistent hashing, CAP, microservices, rate limiting, case studies…
- 20 challenges in five levels: beginner, intermediate, senior, team lead,
  architect — graded by a simulator (errors, p95, cost, failures).
- Design Lab: drag-and-drop editor with live traffic simulation, 100+
  searchable 3D components (generic, open source, AWS, Google Cloud, Azure,
  Cloudflare), a personal component menu, pan (hold Space and drag), zoom and
  export to PNG, SVG, PDF or JSON.

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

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
- Contributing: [CONTRIBUTING.md](CONTRIBUTING.md) · License: [MIT](LICENSE)
