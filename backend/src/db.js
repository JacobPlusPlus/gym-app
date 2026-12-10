import pg from 'pg'
import 'dotenv/config'
import { workoutPlanPresets } from './db/presets.js'

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
})

export async function initializeAuthSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth_sessions (
      id BIGSERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash CHAR(64) UNIQUE NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await pool.query(
    'CREATE INDEX IF NOT EXISTS auth_sessions_expires_at_idx ON auth_sessions (expires_at)',
  )
}

export async function initializePlansSchemaAndPresets() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    await client.query(`
      ALTER TABLE plans
        ALTER COLUMN user_id DROP NOT NULL,
        ALTER COLUMN name TYPE VARCHAR(100);

      ALTER TABLE plans ADD COLUMN IF NOT EXISTS slug VARCHAR(80);
      ALTER TABLE plans ADD COLUMN IF NOT EXISTS subtitle VARCHAR(120);
      ALTER TABLE plans ADD COLUMN IF NOT EXISTS category VARCHAR(40);
      ALTER TABLE plans ADD COLUMN IF NOT EXISTS difficulty VARCHAR(20);
      ALTER TABLE plans ADD COLUMN IF NOT EXISTS duration_min INTEGER;

      ALTER TABLE plans ALTER COLUMN slug DROP NOT NULL;
      DROP INDEX IF EXISTS plans_slug_unique_idx;
      CREATE UNIQUE INDEX IF NOT EXISTS plans_preset_slug_unique_idx
        ON plans (slug)
        WHERE user_id IS NULL AND slug IS NOT NULL;
      CREATE INDEX IF NOT EXISTS plans_user_id_idx ON plans (user_id);
    `)

    const exerciseIds = [...new Set(workoutPlanPresets.flatMap((plan) =>
      plan.items.map((item) => item.exerciseId),
    ))]
    const { rows: exercises } = await client.query(
      'SELECT id FROM exercises WHERE id = ANY($1::int[])',
      [exerciseIds],
    )
    if (exercises.length !== exerciseIds.length) {
      const availableIds = new Set(exercises.map((exercise) => exercise.id))
      const missingIds = exerciseIds.filter((id) => !availableIds.has(id))
      throw new Error(`Cannot seed workout plans; missing exercise IDs: ${missingIds.join(', ')}`)
    }

    for (const plan of workoutPlanPresets) {
      const { rows } = await client.query(
        `INSERT INTO plans (user_id, name, slug, subtitle, category, difficulty, duration_min)
         VALUES (NULL, $1, $2, $3, $4, $5, $6)
         ON CONFLICT (slug) WHERE user_id IS NULL AND slug IS NOT NULL DO UPDATE
         SET user_id = NULL,
             name = EXCLUDED.name,
             subtitle = EXCLUDED.subtitle,
             category = EXCLUDED.category,
             difficulty = EXCLUDED.difficulty,
             duration_min = EXCLUDED.duration_min
         WHERE plans.user_id IS NULL
         RETURNING id`,
        [plan.name, plan.slug, plan.subtitle, plan.category, plan.difficulty, plan.durationMin],
      )

      if (!rows[0]) {
        throw new Error(`Cannot seed workout plan "${plan.slug}": its slug belongs to a user plan`)
      }

      const planId = rows[0].id
      await client.query('DELETE FROM plan_exercises WHERE plan_id = $1', [planId])

      const values = plan.items.flatMap((item, index) => [
        planId,
        item.exerciseId,
        item.sets,
        item.reps,
        index + 1,
      ])
      const placeholders = plan.items.map((_, index) => {
        const firstParameter = index * 5 + 1
        return `($${firstParameter}, $${firstParameter + 1}, $${firstParameter + 2}, $${firstParameter + 3}, $${firstParameter + 4})`
      })

      await client.query(
        `INSERT INTO plan_exercises (plan_id, exercise_id, sets, reps, position)
         VALUES ${placeholders.join(', ')}`,
        values,
      )
    }

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function initializeWorkoutsSchema() {
  await pool.query(`
    ALTER TABLE workouts
      ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'completed',
      ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS finished_at TIMESTAMPTZ;

    UPDATE workouts
    SET started_at = workout_date::timestamp
    WHERE started_at IS NULL;

    ALTER TABLE workouts
      ALTER COLUMN started_at SET DEFAULT NOW(),
      ALTER COLUMN started_at SET NOT NULL;

    CREATE INDEX IF NOT EXISTS workouts_user_id_idx
      ON workouts (user_id);

    CREATE INDEX IF NOT EXISTS workout_sets_workout_id_idx
      ON workout_sets (workout_id);

    CREATE UNIQUE INDEX IF NOT EXISTS workouts_one_active_per_user_idx
      ON workouts (user_id)
      WHERE status = 'active';
  `);
}

export default pool