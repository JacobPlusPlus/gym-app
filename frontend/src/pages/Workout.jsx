import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/useAuth';
import PageBanner from '../components/banner/PageBanner';
import { WorkoutIcon } from '../components/icons/Icons';
import '../styles/workout-plans.css';

const Workout = () => {
  const { apiFetch } = useAuth();
  const [report, setReport] = useState(null);
  const [reportError, setReportError] = useState(false);
  const [workouts, setWorkouts] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [exercisesError, setExercisesError] = useState('');
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState('');
  const [category, setCategory] = useState('All workouts');
  const [difficulty, setDifficulty] = useState('All levels');
  const [search, setSearch] = useState('');
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [completedExercises, setCompletedExercises] = useState([]);
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planForm, setPlanForm] = useState({
    name: '',
    subtitle: '',
    category: '',
    difficulty: 'Beginner',
    durationMin: '45',
  });
  const [planItems, setPlanItems] = useState([]);
  const [exerciseToAdd, setExerciseToAdd] = useState('');
  const [planFormError, setPlanFormError] = useState('');
  const [planFormSuccess, setPlanFormSuccess] = useState('');
  const [planSaving, setPlanSaving] = useState(false);
  const [deletingPlanId, setDeletingPlanId] = useState(null);
  const [planDeleteError, setPlanDeleteError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    apiFetch('/api/plans', { signal: controller.signal })
      .then(setWorkouts)
      .catch((error) => {
        if (!controller.signal.aborted) setPlansError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setPlansLoading(false);
      });

    return () => controller.abort();
  }, [apiFetch]);

  useEffect(() => {
    const controller = new AbortController();

    apiFetch('/api/exercises', { signal: controller.signal })
      .then(setExercises)
      .catch((error) => {
        if (!controller.signal.aborted) setExercisesError(error.message);
      });

    return () => controller.abort();
  }, [apiFetch]);

  useEffect(() => {
    apiFetch('/api/reports')
      .then(setReport)
      .catch(() => setReportError(true));
  }, [apiFetch]);

  const categories = useMemo(
    () => ['All workouts', ...new Set(workouts.map((workout) => workout.category || 'Uncategorized'))],
    [workouts],
  );
  const nextWorkout = workouts[0] ?? null;

  const overview = [
    { icon: '▦', value: report?.summary.workouts ?? '—', label: 'Workouts completed' },
    {
      icon: '↗',
      value: report ? `${Number(report.summary.volume).toLocaleString('en')} kg` : '—',
      label: 'Total volume',
    },
    {
      icon: '◷',
      value: report ? `${Math.floor(report.summary.minutes / 60)}h ${report.summary.minutes % 60}m` : '—',
      label: 'Training time',
    },
    { icon: '▦', value: report?.summary.sets ?? '—', label: 'Sets completed' },
  ];

  const filteredWorkouts = useMemo(() => {
    return workouts.filter((workout) => {
      const matchesCategory = category === 'All workouts' || (workout.category || 'Uncategorized') === category;
      const matchesDifficulty = difficulty === 'All levels' || workout.difficulty === difficulty;
      const searchableText = [
        workout.name,
        workout.subtitle,
        ...workout.items.map((item) => item.name),
      ]
        .join(' ')
        .toLowerCase();
      const matchesSearch = searchableText.includes(search.trim().toLowerCase());
      return matchesCategory && matchesDifficulty && matchesSearch;
    });
  }, [workouts, category, difficulty, search]);

  const startWorkout = (workout) => {
    setSelectedWorkout(null);
    setActiveWorkout(workout);
    setCompletedExercises([]);
  };

  const toggleExercise = (index) => {
    setCompletedExercises((previous) =>
      previous.includes(index) ? previous.filter((item) => item !== index) : [...previous, index],
    );
  };

  const finishWorkout = () => {
    setActiveWorkout(null);
    setCompletedExercises([]);
  };

  const addExercise = () => {
    const exerciseId = Number(exerciseToAdd);
    if (!exerciseId) return;

    setPlanItems((current) => [...current, { exerciseId, sets: '3', reps: '10' }]);
    setExerciseToAdd('');
    setPlanFormError('');
  };

  const updatePlanItem = (index, field, value) => {
    setPlanItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const movePlanItem = (index, direction) => {
    setPlanItems((current) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= current.length) return current;

      const reordered = [...current];
      [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
      return reordered;
    });
  };

  const createPlan = async (event) => {
    event.preventDefault();
    setPlanFormError('');
    setPlanFormSuccess('');

    if (planItems.length === 0) {
      setPlanFormError('Add at least one exercise to your plan.');
      return;
    }

    const payload = {
      ...planForm,
      durationMin: Number(planForm.durationMin),
      items: planItems.map((item) => ({
        exerciseId: item.exerciseId,
        sets: Number(item.sets),
        reps: Number(item.reps),
      })),
    };

    setPlanSaving(true);
    try {
      const createdPlan = await apiFetch('/api/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setWorkouts((current) => [...current, createdPlan]);
      setPlanForm({
        name: '',
        subtitle: '',
        category: '',
        difficulty: 'Beginner',
        durationMin: '45',
      });
      setPlanItems([]);
      setShowPlanForm(false);
      setPlanFormSuccess('Your plan was created.');
    } catch (error) {
      setPlanFormError(error.message);
    } finally {
      setPlanSaving(false);
    }
  };

  const deletePlan = async (workout) => {
    const confirmed = window.confirm(
      `Permanently delete "${workout.name}"? Existing workout history will remain but lose this plan name.`,
    );
    if (!confirmed) return;

    setDeletingPlanId(workout.id);
    setPlanDeleteError('');
    try {
      await apiFetch(`/api/plans/${workout.id}`, { method: 'DELETE' });
      setWorkouts((current) => current.filter((plan) => plan.id !== workout.id));
      setSelectedWorkout((current) => (current?.id === workout.id ? null : current));
    } catch (error) {
      setPlanDeleteError(error.message);
    } finally {
      setDeletingPlanId(null);
    }
  };

  return (
    <div className="page">
      <PageBanner
        kicker="WORKOUT SESSION"
        title="Plan your"
        highlight="sessions."
        subtitle="Plan your sessions, reach your goals, and build consistency."
        icon={<WorkoutIcon />}
        caption={<>TIME TO WORK</>}
        actionLabel={nextWorkout ? '▶ Start a workout' : undefined}
        onAction={() => nextWorkout && startWorkout(nextWorkout)}
        footerLeft="TRAINING PLAN"
        footerRight={plansLoading ? 'Loading plans…' : `${workouts.length} plans available`}
      />

      {/* Weekly overview */}
      {reportError && (
        <div className="dashboard-notice" role="alert">
          Could not load your workout totals. Check that the backend and database are running.
        </div>
      )}
      <section className="grid-4">
        {overview.map((stat) => (
          <article className="card" key={stat.label}>
            <div className="row row-between">
              <span className="icon-box">{stat.icon}</span>
            </div>
            <h2 className="stat-label">{stat.value}</h2>
            <p className="muted">{stat.label}</p>
          </article>
        ))}
      </section>

      {/* Next workout */}
      <section className="card">
        <span className="eyebrow">Your next workout</span>
        {plansLoading ? (
          <p className="muted" role="status">Loading workout plans…</p>
        ) : plansError ? (
          <p className="muted">A suggested workout is unavailable until plans load.</p>
        ) : nextWorkout ? (
          <>
            <h2 className="stat-label">
              {nextWorkout.name}
              {nextWorkout.subtitle ? ` — ${nextWorkout.subtitle.toLowerCase()}` : ''}
            </h2>
            <p className="muted">
              {nextWorkout.items.length} exercises
              {nextWorkout.durationMin ? ` · about ${nextWorkout.durationMin} min` : ''}
            </p>

            <div className="card-subtitle">
              {nextWorkout.items.slice(0, 3).map((item, index) => (
                <div className="list-row" key={item.exerciseId}>
                  <span className="icon-box">{index + 1}</span>
                  <strong className="grow">{item.name}</strong>
                  <span className="muted">{item.sets} × {item.reps}</span>
                </div>
              ))}
            </div>

            <button className="btn btn-primary btn-block" onClick={() => startWorkout(nextWorkout)}>
              ▷ Start this plan
            </button>
          </>
        ) : (
          <p className="muted">No workout plans are available yet.</p>
        )}
      </section>

      {/* Workout plans */}
      <section className="card">
        <div className="card-header row row-between">
          <div>
            <h2>Workout library</h2>
            <p className="muted">Choose a session that fits your training plan.</p>
          </div>
          <div className="row row-tight">
            <span className="muted">{filteredWorkouts.length} plans</span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setShowPlanForm((visible) => !visible);
                setPlanFormError('');
                setPlanFormSuccess('');
              }}
            >
              {showPlanForm ? 'Cancel' : '＋ Create a plan'}
            </button>
          </div>
        </div>

        {planFormSuccess && <p className="text-success" role="status">{planFormSuccess}</p>}
        {planDeleteError && (
          <div className="dashboard-notice" role="alert">
            Could not delete workout plan: {planDeleteError}
          </div>
        )}

        {showPlanForm && (
          <form className="plan-builder card-subtitle" onSubmit={createPlan}>
            <h3>Create your workout plan</h3>
            {planFormError && <p className="dashboard-notice" role="alert">{planFormError}</p>}
            {exercisesError && (
              <p className="dashboard-notice" role="alert">
                Could not load the exercise catalog: {exercisesError}
              </p>
            )}

            <div className="form-grid">
              <label>
                Plan name
                <input
                  className="input"
                  name="name"
                  maxLength="100"
                  required
                  value={planForm.name}
                  onChange={(event) => setPlanForm((current) => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label>
                Subtitle
                <input
                  className="input"
                  name="subtitle"
                  maxLength="120"
                  value={planForm.subtitle}
                  onChange={(event) => setPlanForm((current) => ({ ...current, subtitle: event.target.value }))}
                />
              </label>
              <label>
                Category
                <input
                  className="input"
                  name="category"
                  maxLength="40"
                  required
                  value={planForm.category}
                  onChange={(event) => setPlanForm((current) => ({ ...current, category: event.target.value }))}
                />
              </label>
              <label>
                Difficulty
                <select
                  className="input"
                  name="difficulty"
                  value={planForm.difficulty}
                  onChange={(event) => setPlanForm((current) => ({ ...current, difficulty: event.target.value }))}
                >
                  {['Beginner', 'Intermediate', 'Advanced'].map((level) => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </label>
              <label>
                Estimated duration (minutes)
                <input
                  className="input"
                  type="number"
                  name="durationMin"
                  min="1"
                  max="1440"
                  required
                  value={planForm.durationMin}
                  onChange={(event) => setPlanForm((current) => ({ ...current, durationMin: event.target.value }))}
                />
              </label>
            </div>

            <div className="row">
              <label className="grow">
                Add exercise
                <select
                  className="input"
                  value={exerciseToAdd}
                  onChange={(event) => setExerciseToAdd(event.target.value)}
                  disabled={Boolean(exercisesError) || exercises.length === 0}
                >
                  <option value="">Select an exercise</option>
                  {exercises.map((exercise) => (
                    <option key={exercise.id} value={exercise.id}>{exercise.name}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={addExercise}
                disabled={!exerciseToAdd}
              >
                Add exercise
              </button>
            </div>

            {planItems.map((item, index) => {
              const exercise = exercises.find((candidate) => candidate.id === item.exerciseId);
              return (
                <div className="plan-exercise-row" key={`${item.exerciseId}-${index}`}>
                  <div>
                    <strong>{index + 1}. {exercise?.name}</strong>
                    <small className="muted block">{exercise?.muscleGroup}</small>
                  </div>
                  <label>
                    Sets
                    <input
                      className="input"
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={item.sets}
                      onChange={(event) => updatePlanItem(index, 'sets', event.target.value)}
                    />
                  </label>
                  <label>
                    Reps
                    <input
                      className="input"
                      type="number"
                      min="1"
                      max="1000"
                      required
                      value={item.reps}
                      onChange={(event) => updatePlanItem(index, 'reps', event.target.value)}
                    />
                  </label>
                  <div className="row row-tight">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      aria-label={`Move ${exercise?.name} up`}
                      disabled={index === 0}
                      onClick={() => movePlanItem(index, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      aria-label={`Move ${exercise?.name} down`}
                      disabled={index === planItems.length - 1}
                      onClick={() => movePlanItem(index, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      aria-label={`Remove ${exercise?.name}`}
                      onClick={() => setPlanItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}

            <button className="btn btn-primary" type="submit" disabled={planSaving || exercises.length === 0}>
              {planSaving ? 'Saving plan…' : 'Save plan'}
            </button>
          </form>
        )}

        <div className="stack">
          <div className="toolbar">
            <input
              type="search"
              className="input"
              placeholder="Search workouts..."
              aria-label="Search workouts"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="row row-tight" aria-label="Filter by category">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? 'chip active' : 'chip'}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="row row-tight" aria-label="Filter by difficulty">
            {['All levels', 'Beginner', 'Intermediate', 'Advanced'].map((level) => (
              <button
                key={level}
                className={difficulty === level ? 'chip active' : 'chip'}
                aria-pressed={difficulty === level}
                onClick={() => setDifficulty(level)}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {plansError && (
          <div className="dashboard-notice card-subtitle" role="alert">
            Could not load workout plans: {plansError}
          </div>
        )}

        {plansLoading ? (
          <div className="empty-state card-subtitle" role="status">
            Loading workout plans…
          </div>
        ) : !plansError && (
          <div className="grid-2 card-subtitle">
            {filteredWorkouts.map((workout) => (
              <article className="card" key={workout.id}>
                <div className="row row-between">
                  <span className="icon-box">▤</span>
                  <span className="badge">
                    {workout.isPreset ? 'Preset' : 'Your plan'} · {workout.category || 'Uncategorized'}
                  </span>
                </div>

                <h3 className="stat-label">{workout.name}</h3>
                {workout.subtitle && <p className="muted">{workout.subtitle}</p>}

                <div className="row row-tight stat-label">
                  <span className="muted">
                    {workout.durationMin ? `◷ ${workout.durationMin} min` : 'Duration not set'}
                  </span>
                  <span className="muted">▦ {workout.items.length} exercises</span>
                </div>

                <div className="row row-between">
                  <span className="muted">{workout.difficulty || 'Level not set'}</span>
                  <div className="row row-tight">
                    <button className="btn-link" onClick={() => setSelectedWorkout(workout)}>
                      Details ›
                    </button>
                    {!workout.isPreset && (
                      <button
                        type="button"
                        className="btn-link workout-delete-button"
                        disabled={deletingPlanId === workout.id}
                        onClick={() => deletePlan(workout)}
                      >
                        {deletingPlanId === workout.id ? 'Deleting…' : 'Delete'}
                      </button>
                    )}
                  </div>
                </div>

                <button className="btn btn-secondary btn-block stat-label" onClick={() => startWorkout(workout)}>
                  ▷ Start workout
                </button>
              </article>
            ))}
          </div>
        )}

        {!plansLoading && !plansError && filteredWorkouts.length === 0 && (
          <div className="empty-state">
            <h3>No workouts found</h3>
            <p>Adjust your search or choose a different category.</p>
          </div>
        )}
      </section>

      {/* Plan details modal */}
      {selectedWorkout && (
        <div className="modal-overlay" onClick={() => setSelectedWorkout(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workout-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setSelectedWorkout(null)} aria-label="Close">
              ×
            </button>

            <span className="eyebrow">Plan details</span>
            <h2 id="workout-dialog-title" className="stat-label">
              {selectedWorkout.name} — workout plan
            </h2>
            {selectedWorkout.subtitle && <p className="muted">{selectedWorkout.subtitle}</p>}

            <div className="row row-tight stat-label">
              <span className="badge">
                {selectedWorkout.durationMin ? `${selectedWorkout.durationMin} min` : 'Duration not set'}
              </span>
              <span className="badge">{selectedWorkout.items.length} exercises</span>
              <span className="badge">{selectedWorkout.difficulty || 'Level not set'}</span>
            </div>

            <div>
              {selectedWorkout.items.map((item, index) => (
                <div className="list-row" key={item.exerciseId}>
                  <span className="icon-box">{index + 1}</span>
                  <div className="grow">
                    <strong>{item.name}</strong>
                    <p className="muted">{item.muscleGroup}</p>
                  </div>
                  <span className="muted">{item.sets} × {item.reps}</span>
                </div>
              ))}
            </div>

            <button className="btn btn-primary btn-block stat-label" onClick={() => startWorkout(selectedWorkout)}>
              ▷ Start workout
            </button>
          </section>
        </div>
      )}

      {/* Active workout modal */}
      {activeWorkout && (
        <div className="modal-overlay" onClick={() => setActiveWorkout(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workout-session-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setActiveWorkout(null)} aria-label="Close workout">
              ×
            </button>

            <span className="eyebrow">Active workout</span>
            <h2 id="workout-session-title" className="stat-label">
              {activeWorkout.name}
            </h2>
            <p className="muted">
              Exercises completed: {completedExercises.length} of {activeWorkout.items.length}
            </p>

            <div className="progress stat-label">
              <div
                style={{
                  width: `${(completedExercises.length / activeWorkout.items.length) * 100}%`,
                }}
              />
            </div>

            <div>
              {activeWorkout.items.map((item, index) => {
                const completed = completedExercises.includes(index);

                return (
                  <label className={`workout-session-row ${completed ? 'completed' : ''}`} key={item.name}>
                    <input type="checkbox" checked={completed} onChange={() => toggleExercise(index)} />
                    <span className="grow">
                      <strong>{item.name}</strong>
                      <small className="muted block">{item.muscleGroup}</small>
                    </span>
                    <span className="muted">{item.sets} × {item.reps}</span>
                  </label>
                );
              })}
            </div>

            <button className="btn btn-primary btn-block stat-label" onClick={finishWorkout}>
              Finish session
            </button>
          </section>
        </div>
      )}
    </div>
  );
};

export default Workout;
