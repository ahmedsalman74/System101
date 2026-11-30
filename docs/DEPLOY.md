# Deploying System101 (Cloudflare Workers + D1, free plan)

System101 runs as a Cloudflare Worker (built with OpenNext) with a Cloudflare
D1 database. Everything fits in the free plan.

> GitHub Pages can't host it: Pages only serves static files, and sign-in,
> saved designs and challenge scoring need a server and a database.

## One-time setup

1. **Sign in to Cloudflare** (opens your browser):
   ```
   npx wrangler login
   ```
2. **Create the database** and put the printed `database_id` into
   `wrangler.jsonc` (`d1_databases[0].database_id`):
   ```
   npx wrangler d1 create system101
   npm run db:migrate:remote
   ```
3. **Secrets** (never committed):
   ```
   npx wrangler secret put AUTH_SECRET          # any long random string
   npx wrangler secret put AUTH_GOOGLE_ID
   npx wrangler secret put AUTH_GOOGLE_SECRET
   ```
4. **Deploy**:
   ```
   npm run deploy
   ```
   The URL is `https://system101.<your-subdomain>.workers.dev`.

## Google sign-in

In https://console.cloud.google.com/apis/credentials → *Create credentials →
OAuth client ID → Web application*:

- Authorized JavaScript origins: `https://system101.<your-subdomain>.workers.dev`
  and `http://localhost:3101`
- Authorized redirect URIs:
  `https://system101.<your-subdomain>.workers.dev/api/auth/callback/google`
  and `http://localhost:3101/api/auth/callback/google`

Then set `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` with `wrangler secret put`
(production) and in `.env.local` (local dev). While the OAuth consent screen
is in *Testing*, add the Google accounts allowed to sign in as test users, or
publish the app.

## Automatic deploys from GitHub

The `deploy` job in `.github/workflows/ci.yml` runs on every push to `master`
after lint, tests, build and e2e pass. It needs two repository secrets:

| Secret | Where to get it |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | `npx wrangler whoami` |
| `CLOUDFLARE_API_TOKEN` | Cloudflare dashboard → My Profile → API Tokens → *Edit Cloudflare Workers* template, plus **D1: Edit** permission |

```
gh secret set CLOUDFLARE_ACCOUNT_ID --repo ahmedsalman74/System101
gh secret set CLOUDFLARE_API_TOKEN --repo ahmedsalman74/System101
```

Until both secrets exist the deploy job is skipped (the pipeline stays green).

## Local development

```
npm run db:migrate:local      # creates the local D1 in .wrangler/
npm run dev -- -p 3101
npm run preview               # run the real Worker build locally
```
