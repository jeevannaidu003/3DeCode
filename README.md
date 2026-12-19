# 3DeCode

Learn data structures and algorithms in Python. Every lesson runs real Python, steps through it line by line and shows the data structure in 3D. 268 lessons in 28 categories, a progress bar driven by "Mark as completed", and a campfire study streak. Progress is stored in the visitor's browser (localStorage); there is no backend and there are no paid APIs.

## Run locally

```
npm install
npm run dev          # dev server
npm test             # lesson tests (needs python3 on PATH)
npm run build        # website build into dist/
npm run preview      # serve dist/ locally
```

## Deploy as a website

The build is a static site (`dist/`), routed with `#/` links, so it needs no server rules and works on any static host.

**Vercel (recommended)**
1. Push this folder to a GitHub repository.
2. On vercel.com choose Add New, Project, import the repository. Vercel reads `vercel.json`: build command `npm run build`, output directory `dist`. Click Deploy.
3. Or from a terminal: `npx vercel --prod`.

**Netlify**: import the repository (`netlify.toml` is included), or drag the `dist/` folder onto app.netlify.com/drop after `npm run build`.

**GitHub Pages / any static host**: upload the contents of `dist/` (asset paths are relative).

Notes
- The first lesson with your own inputs downloads the Python runtime (Pyodide, about 10 MB) from the jsDelivr CDN once; the browser caches it. Default and preset inputs of every lesson are pre-recorded from real CPython and open instantly with no download.
- After changing a lesson, regenerate the recordings with `npm run traces` and run `npm test`.
- `npm run build:single` makes one self-contained `dist/index.html`.

## Accounts, backend and sync

Sign up and log in at `#account`; your profile, learning overview and DSA completion certificate are at `#profile`. The backend is in `server/` and `api/`; read **BACKEND_ARCHITECTURE.md**, **DATABASE_SCHEMA.md**, **API_DOCUMENTATION.md**, **SECURITY.md** and **DEPLOYMENT_GUIDE.md**. In short:

- PostgreSQL through `DATABASE_URL` (embedded PGlite for local `npm run dev`, no setup). Tables are created by migrations (`npm run db:migrate`, also automatic on start).
- Set `DATABASE_URL` and `AUTH_SECRET` on the host. See `.env.example`.
- The website and the Android app use the same API and the same database, so progress, bookmarks and theme follow the account.
- The backend is **not deployed** until you deploy it (DEPLOYMENT_GUIDE.md). The Lab and accounts do not work inside the preview artifact.

## Themes (Light and Dark)

All colours are CSS variables in `src/theme/tokens.css` (the 3DeCode palette). Tailwind's `lab`, `zinc`, `accent`, `line` and `brand` colours point at them, so components never hardcode a theme. The toggle (sun/moon, left of **Lab**) is in `AppHeader`; the choice is stored in `localStorage` (`decode-theme-v1`), Dark is the default. The 3D scene reads `src/theme/scene.ts` (stage lights, floor, block colours); the canvas remounts on a theme change.

## Android app (Capacitor)

The web app runs unchanged in an Android WebView: hash routing, `localStorage`, WebGL (lighter renderer on touch devices), real Python through Pyodide.

```bash
export VITE_API_BASE=https://your-site.vercel.app   # the deployed backend (https). Without it the app says accounts are not configured
npm run android:sync     # builds with Pyodide bundled (works offline) and copies into android/
npm run android:open     # opens Android Studio; build the APK/AAB there
```

`capacitor.config.json` holds the app id (`com.decode.app`). The Android back button goes back one screen, closes dialogs, and asks before leaving from the dashboard. The sign-in is kept in the Android Keystore. Building the APK needs Android Studio and the Android SDK, which are not part of this repo.

## Streak rules

A day counts when you open or complete a lesson. Consecutive days grow the fire slowly (full size at about 30 days). Missing a whole day puts the fire out and resets the streak; studying the next day lights it again.

## Architecture

| Area | Path |
| --- | --- |
| Curriculum registry (28 categories, 268 lessons) | `src/curriculum/` |
| Lessons (real-Python engine, one file per topic group) | `src/lessons/py/` |
| Python tracing in the browser (Pyodide) and recordings | `src/engines/python/` |
| 3D scenes | `src/components/visualization/scenes/` |
| Progress and streak (localStorage) | `src/store/progress.ts` |
| Tools: progress report, trace recorder | `tools/` |
