import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

const localDate = () => {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

const formatElapsed = (seconds) => {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

const Workout = () => {
  const [plans, setPlans] = useState([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [plansError, setPlansError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [session, setSession] = useState(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const sessionMode = session?.mode
  const sessionStartedAt = session?.startedAt

  useEffect(() => {
    fetch('/api/plans')
      .then(async (response) => {
        if (!response.ok) {
          const result = await response.json()
          throw new Error(result.error || 'Could not load workout plans')
        }
        return response.json()
      })
      .then(setPlans)
      .catch((error) => setPlansError(error.message))
      .finally(() => setPlansLoading(false))
  }, [])

  useEffect(() => {
    if (sessionMode !== 'active') return undefined

    const updateTimer = () => {
      setElapsedSeconds(Math.floor((Date.now() - sessionStartedAt) / 1000))
    }
    updateTimer()
    const intervalId = window.setInterval(updateTimer, 1000)
    return () => window.clearInterval(intervalId)
  }, [sessionMode, sessionStartedAt])

  const filteredPlans = useMemo(
    () =>
      plans.filter((plan) =>
        plan.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [plans, search],
  )

  const startWorkout = (plan, startedAt) => {
    setSelectedPlan(null)
    setSaveError('')
    setSuccessMessage('')
    setElapsedSeconds(0)
    setSession({
      plan,
      startedAt,
      mode: 'active',
      workoutDate: localDate(),
      durationMin: 1,
      exercises: plan.exercises.map((exercise) => ({
        ...exercise,
        sets: Array.from({ length: exercise.sets }, () => ({
          reps: String(exercise.reps),
          weightKg: '0',
        })),
      })),
    })
  }

  const updateSet = (exerciseIndex, setIndex, field, value) => {
    setSession((current) => ({
      ...current,
      exercises: current.exercises.map((exercise, currentExerciseIndex) =>
        currentExerciseIndex === exerciseIndex
          ? {
              ...exercise,
              sets: exercise.sets.map((set, currentSetIndex) =>
                currentSetIndex === setIndex ? { ...set, [field]: value } : set,
              ),
            }
          : exercise,
      ),
    }))
  }

  const addSet = (exerciseIndex) => {
    setSession((current) => ({
      ...current,
      exercises: current.exercises.map((exercise, index) =>
        index === exerciseIndex && exercise.sets.length < 50
          ? {
              ...exercise,
              sets: [
                ...exercise.sets,
                exercise.sets.length
                  ? { ...exercise.sets[exercise.sets.length - 1] }
                  : { reps: String(exercise.reps), weightKg: '0' },
              ],
            }
          : exercise,
      ),
    }))
  }

  const removeSet = (exerciseIndex, setIndex) => {
    setSession((current) => ({
      ...current,
      exercises: current.exercises.map((exercise, index) =>
        index === exerciseIndex
          ? {
              ...exercise,
              sets: exercise.sets.filter((_, currentSetIndex) => currentSetIndex !== setIndex),
            }
          : exercise,
      ),
    }))
  }

  const finishWorkout = () => {
    const durationMin = Math.max(1, Math.round((Date.now() - session.startedAt) / 60_000))
    setElapsedSeconds(Math.floor((Date.now() - session.startedAt) / 1000))
    setSession((current) => ({ ...current, mode: 'review', durationMin }))
    setSaveError('')
  }

  const resumeWorkout = () => {
    setSession((current) => ({
      ...current,
      mode: 'active',
      startedAt: Date.now() - elapsedSeconds * 1000,
    }))
  }

  const saveWorkout = async (event) => {
    event.preventDefault()
    setSaving(true)
    setSaveError('')

    const exercises = session.exercises
      .filter((exercise) => exercise.sets.length > 0)
      .map((exercise) => ({
        exerciseId: exercise.id,
        sets: exercise.sets.map((set) => ({
          reps: Number(set.reps),
          weightKg: Number(set.weightKg),
        })),
      }))

    try {
      const response = await fetch('/api/workouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: session.plan.id,
          workoutDate: session.workoutDate,
          durationMin: Number(session.durationMin),
          exercises,
        }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || 'Could not save workout')
      }

      setSession(null)
      setSuccessMessage(`Workout saved successfully (ID ${result.id}).`)
    } catch (error) {
      setSaveError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Workouts</h1>
          <p className="muted">Choose a saved plan, record your sets, and keep your progress.</p>
        </div>
      </header>

      {successMessage && (
        <div className="dashboard-notice" role="status">
          {successMessage} See your session in <Link to="/reports">Reports</Link>.
        </div>
      )}

      <section className="card">
        <div className="card-header row row-between">
          <div>
            <h2>Workout plans</h2>
            <p className="muted">Plans saved to your account.</p>
          </div>
          {!plansLoading && !plansError && <span className="muted">{filteredPlans.length} plans</span>}
        </div>

        <div className="toolbar">
          <input
            type="search"
            className="input"
            placeholder="Search workout plans..."
            aria-label="Search workout plans"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {plansLoading && <p className="muted stat-label">Loading workout plans...</p>}
        {plansError && (
          <div className="dashboard-notice" role="alert">
            {plansError}. Check that the backend and database are running, then refresh this page.
          </div>
        )}
        {!plansLoading && !plansError && filteredPlans.length > 0 && (
          <div className="grid-2 card-subtitle">
            {filteredPlans.map((plan) => (
              <article className="card" key={plan.id}>
                <div className="row row-between">
                  <span className="icon-box">↗</span>
                  <span className="badge">{plan.exercises.length} exercises</span>
                </div>
                <h3 className="stat-label">{plan.name}</h3>
                <p className="muted">
                  {plan.exercises.slice(0, 3).map((exercise) => exercise.name).join(' · ')}
                  {plan.exercises.length > 3 ? ' · ...' : ''}
                </p>
                <div className="row row-between">
                  <span className="muted">{plan.exercises.length} exercises in this plan</span>
                  <button className="btn-link" onClick={() => setSelectedPlan(plan)}>
                    Details ›
                  </button>
                </div>
                <button
                  className="btn btn-primary btn-block stat-label"
                  onClick={() => startWorkout(plan, Date.now())}
                  disabled={plan.exercises.length === 0}
                >
                  ▷ Start workout
                </button>
              </article>
            ))}
          </div>
        )}
        {!plansLoading && !plansError && filteredPlans.length === 0 && (
          <div className="empty-state stat-label">
            <h3>{plans.length ? 'No plans found' : 'No workout plans yet'}</h3>
            <p>{plans.length ? 'Try another search.' : 'Create a plan before logging a workout.'}</p>
          </div>
        )}
      </section>

      {selectedPlan && (
        <div className="modal-overlay" onClick={() => setSelectedPlan(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setSelectedPlan(null)} aria-label="Close">
              ×
            </button>
            <span className="eyebrow">Plan details</span>
            <h2 id="plan-dialog-title" className="stat-label">{selectedPlan.name}</h2>
            <div>
              {selectedPlan.exercises.map((exercise, index) => (
                <div className="list-row" key={exercise.id}>
                  <span className="icon-box">{index + 1}</span>
                  <div className="grow">
                    <strong>{exercise.name}</strong>
                    <p className="muted">{exercise.muscleGroup}</p>
                  </div>
                  <span className="muted">{exercise.sets} × {exercise.reps}</span>
                </div>
              ))}
            </div>
            <button
              className="btn btn-primary btn-block stat-label"
              onClick={() => startWorkout(selectedPlan, Date.now())}
              disabled={selectedPlan.exercises.length === 0}
            >
              ▷ Start workout
            </button>
          </section>
        </div>
      )}

      {session && (
        <div className="modal-overlay">
          <section
            className="modal workout-session-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workout-session-title"
          >
            <span className="eyebrow">{session.mode === 'active' ? 'Active workout' : 'Review workout'}</span>
            <h2 id="workout-session-title" className="stat-label">{session.plan.name}</h2>
            <p className="muted">
              {session.mode === 'active' ? 'Elapsed time' : 'Session duration'}
              {' · '}
              <strong>{formatElapsed(elapsedSeconds)}</strong>
            </p>

            {session.mode === 'active' ? (
              <>
                <div className="workout-session-list">
                  {session.exercises.map((exercise, exerciseIndex) => (
                    <section className="workout-exercise-entry" key={exercise.id}>
                      <div className="row row-between">
                        <div>
                          <strong>{exercise.name}</strong>
                          <p className="muted">{exercise.muscleGroup} · planned {exercise.sets.length} sets</p>
                        </div>
                      </div>
                      {exercise.sets.map((set, setIndex) => (
                        <div className="workout-set-row" key={setIndex}>
                          <span className="muted">{setIndex + 1}</span>
                          <label>
                            <span className="workout-field-label">Reps</span>
                            <input
                              className="input"
                              type="number"
                              min="1"
                              max="1000"
                              step="1"
                              value={set.reps}
                              aria-label={`${exercise.name}, set ${setIndex + 1}, reps`}
                              onChange={(event) => updateSet(exerciseIndex, setIndex, 'reps', event.target.value)}
                              required
                            />
                          </label>
                          <label>
                            <span className="workout-field-label">Weight (kg)</span>
                            <input
                              className="input"
                              type="number"
                              min="0"
                              max="999.99"
                              step="0.01"
                              value={set.weightKg}
                              aria-label={`${exercise.name}, set ${setIndex + 1}, weight in kilograms`}
                              onChange={(event) => updateSet(exerciseIndex, setIndex, 'weightKg', event.target.value)}
                              required
                            />
                          </label>
                          <button
                            type="button"
                            className="btn-link workout-remove-set"
                            onClick={() => removeSet(exerciseIndex, setIndex)}
                            aria-label={`Remove set ${setIndex + 1} from ${exercise.name}`}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => addSet(exerciseIndex)}
                        disabled={exercise.sets.length >= 50}
                      >
                        + Add set
                      </button>
                    </section>
                  ))}
                </div>
                <button className="btn btn-primary btn-block stat-label" onClick={finishWorkout}>
                  Finish workout
                </button>
              </>
            ) : (
              <form className="stack workout-review-form" onSubmit={saveWorkout}>
                <div className="form-grid">
                  <label>
                    Workout date
                    <input
                      className="input"
                      type="date"
                      value={session.workoutDate}
                      onChange={(event) =>
                        setSession((current) => ({ ...current, workoutDate: event.target.value }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Duration (minutes)
                    <input
                      className="input"
                      type="number"
                      min="1"
                      max="1440"
                      step="1"
                      value={session.durationMin}
                      onChange={(event) =>
                        setSession((current) => ({ ...current, durationMin: event.target.value }))
                      }
                      required
                    />
                  </label>
                </div>
                <p className="muted">Remove any sets you did not complete. At least one set is required.</p>
                <div className="workout-session-list">
                  {session.exercises.map((exercise, exerciseIndex) => (
                    <section className="workout-exercise-entry" key={exercise.id}>
                      <strong>{exercise.name}</strong>
                      {exercise.sets.length === 0 && <p className="muted">No sets recorded.</p>}
                      {exercise.sets.map((set, setIndex) => (
                        <div className="workout-set-row" key={setIndex}>
                          <span className="muted">{setIndex + 1}</span>
                          <label>
                            <span className="workout-field-label">Reps</span>
                            <input
                              className="input"
                              type="number"
                              min="1"
                              max="1000"
                              step="1"
                              value={set.reps}
                              aria-label={`${exercise.name}, set ${setIndex + 1}, reps`}
                              onChange={(event) => updateSet(exerciseIndex, setIndex, 'reps', event.target.value)}
                              required
                            />
                          </label>
                          <label>
                            <span className="workout-field-label">Weight (kg)</span>
                            <input
                              className="input"
                              type="number"
                              min="0"
                              max="999.99"
                              step="0.01"
                              value={set.weightKg}
                              aria-label={`${exercise.name}, set ${setIndex + 1}, weight in kilograms`}
                              onChange={(event) => updateSet(exerciseIndex, setIndex, 'weightKg', event.target.value)}
                              required
                            />
                          </label>
                          <button
                            type="button"
                            className="btn-link workout-remove-set"
                            onClick={() => removeSet(exerciseIndex, setIndex)}
                            aria-label={`Remove set ${setIndex + 1} from ${exercise.name}`}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => addSet(exerciseIndex)}
                        disabled={exercise.sets.length >= 50}
                      >
                        + Add set
                      </button>
                    </section>
                  ))}
                </div>
                {saveError && <p className="workout-error" role="alert">{saveError}</p>}
                <div className="workout-review-actions">
                  <button type="button" className="btn btn-secondary" onClick={resumeWorkout} disabled={saving}>
                    Back to workout
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save workout'}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default Workout
