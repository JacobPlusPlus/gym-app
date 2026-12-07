import { getExerciseImage } from './exerciseImages';

const MAX_SETS = 20;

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
            <span className="pm-sets">{item.sets} × {item.reps}</span>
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
  targetsError,
  getExercise,
  onOpenDetails,
  onItemChange,
  onRemove,
  onAdd,
}) => {
  if (!items.length) {
    return (
      <div className="pm-panel">
        <div className="pm-empty pm-empty-add">
          <p>No exercises yet</p>
          <span>Pick exercises, then set the number of sets and shared reps target.</span>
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
                  {item.muscleGroup} · {item.sets || 0} {(Number(item.sets) === 1) ? 'set' : 'sets'}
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

            <div className="pm-target-grid">
              <label className="pm-target-field">
                <span>Sets</span>
                <input
                  className="pm-input"
                  type="number"
                  min="1"
                  max={MAX_SETS}
                  step="1"
                  inputMode="numeric"
                  aria-label={`${item.name}, number of sets`}
                  value={item.sets}
                  onChange={(event) => onItemChange(item.key, 'sets', event.target.value)}
                />
              </label>
              <label className="pm-target-field">
                <span>Reps per set</span>
                <input
                  className="pm-input"
                  type="number"
                  min="1"
                  max="2147483647"
                  step="1"
                  inputMode="numeric"
                  aria-label={`${item.name}, reps per set`}
                  value={item.reps}
                  onChange={(event) => onItemChange(item.key, 'reps', event.target.value)}
                />
              </label>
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
      {targetsError && (
        <small className="pm-error" role="alert">
          {targetsError}
        </small>
      )}
    </div>
  );
};

export { PlanItemsView, PlanItemsEditor, ExerciseThumb, MAX_SETS };
