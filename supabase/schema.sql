-- ─── Habify Database Schema ────────────────────────────────────────────────────
-- Run this in: Supabase Dashboard → SQL Editor → New Query → Run

-- Practice Scores
CREATE TABLE IF NOT EXISTS practice_scores (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  topic TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 10),
  timestamp BIGINT NOT NULL,
  UNIQUE(user_id, date, topic)
);
ALTER TABLE practice_scores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_practice_scores" ON practice_scores;
CREATE POLICY "own_practice_scores" ON practice_scores
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Custom Practices
CREATE TABLE IF NOT EXISTS custom_practices (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL,
  color TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);
ALTER TABLE custom_practices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_custom_practices" ON custom_practices;
CREATE POLICY "own_custom_practices" ON custom_practices
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Focus Sessions
CREATE TABLE IF NOT EXISTS focus_sessions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  duration INTEGER NOT NULL,
  target_duration INTEGER NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  timestamp BIGINT NOT NULL
);
ALTER TABLE focus_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_focus_sessions" ON focus_sessions;
CREATE POLICY "own_focus_sessions" ON focus_sessions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Medicines
CREATE TABLE IF NOT EXISTS medicines (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dose TEXT NOT NULL,
  unit TEXT NOT NULL,
  reminder_times TEXT[] NOT NULL DEFAULT '{}',
  notification_ids TEXT[] NOT NULL DEFAULT '{}',
  created_at BIGINT NOT NULL
);
ALTER TABLE medicines ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_medicines" ON medicines;
CREATE POLICY "own_medicines" ON medicines
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Medicine Logs
CREATE TABLE IF NOT EXISTS medicine_logs (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  medicine_id TEXT NOT NULL,
  date TEXT NOT NULL,
  taken BOOLEAN NOT NULL DEFAULT FALSE,
  taken_at BIGINT,
  UNIQUE(user_id, medicine_id, date)
);
ALTER TABLE medicine_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_medicine_logs" ON medicine_logs;
CREATE POLICY "own_medicine_logs" ON medicine_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Exercises
CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  muscles TEXT[] NOT NULL DEFAULT '{}',
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  created_at BIGINT NOT NULL
);
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_exercises" ON exercises;
CREATE POLICY "own_exercises" ON exercises
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Exercise Logs
CREATE TABLE IF NOT EXISTS exercise_logs (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  date TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  last_done_at BIGINT,
  UNIQUE(user_id, exercise_id, date)
);
ALTER TABLE exercise_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_exercise_logs" ON exercise_logs;
CREATE POLICY "own_exercise_logs" ON exercise_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Exercise Settings (one row per user)
CREATE TABLE IF NOT EXISTS exercise_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  interval_minutes INTEGER NOT NULL DEFAULT 60,
  start_hour INTEGER NOT NULL DEFAULT 9,
  end_hour INTEGER NOT NULL DEFAULT 18,
  notification_ids TEXT[] NOT NULL DEFAULT '{}'
);
ALTER TABLE exercise_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_exercise_settings" ON exercise_settings;
CREATE POLICY "own_exercise_settings" ON exercise_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Challenges
CREATE TABLE IF NOT EXISTS challenges (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL,
  color TEXT NOT NULL,
  schedule_type TEXT NOT NULL CHECK (schedule_type IN ('interval', 'times', 'daily')),
  interval_minutes INTEGER,
  start_hour INTEGER,
  end_hour INTEGER,
  times TEXT[] DEFAULT '{}',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  notification_ids TEXT[] NOT NULL DEFAULT '{}',
  created_at BIGINT NOT NULL
);
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_challenges" ON challenges;
CREATE POLICY "own_challenges" ON challenges
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Challenge Logs
CREATE TABLE IF NOT EXISTS challenge_logs (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  challenge_id TEXT NOT NULL,
  date TEXT NOT NULL,
  slot TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at BIGINT
);
ALTER TABLE challenge_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own_challenge_logs" ON challenge_logs;
CREATE POLICY "own_challenge_logs" ON challenge_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
