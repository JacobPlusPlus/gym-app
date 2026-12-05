import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { workoutPlanPresets } from '../src/db/presets.js'

describe('workout plan presets', () => {
  it('defines 12 presets with unique slugs and valid exercise targets', () => {
    assert.equal(workoutPlanPresets.length, 12)
    assert.equal(new Set(workoutPlanPresets.map((plan) => plan.slug)).size, 12)

    for (const plan of workoutPlanPresets) {
      assert.ok(plan.name)
      assert.ok(plan.subtitle)
      assert.ok(plan.category)
      assert.ok(plan.difficulty)
      assert.ok(plan.durationMin > 0)
      assert.ok(plan.items.length > 0)

      for (const item of plan.items) {
        assert.ok(item.exerciseId > 0)
        assert.ok(item.sets > 0)
        assert.ok(item.reps > 0)
      }
    }
  })

  it('uses the agreed numeric targets for push-ups and the plank', () => {
    const pushPlan = workoutPlanPresets.find((plan) => plan.slug === 'push-classic-strength')
    const beginnerPlan = workoutPlanPresets.find((plan) => plan.slug === 'full-body-beginner')
    const pushUps = pushPlan.items.find((item) => item.exerciseId === 30)
    const plank = beginnerPlan.items.find((item) => item.exerciseId === 28)

    assert.deepEqual({ sets: pushUps.sets, reps: pushUps.reps }, { sets: 2, reps: 12 })
    assert.deepEqual({ sets: plank.sets, reps: plank.reps }, { sets: 1, reps: 3 })
  })
})
