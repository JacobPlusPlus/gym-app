import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/useAuth';
import PageBanner from '../components/banner/PageBanner';
import FilterPanel from '../components/filters/FilterPanel';
import { WorkoutIcon } from '../components/icons/Icons';
import '../styles/Workout.css';
import WorkoutCard from '../components/cards/WorkoutCard';

const DIFFICULTIES = ['All levels', 'Beginner', 'Intermediate', 'Advanced'];

const Workout = () => {
  const { apiFetch } = useAuth();
  const [report, setReport] = useState(null);
  const [reportError, setReportError] = useState(false);
  const [workouts, setWorkouts] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState('');
  const [category, setCategory] = useState('All workouts');
  const [difficulty, setDifficulty] = useState('All levels');
  const [search, setSearch] = useState('');
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [completedExercises, setCompletedExercises] = useState([]);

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
    apiFetch('/api/reports')
      .then(setReport)
      .catch(() => setReportError(true));
  }, [apiFetch]);

  useEffect(() => {
    if (!selectedWorkout && !activeWorkout) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedWorkout(null);
        setActiveWorkout(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedWorkout, activeWorkout]);

  const categories = useMemo(
    () => ['All workouts', ...new Set(workouts.map((workout) => workout.category).filter(Boolean)), 'My Plans'],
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

  const resetFilters = () => {
    setSearch('');
    setCategory('All workouts');
    setDifficulty('All levels');
  };

  const hasActiveFilters = search.trim().length > 0 || category !== 'All workouts' || difficulty !== 'All levels';

  const filteredWorkouts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return workouts.filter((workout) => {
      const isUserPlan = Boolean(workout.userId ?? workout.user_id ?? workout.isCustom);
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
          <p className="muted" role="status">
            Loading workout plans…
          </p>
        ) : plansError ? (
          <p className="muted">A suggested workout is unavailable until plans load.</p>
        ) : nextWorkout ? (
          <>
            <h2 className="stat-label">
              {nextWorkout.subtitle ? `${nextWorkout.name} — ${nextWorkout.subtitle.toLowerCase()}` : nextWorkout.name}
            </h2>
            <p className="muted">
              {nextWorkout.items?.length ?? 0} exercises · about {nextWorkout.durationMin} min
            </p>

            <div className="card-subtitle">
              {(nextWorkout.items ?? []).slice(0, 3).map((item, index) => (
                <div className="list-row" key={item.exerciseId ?? `${item.name}-${index}`}>
                  <span className="icon-box">{index + 1}</span>
                  <strong className="grow">{item.name}</strong>
                  <span className="muted">
                    {item.sets} × {item.reps}
                  </span>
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

      <div className="section-heading">
        <div>
          <span className="eyebrow">WORKOUT LIBRARY</span>
          <h2>Browse workout plans</h2>
        </div>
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
                onSelect={setSelectedWorkout}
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
            <p className="muted">{selectedWorkout.subtitle}</p>

            <div className="row row-tight stat-label">
              <span className="badge">{selectedWorkout.durationMin} min</span>
              <span className="badge">{selectedWorkout.items?.length ?? 0} exercises</span>
              <span className="badge">{selectedWorkout.difficulty}</span>
            </div>

            <div>
              {(selectedWorkout.items ?? []).map((item, index) => (
                <div className="list-row" key={item.exerciseId ?? `${item.name}-${index}`}>
                  <span className="icon-box">{index + 1}</span>
                  <div className="grow">
                    <strong>{item.name}</strong>
                    <p className="muted">{item.muscleGroup}</p>
                  </div>
                  <span className="muted">
                    {item.sets} × {item.reps}
                  </span>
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
