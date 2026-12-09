import { useEffect, useMemo, useState } from 'react';
import ExerciseDetails from '../features/exercises/ExerciseDetails';
import PageBanner from '../components/banner/PageBanner';
import FilterPanel from '../components/filters/FilterPanel';
import { ExercisesIcon } from '../components/icons/Icons';
import ActionButton from '../components/button/ActionButton';
import WorkoutCard from '../components/cards/WorkoutCard';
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

        <ActionButton label="+ Create new exercise" onClick={() => {}} />
      </div>

      <FilterPanel
        ariaLabel="Exercise filters"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search exercises or equipment..."
        searchAriaLabel="Search exercises or equipment"
        selectValue={difficulty}
        onSelectChange={setDifficulty}
        selectOptions={DIFFICULTIES}
        selectAriaLabel="Filter by difficulty"
        onReset={resetFilters}
        hasActiveFilters={hasActiveFilters}
        chipsAriaLabel="Select muscle groups"
        chips={[
          {
            value: 'all',
            label: 'All muscles',
            active: selectedMuscles.length === 0,
            onClick: () => setSelectedMuscles([]),
          },
          ...muscleGroups.map((group) => ({
            value: group,
            label: group,
            active: selectedMuscles.includes(group),
            onClick: () => toggleMuscle(group),
          })),
        ]}
        resultsCount={filteredExercises.length}
        totalCount={exercises.length}
      />

      <section className="exercises-catalog-section">
        {filteredExercises.length > 0 ? (
          <div className="exercise-grid">
            {filteredExercises.map((exercise) => (
              <WorkoutCard
                key={exercise.id}
                className="exercise-card"
                markClassName="exercise-mark"
                workout={exercise}
                subtitle={null}
                icon={
                  <img
                    src={exerciseImages[`../assets/exercises/${exercise.image}`]}
                    alt={`${exercise.name} exercise`}
                  />
                }
                meta={
                  <>
                    <span>{exercise.muscleGroup}</span>
                    <span>{exercise.equipment}</span>
                  </>
                }
                onSelect={setSelectedExercise}
              />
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
