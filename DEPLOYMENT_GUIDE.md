# Deployment guide

**Status: the backend is not deployed.** It is code in this repository, tested locally against PostgreSQL 16. Until you deploy it and rebuild the APK with its address, accounts cannot work in the app. I could not deploy it for you because it needs your hosting account.

## Hosting options

| Option | Cost | Notes |
|---|---|---|
| **Vercel (site and API) + Neon (PostgreSQL)** | Free tiers | Recommended. One project serves the website and `/api`; Neon gives a free serverless PostgreSQL. |
| Render web service + Neon | Free tier | Run `server-dist/server.mjs`. The free instance sleeps when idle, so the first request is slow. |
| Railway or Fly.io + their PostgreSQL | Small monthly cost | Always on. Same Node server. |
| Supabase | Free tier | Use only its PostgreSQL connection string. |

## A. Vercel + Neon (recommended)

1. Create a Neon project and copy the **pooled** connection string (`postgresql://...?sslmode=require`).
2. Push this repository to GitHub and import it in Vercel (framework: Vite; the repo's `vercel.json` is already set).
3. In Vercel > Settings > Environment Variables add `DATABASE_URL` (the Neon string) and `AUTH_SECRET` (`openssl rand -hex 32`). Optionally `CORS_ORIGINS`.
4. Deploy. The first request applies the migrations automatically. Check `https://YOUR-SITE/api/health` returns `{"ok":true,"db":"up"}`.
5. Note the site address, for example `https://3decode.vercel.app`. That is your API base for Android.

## B. A Node host (Render, Railway, Fly.io, VPS)

```bash
npm ci && npm run server:build
DATABASE_URL=... AUTH_SECRET=... npm run server:start     # listens on $PORT
```
Start command: `npm run server:start`; build command: `npm ci && npm run server:build`. Serve the website from any static host and set `VITE_API_BASE` to this server's https address when building it.

## Migrations

Applied automatically on start. To run them yourself: `DATABASE_URL=... npm run db:migrate`. To change the schema, add a new entry to `server/migrations.ts`; never edit one that has shipped.

When you add, remove or rename a lesson, run `npm run curriculum:gen` and commit `server/curriculum.generated.ts`; `npm test` fails if it is out of date. This changes the curriculum version, so completers earn a new certificate for the new version while old ones stay valid.

## Environment variables

| Variable | Where | Required | Meaning |
|---|---|---|---|
| `DATABASE_URL` | server | production | PostgreSQL connection string |
| `AUTH_SECRET` | server | production | Signs access tokens (`openssl rand -hex 32`) |
| `CORS_ORIGINS` | server | no | Extra allowed origins, comma separated |
| `PORT` | standalone server | no | Default 8787 |
| `DB_POOL_MAX` | server | no | Connection pool size, default 5 (use a small number on serverless) |
| `LOG_REQUESTS` | server | no | `0` turns off the per-request log |
| `VITE_API_BASE` | build | Android: yes | Public https address of the backend. Empty for the website on the same host |
| `VITE_PYODIDE_BASE` | build | set by `build:native` | `./pyodide/` bundles Python for offline use |

Keep local and production separate: local development uses the embedded database and needs no variables (`npm run dev`). Never commit `.env` files.

## Monitoring and backups

* Point an uptime monitor (UptimeRobot, Better Stack) at `/api/health`.
* Neon keeps point-in-time history on its free plan for a short window; check your plan's retention. For your own copies run `tools/backup.sh` (needs `pg_dump`) from a scheduled job, for example a weekly GitHub Action, and store the file somewhere other than the database host. Test a restore once with `psql "$DATABASE_URL" < backup.sql` into an empty database.

## Android app

```bash
export VITE_API_BASE=https://YOUR-SITE      # must be https
npm ci
npm run android:sync                         # builds with Python bundled, copies into android/
npm run android:open                         # Android Studio: Build > Build Bundle(s) / APK(s)
```
Command line instead: `cd android && ./gradlew assembleDebug`; the APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. A Play Store release needs a signed bundle (`./gradlew bundleRelease`) and your own keystore. After changing `VITE_API_BASE` or any code, run `npm run android:sync` again and rebuild.
