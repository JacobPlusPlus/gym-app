import { useCallback, useEffect, useMemo, useState } from 'react'
import EmptyState from '../components/EmptyState'
import ExerciseFilters from '../components/ExerciseFilters'
import ExerciseList from '../components/ExerciseList'
import { getExercises } from '../services/exercises'

const Exercises = () => {
  const [exercises, setExercises] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState('')
  const [selectedEquipment, setSelectedEquipment] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery.trim())
    }, 300)

    return () => window.clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    const controller = new AbortController()

    getExercises({ signal: controller.signal })
      .then(setExercises)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [retryCount])

  const muscleGroups = useMemo(
    () => [...new Set(exercises.map((exercise) => exercise.muscleGroup).filter(Boolean))].sort(),
    [exercises],
  )

  const equipmentOptions = useMemo(
    () => [...new Set(exercises.map((exercise) => exercise.equipment).filter(Boolean))].sort(),
    [exercises],
  )

  const filteredExercises = useMemo(() => {
    const normalizedQuery = debouncedSearchQuery.toLocaleLowerCase()

    return exercises.filter((exercise) => {
      const matchesName = exercise.name.toLocaleLowerCase().includes(normalizedQuery)
      const matchesMuscleGroup =
        !selectedMuscleGroup || exercise.muscleGroup === selectedMuscleGroup
      const matchesEquipment = !selectedEquipment || exercise.equipment === selectedEquipment

      return matchesName && matchesMuscleGroup && matchesEquipment
    })
  }, [debouncedSearchQuery, exercises, selectedEquipment, selectedMuscleGroup])

  const handleSearchChange = useCallback((event) => {
    setSearchQuery(event.target.value)
  }, [])

  const handleMuscleGroupChange = useCallback((event) => {
    setSelectedMuscleGroup(event.target.value)
  }, [])

  const handleEquipmentChange = useCallback((event) => {
    setSelectedEquipment(event.target.value)
  }, [])

  const handleClearFilters = useCallback(() => {
    setSearchQuery('')
    setDebouncedSearchQuery('')
    setSelectedMuscleGroup('')
    setSelectedEquipment('')
  }, [])

  const handleRetry = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setRetryCount((currentCount) => currentCount + 1)
  }, [])

  const hasActiveFilters = Boolean(
    searchQuery.trim() || selectedMuscleGroup || selectedEquipment,
  )

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Exercise library</p>
          <h1 className="page-title">Find your next move.</h1>
          <p className="muted">
            Explore exercises by name, muscle group and available equipment.
          </p>
        </div>
      </header>

      {error ? (
        <EmptyState
          title="Could not load exercises"
          message="There was a problem retrieving the exercise list. Check your connection and try again."
          actionLabel="Try again"
          onAction={handleRetry}
          role="alert"
        />
      ) : isLoading ? (
        <p className="empty-state" role="status">
          Loading exercises...
        </p>
      ) : exercises.length === 0 ? (
        <EmptyState
          title="No exercises available"
          message="The exercise database returned no items. Try loading the list again."
          actionLabel="Reload exercises"
          onAction={handleRetry}
          role="alert"
        />
      ) : (
        <>
          <ExerciseFilters
            searchQuery={searchQuery}
            selectedMuscleGroup={selectedMuscleGroup}
            selectedEquipment={selectedEquipment}
            muscleGroups={muscleGroups}
            equipmentOptions={equipmentOptions}
            hasActiveFilters={hasActiveFilters}
            onSearchChange={handleSearchChange}
            onMuscleGroupChange={handleMuscleGroupChange}
            onEquipmentChange={handleEquipmentChange}
            onClear={handleClearFilters}
          />

          <p className="muted exercise-results-count" role="status" aria-live="polite">
            {filteredExercises.length} {filteredExercises.length === 1 ? 'exercise' : 'exercises'}
          </p>

          {filteredExercises.length > 0 ? (
            <ExerciseList exercises={filteredExercises} />
          ) : (
            <EmptyState
              title="No exercises match your filters"
              message="Try adjusting your search or selected criteria."
              actionLabel="Clear filters"
              onAction={handleClearFilters}
              role="status"
            />
          )}
        </>
      )}
    </div>
  )
}

export default Exercises
