import { Router } from 'express';
import pool from '../db.js';
import requireAuth from '../auth/requireAuth.js';

const router = Router();

router.use(requireAuth);

// Walidacja ID
function parseId(value) {
  if (!/^\d+$/.test(value)) return null;

  const id = Number(value);

  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

// POST /api/workouts
// Rozpoczęcie treningu
router.post('/', async (req, res) => {
  const { planId = null } = req.body ?? {};

  if (planId !== null && (!Number.isInteger(planId) || planId <= 0)) {
    return res.status(400).json({ error: 'Invalid plan ID' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Sprawdzenie, czy plan istnieje i jest dostępny dla użytkownika
    if (planId !== null) {
      const { rows } = await client.query(
        `SELECT id
         FROM plans
         WHERE id = $1
           AND (user_id IS NULL OR user_id = $2)`,
        [planId, req.user.id],
      );

      if (rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Workout plan not found' });
      }
    }

    const { rows } = await client.query(
      `INSERT INTO workouts (
        user_id,
        plan_id,
        workout_date,
        status,
        started_at
      )
      VALUES ($1, $2, CURRENT_DATE, 'active', NOW())
      RETURNING
        id,
        plan_id AS "planId",
        workout_date AS "workoutDate",
        status,
        started_at AS "startedAt"`,
      [req.user.id, planId],
    );

    await client.query('COMMIT');

    res.status(201).json(rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');

    if (error.code === '23505') {
      return res.status(409).json({
        error: 'You already have an active workout',
      });
    }

    console.error(error);
    res.status(500).json({ error: 'Could not start workout' });
  } finally {
    client.release();
  }
});

// GET /api/workouts/active
// Pobranie aktywnego treningu
router.get('/active', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
        w.id,
        w.plan_id AS "planId",
        w.workout_date AS "workoutDate",
        w.status,
        w.started_at AS "startedAt",
        p.name AS "planName"
      FROM workouts w
      LEFT JOIN plans p ON p.id = w.plan_id
      WHERE w.user_id = $1
        AND w.status = 'active'
      LIMIT 1`,
      [req.user.id],
    );

    if (rows.length === 0) {
      return res.json(null);
    }

    const workout = rows[0];

    const { rows: sets } = await pool.query(
      `SELECT
        ws.id,
        ws.exercise_id AS "exerciseId",
        e.name AS "exerciseName",
        ws.set_number AS "setNumber",
        ws.reps,
        ws.weight_kg::float8 AS "weightKg"
      FROM workout_sets ws
      JOIN exercises e ON e.id = ws.exercise_id
      WHERE ws.workout_id = $1
      ORDER BY ws.id`,
      [workout.id],
    );

    res.json({
      ...workout,
      sets,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not load active workout' });
  }
});

// POST /api/workouts/:id/sets
// Dodanie wykonanej serii
router.post('/:id/sets', async (req, res) => {
  const workoutId = parseId(req.params.id);
  const { exerciseId, reps, weightKg = 0 } = req.body ?? {};

  if (
    workoutId === null ||
    !Number.isInteger(exerciseId) ||
    exerciseId <= 0 ||
    !Number.isInteger(reps) ||
    reps <= 0 ||
    !Number.isFinite(weightKg) ||
    weightKg < 0
  ) {
    return res.status(400).json({ error: 'Invalid set data' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Blokujemy trening na czas zapisu serii
    const { rows: workouts } = await client.query(
      `SELECT id
       FROM workouts
       WHERE id = $1
         AND user_id = $2
         AND status = 'active'
       FOR UPDATE`,
      [workoutId, req.user.id],
    );

    if (workouts.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Active workout not found' });
    }

    // Sprawdzenie ćwiczenia
    const { rows: exercises } = await client.query('SELECT id FROM exercises WHERE id = $1', [exerciseId]);

    if (exercises.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Exercise not found' });
    }

    // Automatyczne numerowanie serii dla danego ćwiczenia
    const { rows: numbers } = await client.query(
      `SELECT COALESCE(MAX(set_number), 0) + 1 AS "setNumber"
       FROM workout_sets
       WHERE workout_id = $1 AND exercise_id = $2`,
      [workoutId, exerciseId],
    );

    const setNumber = numbers[0].setNumber;

    const { rows } = await client.query(
      `INSERT INTO workout_sets (
        workout_id,
        exercise_id,
        set_number,
        reps,
        weight_kg
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id,
        exercise_id AS "exerciseId",
        set_number AS "setNumber",
        reps,
        weight_kg::float8 AS "weightKg"`,
      [workoutId, exerciseId, setNumber, reps, weightKg],
    );

    await client.query('COMMIT');

    res.status(201).json(rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    res.status(500).json({ error: 'Could not save workout set' });
  } finally {
    client.release();
  }
});

// PATCH /api/workouts/:id/finish
// Zakończenie treningu
router.patch('/:id/finish', async (req, res) => {
  const workoutId = parseId(req.params.id);

  if (workoutId === null) {
    return res.status(400).json({ error: 'Invalid workout ID' });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE workouts
       SET
         status = 'completed',
         finished_at = NOW(),
         duration_min = GREATEST(
           0,
           FLOOR(EXTRACT(EPOCH FROM (NOW() - started_at)) / 60)
         )
       WHERE id = $1
         AND user_id = $2
         AND status = 'active'
       RETURNING
         id,
         status,
         started_at AS "startedAt",
         finished_at AS "finishedAt",
         duration_min AS "durationMin"`,
      [workoutId, req.user.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Active workout not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not finish workout' });
  }
});

// PATCH /api/workouts/:id/cancel
// Anulowanie treningu (trwałe usunięcie z bazy)
router.patch('/:id/cancel', async (req, res) => {
  const workoutId = parseId(req.params.id);

  if (workoutId === null) {
    return res.status(400).json({ error: 'Invalid workout ID' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT id
       FROM workouts
       WHERE id = $1
         AND user_id = $2
         AND status = 'active'
       FOR UPDATE`,
      [workoutId, req.user.id],
    );

    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Active workout not found' });
    }

    await client.query('DELETE FROM workout_sets WHERE workout_id = $1', [workoutId]);

    await client.query('DELETE FROM workouts WHERE id = $1', [workoutId]);

    await client.query('COMMIT');

    res.json({ id: workoutId, status: 'cancelled' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    res.status(500).json({ error: 'Could not cancel workout' });
  } finally {
    client.release();
  }
});

// GET /api/workouts/history
// Historia treningów
router.get('/history', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
        w.id,
        w.plan_id AS "planId",
        p.name AS "planName",
        w.workout_date AS "workoutDate",
        w.duration_min AS "durationMin",
        w.status,
        w.started_at AS "startedAt",
        w.finished_at AS "finishedAt",
        COUNT(ws.id)::int AS "setsCount"
      FROM workouts w
      LEFT JOIN plans p ON p.id = w.plan_id
      LEFT JOIN workout_sets ws ON ws.workout_id = w.id
      WHERE w.user_id = $1
        AND w.status = 'completed'
      GROUP BY w.id, p.name
      ORDER BY w.started_at DESC`,
      [req.user.id],
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not load workout history' });
  }
});

export default router;
