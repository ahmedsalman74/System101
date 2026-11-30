# Setup

## 1. Install and run

```
npm install
cp .env.example .env.local      # then fill it in (see below)
npm run db:migrate:local        # local D1 database
npm run dev -- -p 3101          # http://localhost:3101
```

Node 22+ is required. The database is Cloudflare D1; locally `next dev` uses
a local D1 in `.wrangler/` (git-ignored). Create it once with
`npm run db:migrate:local`. Deploying: see [DEPLOY.md](DEPLOY.md).

## 2. Google sign-in

1. Open https://console.cloud.google.com/apis/credentials and create a project if needed.
2. **OAuth consent screen**: External, app name "System101", your support email. Scopes: `openid`, `email`, `profile`.
3. **Create credentials → OAuth client ID → Web application**.
   - Authorized JavaScript origins: `http://localhost:3101` (and your production URL later)
   - Authorized redirect URIs: `http://localhost:3101/api/auth/callback/google`
     (production: `https://<your-domain>/api/auth/callback/google`)
4. Put the values in `.env.local`:

```
AUTH_SECRET=...            # openssl rand -base64 33
AUTH_GOOGLE_ID=...apps.googleusercontent.com
AUTH_GOOGLE_SECRET=...
```

5. Restart the dev server. `/signin` now shows **Continue with Google**.

Until Google is configured, `/signin` explains what's missing. For local
development you can set `AUTH_DEV_LOGIN=true` to get a **demo account**
button — it is ignored in production builds.

## 3. What needs an account

| Area | Signed out | Signed in |
|---|---|---|
| Lessons 1–4 (`FREE_LESSONS` in `src/content/index.ts`) | ✓ | ✓ |
| Lessons 5+ | Sign-in gate | ✓ (free) |
| Design Lab `/lab` | Gate with live preview | ✓ save / load / export designs |
| Challenges `/challenges` | Gate with preview | ✓ stars, XP, leaderboard |
| AI Interview `/interview` | "Coming soon" | "Coming soon" |

Progress is kept in the browser for everyone and synced to the account
(merged: furthest step and completion win) once signed in.
