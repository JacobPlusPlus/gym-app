import { Router } from 'express'
import pool from '../db.js'
import requireAuth from '../auth/requireAuth.js'
import { validateWorkoutPlan } from '../plans/validation.js'

const router = Router()
router.use(requireAuth)

function parsePlanId(value) {
  if (!/^\d+$/.test(value)) return null

  const planId = Number(value)
  return Number.isInteger(planId) && planId > 0 && planId <= 2147483647 ? planId : null
}

router.get('/', async (req, res) => {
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
       WHERE p.user_id IS NULL OR p.user_id = $1
       GROUP BY p.id
       ORDER BY p.user_id NULLS FIRST, p.id`,
      [req.user.id],
    )

    res.json(rows)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Could not load workout plans' })
  }
})

router.post('/', async (req, res) => {
  const validation = validateWorkoutPlan(req.body)
  if (validation.error) {
    return res.status(400).json({ error: validation.error })
  }

  const plan = validation.value
  const exerciseIds = [...new Set(plan.items.map((item) => item.exerciseId))]
  let client

  try {
    client = await pool.connect()
    await client.query('BEGIN')

    const { rows: exercises } = await client.query(
      `SELECT id,
              name,
              equipment,
              muscle_group AS "muscleGroup",
              image,
              difficulty
       FROM exercises
       WHERE id = ANY($1::int[])`,
      [exerciseIds],
    )
    const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]))
    const missingIds = exerciseIds.filter((id) => !exerciseById.has(id))
    if (missingIds.length > 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ error: `Unknown exercise IDs: ${missingIds.join(', ')}` })
    }

    const { rows: planRows } = await client.query(
      `INSERT INTO plans (user_id, name, slug, subtitle, category, difficulty, duration_min)
       VALUES ($1, $2, NULL, $3, $4, $5, $6)
       RETURNING id`,
      [
        req.user.id,
        plan.name,
        plan.subtitle || null,
        plan.category,
        plan.difficulty,
        plan.durationMin,
      ],
    )
    const planId = planRows[0].id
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
    await client.query('COMMIT')

    res.status(201).json({
      id: planId,
      name: plan.name,
      slug: null,
      subtitle: plan.subtitle || null,
      category: plan.category,
      difficulty: plan.difficulty,
      durationMin: plan.durationMin,
      isPreset: false,
      items: plan.items.map((item) => ({
        ...exerciseById.get(item.exerciseId),
        ...item,
      })),
    })
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackError) {
        console.error('Could not roll back workout plan creation:', rollbackError)
      }
    }
    console.error(error)
    res.status(500).json({ error: 'Could not create workout plan' })
  } finally {
    client?.release()
  }
})

router.put('/:id', async (req, res) => {
  const planId = parsePlanId(req.params.id)
  if (planId === null) {
    return res.status(400).json({ error: 'Invalid plan id' })
  }

  const validation = validateWorkoutPlan(req.body)
  if (validation.error) {
    return res.status(400).json({ error: validation.error })
  }

  const plan = validation.value
  const exerciseIds = [...new Set(plan.items.map((item) => item.exerciseId))]
  let client

  try {
    client = await pool.connect()
    await client.query('BEGIN')

    const { rows: ownedPlans } = await client.query(
      'SELECT id FROM plans WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [planId, req.user.id],
    )
    if (ownedPlans.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Workout plan not found' })
    }

    const { rows: exercises } = await client.query(
      `SELECT id,
              name,
              equipment,
              muscle_group AS "muscleGroup",
              image,
              difficulty
       FROM exercises
       WHERE id = ANY($1::int[])`,
      [exerciseIds],
    )
    const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]))
    const missingIds = exerciseIds.filter((id) => !exerciseById.has(id))
    if (missingIds.length > 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ error: `Unknown exercise IDs: ${missingIds.join(', ')}` })
    }

    await client.query(
      `UPDATE plans
       SET name = $1,
           subtitle = $2,
           category = $3,
           difficulty = $4,
           duration_min = $5
       WHERE id = $6 AND user_id = $7`,
      [
        plan.name,
        plan.subtitle || null,
        plan.category,
        plan.difficulty,
        plan.durationMin,
        planId,
        req.user.id,
      ],
    )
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
    await client.query('COMMIT')

    res.status(200).json({
      id: planId,
      name: plan.name,
      slug: null,
      subtitle: plan.subtitle || null,
      category: plan.category,
      difficulty: plan.difficulty,
      durationMin: plan.durationMin,
      isPreset: false,
      items: plan.items.map((item) => ({
        ...exerciseById.get(item.exerciseId),
        ...item,
      })),
    })
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackError) {
        console.error('Could not roll back workout plan update:', rollbackError)
      }
    }
    console.error(error)
    res.status(500).json({ error: 'Could not update workout plan' })
  } finally {
    client?.release()
  }
})

router.delete('/:id', async (req, res) => {
  const planId = parsePlanId(req.params.id)
  if (planId === null) {
    return res.status(400).json({ error: 'Invalid plan id' })
  }

  try {
    const { rows } = await pool.query(
      'DELETE FROM plans WHERE id = $1 AND user_id = $2 RETURNING id',
      [planId, req.user.id],
    )
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Workout plan not found' })
    }

    res.status(204).end()
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Could not delete workout plan' })
  }
})

export default router
