const difficulties = new Set(['Beginner', 'Intermediate', 'Advanced'])

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647
}

export function validateWorkoutPlan(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Plan data must be an object' }
  }

  const name = typeof payload.name === 'string' ? payload.name.trim() : ''
  if (!name || name.length > 100) {
    return { error: 'Name must be between 1 and 100 characters' }
  }

  const subtitle = typeof payload.subtitle === 'string' ? payload.subtitle.trim() : ''
  if (subtitle.length > 120) {
    return { error: 'Subtitle must not exceed 120 characters' }
  }

  const category = typeof payload.category === 'string' ? payload.category.trim() : ''
  if (!category || category.length > 40) {
    return { error: 'Category must be between 1 and 40 characters' }
  }

  if (!difficulties.has(payload.difficulty)) {
    return { error: 'Difficulty must be Beginner, Intermediate, or Advanced' }
  }

  if (!isPositiveInteger(payload.durationMin)) {
    return { error: 'Duration must be a positive whole number' }
  }

  if (!Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > 50) {
    return { error: 'A plan must contain between 1 and 50 exercises' }
  }

  const items = []
  for (const item of payload.items) {
    if (
      !item ||
      typeof item !== 'object' ||
      !isPositiveInteger(item.exerciseId) ||
      !isPositiveInteger(item.sets) ||
      !isPositiveInteger(item.reps)
    ) {
      return { error: 'Each exercise needs a valid exercise ID, positive sets, and positive reps' }
    }

    items.push({
      exerciseId: item.exerciseId,
      sets: item.sets,
      reps: item.reps,
    })
  }

  return {
    value: {
      name,
      subtitle,
      category,
      difficulty: payload.difficulty,
      durationMin: payload.durationMin,
      items,
    },
  }
}
