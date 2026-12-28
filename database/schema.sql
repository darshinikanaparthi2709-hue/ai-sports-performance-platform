# PostgreSQL Database Schema — AthletiQ (AI Sports Performance & Career Platform)
# Target: PostgreSQL 15+ / Supabase PostgreSQL

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom enums
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('ATHLETE', 'COACH', 'RECRUITER', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE training_intensity AS ENUM ('LOW', 'MODERATE', 'HIGH', 'MAX');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE training_status AS ENUM ('PLANNED', 'COMPLETED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE recommendation_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE recommendation_status AS ENUM ('ACTIVE', 'ACCEPTED', 'COMPLETED', 'DISMISSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  role            user_role NOT NULL DEFAULT 'ATHLETE',
  avatar_url      TEXT,
  bio             TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Refresh Tokens (hashed JWT refresh token store for rotation & revocation)
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash      TEXT NOT NULL UNIQUE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at      TIMESTAMPTZ NOT NULL,
  revoked_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);

-- 3. Sports
CREATE TABLE IF NOT EXISTS sports (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL UNIQUE,
  category        TEXT NOT NULL,
  description     TEXT,
  primary_metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
  icon            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sports_category ON sports(category);

-- 4. Athletes
CREATE TABLE IF NOT EXISTS athletes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  sport_id          UUID REFERENCES sports(id) ON DELETE SET NULL,
  position          TEXT,
  age               INTEGER CHECK (age IS NULL OR (age >= 10 AND age <= 100)),
  height_cm         NUMERIC(5,2) CHECK (height_cm IS NULL OR (height_cm > 80 AND height_cm < 260)),
  weight_kg         NUMERIC(5,2) CHECK (weight_kg IS NULL OR (weight_kg > 20 AND weight_kg < 300)),
  dominant_side     TEXT,
  experience_years  INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0 AND experience_years <= 60),
  location          TEXT,
  club_team         TEXT,
  career_level      TEXT NOT NULL DEFAULT 'Collegiate',
  readiness_score   NUMERIC(5,2) NOT NULL DEFAULT 75.00 CHECK (readiness_score >= 0 AND readiness_score <= 100),
  profile_headline  TEXT,
  is_discoverable   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_athletes_sport_id ON athletes(sport_id);
CREATE INDEX IF NOT EXISTS idx_athletes_discoverable ON athletes(is_discoverable, readiness_score DESC);
CREATE INDEX IF NOT EXISTS idx_athletes_career_level ON athletes(career_level);

-- 5. Coaches
CREATE TABLE IF NOT EXISTS coaches (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  sport_id          UUID REFERENCES sports(id) ON DELETE SET NULL,
  specialization    TEXT,
  certifications    TEXT,
  years_experience  INTEGER NOT NULL DEFAULT 0 CHECK (years_experience >= 0 AND years_experience <= 70),
  organization      TEXT,
  hourly_rate       NUMERIC(10,2) CHECK (hourly_rate IS NULL OR hourly_rate >= 0),
  verified          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_coaches_sport_id ON coaches(sport_id);

-- 6. Performance metrics
CREATE TABLE IF NOT EXISTS performance (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id        UUID NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  sport_id          UUID REFERENCES sports(id) ON DELETE SET NULL,
  metric_name       TEXT NOT NULL,
  metric_category   TEXT NOT NULL,
  value             NUMERIC(12,4) NOT NULL,
  unit              TEXT NOT NULL,
  benchmark_value   NUMERIC(12,4),
  percentile        NUMERIC(5,2) CHECK (percentile IS NULL OR (percentile >= 0 AND percentile <= 100)),
  recorded_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes             TEXT,
  recorded_by_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_performance_athlete_recorded ON performance(athlete_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_performance_category ON performance(metric_category);
CREATE INDEX IF NOT EXISTS idx_performance_sport_id ON performance(sport_id);

-- 7. Training Sessions
CREATE TABLE IF NOT EXISTS training_sessions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id        UUID NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  coach_id          UUID REFERENCES coaches(id) ON DELETE SET NULL,
  sport_id          UUID REFERENCES sports(id) ON DELETE SET NULL,
  title             TEXT NOT NULL,
  session_type      TEXT NOT NULL,
  duration_minutes  INTEGER NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 600),
  intensity         training_intensity NOT NULL DEFAULT 'MODERATE',
  rpe               INTEGER CHECK (rpe IS NULL OR (rpe >= 1 AND rpe <= 10)),
  calories_burned   INTEGER CHECK (calories_burned IS NULL OR calories_burned >= 0),
  distance_km       NUMERIC(8,2) CHECK (distance_km IS NULL OR distance_km >= 0),
  status            training_status NOT NULL DEFAULT 'PLANNED',
  scheduled_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at      TIMESTAMPTZ,
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_training_athlete_scheduled ON training_sessions(athlete_id, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_training_coach_id ON training_sessions(coach_id);
CREATE INDEX IF NOT EXISTS idx_training_status ON training_sessions(status);

-- 8. Achievements
CREATE TABLE IF NOT EXISTS achievements (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id        UUID NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  category          TEXT NOT NULL,
  event_name        TEXT,
  rank_result       TEXT,
  achieved_at       TIMESTAMPTZ NOT NULL,
  description       TEXT,
  verified          BOOLEAN NOT NULL DEFAULT FALSE,
  proof_url         TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_achievements_athlete_date ON achievements(athlete_id, achieved_at DESC);

-- 9. AI Recommendations
CREATE TABLE IF NOT EXISTS recommendations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id        UUID NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  generated_by      TEXT NOT NULL DEFAULT 'engine:sports-science-v1',
  category          TEXT NOT NULL,
  priority          recommendation_priority NOT NULL DEFAULT 'MEDIUM',
  title             TEXT NOT NULL,
  rationale         TEXT NOT NULL,
  action_steps      JSONB NOT NULL DEFAULT '[]'::jsonb,
  focus_metrics     JSONB NOT NULL DEFAULT '[]'::jsonb,
  status            recommendation_status NOT NULL DEFAULT 'ACTIVE',
  confidence_score  NUMERIC(4,2) CHECK (confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 1)),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_recommendations_athlete_status ON recommendations(athlete_id, status);

-- 10. Posture Analysis History
CREATE TABLE IF NOT EXISTS posture_analyses (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id        UUID NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  exercise_type     TEXT NOT NULL,
  media_filename    TEXT NOT NULL,
  media_type        TEXT NOT NULL,
  status            TEXT NOT NULL,
  score             NUMERIC(5,2) CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  key_angles        JSONB NOT NULL DEFAULT '{}'::jsonb,
  feedback          JSONB NOT NULL DEFAULT '[]'::jsonb,
  engine_used       TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_posture_athlete_created ON posture_analyses(athlete_id, created_at DESC);

-- Auto-update updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_athletes_updated_at ON athletes;
CREATE TRIGGER trg_athletes_updated_at BEFORE UPDATE ON athletes FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_coaches_updated_at ON coaches;
CREATE TRIGGER trg_coaches_updated_at BEFORE UPDATE ON coaches FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_training_updated_at ON training_sessions;
CREATE TRIGGER trg_training_updated_at BEFORE UPDATE ON training_sessions FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_recommendations_updated_at ON recommendations;
CREATE TRIGGER trg_recommendations_updated_at BEFORE UPDATE ON recommendations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
