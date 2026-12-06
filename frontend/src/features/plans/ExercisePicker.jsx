import { useMemo } from 'react';

const ALL_MUSCLES = 'All muscles';
const getMuscleGroup = (exercise) => exercise.muscleGroup || exercise.muscle_group || 'General';

const ExercisePicker = ({
  exercises,
  loading,
  error,
  addedIds,
  selected,
  onToggle,
  search,
  onSearch,
  muscle,
  onMuscle,
}) => {
  const muscleGroups = useMemo(
    () => [ALL_MUSCLES, ...new Set(exercises.map(getMuscleGroup).filter(Boolean))],
    [exercises],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return exercises.filter((exercise) => {
      const matchesMuscle = muscle === ALL_MUSCLES || getMuscleGroup(exercise) === muscle;
      const matchesSearch = !query || exercise.name?.toLowerCase().includes(query);
      return matchesMuscle && matchesSearch;
    });
  }, [exercises, muscle, search]);

  return (
    <>
      <div className="pm-filters">
        <input
          className="pm-input pm-input-filter"
          type="search"
          value={search}
          placeholder="Search exercises..."
          aria-label="Search exercises"
          onChange={(e) => onSearch(e.target.value)}
        />
        <select
          className="pm-input pm-input-filter"
          value={muscle}
          aria-label="Filter by muscle group"
          onChange={(e) => onMuscle(e.target.value)}
        >
          {muscleGroups.map((group) => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
        </select>
      </div>

      <div className="pm-panel">
        {loading && (
          <div className="pm-empty" role="status">
            <p>Loading exercises...</p>
          </div>
        )}

        {!loading && error && (
          <div className="pm-empty" role="alert">
            <p>Could not load exercises.</p>
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="pm-empty">
            <p>No exercises found.</p>
            <span>Adjust your search or choose a different muscle group.</span>
          </div>
        )}

        {!loading &&
          !error &&
          filtered.map((exercise) => {
            const added = addedIds.has(exercise.id);
            const picked = selected.has(exercise.id);

            return (
              <label
                key={exercise.id}
                className={`pm-pick-row ${picked ? 'is-selected' : ''} ${added ? 'is-added' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={added || picked}
                  disabled={added}
                  onChange={() => onToggle(exercise.id)}
                />
                <span className="pm-row-info">
                  <strong>{exercise.name}</strong>
                  <small>
                    {getMuscleGroup(exercise)}
                    {exercise.equipment ? ` · ${exercise.equipment}` : ''}
                  </small>
                </span>
                {added && <span className="pm-tag">In plan</span>}
              </label>
            );
          })}
      </div>
    </>
  );
};

export { ALL_MUSCLES, getMuscleGroup };
export default ExercisePicker;
