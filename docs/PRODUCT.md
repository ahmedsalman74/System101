# System101 — Product

**System101 is an interactive learning platform that makes software
engineering, system design and distributed systems easy to understand
through visual explanations, simulations, hands-on challenges and
architecture playgrounds — in Arabic and English.**

Tagline: *Complex systems. Simple learning.* · أنظمة معقدة، بتعلّم بسيط.

## Who it's for

Junior → senior backend engineers and students preparing for system-design
work and interviews, especially Arabic speakers who want native explanations
without losing the English vocabulary used at work.

## Principles

1. **Watch it move.** Every concept is a diagram with requests flowing
   through it, stepped like a debugger.
2. **Break it.** Each lesson shows a failure and how the design survives it.
3. **One idea per lesson.** 6–8 steps, under 10 minutes.
4. **Bilingual for real.** Full RTL, natural Arabic, English technical terms.
5. **No friction.** Free, no sign-up required, progress saved locally.

## Sections (target)

| Section | Status |
|---|---|
| Learn — animated lessons | **Live (MVP: 6 lessons, 4 modules)** |
| Design Lab — drag-and-drop architectures + simulator | Phase 3 |
| Challenges — incidents as missions, XP | Phase 4 |
| Practice / AI interviews | Phase 5 |
| Cheatsheets, engineering calculators, system explorer | Phase 2+ |

## MVP scope (this build)

- Landing page with live diagram preview, course map, roadmap.
- Learn workspace: course explorer · isometric canvas with metrics ·
  step timeline · explanation panel · "you'll learn" checklist.
  Resizable panels, focus mode, mobile layout with slide-out explorer.
- Lessons: Life of a Request, CDNs, Load Balancing, Caching with Redis,
  Database Replication, Message Queues (EN + AR).
- Keyboard: ← → steps (mirrored in Arabic), R replay, Space pause,
  F focus, Ctrl/⌘+K command menu.
- Language switch keeps the current lesson step; deep links `?step=N`.
- Dark (retro) and light (paper) themes; reduced-motion support.
- Local progress: last step, reached step, completed lessons, resume CTA.

## Content roadmap

~180 lessons across Foundations, Backend internals, Scalability, Databases,
Caching, Distributed systems, Messaging, Architecture, Networking, Security,
DevOps, Reliability, Design patterns and Real-world systems. Real-world
designs are educational designs inspired by each product's needs, not
claims about any company's actual internals.
