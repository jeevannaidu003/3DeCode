# API

Base URL: the deployed site (`https://your-site`). JSON in, JSON out. Errors look like `{ "error": "message", "code": "machine_code" }`. Protected routes need `Authorization: Bearer <accessToken>`. Lists use `limit` and `offset` and return `hasMore`.

## Authentication
| Method and path | Body | Result |
|---|---|---|
| `POST /api/auth/register` | `{ username, password }` | 201 `{ user, accessToken, accessExpiresAt, refreshToken }`. Username: 3 to 32 of `A-Z a-z 0-9 _ . -`. Password: 8 to 128 characters, a letter and a digit, not a common password. 409 if taken. |
| `POST /api/auth/login` | `{ username, password }` | `{ user, accessToken, ..., refreshToken }`. Wrong password and unknown user give the same 401. |
| `POST /api/auth/refresh` | `{ refreshToken }` | A new token pair; the old refresh token stops working. |
| `POST /api/auth/logout` | `{ refreshToken?, allDevices? }` | Revokes this login (or all). |
| `GET /api/auth/me` | | `{ user }` |
| `GET /api/auth/username-available?username=x` | | `{ available }` |
| `POST /api/auth/password` | `{ currentPassword, newPassword }` | Checks the current password, applies the password rules, stores a fresh scrypt hash and signs out the other devices (this device stays signed in). |

Limits per 15 minutes unless stated: login 8 per username and 30 per IP; register 10 per hour per IP. There is no password-recovery endpoint: `POST /api/auth/recover` was removed and now returns 404. Exceeding returns 429 with `Retry-After`.

## Profile
`GET /api/users/profile`, `PUT /api/users/profile` (`displayName`, `bio`, `learningGoal`, `profileImage`, `preferredTheme`, `email`), `DELETE /api/users/account` (`{ password }`, deletes everything).

## Learning statistics and certificate
All routes need sign-in and only ever read or change the caller's own data.

| Method and path | Body | Result |
|---|---|---|
| `GET /api/learning/stats` | | `{ curriculumVersion, totalLessons, completedLessons, remainingLessons, percentage, totalCategories, completedCategories, status: not_started\|in_progress\|completed, categories:[{ id, title, total, completed, remaining, percentage, complete }] }`. A lesson counts only when its stored status is `completed` and its id is in the official curriculum. |
| `GET /api/certificate` | | `{ curriculumVersion, courseTitle, eligibility:{ eligible, completedLessons, totalLessons, remainingLessons, percentage }, displayName, suggestedName, certificate\|null, earlier:[...] }`. Read-only. |
| `PUT /api/certificate/name` | `{ displayName }` | Saves the certificate display name only (profile name and username are untouched). 2 to 60 characters: Latin letters with accents, spaces, dots, apostrophes, hyphens. Updates an already issued certificate's printed name. |
| `POST /api/certificate/issue` | `{ displayName? }` | Re-reads the stored progress and issues the certificate only if every lesson of the current curriculum is completed: 201 `{ created:true, certificate }`. Repeating it returns 200 with the same certificate. 403 `not_eligible` if lessons are missing, 400 `name_required` if there is no printable name. Anything else in the body (such as a claimed completion count) is ignored. |
| `GET /api/certificate/pdf?id=` | | The PDF (`application/pdf`, landscape A4) of the caller's certificate: the current one, or an earlier one by id. Someone else's id returns 404. |

## Progress
* `POST /api/progress/sync`: body `{ completed:{lessonId:time}, removed:{lessonId:time}, visited:{lessonId:time}, days:["YYYY-MM-DD"], categories, timeSpent, bookmarks:{lessonId:{at,removed?}}, settings:{theme,playbackSpeed,updatedAt} }`, every field optional. Returns `{ progress, serverTime }` with the merged state, `streak` and `totalTimeSpent`. Newest change per item wins; safe to repeat.
* `GET /api/progress?limit&offset`: per-lesson rows. `GET /api/progress/summary`. `PUT /api/progress/:lessonId` with `{ completed?, categoryId?, at?, timeSpent? }`.
* `GET /api/streaks`.

## Bookmarks, settings, practice
`GET /api/bookmarks`, `POST /api/bookmarks {lessonId}`, `DELETE /api/bookmarks/:lessonId`. `GET /api/settings`, `PUT /api/settings`. `GET /api/practice/history?limit&offset&problemId`, `POST /api/practice/submissions { problemId, status: passed|failed|error, attempts, executionTime, clientId }` (`clientId` makes retries count once).

## Health
`GET /api/health` returns `{ ok, db }`, 503 if the database is unreachable. Use it for uptime monitoring.

## CORS
Only listed origins get CORS headers: `https://localhost` and `capacitor://localhost` (the Android app), anything in `CORS_ORIGINS`, and `http://localhost:*` outside production. The website on its own domain is same-origin and needs nothing.
