import { writeFileSync } from 'node:fs'
import { CATEGORIES, LESSONS, TOTALS, categoryStats, lessonsOf } from '../src/curriculum'

const L: string[] = []
L.push('# DEVELOPMENT_PROGRESS', '', 'Generated from the curriculum registry by `npm run progress`. Do not edit by hand; edit `src/curriculum/implemented.ts` and regenerate.', '')
L.push(`**${TOTALS.live} of ${TOTALS.lessons} lessons live** across ${TOTALS.categories} categories.`, '')
const full = CATEGORIES.filter((c) => { const s = categoryStats(c); return s.live === s.total })
L.push('## Completed categories', '', full.length ? full.map((c) => `- ${c.title}`).join('\n') : 'None yet. Every category has navigation and a lesson list; no category is fully built.', '')
L.push('## Live lessons (working 3D visualization, trace, practice)', '')
for (const l of LESSONS.filter((x) => x.status === 'live')) L.push(`- ${CATEGORIES.find((c) => c.id === l.categoryId)!.title} / ${l.title} (\`${l.id}\`)`)
L.push('', '## Remaining lessons by category', '')
for (const c of CATEGORIES) {
  const s = categoryStats(c)
  L.push(`### ${c.title} (${s.live}/${s.total} live)`, `Planned 3D simulation: ${c.viz}`, '')
  for (const l of lessonsOf(c.id).filter((x) => x.status === 'planned')) L.push(`- [ ] ${l.title}`)
  L.push('')
}
L.push('## Pending platform features', '',
  '- Python playground (editor + Pyodide) as a standalone page',
  '- Dedicated practice, revision and profile pages',
  '- Spaced-repetition revision (1/3/7/30 day), flashcards, daily challenge',
  '- Weak-topic tracking and mastery scores',
  '- 3D scene types not yet built: trees, graphs, heaps, DP tables, recursion frames, backtracking trees, tries, DSU, segment/Fenwick trees', '')
L.push('## 3DeCode theme and Android (done)', '',
  '- Phase 1: design tokens in src/theme/tokens.css (brand palette, Light and Dark), Tailwind colours mapped to variables.',
  '- Phase 2: theme store with localStorage persistence (src/theme/theme.ts), Dark default, no flash on load.',
  '- Phase 3: sun/moon button immediately left of Lab in the header, tooltip, aria-label, smooth transition.',
  '- Phase 4-5: dashboard, lesson workspace, editor, Lab; 3D stage, lights, floor, block colours per theme (blue interaction, amber compare, orange swap, green done).',
  '- Android: Capacitor config and android/ project, bundled Pyodide (npm run build:native), API base URL + CORS, touch and WebGL tuning.',
  '- Pending: build and test the APK on a device (needs Android Studio), app icon and splash from the logo.', '')
L.push('## Backend, sync and Android native experience (done)', '',
  '- Android back button (Capacitor App plugin): inner tab or dialog first, then previous screen or parent, dashboard asks before exit.',
  '- Backend: migrations, normalized schema (users, profiles, progress, activity, streaks, bookmarks, submissions, settings, sessions), zod validation, rotating refresh tokens, rate limiting, CORS allow-list, health check, standalone server, catch-all Vercel function.',
  '- Client: API client with timeouts and clear errors, Keystore token storage, offline-safe sync engine (status shown in the header and Profile page), session restore.',
  '- Tested: 24 API tests on PGlite and on PostgreSQL 16, browser end-to-end for sign-up, two-device sync, offline sync, session restore, logout, theme sync; simulated Android back button.',
  '- Bookmark button on lessons, password change and account deletion screens (done, verified in a browser).',
  '- Pending: deploy the backend (needs your hosting account), set VITE_API_BASE and rebuild the APK, test on a physical phone, practice-attempt recording in the UI, lesson time tracking.', '')
L.push('## Profile, learning dashboard and DSA completion certificate (done)', '',
  '- Password recovery removed: recover endpoint, recovery code, Recover tab and code box. The unused recovery_hash column is kept (no destructive change). Change Password stays in the Profile page.',
  '- Migration 003: user_profiles.certificate_display_name and a certificates table (unique per user and curriculum version).',
  '- Server-side official curriculum (generated from src/curriculum, drift-checked by a test), learning statistics, certificate status/name/issue/PDF endpoints with re-validation on every issue request.',
  '- Certificate PDF: landscape A4, 3DeCode logo as vector art, navy and blue, generated on the server with pdf-lib from the stored record.',
  '- Profile page (#profile) with a header Profile button: profile card (edit name, change password, sync, log out, delete account), Learning overview (ring, tiles, category bars, filters), Certificate (locked and unlocked states, preview, display name, generate, download again). Light and dark themes, mobile layout, Android save/share via Capacitor Filesystem and Share.',
  '- Tested: 413 tests on the embedded database and 51 backend tests on PostgreSQL 16 (certificate eligibility at 267 and 268 lessons, authorization, duplicates, name independence, PDF text); browser end-to-end of 27 checks against a real backend; simulated Android back button; native build and cap sync with the two new plugins.',
  '- Pending: a real-device test of the PDF save/share sheet, Unicode names on the certificate, a public certificate verification page, server-checked exercises if stronger proof of completion is needed.', '')
L.push('## Next implementation task', '', 'All 268 curriculum lessons are live. Next: the standalone Python playground (Monaco + Pyodide), practice and revision pages, spaced repetition (1/3/7/30 days), flashcards, the daily challenge, weak-topic tracking and mastery scores. New lessons use the PyLesson engine with a CPython test in tests/pylessons.test.ts.', '')
writeFileSync('DEVELOPMENT_PROGRESS.md', L.join('\n'))
console.log('wrote DEVELOPMENT_PROGRESS.md')
