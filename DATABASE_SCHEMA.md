# Database schema

PostgreSQL. Changes are made only through `server/migrations.ts` (`001_accounts`, `002_normalized_schema`, `003_certificates`). The server applies pending migrations when it starts, under an advisory lock so several instances starting together do not collide. Run them by hand with `npm run db:migrate`.

Upgrading an older database: migration 002 copies completed lessons and study days from the old `progress` JSON blob into the new tables. The old `progress` table is left in place and can be dropped later.

| Table | Purpose | Key columns |
|---|---|---|
| `users` | Accounts | `id`, `username`, `username_lower` (unique), `email` (optional, unique), `password_hash`, `recovery_hash` (no longer used, kept so no data is destroyed), `account_status`, `created_at`, `updated_at`, `last_login` |
| `user_profiles` | Profile | `user_id` (unique), `display_name`, `certificate_display_name` (migration 003; separate from the profile name), `profile_image`, `bio`, `learning_goal`, `preferred_theme` |
| `certificates` | Issued completion certificates (migration 003) | `certificate_id` (unique, `3DC-XXXX-XXXX-XXXX`), `user_id`, `display_name`, `course_title`, `curriculum_version`, `completed_lessons`, `total_lessons`, `completion_status` (`completed`), `issued_at`, `updated_at`; `UNIQUE(user_id, curriculum_version)` |
| `user_progress` | One row per user and lesson | `UNIQUE(user_id, lesson_id)`, `category_id`, `completion_status` (`not_started`, `in_progress`, `completed`), `completion_percentage`, `last_position` (JSON, holds the last visit time), `time_spent`, `completed_at`, `completion_changed_at`, `updated_at` |
| `user_activity` | Activity log | `activity_type`, `lesson_id`, `activity_date`, `duration`, `metadata`; unique index so each user has one `study_day` per date |
| `user_streaks` | Cached streak | `current_streak`, `longest_streak`, `last_activity_date` (recomputed from `user_activity`) |
| `user_bookmarks` | Bookmarks | `UNIQUE(user_id, lesson_id)`, `is_removed` (kept so a removal syncs), `updated_at` |
| `user_problem_submissions` | Practice history | `problem_id`, `submission_status`, `attempts`, `execution_time`, `submitted_at`, `client_id` (unique per user, makes retries count once) |
| `user_settings` | Settings | `theme`, `playback_speed`, `editor_preferences`, `notification_preferences`, `updated_at` |
| `sessions` | Logins | `id`, `user_id`, `family_id`, `refresh_hash`, `expires_at`, `revoked_at`, `user_agent` |
| `rate_limits` | Fixed-window counters | `(key, window_start)`, `count` |
| `schema_migrations` | Applied migrations | `id`, `applied_at` |
| `settings` | Internal key/value (token secret when `AUTH_SECRET` is unset) | `key`, `value` |

Every user-owned table references `users(id)` with `ON DELETE CASCADE`, so deleting an account removes all of its data. Indexes cover the lookups the API makes (`user_id` plus time, usernames, sessions by user and family).
