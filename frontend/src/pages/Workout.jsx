import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/useAuth';
import PageBanner from '../components/banner/PageBanner';
import FilterPanel from '../components/filters/FilterPanel';
import { WorkoutIcon } from '../components/icons/Icons';
import ActionButton from '../components/button/ActionButton';
import '../styles/Workout.css';
import WorkoutCard from '../components/cards/WorkoutCard';
import PlanModal from '../features/plans/PlanModal';

const DIFFICULTIES = ['All levels', 'Beginner', 'Intermediate', 'Advanced'];

const Workout = () => {
  const { apiFetch } = useAuth();
  const [workouts, setWorkouts] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState('');
  const [category, setCategory] = useState('All workouts');
  const [difficulty, setDifficulty] = useState('All levels');
  const [search, setSearch] = useState('');
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false);
  const [completedExercises, setCompletedExercises] = useState([]);
  const [activeWorkoutError, setActiveWorkoutError] = useState('');
  const [activeWorkoutWarning, setActiveWorkoutWarning] = useState('');

  const [planModal, setPlanModal] = useState({ open: false, mode: 'view', plan: null });
  const [exercises, setExercises] = useState([]);
  const [exercisesLoading, setExercisesLoading] = useState(false);
  const [exercisesError, setExercisesError] = useState('');
  const [planActionError, setPlanActionError] = useState('');
  const [planSaving, setPlanSaving] = useState(false);
  const [deletingPlanId, setDeletingPlanId] = useState(null);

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
  if (plansLoading) return;

  const controller = new AbortController();

  apiFetch('/api/workouts/active', {
    signal: controller.signal,
  })
    .then((data) => {
      if (controller.signal.aborted) return;

      if (!data) {
        setActiveWorkout(null);
        return;
      }

      const savedPlan = workouts.find(
        (plan) => plan.id === data.planId
      );

      setActiveWorkout({
        ...(savedPlan || {}),
        id: data.planId,
        name: savedPlan?.name || data.planName || 'Workout',
        items: savedPlan?.items || [],
        workoutId: data.id,
        startedAt: data.startedAt,
        sets: data.sets || [],
      });
      setIsWorkoutModalOpen(true);
    })
    .catch((error) => {
      if (!controller.signal.aborted) {
        setActiveWorkoutError(error.message);
      }
    });

  return () => controller.abort();
}, [apiFetch, plansLoading, workouts]);

  useEffect(() => {
  const controller = new AbortController();

  apiFetch('/api/workouts/active', {
    signal: controller.signal,
  })
    .then((data) => {
      if (controller.signal.aborted) return;

      if (!data || !data.id) {
        setActiveWorkout(null);
        return;
      }

      setActiveWorkout({
        id: data.planId,
        name: data.name,
        subtitle: data.subtitle,
        category: data.category,
        difficulty: data.difficulty,
        durationMin: data.durationMin,
        items: data.items || [],
        workoutId: data.id,
      });

      setCompletedExercises([]);

      setIsWorkoutModalOpen(true);
    })
    .catch((error) => {
      if (!controller.signal.aborted) {
        setActiveWorkoutError(error.message);
      }
    });

  return () => controller.abort();
}, [apiFetch]);

  useEffect(() => {
    if (!activeWorkout) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setActiveWorkout(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeWorkout]);

  /* Exercises load once, when the plan modal is first opened. */
  useEffect(() => {
    if (!planModal.open || exercises.length > 0) return undefined;

    const controller = new AbortController();

    apiFetch('/api/exercises', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setExercises(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setExercisesError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setExercisesLoading(false);
      });

    return () => controller.abort();
  }, [planModal.open, exercises.length, apiFetch]);

  const categories = useMemo(
    () => ['All workouts', ...new Set(workouts.map((workout) => workout.category).filter(Boolean)), 'My Plans'],
    [workouts],
  );

  const planCategories = useMemo(
    () => categories.filter((item) => item !== 'All workouts' && item !== 'My Plans'),
    [categories],
  );

  const resetFilters = () => {
    setSearch('');
    setCategory('All workouts');
    setDifficulty('All levels');
  };

  const hasActiveFilters = search.trim().length > 0 || category !== 'All workouts' || difficulty !== 'All levels';

  const filteredWorkouts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return workouts.filter((workout) => {
      const isUserPlan = workout.isPreset === false;
      const matchesCategory =
        category === 'All workouts' || (category === 'My Plans' ? isUserPlan : workout.category === category);
      const matchesDifficulty =
        difficulty === 'All levels' || workout.difficulty?.toLowerCase() === difficulty.toLowerCase();
      const items = Array.isArray(workout.items) ? workout.items : [];
      const searchableText = [
        workout.name,
        workout.subtitle,
        workout.category,
        ...items.flatMap((item) => [item.name, item.muscleGroup]),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      const matchesSearch = !query || searchableText.includes(query);
      return matchesCategory && matchesDifficulty && matchesSearch;
    });
  }, [workouts, category, difficulty, search]);

  const ensureExercisesLoaded = () => {
    if (exercises.length === 0) {
      setExercisesLoading(true);
      setExercisesError('');
    }
  };

  const openCreatePlan = () => {
    setPlanActionError('');
    ensureExercisesLoaded();
    setPlanModal({ open: true, mode: 'create', plan: null });
  };

  const openPlanDetails = (plan) => {
    setPlanActionError('');
    ensureExercisesLoaded();
    setPlanModal({ open: true, mode: 'view', plan });
  };

  const openPlanEdit = (plan) => {
    if (plan.isPreset) return;
    setPlanActionError('');
    ensureExercisesLoaded();
    setPlanModal({ open: true, mode: 'edit', plan });
  };

  const closePlanModal = () => setPlanModal((previous) => ({ ...previous, open: false }));

  const handlePlanSubmit = async (data) => {
    setPlanActionError('');
    setPlanSaving(true);
    try {
      const isEditing = planModal.mode === 'edit' && planModal.plan?.id;
      const savedPlan = await apiFetch(isEditing ? `/api/plans/${planModal.plan.id}` : '/api/plans', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (isEditing) {
        setWorkouts((previous) =>
          previous.map((workout) => (workout.id === savedPlan.id ? savedPlan : workout)),
        );
        setPlanModal({ open: true, mode: 'view', plan: savedPlan });
      } else {
        setWorkouts((previous) => [savedPlan, ...previous]);
        setPlanModal({ open: false, mode: 'create', plan: null });
      }
    } catch (error) {
      setPlanActionError(error.message);
    } finally {
      setPlanSaving(false);
    }
  };

  const handlePlanDelete = async (plan) => {
    if (plan.isPreset || !plan.id) return;
    if (
      !window.confirm(
        `Permanently delete "${plan.name}"? Workout history will remain but lose this plan name.`,
      )
    ) {
      return;
    }

    setPlanActionError('');
    setDeletingPlanId(plan.id);
    try {
      await apiFetch(`/api/plans/${plan.id}`, { method: 'DELETE' });
      setWorkouts((previous) => previous.filter((workout) => workout.id !== plan.id));
      setPlanModal({ open: false, mode: 'view', plan: null });
    } catch (error) {
      setPlanActionError(error.message);
    } finally {
      setDeletingPlanId(null);
    }
  };

 const [workoutStarting, setWorkoutStarting] = useState(false);
const [workoutError, setWorkoutError] = useState('');

const startWorkout = async (workout) => {
  if (activeWorkout?.workoutId) {
    setActiveWorkoutWarning(
      `You already have an active workout: ${activeWorkout.name}. Finish or resume it before starting another one.`
    );
    return;
  }

  if (!workout?.id || workoutStarting) return;

  setWorkoutStarting(true);
  setWorkoutError('');

  try {
    const session = await apiFetch('/api/workouts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        planId: workout.id,
      }),
    });

    closePlanModal();

    setActiveWorkout({
  ...workout,
  workoutId: session.id,
    });

    setCompletedExercises([]);
    setIsWorkoutModalOpen(true);
    setActiveWorkoutWarning('');

    setCompletedExercises([]);
  } catch (error) {
    console.error('START WORKOUT ERROR:', error);
    setWorkoutError(error.message);
  } finally {
    setWorkoutStarting(false);
  }
};

  const toggleExercise = (index) => {
    setCompletedExercises((previous) =>
      previous.includes(index) ? previous.filter((item) => item !== index) : [...previous, index],
    );
  };

  const finishWorkout = async () => {
  const workoutId = activeWorkout?.workoutId;

  if (!workoutId) {
    setWorkoutError('Workout ID is missing.');
    return;
  }

  try {
    setWorkoutError('');

    await apiFetch(`/api/workouts/${workoutId}/finish`, {
      method: 'PATCH',
    });

    setActiveWorkout(null);
    setCompletedExercises([]);
    setIsWorkoutModalOpen(false);
    setActiveWorkoutWarning('');

  } catch (error) {
    console.error('FINISH WORKOUT ERROR:', error);
    setWorkoutError(error.message);
  }
};

  const activeItems = Array.isArray(activeWorkout?.items) ? activeWorkout.items : [];
  const progressPercent = activeItems.length ? (completedExercises.length / activeItems.length) * 100 : 0;

  return (
    <div className="page">
      <PageBanner
        kicker="WORKOUT SESSION"
        title="Plan your"
        highlight="sessions."
        subtitle="Plan your sessions, reach your goals, and build consistency."
        icon={<WorkoutIcon />}
        caption={<>TIME TO WORK</>}
        footerLeft="TRAINING PLAN"
        footerRight={plansLoading ? 'Loading plans…' : `${workouts.length} plans available`}
      />

      {activeWorkout && !isWorkoutModalOpen && (
      <div className="active-workout-banner">
        <span>
          Active workout: <strong>{activeWorkout.name}</strong>
        </span>

        <button
          className="btn btn-primary"
          onClick={() => setIsWorkoutModalOpen(true)}
        >
          Resume workout
        </button>
      </div>
    )}

      <div className="section-heading">
        <div>
          <span className="eyebrow">WORKOUT LIBRARY</span>
          <h2>Browse workout plans</h2>
        </div>

        <ActionButton label="+ Create new plan" onClick={openCreatePlan} />
      </div>

      <FilterPanel
        ariaLabel="Workout plan filters"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search workouts..."
        searchAriaLabel="Search workouts"
        selectValue={difficulty}
        onSelectChange={setDifficulty}
        selectOptions={DIFFICULTIES}
        selectAriaLabel="Filter by difficulty"
        onReset={resetFilters}
        hasActiveFilters={hasActiveFilters}
        chipsAriaLabel="Filter by category"
        chips={categories.map((item) => ({
          value: item,
          label: item,
          active: category === item,
          onClick: () => setCategory(item),
        }))}
        resultsCount={filteredWorkouts.length}
        totalCount={workouts.length}
      />

      {plansError && (
        <div className="dashboard-notice card-subtitle" role="alert">
          Could not load workout plans: {plansError}
        </div>
      )}

      {activeWorkoutError && (
        <div className="dashboard-notice card-subtitle" role="alert">
          Could not load your active workout: {activeWorkoutError}
        </div>
      )}

      {workoutError && (
        <div className="dashboard-notice card-subtitle" role="alert">
          {workoutError}
        </div>
      )}

      {plansLoading ? (
        <div className="empty-state card-subtitle" role="status">
          Loading workout plans…
        </div>
      ) : (
        !plansError && (
          <div className="grid-2 workouts-grid">
            {filteredWorkouts.map((workout) => (
              <WorkoutCard
                key={workout.id ?? workout.slug}
                className="workout-card"
                markClassName="workout-card-mark"
                workout={workout}
                onSelect={openPlanDetails}
              />
            ))}
          </div>
        )
      )}

      {!plansLoading && !plansError && filteredWorkouts.length === 0 && (
        <div className="empty-state">
          <h3>{category === 'My Plans' ? 'No custom plans yet' : 'No workouts found'}</h3>
          <p>
            {category === 'My Plans'
              ? 'Create your first custom workout plan to see it here.'
              : 'Adjust your search or choose a different category.'}
          </p>
          {hasActiveFilters && (
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Reset filters
            </button>
          )}
        </div>
      )}

      {/* Plan modal: view / create / edit */}
      <PlanModal
        isOpen={planModal.open}
        mode={planModal.mode}
        plan={planModal.plan}
        onClose={closePlanModal}
        onSubmit={handlePlanSubmit}
        onEdit={openPlanEdit}
        onDelete={handlePlanDelete}
        onStart={startWorkout}
        warning={activeWorkoutWarning}
        isSaving={planSaving}
        deletingPlanId={deletingPlanId}
        actionError={planActionError}
        exercises={exercises}
        exercisesLoading={exercisesLoading}
        exercisesError={exercisesError}
        categories={planCategories}
      />

  {activeWorkout && !isWorkoutModalOpen && (
    <button
      className="btn btn-primary"
      onClick={() => setIsWorkoutModalOpen(true)}
    >
      Resume workout: {activeWorkout.name}
    </button>
  )}

      {/* Active workout modal */}
      {activeWorkout && isWorkoutModalOpen && (
        <div className="modal-overlay" onClick={() => setIsWorkoutModalOpen(false)}>
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workout-session-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setIsWorkoutModalOpen(false)} aria-label="Close workout">
              ×
            </button>

            <span className="eyebrow">Active workout</span>
            <h2 id="workout-session-title" className="stat-label">
              {activeWorkout.name}
            </h2>
            <p className="muted">
              Exercises completed: {completedExercises.length} of {activeItems.length}
            </p>

            <div className="progress stat-label">
              <div style={{ width: `${progressPercent}%` }} />
            </div>

            <div>
              {activeItems.map((item, index) => {
                const completed = completedExercises.includes(index);

                return (
                  <label
                    className={`workout-session-row ${completed ? 'completed' : ''}`}
                    key={item.exerciseId ?? `${item.name}-${index}`}
                  >
                    <input type="checkbox" checked={completed} onChange={() => toggleExercise(index)} />
                    <span className="grow">
                      <strong>{item.name}</strong>
                      <small className="muted block">{item.muscleGroup}</small>
                    </span>
                    <span className="muted">
                      {item.sets} × {item.reps}
                    </span>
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
