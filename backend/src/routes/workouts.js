import { Router } from 'express'
import pool from '../db.js'

const router = Router()
const USER_ID = 1

const validateWorkout = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'A workout object is required'
  }

  if (!Number.isInteger(body.planId) || body.planId < 1) {
    return 'A valid planId is required'
  }

  if (
    typeof body.workoutDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(body.workoutDate) ||
    Number.isNaN(Date.parse(`${body.workoutDate}T00:00:00Z`)) ||
    new Date(`${body.workoutDate}T00:00:00Z`).toISOString().slice(0, 10) !==
      body.workoutDate
  ) {
    return 'workoutDate must be a valid date in YYYY-MM-DD format'
  }

  if (
    !Number.isInteger(body.durationMin) ||
    body.durationMin < 1 ||
    body.durationMin > 1440
  ) {
    return 'durationMin must be an integer between 1 and 1440'
  }

  if (!Array.isArray(body.exercises) || body.exercises.length === 0) {
    return 'At least one completed exercise is required'
  }

  const exerciseIds = new Set()
  for (const exercise of body.exercises) {
    if (
      !exercise ||
      typeof exercise !== 'object' ||
      !Number.isInteger(exercise.exerciseId) ||
      exercise.exerciseId < 1 ||
      exerciseIds.has(exercise.exerciseId)
    ) {
      return 'Each exercise must have a unique, valid exerciseId'
    }
    exerciseIds.add(exercise.exerciseId)

    if (
      !Array.isArray(exercise.sets) ||
      exercise.sets.length === 0 ||
      exercise.sets.length > 50
    ) {
      return 'Each completed exercise must have between 1 and 50 sets'
    }

    for (const set of exercise.sets) {
      if (!set || !Number.isInteger(set.reps) || set.reps < 1 || set.reps > 1000) {
        return 'Each set must have between 1 and 1000 repetitions'
      }

      if (
        typeof set.weightKg !== 'number' ||
        !Number.isFinite(set.weightKg) ||
        set.weightKg < 0 ||
        set.weightKg > 999.99 ||
        Math.abs(Math.round(set.weightKg * 100) - set.weightKg * 100) > 1e-8
      ) {
        return 'Each set weight must be a number between 0 and 999.99 kg with at most 2 decimal places'
      }
    }
  }

  return null
}

// POST /api/workouts
router.post('/', async (req, res) => {
  const validationError = validateWorkout(req.body)
  if (validationError) {
    return res.status(400).json({ error: validationError })
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const planResult = await client.query(
      'SELECT id FROM plans WHERE id = $1 AND user_id = $2 FOR KEY SHARE',
      [req.body.planId, USER_ID],
    )

    if (planResult.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Workout plan not found' })
    }

    const exerciseIds = req.body.exercises.map((exercise) => exercise.exerciseId)
    const planExercises = await client.query(
      'SELECT exercise_id FROM plan_exercises WHERE plan_id = $1 AND exercise_id = ANY($2::int[])',
      [req.body.planId, exerciseIds],
    )
    if (planExercises.rowCount !== exerciseIds.length) {
      await client.query('ROLLBACK')
      return res.status(400).json({
        error: 'Every exercise must belong to the selected workout plan',
      })
    }

    const workoutResult = await client.query(
      `INSERT INTO workouts (user_id, plan_id, workout_date, duration_min)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [USER_ID, req.body.planId, req.body.workoutDate, req.body.durationMin],
    )
    const workoutId = workoutResult.rows[0].id

    for (const exercise of req.body.exercises) {
      for (const [index, set] of exercise.sets.entries()) {
        await client.query(
          `INSERT INTO workout_sets
             (workout_id, exercise_id, set_number, reps, weight_kg)
           VALUES ($1, $2, $3, $4, $5)`,
          [workoutId, exercise.exerciseId, index + 1, set.reps, set.weightKg],
        )
      }
    }

    await client.query('COMMIT')
    return res.status(201).json({ id: workoutId })
  } catch (err) {
    try {
      await client.query('ROLLBACK')
    } catch (rollbackError) {
      console.error('Could not roll back workout transaction', rollbackError)
    }
    console.error(err)
    return res.status(500).json({ error: 'Could not save workout' })
  } finally {
    client.release()
  }
})

export default router
