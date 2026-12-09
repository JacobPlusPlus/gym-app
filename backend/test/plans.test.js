import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import express from 'express'
import { afterEach, describe, it } from 'node:test'
import pool from '../src/db.js'
import { createSessionToken } from '../src/auth/crypto.js'
import plansRouter from '../src/routes/plans.js'
import { validateWorkoutPlan } from '../src/plans/validation.js'

const originalQuery = pool.query
const originalConnect = pool.connect

afterEach(() => {
  pool.query = originalQuery
  pool.connect = originalConnect
})

async function withPlansApi({ query, connect }, callback) {
  pool.query = query
  pool.connect = connect

  const app = express()
  app.use(express.json())
  app.use('/api/plans', plansRouter)
  const server = createServer(app)

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()

  try {
    await callback(`http://127.0.0.1:${port}`)
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
}

function authenticatedQuery(planQuery) {
  return async (sql, values) => {
    if (sql.includes('FROM auth_sessions')) {
      return {
        rows: [{
          id: 42,
          username: 'test-user',
          email: 'test@example.com',
          weightKg: null,
          heightCm: null,
          createdAt: new Date().toISOString(),
        }],
      }
    }

    return planQuery(sql, values)
  }
}

const validPlan = {
  name: 'My Upper Body',
  subtitle: 'A personal workout',
  category: 'Upper Body',
  difficulty: 'Beginner',
  durationMin: 45,
  items: [
    { exerciseId: 3, sets: 3, reps: 10 },
    { exerciseId: 4, sets: 2, reps: 8 },
  ],
}

describe('workout plan validation', () => {
  it('accepts a complete plan and trims text fields', () => {
    const result = validateWorkoutPlan({ ...validPlan, name: '  My Upper Body  ' })

    assert.equal(result.error, undefined)
    assert.equal(result.value.name, 'My Upper Body')
  })

  it('rejects invalid exercise targets and oversized exercise lists', () => {
    assert.match(
      validateWorkoutPlan({
        ...validPlan,
        items: [{ exerciseId: 3, sets: 0, reps: 10 }],
      }).error,
      /positive sets/,
    )
    assert.match(
      validateWorkoutPlan({
        ...validPlan,
        items: Array.from({ length: 51 }, () => validPlan.items[0]),
      }).error,
      /between 1 and 50/,
    )
    assert.match(
      validateWorkoutPlan({
        ...validPlan,
        items: [{ exerciseId: 3, sets: [{ reps: 10 }], reps: 10 }],
      }).error,
      /positive sets/,
    )
  })
})

describe('workout plans API', () => {
  it('requires authentication before reading, creating, updating, or deleting plans', async () => {
    let databaseAccessed = false

    await withPlansApi(
      {
        query: async () => {
          databaseAccessed = true
          throw new Error('Unauthenticated requests must not query the database')
        },
        connect: async () => {
          databaseAccessed = true
          throw new Error('Unauthenticated requests must not open a transaction')
        },
      },
      async (baseUrl) => {
        assert.equal((await fetch(`${baseUrl}/api/plans`)).status, 401)
        assert.equal((await fetch(`${baseUrl}/api/plans`, { method: 'POST' })).status, 401)
        assert.equal((await fetch(`${baseUrl}/api/plans/1`, { method: 'PUT' })).status, 401)
        assert.equal((await fetch(`${baseUrl}/api/plans/1`, { method: 'DELETE' })).status, 401)
        assert.equal(databaseAccessed, false)
      },
    )
  })

  it('returns presets and only the authenticated user plans', async () => {
    const returnedPlans = [
      { id: 1, user_id: null, isPreset: true, items: [] },
      { id: 7, user_id: 42, isPreset: false, items: [] },
    ]

    await withPlansApi(
      {
        query: authenticatedQuery(async (sql, values) => {
          assert.match(sql, /p\.user_id IS NULL OR p\.user_id = \$1/)
          assert.deepEqual(values, [42])
          return { rows: returnedPlans }
        }),
        connect: async () => {
          throw new Error('GET must not open a transaction')
        },
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        assert.equal(response.status, 200)
        assert.deepEqual(await response.json(), returnedPlans)
      },
    )
  })

  it('creates a plan owned by the session user in one transaction', async () => {
    const statements = []
    let insertedPlanValues
    let insertedExerciseValues

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => ({
          query: async (sql, values) => {
            statements.push(sql)
            if (sql.includes('FROM exercises')) {
              return {
                rows: [
                  {
                    id: 3,
                    name: 'Barbell Bench Press',
                    equipment: 'Barbell',
                    muscleGroup: 'Chest',
                    image: 'bench.jpg',
                    difficulty: 'Intermediate',
                  },
                  {
                    id: 4,
                    name: 'Overhead Press',
                    equipment: 'Barbell',
                    muscleGroup: 'Shoulders',
                    image: 'press.jpg',
                    difficulty: 'Intermediate',
                  },
                ],
              }
            }
            if (sql.includes('INSERT INTO plans')) {
              insertedPlanValues = values
              return { rows: [{ id: 900 }] }
            }
            if (sql.includes('INSERT INTO plan_exercises')) {
              insertedExerciseValues = values
            }
            return { rows: [] }
          },
          release() {},
        }),
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ...validPlan, userId: 999 }),
        })
        const created = await response.json()

        assert.equal(response.status, 201)
        assert.equal(created.id, 900)
        assert.equal(created.isPreset, false)
        assert.equal(created.slug, null)
        assert.equal(created.items.length, 2)
        assert.equal(insertedPlanValues[0], 42)
        assert.equal(insertedPlanValues[1], validPlan.name)
        assert.deepEqual(insertedExerciseValues, [900, 3, 3, 10, 1, 900, 4, 2, 8, 2])
        assert.match(statements[0], /^BEGIN$/)
        assert.match(statements.at(-1), /^COMMIT$/)
        assert.ok(statements.some((sql) => sql.includes('INSERT INTO plan_exercises')))
      },
    )
  })

  it('updates an owned plan and its exercises in one transaction', async () => {
    const statements = []
    let updatedPlanValues
    let insertedExerciseValues

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => ({
          query: async (sql, values) => {
            statements.push(sql)
            if (sql.includes('SELECT id FROM plans')) {
              assert.match(sql, /id = \$1 AND user_id = \$2 FOR UPDATE/)
              assert.deepEqual(values, [7, 42])
              return { rows: [{ id: 7 }] }
            }
            if (sql.includes('FROM exercises')) {
              return {
                rows: validPlan.items.map((item) => ({
                  id: item.exerciseId,
                  name: `Exercise ${item.exerciseId}`,
                  equipment: 'Bodyweight',
                  muscleGroup: 'Core',
                  image: null,
                  difficulty: 'Beginner',
                })),
              }
            }
            if (sql.includes('UPDATE plans')) {
              updatedPlanValues = values
              return { rows: [] }
            }
            if (sql.includes('INSERT INTO plan_exercises')) {
              insertedExerciseValues = values
            }
            return { rows: [] }
          },
          release() {},
        }),
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const updatedPlan = { ...validPlan, name: 'Updated Upper Body', userId: 999 }
        const response = await fetch(`${baseUrl}/api/plans/7`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updatedPlan),
        })
        const result = await response.json()

        assert.equal(response.status, 200)
        assert.equal(result.id, 7)
        assert.equal(result.name, 'Updated Upper Body')
        assert.equal(result.slug, null)
        assert.equal(result.isPreset, false)
        assert.equal(result.items.length, 2)
        assert.deepEqual(updatedPlanValues, [
          'Updated Upper Body',
          validPlan.subtitle,
          validPlan.category,
          validPlan.difficulty,
          validPlan.durationMin,
          7,
          42,
        ])
        assert.deepEqual(insertedExerciseValues, [7, 3, 3, 10, 1, 7, 4, 2, 8, 2])
        assert.match(statements[0], /^BEGIN$/)
        assert.match(statements.at(-1), /^COMMIT$/)
      },
    )
  })

  it('returns the same not-found response when updating a preset or another user plan', async () => {
    const statements = []

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => ({
          query: async (sql) => {
            statements.push(sql)
            return { rows: [] }
          },
          release() {},
        }),
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const responses = []

        for (const planId of [1, 999]) {
          const response = await fetch(`${baseUrl}/api/plans/${planId}`, {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(validPlan),
          })
          responses.push({ status: response.status, body: await response.json() })
        }

        assert.deepEqual(responses, [
          { status: 404, body: { error: 'Workout plan not found' } },
          { status: 404, body: { error: 'Workout plan not found' } },
        ])
        assert.equal(statements.filter((sql) => sql === 'ROLLBACK').length, 2)
        assert.ok(!statements.some((sql) => sql.includes('FROM exercises')))
      },
    )
  })

  it('rejects invalid update data before opening a database transaction', async () => {
    let transactionOpened = false

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => {
          transactionOpened = true
          throw new Error('Invalid plan data must be rejected before connecting')
        },
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans/7`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...validPlan,
            items: [{ exerciseId: 3, sets: 3, reps: '8-10' }],
          }),
        })

        assert.equal(response.status, 400)
        assert.equal(transactionOpened, false)
      },
    )
  })

  it('rejects unknown exercises without modifying the plan', async () => {
    const statements = []

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => ({
          query: async (sql) => {
            statements.push(sql)
            if (sql.includes('SELECT id FROM plans')) return { rows: [{ id: 7 }] }
            if (sql.includes('FROM exercises')) return { rows: [{ id: 3 }] }
            return { rows: [] }
          },
          release() {},
        }),
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans/7`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(validPlan),
        })

        assert.equal(response.status, 400)
        assert.match((await response.json()).error, /Unknown exercise IDs: 4/)
        assert.match(statements[0], /^BEGIN$/)
        assert.match(statements.at(-1), /^ROLLBACK$/)
        assert.ok(!statements.some((sql) => sql.includes('UPDATE plans')))
      },
    )
  })

  it('rolls back a plan update when replacing exercises fails', async () => {
    const statements = []

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => ({
          query: async (sql) => {
            statements.push(sql)
            if (sql.includes('SELECT id FROM plans')) return { rows: [{ id: 7 }] }
            if (sql.includes('FROM exercises')) {
              return {
                rows: validPlan.items.map((item) => ({
                  id: item.exerciseId,
                  name: `Exercise ${item.exerciseId}`,
                  equipment: 'Bodyweight',
                  muscleGroup: 'Core',
                  image: null,
                  difficulty: 'Beginner',
                })),
              }
            }
            if (sql.includes('INSERT INTO plan_exercises')) throw new Error('Insert failed')
            return { rows: [] }
          },
          release() {},
        }),
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans/7`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(validPlan),
        })

        assert.equal(response.status, 500)
        assert.match(statements[0], /^BEGIN$/)
        assert.ok(statements.some((sql) => sql.includes('UPDATE plans')))
        assert.match(statements.at(-2), /^INSERT INTO plan_exercises/)
        assert.match(statements.at(-1), /^ROLLBACK$/)
      },
    )
  })

  it('rejects invalid plans before opening a database transaction', async () => {
    let transactionOpened = false

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => {
          transactionOpened = true
          throw new Error('Invalid plans must be rejected before connecting')
        },
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...validPlan,
            items: [{ exerciseId: 3, sets: 0, reps: 10 }],
          }),
        })

        assert.equal(response.status, 400)
        assert.equal(transactionOpened, false)
      },
    )
  })

  it('rejects unknown exercises and rolls back the plan transaction', async () => {
    const statements = []

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => ({
          query: async (sql) => {
            statements.push(sql)
            if (sql.includes('FROM exercises')) return { rows: [] }
            return { rows: [] }
          },
          release() {},
        }),
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(validPlan),
        })

        assert.equal(response.status, 400)
        assert.match((await response.json()).error, /Unknown exercise IDs/)
        assert.match(statements[0], /^BEGIN$/)
        assert.match(statements.at(-1), /^ROLLBACK$/)
        assert.ok(!statements.some((sql) => sql.includes('INSERT INTO plans')))
      },
    )
  })

  it('rolls back a partially created plan when exercise insertion fails', async () => {
    const statements = []

    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => ({
          query: async (sql) => {
            statements.push(sql)
            if (sql.includes('FROM exercises')) {
              return {
                rows: validPlan.items.map((item) => ({
                  id: item.exerciseId,
                  name: `Exercise ${item.exerciseId}`,
                  equipment: 'Bodyweight',
                  muscleGroup: 'Core',
                  image: null,
                  difficulty: 'Beginner',
                })),
              }
            }
            if (sql.includes('INSERT INTO plans')) return { rows: [{ id: 900 }] }
            if (sql.includes('INSERT INTO plan_exercises')) throw new Error('Insert failed')
            return { rows: [] }
          },
          release() {},
        }),
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(validPlan),
        })

        assert.equal(response.status, 500)
        assert.match(statements[0], /^BEGIN$/)
        assert.match(statements.at(-2), /^INSERT INTO plan_exercises/)
        assert.match(statements.at(-1), /^ROLLBACK$/)
      },
    )
  })

  it('deletes only a plan owned by the authenticated user', async () => {
    let deleteValues

    await withPlansApi(
      {
        query: authenticatedQuery(async (sql, values) => {
          assert.match(sql, /DELETE FROM plans WHERE id = \$1 AND user_id = \$2 RETURNING id/)
          deleteValues = values
          return { rows: [{ id: 7 }] }
        }),
        connect: async () => {
          throw new Error('DELETE must not open a transaction')
        },
      },
      async (baseUrl) => {
        const token = createSessionToken()
        const response = await fetch(`${baseUrl}/api/plans/7`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        })

        assert.equal(response.status, 204)
        assert.equal(await response.text(), '')
        assert.deepEqual(deleteValues, [7, 42])
      },
    )
  })

  it('returns the same not-found response for presets and plans not owned by the user', async () => {
    await withPlansApi(
      {
        query: authenticatedQuery(async () => ({ rows: [] })),
        connect: async () => {
          throw new Error('DELETE must not open a transaction')
        },
      },
      async (baseUrl) => {
        const token = createSessionToken()

        for (const planId of [1, 999]) {
          const response = await fetch(`${baseUrl}/api/plans/${planId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          })

          assert.equal(response.status, 404)
          assert.deepEqual(await response.json(), { error: 'Workout plan not found' })
        }
      },
    )
  })

  it('rejects invalid plan IDs without attempting deletion', async () => {
    let deleteAttempted = false

    await withPlansApi(
      {
        query: authenticatedQuery(async () => {
          deleteAttempted = true
          return { rows: [] }
        }),
        connect: async () => {
          throw new Error('DELETE must not open a transaction')
        },
      },
      async (baseUrl) => {
        const token = createSessionToken()
        for (const planId of ['not-a-number', '1e2', '0x1', '0']) {
          const response = await fetch(`${baseUrl}/api/plans/${planId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          })
          assert.equal(response.status, 400)
          const updateResponse = await fetch(`${baseUrl}/api/plans/${planId}`, {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(validPlan),
          })
          assert.equal(updateResponse.status, 400)
        }
        assert.equal(deleteAttempted, false)
      },
    )
  })
})
