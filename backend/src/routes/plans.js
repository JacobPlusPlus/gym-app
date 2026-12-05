import { Router } from 'express'
import pool from '../db.js'
import requireAuth from '../auth/requireAuth.js'

const router = Router()
router.use(requireAuth)

router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.id,
              p.name,
              p.slug,
              p.subtitle,
              p.category,
              p.difficulty,
              p.duration_min AS "durationMin",
              p.user_id IS NULL AS "isPreset",
              COALESCE(
                json_agg(
                  json_build_object(
                    'exerciseId', e.id,
                    'name', e.name,
                    'equipment', e.equipment,
                    'muscleGroup', e.muscle_group,
                    'image', e.image,
                    'difficulty', e.difficulty,
                    'sets', pe.sets,
                    'reps', pe.reps
                  )
                  ORDER BY pe.position
                ) FILTER (WHERE e.id IS NOT NULL),
                '[]'::json
              ) AS items
       FROM plans p
       LEFT JOIN plan_exercises pe ON pe.plan_id = p.id
       LEFT JOIN exercises e ON e.id = pe.exercise_id
       WHERE p.user_id IS NULL
       GROUP BY p.id
       ORDER BY p.id`,
    )

    res.json(rows)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Could not load workout plans' })
  }
})

export default router
