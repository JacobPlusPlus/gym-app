import { Router } from 'express'
import pool from '../db.js'

const router = Router()
const USER_ID = 1

// GET /api/plans
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.id,
              p.name,
              pe.exercise_id AS "exerciseId",
              e.name AS "exerciseName",
              e.muscle_group AS "muscleGroup",
              pe.sets,
              pe.reps,
              pe.position
       FROM plans p
       LEFT JOIN plan_exercises pe ON pe.plan_id = p.id
       LEFT JOIN exercises e ON e.id = pe.exercise_id
       WHERE p.user_id = $1
       ORDER BY p.id, pe.position`,
      [USER_ID],
    )

    const plans = new Map()
    for (const row of rows) {
      if (!plans.has(row.id)) {
        plans.set(row.id, { id: row.id, name: row.name, exercises: [] })
      }

      if (row.exerciseId !== null) {
        plans.get(row.id).exercises.push({
          id: row.exerciseId,
          name: row.exerciseName,
          muscleGroup: row.muscleGroup,
          sets: row.sets,
          reps: row.reps,
        })
      }
    }

    res.json([...plans.values()])
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Could not load workout plans' })
  }
})

export default router
