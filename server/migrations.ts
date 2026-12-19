/**
 * Database migrations, applied in order and recorded in schema_migrations. Never edit a migration that has shipped:
 * add a new one. `npm run db:migrate` applies them to DATABASE_URL; the server also applies pending ones on start.
 */
export interface Migration {
  id: string
  sql: string
}

export const MIGRATIONS: Migration[] = [
  {
    id: '001_accounts',
    sql: `
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL,
  username_lower TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS progress (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`,
  },
  {
    id: '002_normalized_schema',
    sql: `
ALTER TABLE users RENAME COLUMN last_login_at TO last_login;
ALTER TABLE users ADD COLUMN email TEXT;
ALTER TABLE users ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE users ADD COLUMN account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active','suspended'));
ALTER TABLE users ADD COLUMN recovery_hash TEXT;
CREATE UNIQUE INDEX users_email_unique ON users (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE user_profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT,
  profile_image TEXT,
  bio TEXT,
  learning_goal TEXT,
  preferred_theme TEXT CHECK (preferred_theme IN ('dark','light')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_progress (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  category_id TEXT,
  completion_status TEXT NOT NULL DEFAULT 'in_progress' CHECK (completion_status IN ('not_started','in_progress','completed')),
  completion_percentage SMALLINT NOT NULL DEFAULT 0 CHECK (completion_percentage BETWEEN 0 AND 100),
  last_position JSONB,
  time_spent INTEGER NOT NULL DEFAULT 0 CHECK (time_spent >= 0),
  completed_at TIMESTAMPTZ,
  completion_changed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);
CREATE INDEX user_progress_user_updated ON user_progress (user_id, updated_at DESC);

CREATE TABLE user_activity (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  lesson_id TEXT,
  activity_date DATE NOT NULL,
  duration INTEGER,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX user_activity_study_day ON user_activity (user_id, activity_date) WHERE activity_type = 'study_day';
CREATE INDEX user_activity_user_date ON user_activity (user_id, activity_date DESC);

CREATE TABLE user_streaks (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_activity_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_bookmarks (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  is_removed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);

CREATE TABLE user_problem_submissions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL,
  client_id TEXT,
  submission_status TEXT NOT NULL CHECK (submission_status IN ('passed','failed','error')),
  attempts INTEGER NOT NULL DEFAULT 1 CHECK (attempts >= 1),
  execution_time INTEGER,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX user_submissions_client ON user_problem_submissions (user_id, client_id) WHERE client_id IS NOT NULL;
CREATE INDEX user_submissions_user_time ON user_problem_submissions (user_id, submitted_at DESC);

CREATE TABLE user_settings (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  theme TEXT CHECK (theme IN ('dark','light')),
  playback_speed NUMERIC(4,2),
  editor_preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  notification_preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id TEXT NOT NULL,
  refresh_hash TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_family ON sessions (family_id);

CREATE TABLE rate_limits (
  key TEXT NOT NULL,
  window_start BIGINT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);

-- carry over anything saved by the earlier single-blob format
INSERT INTO user_profiles (user_id, display_name) SELECT id, username FROM users ON CONFLICT DO NOTHING;
INSERT INTO user_progress (user_id, lesson_id, completion_status, completion_percentage, completed_at, completion_changed_at)
  SELECT p.user_id, e.key, 'completed', 100, (e.value #>> '{}')::timestamptz, (e.value #>> '{}')::timestamptz
  FROM progress p, jsonb_each(CASE WHEN jsonb_typeof(p.data->'completed') = 'object' THEN p.data->'completed' ELSE '{}'::jsonb END) e
  WHERE (e.value #>> '{}') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
  ON CONFLICT DO NOTHING;
INSERT INTO user_activity (user_id, activity_type, activity_date)
  SELECT p.user_id, 'study_day', d::date
  FROM progress p, jsonb_array_elements_text(CASE WHEN jsonb_typeof(p.data->'days') = 'array' THEN p.data->'days' ELSE '[]'::jsonb END) d
  WHERE d ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
  ON CONFLICT DO NOTHING;`,
  },
  {
    id: '003_certificates',
    // Additive and idempotent: one nullable column and one new table. No existing data is touched or removed.
    sql: `
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS certificate_display_name TEXT;

CREATE TABLE IF NOT EXISTS certificates (
  id BIGSERIAL PRIMARY KEY,
  certificate_id TEXT NOT NULL UNIQUE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  course_title TEXT NOT NULL,
  curriculum_version TEXT NOT NULL,
  completed_lessons INTEGER NOT NULL CHECK (completed_lessons >= 0),
  total_lessons INTEGER NOT NULL CHECK (total_lessons > 0),
  completion_status TEXT NOT NULL DEFAULT 'completed' CHECK (completion_status = 'completed'),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, curriculum_version)
);
CREATE INDEX IF NOT EXISTS certificates_user ON certificates (user_id);`,
  },
]
