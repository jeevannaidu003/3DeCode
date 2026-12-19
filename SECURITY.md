# Security

| Concern | What is done |
|---|---|
| Passwords | scrypt (N=2^15, r=8, p=1, random 16-byte salt per user). Never stored or logged in plain text. Hashes are never returned by the API. |
| Sessions | 15-minute signed access tokens plus rotating refresh tokens stored as SHA-256 hashes. Logout, password change and replay of a used refresh token revoke sessions on the server. |
| Enumeration and timing | Login returns one message for unknown user and wrong password and hashes against a dummy value when the user does not exist. |
| Brute force | Database-backed rate limits on login, register, refresh, password change and account deletion (work across serverless instances). |
| Injection | Every query is parameterised. Every body and query string is validated with zod before use. User ids come from the verified token, never from the request. |
| CORS | Explicit allow-list, never `*`. |
| Transport | HTTPS only in production (Vercel and Render terminate TLS). The Android app refuses a non-https API address and the manifest does not allow cleartext. |
| Secrets | Only in environment variables (`DATABASE_URL`, `AUTH_SECRET`). The APK and the website bundle contain only the public `VITE_API_BASE`. `.env*` files are git-ignored; `.env.example` has no values. |
| Errors | Unexpected errors return a generic 500. Stack traces and SQL go to the server log only. |
| Token storage | Android: Keystore-backed secure storage for the refresh token, access token in memory. Web: `localStorage`. An XSS bug on the website could read that token, which is why the app ships no third-party scripts. |

## Limitations to know about

* Username-only accounts have no email, and password recovery was removed on purpose (no email, OTP or recovery code). A forgotten password cannot be reset, so the account cannot be recovered. Changing a password needs the current one. The unused `users.recovery_hash` column is kept, with its old values, so no data is destroyed; it is never read or written. An administrator can clear it with `UPDATE users SET recovery_hash = NULL`.
* No email verification, no CAPTCHA, no two-factor sign-in.
* Rate limiting is per IP and per username; a distributed attack could still make many guesses across many IPs (the per-username limit of 8 per 15 minutes bounds guessing against any one account).
* `AUTH_SECRET` should be set in production. If it is not, a random secret is generated once and stored in the database, so anyone with database access could sign tokens.
* Database backups are the host's job (see DEPLOYMENT_GUIDE.md).

## Certificate policy

* **Issued only by the server.** `POST /api/certificate/issue` re-reads the user's stored progress and the official lesson ids (`server/curriculum.generated.ts`, generated from `src/curriculum` and checked by a test so the two cannot drift). The request cannot say who is eligible. Partly finished, visited and bookmarked lessons do not count.
* **One per user per curriculum version.** A database unique key `(user_id, curriculum_version)` makes repeated or simultaneous requests return the same certificate. The version changes when a lesson is added, removed or renamed (`npm run curriculum:gen`); then a new certificate is earned for the new version and the old one stays downloadable.
* **Permanent once issued.** Losing, resetting or un-completing progress later neither revokes the certificate nor issues another. Only deleting the account removes it (the row cascades).
* **Name.** The certificate display name is stored separately from the username and the profile name and can be changed at any time; the PDF always prints the saved name. The certificate ID and issue date never change.
* **Private.** Every certificate route needs sign-in and filters by the caller's user id. Another user's certificate id returns 404.
* **Wording.** The certificate says it is issued by the 3DeCode learning platform and is not an accredited academic qualification. It makes no accreditation, university or government claim.
* **Known limit.** Lesson completion is recorded by the app and synced to the server. The server verifies what is stored, but it cannot prove the person studied: someone who writes their own API calls can mark lessons completed. If that matters later, add server-checked exercises (for example, run the learner's code against tests on the server) before issuing.
* **Names in other scripts** (for example Telugu or Hindi) cannot be printed yet, because the PDF uses the built-in Latin fonts. The API rejects them with a clear message. Embedding a Unicode font is the fix.
* There is no public verification page yet, so a certificate ID cannot be checked by a third party.
