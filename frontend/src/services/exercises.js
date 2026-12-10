import mockExercises from '../data/exercises.js'

export const getExercises = async ({ signal } = {}) => {
  const dataMode = new URLSearchParams(window.location.search).get('exerciseData')

  if (dataMode === 'error') {
    throw new Error('Simulated exercise API error')
  }

  if (dataMode === 'empty') {
    return []
  }

  if (dataMode === 'mock') {
    return mockExercises
  }

  const response = await fetch('/api/exercises', { signal })

  if (!response.ok) {
    throw new Error(`Exercise request failed with status ${response.status}`)
  }

  const exercises = await response.json()

  if (!Array.isArray(exercises)) {
    throw new Error('Exercise API returned an invalid response')
  }

  return exercises
}
