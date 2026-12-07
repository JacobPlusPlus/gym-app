import { getExerciseImage } from './exerciseImages';

const MAX_SETS = 20;

/* "3 × 10" when all sets are equal, otherwise "10 · 8 · 6" */
const summarizeSets = (sets) => {
  if (!sets.length) return '—';
  const reps = sets.map((set) => set.reps);
  if (reps.every((value) => value === reps[0])) return `${sets.length} × ${reps[0]}`;
  return reps.join(' · ');
};

const ExerciseThumb = ({ exercise, onOpen }) => {
  const image = getExerciseImage(exercise);
  const content = image ? <img src={image} alt="" loading="lazy" /> : <span aria-hidden="true">💪</span>;

  if (!onOpen) return <span className="pm-thumb">{content}</span>;

  return (
    <button
      type="button"
      className="pm-thumb is-button"
      aria-label={`Show details: ${exercise.name}`}
      title="Show exercise details"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpen(exercise);
      }}
    >
      {content}
    </button>
  );
};

const PlanItemsView = ({ items, getExercise, onOpenDetails }) => {
  if (!items.length) {
    return (
      <div className="pm-panel">
        <div className="pm-empty">
          <p>This plan has no exercises.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pm-panel">
      {items.map((item, index) => {
        const exercise = getExercise(item);

        return (
          <button
            type="button"
            key={item.key}
            className="pm-row pm-row-btn"
            aria-label={`${item.name} – show details`}
            onClick={() => onOpenDetails(exercise)}
          >
            <span className="pm-num">{index + 1}</span>
            <ExerciseThumb exercise={exercise} />
            <span className="pm-row-info">
              <strong>{item.name}</strong>
              <small>{item.muscleGroup}</small>
            </span>
            <span className="pm-sets">{summarizeSets(item.sets)}</span>
            <span className="pm-chevron" aria-hidden="true">
              ›
            </span>
          </button>
        );
      })}
    </div>
  );
};

const PlanItemsEditor = ({
  items,
  error,
  getExercise,
  onOpenDetails,
  onSetChange,
  onAddSet,
  onRemoveSet,
  onRemove,
  onAdd,
}) => {
  if (!items.length) {
    return (
      <div className="pm-panel">
        <div className="pm-empty pm-empty-add">
          <p>No exercises yet</p>
          <span>Pick exercises, then set the reps for every set.</span>
          <button type="button" className="pm-add-btn pm-add-btn-solid" onClick={onAdd}>
            + Add exercises
          </button>
          {error && (
            <small className="pm-error" role="alert">
              {error}
            </small>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pm-panel">
      {items.map((item, index) => {
        const exercise = getExercise(item);

        return (
          <div className="pm-item" key={item.key}>
            <div className="pm-item-head">
              <span className="pm-num">{index + 1}</span>
              <ExerciseThumb exercise={exercise} onOpen={onOpenDetails} />
              <span className="pm-row-info">
                <strong>{item.name}</strong>
                <small>
                  {item.muscleGroup} · {item.sets.length} {item.sets.length === 1 ? 'set' : 'sets'}
                </small>
              </span>
              <button
                type="button"
                className="pm-remove"
                aria-label={`Remove ${item.name}`}
                onClick={() => onRemove(item.key)}
              >
                ×
              </button>
            </div>

            <div className="pm-sets-grid">
              {item.sets.map((set, setIndex) => (
                <div className="pm-set" key={setIndex}>
                  <span className="pm-set-label">Set {setIndex + 1}</span>
                  <input
                    className="pm-input"
                    type="text"
                    maxLength={8}
                    placeholder="8-10"
                    aria-label={`${item.name}, set ${setIndex + 1} reps`}
                    value={set.reps}
                    onChange={(e) => onSetChange(item.key, setIndex, e.target.value)}
                  />
                  <button
                    type="button"
                    className="pm-set-remove"
                    aria-label={`Remove set ${setIndex + 1} of ${item.name}`}
                    disabled={item.sets.length <= 1}
                    onClick={() => onRemoveSet(item.key, setIndex)}
                  >
                    ×
                  </button>
                </div>
              ))}

              <button
                type="button"
                className="pm-set-add"
                disabled={item.sets.length >= MAX_SETS}
                onClick={() => onAddSet(item.key)}
              >
                <span aria-hidden="true">+</span> Set
              </button>
            </div>
          </div>
        );
      })}

      <button type="button" className="pm-add-btn" onClick={onAdd}>
        + Add exercises
      </button>

      {error && (
        <small className="pm-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
};

export { PlanItemsView, PlanItemsEditor, ExerciseThumb, MAX_SETS };
