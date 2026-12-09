import { useMemo } from 'react';
import { ExerciseThumb } from './PlanItemsSection';

const ALL_MUSCLES = 'All muscles';
const getMuscleGroup = (exercise) => exercise.muscleGroup || exercise.muscle_group || 'General';

const ExercisePicker = ({
  exercises,
  loading,
  error,
  addedIds,
  selected,
  onToggle,
  onOpenDetails,
  search,
  onSearch,
  muscle,
  onMuscle,
}) => {
  const muscleGroups = useMemo(() => {
    const counts = new Map();
    exercises.forEach((exercise) => {
      const group = getMuscleGroup(exercise);
      counts.set(group, (counts.get(group) || 0) + 1);
    });
    return [[ALL_MUSCLES, exercises.length], ...counts.entries()];
  }, [exercises]);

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
        <div className="pm-search">
          <svg className="pm-search-icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            className="pm-input pm-search-input"
            type="search"
            value={search}
            placeholder="Search exercises..."
            aria-label="Search exercises"
            onChange={(e) => onSearch(e.target.value)}
          />
          {search && (
            <button type="button" className="pm-search-clear" aria-label="Clear search" onClick={() => onSearch('')}>
              ×
            </button>
          )}
        </div>

        <div className="pm-chips" role="group" aria-label="Filter by muscle group">
          {muscleGroups.map(([group, count]) => (
            <button
              key={group}
              type="button"
              className={`pm-chip ${muscle === group ? 'is-active' : ''}`}
              aria-pressed={muscle === group}
              onClick={() => onMuscle(group)}
            >
              {group}
              <span className="pm-chip-count">{count}</span>
            </button>
          ))}
        </div>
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
                <ExerciseThumb exercise={exercise} onOpen={onOpenDetails} />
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
