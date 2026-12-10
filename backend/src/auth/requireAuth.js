import pool from '../db.js'
import { verifySession } from './session.js'

export const userFields = `
  id,
  username,
  email,
  weight_kg::float8 AS "weightKg",
  height_cm AS "heightCm",
  created_at AS "createdAt"
`

export default async function requireAuth(req, res, next) {
  const token = req.cookies?.session
  if (!token) return res.status(401).json({ error: 'Not authenticated' })

  let userId
  try {
    userId = verifySession(token).sub
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' })
  }

  try {
    const { rows } = await pool.query(
      `SELECT ${userFields} FROM users WHERE id = $1`,
      [userId],
    )
    if (!rows[0]) return res.status(401).json({ error: 'Not authenticated' })
    req.user = rows[0]
    return next()
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: 'Could not load user' })
  }
}
