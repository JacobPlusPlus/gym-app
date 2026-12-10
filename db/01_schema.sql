-- Gym App database schema (PostgreSQL)
-- runs automatically when the docker container starts for the first time
-- (see docker-compose.yml)

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(50) UNIQUE NOT NULL,
    email         VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    weight_kg     NUMERIC(5,2),
    height_cm     INTEGER,
    created_at    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE auth_sessions (
    id         BIGSERIAL PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash CHAR(64) UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX auth_sessions_expires_at_idx ON auth_sessions (expires_at);

-- shared catalog of exercises, same for every user
-- the data comes from frontend/src/data/exercises.json
CREATE TABLE exercises (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    equipment    VARCHAR(50) NOT NULL,    -- Barbell, Dumbbells, Cable, Bodyweight, Machine...
    muscle_group VARCHAR(50) NOT NULL,    -- Legs, Back, Chest, Shoulders, Arms, Glutes, Core
    image        VARCHAR(100),            -- file name in frontend/src/assets/exercises
    difficulty   VARCHAR(20)              -- Beginner, Intermediate, Advanced
);

-- a plan is one of the cards in the Workout tab
-- user_id is NULL for plans shared with everyone
-- slug is NULL for private plans and unique only among shared presets
CREATE TABLE plans (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name         VARCHAR(100) NOT NULL,
    slug         VARCHAR(80),
    subtitle     VARCHAR(120),
    category     VARCHAR(40),
    difficulty   VARCHAR(20),
    duration_min INTEGER CHECK (duration_min > 0),
    created_at   TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX plans_preset_slug_unique_idx
    ON plans (slug)
    WHERE user_id IS NULL AND slug IS NOT NULL;
CREATE INDEX plans_user_id_idx ON plans (user_id);

-- which exercises are in a plan and in what order
CREATE TABLE plan_exercises (
    id          SERIAL PRIMARY KEY,
    plan_id     INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    exercise_id INTEGER NOT NULL REFERENCES exercises(id),
    sets        INTEGER NOT NULL CHECK (sets > 0),
    reps        INTEGER NOT NULL CHECK (reps > 0),
    position    INTEGER NOT NULL,
    UNIQUE (plan_id, position)
);

-- one finished training session
CREATE TABLE workouts (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id      INTEGER REFERENCES plans(id) ON DELETE SET NULL, -- keep the workout even if the plan gets deleted
    workout_date DATE NOT NULL,
    duration_min INTEGER,
    notes        TEXT
);

-- every set done during a workout (this is what the Raport tab sums up)
CREATE TABLE workout_sets (
    id          SERIAL PRIMARY KEY,
    workout_id  INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    exercise_id INTEGER NOT NULL REFERENCES exercises(id),
    set_number  INTEGER NOT NULL,
    reps        INTEGER NOT NULL CHECK (reps > 0),
    weight_kg   NUMERIC(5,2) NOT NULL DEFAULT 0
);

ALTER TABLE workouts
ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'cancelled'));

ALTER TABLE workouts
ADD COLUMN started_at TIMESTAMP NOT NULL DEFAULT NOW();

ALTER TABLE workouts
ADD COLUMN finished_at TIMESTAMP;

CREATE INDEX workouts_user_status_idx
ON workouts(user_id, status);