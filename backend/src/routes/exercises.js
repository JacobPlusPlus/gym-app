import { Router } from 'express';
import pool from '../db.js';
import requireAuth from '../auth/requireAuth.js';

const router = Router();

// GET /api/exercises
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id,
              name,
              equipment,
              muscle_group AS "muscleGroup",
              image,
              difficulty
       FROM exercises
       ORDER BY id`,
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// GET /api/exercises/:id/progress
// Every set the signed-in user logged for one exercise (Reports tab in ExerciseDetails).
router.get('/:id/progress', requireAuth, async (req, res) => {
  const exerciseId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(exerciseId) || exerciseId < 1) {
    return res.status(400).json({ error: 'Invalid exercise id' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT ws.id,
              ws.workout_id AS "workoutId",
              to_char(w.workout_date, 'YYYY-MM-DD') AS "workoutDate",
              COALESCE(p.name, 'Independent workout') AS "planName",
              w.duration_min AS "durationMin",
              ws.set_number AS "setNumber",
              ws.reps,
              ws.weight_kg::float8 AS "weightKg"
       FROM workout_sets ws
       JOIN workouts w ON w.id = ws.workout_id
       LEFT JOIN plans p ON p.id = w.plan_id
       WHERE ws.exercise_id = $1 AND w.user_id = $2
       ORDER BY w.workout_date, ws.workout_id, ws.set_number`,
      [exerciseId, req.user.id],
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load exercise progress' });
  }
});

export default router;
