# Deploying System101 (Cloudflare Workers + D1, free plan)

System101 runs as a Cloudflare Worker (built with OpenNext) with a Cloudflare
D1 database. Everything fits in the free plan.
Live: **https://system101.system101.workers.dev**

> GitHub Pages can't host it: Pages only serves static files, and sign-in,
> saved designs and challenge scoring need a server and a database.

## Automatic deploys (Cloudflare Workers Builds)

The Worker is connected to `ahmedsalman74/System101` in the Cloudflare
dashboard (Workers & Pages → system101 → Settings → Builds). Every push to
`master` runs:

1. build: `npx opennextjs-cloudflare build`
2. deploy: `npx wrangler d1 migrations apply system101 --remote && npx opennextjs-cloudflare deploy`

GitHub Actions (`.github/workflows/ci.yml`) runs lint, types, unit tests, build
and the Playwright + axe suite on every push and pull request. It does not
deploy.

## Google sign-in (configured)

- Google Cloud project **System101** (`system101-516321`), owner
  ahmedsapry486@gmail.com. Google Auth Platform client **System101 web**,
  published to production (any Google account; basic `openid email profile`
  scopes only, so no Google review is needed).
- Authorized JavaScript origins: `https://system101.system101.workers.dev`,
  `http://localhost:3101`
- Authorized redirect URIs:
  `https://system101.system101.workers.dev/api/auth/callback/google`,
  `http://localhost:3101/api/auth/callback/google`
- Branding: homepage, privacy policy (`/en/privacy`), authorized domain
  `system101.workers.dev`.

Worker secrets (never committed): `AUTH_SECRET`, `AUTH_GOOGLE_ID`,
`AUTH_GOOGLE_SECRET`, set with `npx wrangler secret put NAME`. For local
development put the same Google values in `.env.local`.

## Setting it up from scratch

1. `npx wrangler login`
2. `npx wrangler d1 create system101`, put the printed `database_id` into
   `wrangler.jsonc`, then `npm run db:migrate:remote`
3. `npx wrangler secret put AUTH_SECRET` (any long random string), plus the
   two Google secrets
4. `npm run deploy`

## Local development

```
npm run db:migrate:local      # creates the local D1 in .wrangler/
npm run dev -- -p 3101
npm run preview               # run the real Worker build locally
```
