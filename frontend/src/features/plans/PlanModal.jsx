import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './PlanModal.css';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const DEFAULT_CATEGORIES = ['Strength', 'Hypertrophy', 'Cardio', 'Mobility'];
const ALL_MUSCLES = 'All muscles';
const DEFAULT_SETS = 3;
const DEFAULT_REPS = '10';

const EMPTY_FORM = {
  name: '',
  subtitle: '',
  category: '',
  difficulty: LEVELS[0],
  durationMin: '45',
};

const getMuscleGroup = (exercise) => exercise.muscleGroup || exercise.muscle_group || 'General';

const toForm = (plan) =>
  plan
    ? {
        name: plan.name ?? '',
        subtitle: plan.subtitle ?? '',
        category: plan.category ?? '',
        difficulty: plan.difficulty ?? LEVELS[0],
        durationMin: String(plan.durationMin ?? ''),
      }
    : EMPTY_FORM;

const toItems = (plan) =>
  (Array.isArray(plan?.items) ? plan.items : []).map((item, index) => ({
    key: item.exerciseId != null ? `ex-${item.exerciseId}` : `${item.name}-${index}`,
    exerciseId: item.exerciseId,
    name: item.name,
    muscleGroup: item.muscleGroup || 'General',
    sets: item.sets ?? DEFAULT_SETS,
    reps: String(item.reps ?? DEFAULT_REPS),
  }));

/* Blokada scrolla, Escape i obsługa fokusu (focus na dialog po otwarciu, powrót na opener po zamknięciu). */
const useModal = (active, onClose, dialogRef) => {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!active) return undefined;

    const opener = document.activeElement;
    const { overflow, paddingRight } = document.body.style;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    dialogRef.current?.focus();

    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      opener?.focus?.();
    };
  }, [active, dialogRef]);
};

const Field = ({ label, error, children }) => (
  <label className="pm-field">
    <span className="pm-label">{label}</span>
    {children}
    {error && (
      <small className="pm-error" role="alert">
        {error}
      </small>
    )}
  </label>
);

const PlanItemsView = ({ items }) => {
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
      {items.map((item, index) => (
        <div className="pm-row" key={item.key}>
          <span className="pm-num">{index + 1}</span>
          <span className="pm-row-info">
            <strong>{item.name}</strong>
            <small>{item.muscleGroup}</small>
          </span>
          <span className="pm-sets">
            {item.sets} × {item.reps}
          </span>
        </div>
      ))}
    </div>
  );
};

const PlanItemsEditor = ({ items, error, onChange, onRemove, onAdd }) => (
  <div className="pm-panel">
    {items.map((item, index) => (
      <div className="pm-row" key={item.key}>
        <span className="pm-num">{index + 1}</span>

        <span className="pm-row-info">
          <strong>{item.name}</strong>
          <small>{item.muscleGroup}</small>
        </span>

        <label className="pm-mini">
          <span>Sets</span>
          <input
            className="pm-input"
            type="number"
            min="1"
            max="20"
            inputMode="numeric"
            value={item.sets}
            onChange={(e) => onChange(item.key, 'sets', e.target.value)}
          />
        </label>

        <label className="pm-mini">
          <span>Reps</span>
          <input
            className="pm-input"
            type="text"
            maxLength={8}
            placeholder="8-10"
            value={item.reps}
            onChange={(e) => onChange(item.key, 'reps', e.target.value)}
          />
        </label>

        <button
          type="button"
          className="pm-remove"
          aria-label={`Remove ${item.name}`}
          onClick={() => onRemove(item.key)}
        >
          ×
        </button>
      </div>
    ))}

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

      <div className="pm-body">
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
      </div>
    </>
  );
};

