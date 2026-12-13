import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/useAuth';
import PageBanner from '../components/banner/PageBanner';
import FilterPanel from '../components/filters/FilterPanel';
import { WorkoutIcon } from '../components/icons/Icons';
import ActionButton from '../components/button/ActionButton';
import '../styles/Workout.css';
import WorkoutCard from '../components/cards/WorkoutCard';
import PlanModal from '../features/plans/PlanModal';
import ActiveWorkout from '../features/workouts/ActiveWorkout';
import ActiveWorkoutBanner from '../features/workouts/ActiveWorkoutBanner';
import { isDiscarded } from '../features/workouts/activeWorkoutStorage';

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
  const [isWorkoutCompleted, setIsWorkoutCompleted] = useState(false);
  const [activeWorkoutError, setActiveWorkoutError] = useState('');
  const [activeWorkoutWarning, setActiveWorkoutWarning] = useState('');
  const [workoutStarting, setWorkoutStarting] = useState(false);
  const [workoutError, setWorkoutError] = useState('');
  const [workoutPaused, setWorkoutPaused] = useState(false);

  const [planModal, setPlanModal] = useState({ open: false, mode: 'view', plan: null });
  const [exercises, setExercises] = useState([]);
  const [exercisesLoading, setExercisesLoading] = useState(false);
  const [exercisesError, setExercisesError] = useState('');
  const [planActionError, setPlanActionError] = useState('');
  const [planSaving, setPlanSaving] = useState(false);
  const [deletingPlanId, setDeletingPlanId] = useState(null);

  /* Aktualna lista planów dla efektu aktywnego treningu – bez ponownego odpalania go przy każdej zmianie planów. */
  const workoutsRef = useRef(workouts);
  useEffect(() => {
    workoutsRef.current = workouts;
  }, [workouts]);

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

  /* Wznawianie aktywnego treningu – po załadowaniu planów. */
  useEffect(() => {
    if (plansLoading) return undefined;

    const controller = new AbortController();

    apiFetch('/api/workouts/active', { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;

        if (!data || !data.id || data.status === 'cancelled' || isDiscarded(data.id)) {
          setActiveWorkout(null);
          return;
        }

        const savedPlan = workoutsRef.current.find((plan) => plan.id === data.planId);

        setIsWorkoutCompleted(false);
        setActiveWorkout({
          ...(savedPlan || {}),
          id: data.planId,
          name: savedPlan?.name || data.name || data.planName || 'Workout',
          items: savedPlan?.items || data.items || [],
          workoutId: data.id,
          startedAt: data.startedAt,
          resumed: true,
          sets: data.sets || [],
        });
        setIsWorkoutModalOpen(true);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setActiveWorkoutError(error.message);
      });

    return () => controller.abort();
  }, [apiFetch, plansLoading]);

  /* Exercises load once – przy otwarciu modala planu albo gdy trwa aktywny trening (zdjęcia i szczegóły). */
  const hasActiveWorkout = Boolean(activeWorkout);

  useEffect(() => {
    if ((!planModal.open && !hasActiveWorkout) || exercises.length > 0) return undefined;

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
  }, [planModal.open, hasActiveWorkout, exercises.length, apiFetch]);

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
        setWorkouts((previous) => previous.map((workout) => (workout.id === savedPlan.id ? savedPlan : workout)));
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
    if (!window.confirm(`Permanently delete "${plan.name}"? Workout history will remain but lose this plan name.`)) {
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

  const startWorkout = async (workout) => {
    if (activeWorkout?.workoutId && !isWorkoutCompleted) {
      setActiveWorkoutWarning(
        `You already have an active workout: ${activeWorkout.name}. Finish or resume it before starting another one.`,
      );
      return;
    }

    if (!workout?.id || workoutStarting) return;

    setWorkoutStarting(true);
    setWorkoutError('');

    try {
      const session = await apiFetch('/api/workouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: workout.id }),
      });

      closePlanModal();

      setIsWorkoutCompleted(false);
      setWorkoutPaused(false);
      setActiveWorkout({
        ...workout,
        workoutId: session.id,
        startedAt: new Date().toISOString(),
      });
      setIsWorkoutModalOpen(true);
      setActiveWorkoutWarning('');
    } catch (error) {
      console.error('START WORKOUT ERROR:', error);
      setWorkoutError(error.message);
    } finally {
      setWorkoutStarting(false);
    }
  };

  /* Zapisuje trening na backendzie; modal zostaje otwarty na ekranie podsumowania do czasu kliknięcia Done. */
  const finishWorkout = async () => {
    const workoutId = activeWorkout?.workoutId;

    if (!workoutId) {
      setWorkoutError('Workout ID is missing.');
      return false;
    }

    try {
      setWorkoutError('');
      await apiFetch(`/api/workouts/${workoutId}/finish`, { method: 'PATCH' });
      setIsWorkoutCompleted(true);
      setWorkoutPaused(false);
      setActiveWorkoutWarning('');
      return true;
    } catch (error) {
      console.error('FINISH WORKOUT ERROR:', error);
      setWorkoutError(error.message);
      return false;
    }
  };

  const completeWorkoutSummary = () => {
    setActiveWorkout(null);
    setIsWorkoutModalOpen(false);
    setIsWorkoutCompleted(false);
    setWorkoutPaused(false);
    setActiveWorkoutWarning('');
  };

  /* Zakończenie bez zapisu – backend trwale usuwa sesję z bazy. */
  const discardWorkout = async () => {
    const workoutId = activeWorkout?.workoutId;

    if (!workoutId) {
      setWorkoutError('Workout ID is missing.');
      return false;
    }

    try {
      setWorkoutError('');
      await apiFetch(`/api/workouts/${workoutId}/cancel`, { method: 'PATCH' });
      setActiveWorkout(null);
      setIsWorkoutModalOpen(false);
      setIsWorkoutCompleted(false);
      setWorkoutPaused(false);
      setActiveWorkoutWarning('');
      return true;
    } catch (error) {
      console.error('DISCARD WORKOUT ERROR:', error);
      setWorkoutError(error.message);
      return false;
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
        footerLeft="TRAINING PLAN"
        footerRight={plansLoading ? 'Loading plans…' : `${workouts.length} plans available`}
      />

      {activeWorkout && !isWorkoutModalOpen && !isWorkoutCompleted && (
        <ActiveWorkoutBanner
          workout={activeWorkout}
          paused={workoutPaused}
          onResume={() => setIsWorkoutModalOpen(true)}
        />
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

      {workoutError && !isWorkoutModalOpen && (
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

      {/* Active workout: stan serii i stoper zostają zachowane po zamknięciu modala */}
      {activeWorkout && (
        <ActiveWorkout
          key={activeWorkout.workoutId}
          open={isWorkoutModalOpen}
          workout={activeWorkout}
          exercises={exercises}
          exercisesLoading={exercisesLoading}
          exercisesError={exercisesError}
          onClose={() => setIsWorkoutModalOpen(false)}
          onFinish={finishWorkout}
          onComplete={completeWorkoutSummary}
          onDiscard={discardWorkout}
          onPauseChange={setWorkoutPaused}
          error={workoutError}
        />
      )}
    </div>
  );
};

export default Workout;
