import { useEffect, useMemo, useState } from 'react';
import ExerciseDetails from '../features/exercises/ExerciseDetails';
import PageBanner from '../components/banner/PageBanner';
import { ExercisesIcon } from '../components/icons/Icons';
import '../styles/Exercises.css';

const exerciseImages = import.meta.glob('../assets/exercises/*.jpg', {
  eager: true,
  import: 'default',
  query: '?url',
});

const DIFFICULTIES = ['All levels', 'Beginner', 'Intermediate', 'Advanced'];

const Exercises = () => {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedMuscles, setSelectedMuscles] = useState([]);
  const [difficulty, setDifficulty] = useState('All levels');
  const [selectedExercise, setSelectedExercise] = useState(null);

  useEffect(() => {
    fetch('/api/exercises')
      .then((res) => {
        if (!res.ok) throw new Error('Request failed');
        return res.json();
      })
      .then((data) => setExercises(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const muscleGroups = useMemo(
    () => [...new Set(exercises.map((exercise) => exercise.muscleGroup).filter(Boolean))],
    [exercises],
  );

  const toggleMuscle = (group) => {
    setSelectedMuscles((current) =>
      current.includes(group) ? current.filter((item) => item !== group) : [...current, group],
    );
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedMuscles([]);
    setDifficulty('All levels');
  };

  const hasActiveFilters = search.trim().length > 0 || selectedMuscles.length > 0 || difficulty !== 'All levels';

  const filteredExercises = useMemo(() => {
    const query = search.trim().toLowerCase();

    return exercises.filter((exercise) => {
      const matchesSearch =
        !query || `${exercise.name} ${exercise.muscleGroup} ${exercise.equipment}`.toLowerCase().includes(query);

      const matchesMuscles = selectedMuscles.length === 0 || selectedMuscles.includes(exercise.muscleGroup);

      const matchesDifficulty =
        difficulty === 'All levels' || exercise.difficulty?.toLowerCase() === difficulty.toLowerCase();

      return matchesSearch && matchesMuscles && matchesDifficulty;
    });
  }, [exercises, search, selectedMuscles, difficulty]);

  if (loading) {
    return (
      <div className="page exercises-page">
        <div className="empty-state">Loading exercises...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page exercises-page">
        <div className="empty-state">
          <p>Could not load exercises.</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page exercises-page">
      <PageBanner
        kicker="EXERCISE LIBRARY"
        title={
          <>
            Find your
            <br />
            next
          </>
        }
        highlight="move."
        subtitle="Explore popular strength exercises by muscle group and equipment."
        icon={<ExercisesIcon />}
        caption="BUILT FOR FORM"
        footerLeft="STRENGTH CATALOG"
        footerRight={`${exercises.length} exercises in library`}
      />

      <div className="section-heading">
        <div>
          <span className="eyebrow">EXERCISE CATALOG</span>
          <h2>Browse movements</h2>
        </div>
      </div>

      <section className="exercises-filter-section card" aria-label="Exercise filters">
        <div className="exercises-filter-top">
          <div className="exercises-search-wrap">
            <input
              className="input"
              type="text"
              aria-label="Search exercises or equipment"
              placeholder="Search exercises or equipment..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button
                type="button"
                className="exercises-clear-input"
                aria-label="Clear search"
                onClick={() => setSearch('')}
              >
                ×
              </button>
            )}
          </div>

          <select
            className="input exercises-select"
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
          >
            {DIFFICULTIES.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>

          <button type="button" className="exercises-reset-btn" onClick={resetFilters} disabled={!hasActiveFilters}>
            Reset
          </button>
        </div>

        <div className="exercises-filter-bottom">
          <div className="exercises-muscle-list" role="group" aria-label="Select muscle groups">
            <button
              type="button"
              className={`filter-chip ${selectedMuscles.length === 0 ? 'is-active' : ''}`}
              aria-pressed={selectedMuscles.length === 0}
              onClick={() => setSelectedMuscles([])}
            >
              All muscles
            </button>

            {muscleGroups.map((group) => {
              const isSelected = selectedMuscles.includes(group);
              return (
                <button
                  key={group}
                  type="button"
                  className={`filter-chip ${isSelected ? 'is-active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => toggleMuscle(group)}
                >
                  {group}
                </button>
              );
            })}
          </div>

          <div className="exercises-filter-meta">
            <span className="muted" aria-live="polite">
              Showing <strong>{filteredExercises.length}</strong> of {exercises.length}
            </span>
          </div>
        </div>
      </section>

      <section className="exercises-catalog-section">
        {filteredExercises.length > 0 ? (
          <div className="exercise-grid">
            {filteredExercises.map((exercise) => (
              <article className="card exercise-card" key={exercise.id} onClick={() => setSelectedExercise(exercise)}>
                <div className="exercise-card-top">
                  <span className="exercise-mark">
                    <img
                      src={exerciseImages[`../assets/exercises/${exercise.image}`]}
                      alt={`${exercise.name} exercise`}
                    />
                  </span>

                  <span className="badge">{exercise.difficulty}</span>
                </div>

                <h2>{exercise.name}</h2>

                <p className="exercise-meta">
                  <span>{exercise.muscleGroup}</span>
                  <span>{exercise.equipment}</span>
                </p>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No exercises match your current filters.</p>
            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Reset filters
              </button>
            )}
          </div>
        )}
      </section>

      <ExerciseDetails exercise={selectedExercise} onClose={() => setSelectedExercise(null)} />
    </div>
  );
};

export default Exercises;