/*
  mode: 'view' | 'create' | 'edit'
  plan: { id, name, subtitle, category, difficulty, durationMin, items: [{ exerciseId, name, muscleGroup, sets, reps }] }
*/
const PlanModal = ({
  isOpen,
  mode: initialMode = 'view',
  plan = null,
  onClose,
  onSubmit,
  onStart,
  exercises = [],
  exercisesLoading = false,
  exercisesError = '',
  categories = DEFAULT_CATEGORIES,
}) => {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState(() => toForm(plan));
  const [items, setItems] = useState(() => toItems(plan));
  const [submitted, setSubmitted] = useState(false);
  const [picking, setPicking] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState(ALL_MUSCLES);
  const dialogRef = useRef(null);

  /* Escape w widoku wyboru ćwiczeń wraca do planu, w pozostałych przypadkach zamyka modal. */
  useModal(Boolean(isOpen), () => (picking ? setPicking(false) : onClose?.()), dialogRef);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setForm(toForm(plan));
    setItems(toItems(plan));
    setSubmitted(false);
    setPicking(false);
    setSelected(new Set());
    setSearch('');
    setMuscle(ALL_MUSCLES);
  }, [isOpen, initialMode, plan]);

  const addedIds = useMemo(() => new Set(items.map((item) => item.exerciseId).filter((id) => id != null)), [items]);

  const errors = useMemo(
    () => ({
      name: form.name.trim() ? '' : 'Enter a plan name.',
      duration: Number(form.durationMin) > 0 ? '' : 'Enter minutes.',
      items: items.length ? '' : 'Add at least one exercise.',
    }),
    [form.name, form.durationMin, items.length],
  );

  const hasErrors = Boolean(errors.name || errors.duration || errors.items);

  if (!isOpen) return null;

  const isView = mode === 'view';
  const isCreate = mode === 'create';
  const title = isView ? form.name || 'Workout plan' : isCreate ? 'New plan' : 'Edit plan';
  const itemsLabel = `${items.length} ${items.length === 1 ? 'exercise' : 'exercises'}`;

  const setField = (field) => (event) => setForm((previous) => ({ ...previous, [field]: event.target.value }));

  const updateItem = (key, field, value) =>
    setItems((previous) => previous.map((item) => (item.key === key ? { ...item, [field]: value } : item)));

  const removeItem = (key) => setItems((previous) => previous.filter((item) => item.key !== key));

  const openPicker = () => {
    setSelected(new Set());
    setSearch('');
    setMuscle(ALL_MUSCLES);
    setPicking(true);
  };

  const togglePicked = (id) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const confirmPicked = () => {
    const toAdd = exercises
      .filter((exercise) => selected.has(exercise.id) && !addedIds.has(exercise.id))
      .map((exercise) => ({
        key: `ex-${exercise.id}`,
        exerciseId: exercise.id,
        name: exercise.name,
        muscleGroup: getMuscleGroup(exercise),
        sets: DEFAULT_SETS,
        reps: DEFAULT_REPS,
      }));

    setItems((previous) => [...previous, ...toAdd]);
    setPicking(false);
  };

  const cancelEdit = () => {
    setForm(toForm(plan));
    setItems(toItems(plan));
    setSubmitted(false);
    setMode('view');
  };

  /* Placeholder: bez API. Rodzic decyduje co zrobić z payloadem (id jest ustawione tylko przy edycji). */
  const handleSave = () => {
    setSubmitted(true);
    if (hasErrors) return;

    onSubmit?.(
      {
        id: plan?.id,
        name: form.name.trim(),
        subtitle: form.subtitle.trim(),
        category: form.category.trim(),
        difficulty: form.difficulty,
        durationMin: Number(form.durationMin),
        items: items.map((item) => ({
          exerciseId: item.exerciseId,
          name: item.name,
          muscleGroup: item.muscleGroup,
          sets: Number(item.sets) || DEFAULT_SETS,
          reps: String(item.reps).trim() || DEFAULT_REPS,
        })),
      },
      mode,
    );
  };

  const renderFooter = () => {
    if (picking) {
      return (
        <>
          <button type="button" className="btn btn-secondary" onClick={() => setPicking(false)}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={selected.size === 0} onClick={confirmPicked}>
            {selected.size === 1 ? 'Add 1 exercise' : `Add ${selected.size} exercises`}
          </button>
        </>
      );
    }

    if (isView) {
      return (
        <>
          <button type="button" className="btn btn-secondary" onClick={() => setMode('edit')}>
            Edit plan
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onStart?.(plan)}>
            ▷ Start workout
          </button>
        </>
      );
    }

    return (
      <>
        <button type="button" className="btn btn-secondary" onClick={isCreate ? onClose : cancelEdit}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          {isCreate ? 'Create plan' : 'Save changes'}
        </button>
      </>
    );
  };

  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="modal pm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <aside className="pm-side">
          <h2 id="pm-title" className="pm-title">
            {title}
          </h2>

          {isView ? (
            <>
              {form.subtitle && <p className="pm-text">{form.subtitle}</p>}

              <div className="pm-facts">
                <div className="pm-fact-item">
                  <span>Duration</span>
                  <strong>{form.durationMin ? `${form.durationMin} min` : 'N/A'}</strong>
                </div>
                <div className="pm-fact-item">
                  <span>Level</span>
                  <strong>{form.difficulty || 'N/A'}</strong>
                </div>
                <div className="pm-fact-item">
                  <span>Focus</span>
                  <strong>{form.category || 'N/A'}</strong>
                </div>
              </div>
            </>
          ) : (
            <div className="pm-fields">
              <Field label="Plan name" error={submitted ? errors.name : ''}>
                <input
                  className="pm-input"
                  type="text"
                  value={form.name}
                  maxLength={60}
                  placeholder="Name your plan"
                  onChange={setField('name')}
                />
              </Field>

              <Field label="Description">
                <textarea
                  className="pm-input pm-textarea"
                  rows={2}
                  value={form.subtitle}
                  maxLength={120}
                  placeholder="What is this plan about?"
                  onChange={setField('subtitle')}
                />
              </Field>

              <div className="pm-row-fields">
                <Field label="Level">
                  <select className="pm-input" value={form.difficulty} onChange={setField('difficulty')}>
                    {LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Minutes" error={submitted ? errors.duration : ''}>
                  <input
                    className="pm-input"
                    type="number"
                    min="1"
                    max="300"
                    inputMode="numeric"
                    value={form.durationMin}
                    onChange={setField('durationMin')}
                  />
                </Field>
              </div>

              <Field label="Focus">
                <input
                  className="pm-input"
                  type="text"
                  list="pm-categories"
                  value={form.category}
                  placeholder="Choose or type a focus"
                  onChange={setField('category')}
                />
                <datalist id="pm-categories">
                  {categories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
              </Field>
            </div>
          )}
        </aside>

        <div className="pm-main">
          <div className="pm-head">
            {picking && (
              <button type="button" className="pm-back" onClick={() => setPicking(false)}>
                ‹ Back
              </button>
            )}
            <h3 className="pm-head-title">{picking ? 'Add exercises' : 'Exercises'}</h3>
            <span className="pm-head-count">{picking ? `${selected.size} selected` : itemsLabel}</span>

            <button type="button" className="pm-close" onClick={onClose} aria-label="Close plan">
              ×
            </button>
          </div>

          {picking ? (
            <ExercisePicker
              exercises={exercises}
              loading={exercisesLoading}
              error={exercisesError}
              addedIds={addedIds}
              selected={selected}
              onToggle={togglePicked}
              search={search}
              onSearch={setSearch}
              muscle={muscle}
              onMuscle={setMuscle}
            />
          ) : (
            <div className="pm-body">
              {isView ? (
                <PlanItemsView items={items} />
              ) : (
                <PlanItemsEditor
                  items={items}
                  error={submitted ? errors.items : ''}
                  onChange={updateItem}
                  onRemove={removeItem}
                  onAdd={openPicker}
                />
              )}
            </div>
          )}

          <div className="pm-footer">{renderFooter()}</div>
        </div>
      </section>
    </div>,
    document.body,
  );
};

export default PlanModal;
