import { useEffect, useRef, useState } from 'react';
import { ExerciseThumb } from '../plans/PlanItemsSection';

const ActiveWorkoutExercises = ({
  items,
  logs,
  openIndex,
  defaultRestSeconds,
  isExerciseDone,
  getExercise,
  onToggleExercise,
  onOpenDetail,
  onUpdateSet,
  onAddSet,
  onRemoveLastSet,
  onMoveExercise,
  onChangeExercise,
  onChangeSetCount,
  onChangeExerciseRest,
  onRemoveExercise,
  onOpenAddPicker,
}) => {
  const [menuIndex, setMenuIndex] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (menuIndex === null) return undefined;

    const handleClickOutside = (e) => {
      if (listRef.current && !e.target.closest('.awm-more-wrap')) {
        setMenuIndex(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuIndex]);

  const toggleMenu = (e, index) => {
    e.stopPropagation();
    setMenuIndex((prev) => (prev === index ? null : index));
  };

  const handleDragStart = (e, index) => {
    setMenuIndex(null);
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));

    const card = e.currentTarget.closest('.awm-exercise');
    if (card && e.dataTransfer.setDragImage) {
      e.dataTransfer.setDragImage(card, 24, 24);
    }
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) setDragOverIndex(index);
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    const sourceIndex = dragIndex ?? Number(e.dataTransfer.getData('text/plain'));
    if (!Number.isNaN(sourceIndex) && sourceIndex !== targetIndex) {
      onMoveExercise(sourceIndex, targetIndex);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  return (
    <div className="awm-list" ref={listRef}>
      {items.map((item, index) => {
        const sets = logs[index] ?? [];
        const complete = isExerciseDone(sets);
        const expanded = openIndex === index;
        const done = sets.filter((set) => set.done).length;
        const menuOpen = menuIndex === index;
        const hasCustomRest = item.restSeconds != null;
        const effectiveRest = hasCustomRest ? Number(item.restSeconds) : defaultRestSeconds;

        return (
          <section
            key={item.exerciseId ?? `${item.name}-${index}`}
            onDragOver={(e) => handleDragOver(e, index)}
            onDrop={(e) => handleDrop(e, index)}
            className={`awm-exercise ${complete ? 'is-complete' : ''} ${expanded ? 'is-open' : ''} ${
              dragIndex === index ? 'is-dragging' : ''
            } ${dragOverIndex === index && dragIndex !== index ? 'is-drag-over' : ''}`}
          >
            <div className="awm-exercise-head">
              <span
                className="awm-drag-handle"
                draggable
                title="Drag to reorder"
                aria-label={`Drag ${item.name} to reorder`}
                onDragStart={(e) => handleDragStart(e, index)}
                onDragEnd={handleDragEnd}
              >
                ⠿
              </span>

              <span className="awm-thumb-wrap">
                <ExerciseThumb exercise={getExercise(item)} onOpen={onOpenDetail} />
                {complete && (
                  <span className="awm-done-badge" aria-hidden="true">
                    ✓
                  </span>
                )}
              </span>

              <button
                type="button"
                className="awm-toggle"
                aria-expanded={expanded}
                onClick={() => onToggleExercise(index, expanded)}
              >
                <span className="awm-info">
                  <strong>{item.name}</strong>
                  <small>
                    {item.muscleGroup} · {effectiveRest}s rest
                  </small>
                </span>
                <span className="awm-pill">
                  {done}/{sets.length} · {item.reps} reps
                </span>
                <span className="awm-chevron" aria-hidden="true">
                  ›
                </span>
              </button>

              <div className="awm-more-wrap">
                <button
                  type="button"
                  className="awm-more-btn"
                  aria-expanded={menuOpen}
                  aria-label={`Options for ${item.name}`}
                  onClick={(e) => toggleMenu(e, index)}
                >
                  ⋮
                </button>

                {menuOpen && (
                  <div className="awm-more-menu" role="menu">
                    <button
                      type="button"
                      className="awm-more-item"
                      role="menuitem"
                      onClick={() => {
                        setMenuIndex(null);
                        onChangeExercise(index);
                      }}
                    >
                      Change exercise
                    </button>

                    <div className="awm-more-field">
                      <span>Sets</span>
                      <div className="awm-stepper">
                        <button
                          type="button"
                          disabled={sets.length <= 1}
                          onClick={() => onChangeSetCount(index, sets.length - 1)}
                        >
                          −
                        </button>
                        <strong>{sets.length}</strong>
                        <button
                          type="button"
                          disabled={sets.length >= 20}
                          onClick={() => onChangeSetCount(index, sets.length + 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <label className="awm-more-field">
                      <span>Exercise rest (s)</span>
                      <input
                        type="number"
                        min="0"
                        max="600"
                        step="5"
                        value={effectiveRest}
                        onChange={(e) => onChangeExerciseRest(index, Number(e.target.value))}
                      />
                    </label>

                    {hasCustomRest && (
                      <button
                        type="button"
                        className="awm-more-item is-subtle"
                        onClick={() => onChangeExerciseRest(index, null)}
                      >
                        Use workout rest ({defaultRestSeconds}s)
                      </button>
                    )}

                    {items.length > 1 && (
                      <button
                        type="button"
                        className="awm-more-item is-danger"
                        role="menuitem"
                        onClick={() => {
                          setMenuIndex(null);
                          onRemoveExercise(index);
                        }}
                      >
                        Remove exercise
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {expanded && (
              <div className="awm-sets">
                <div className="awm-set awm-set-head">
                  <span>Set</span>
                  <span>Reps</span>
                  <span>Weight (kg)</span>
                  <span>Done</span>
                </div>

                {sets.map((set, setIndex) => (
                  <div key={setIndex} className={`awm-set ${set.done ? 'is-done' : ''}`}>
                    <span className="awm-set-no">{setIndex + 1}</span>
                    <input
                      className="awm-input"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      placeholder={String(item.reps ?? '')}
                      value={set.reps}
                      aria-label={`${item.name}, set ${setIndex + 1}, reps`}
                      onChange={(e) => onUpdateSet(index, setIndex, { reps: e.target.value })}
                    />
                    <input
                      className="awm-input"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.5"
                      placeholder="0"
                      value={set.weight}
                      aria-label={`${item.name}, set ${setIndex + 1}, weight in kilograms`}
                      onChange={(e) => onUpdateSet(index, setIndex, { weight: e.target.value })}
                    />
                    <input
                      className="awm-check"
                      type="checkbox"
                      checked={set.done}
                      aria-label={`${item.name}, set ${setIndex + 1}, done`}
                      onChange={(e) => onUpdateSet(index, setIndex, { done: e.target.checked })}
                    />
                  </div>
                ))}

                <div className="awm-set-actions">
                  <button type="button" className="awm-set-btn is-add" onClick={() => onAddSet(index)}>
                    <span>+</span> Add set
                  </button>
                  {sets.length > 1 && (
                    <button
                      type="button"
                      className="awm-set-btn is-remove"
                      disabled={sets[sets.length - 1].done}
                      title={sets[sets.length - 1].done ? 'Uncheck the last set to remove it' : undefined}
                      onClick={() => onRemoveLastSet(index)}
                    >
                      <span>−</span> Remove last set
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        );
      })}

      <button type="button" className="awm-add-exercise" onClick={onOpenAddPicker}>
        + Add exercise
      </button>
    </div>
  );
};

export default ActiveWorkoutExercises;
