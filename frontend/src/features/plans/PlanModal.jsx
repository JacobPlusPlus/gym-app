import { useEffect, useMemo, useState } from 'react';
import Modal from '../../components/modal/Modal';
import ExerciseDetails from '../exercises/ExerciseDetails';
import ExercisePicker, { ALL_MUSCLES, getMuscleGroup } from './ExercisePicker';
import PlanFormFields from './PlanFormFields';
import { LEVELS } from './planConstants';
import { MAX_SETS, PlanItemsEditor, PlanItemsView } from './PlanItemsSection';
import './PlanModal.css';

const DEFAULT_CATEGORIES = ['Strength', 'Hypertrophy', 'Cardio', 'Mobility'];
const DEFAULT_SETS = '3';
const DEFAULT_REPS = '10';

const EMPTY_FORM = {
  name: '',
  subtitle: '',
  category: '',
  difficulty: LEVELS[0],
  durationMin: '45',
};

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
    sets: String(item.sets ?? DEFAULT_SETS),
    reps: String(item.reps ?? DEFAULT_REPS),
  }));

/*
  mode: 'view' | 'create' | 'edit'
  plan: { id, name, subtitle, category, difficulty, durationMin,
          items: [{ exerciseId, name, muscleGroup, sets, reps }] }
*/
const PlanModalContent = ({
  initialMode = 'view',
  plan = null,
  onClose,
  onSubmit,
  onEdit,
  onDelete,
  onStart,
  warning = '',
  isSaving = false,
  deletingPlanId = null,
  actionError = '',
  exercises = [],
  exercisesLoading = false,
  exercisesError = '',
  categories = DEFAULT_CATEGORIES,
  zIndex,
}) => {
  const mode = initialMode;
  const [form, setForm] = useState(() => toForm(plan));
  const [items, setItems] = useState(() => toItems(plan));
  const [submitted, setSubmitted] = useState(false);
  const [picking, setPicking] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState(ALL_MUSCLES);
  const [detail, setDetail] = useState(null);

  // Picker is not a modal, so it handles Escape itself.
  // While exercise details are open, Modal's own stack closes only the top modal.
  useEffect(() => {
    if (!picking || detail) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setPicking(false);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [picking, detail]);

  const exerciseById = useMemo(() => new Map(exercises.map((exercise) => [exercise.id, exercise])), [exercises]);

  const getExercise = (item) =>
    exerciseById.get(item.exerciseId) ?? {
      id: item.exerciseId,
      name: item.name,
      muscleGroup: item.muscleGroup,
    };

  const addedIds = useMemo(() => new Set(items.map((item) => item.exerciseId).filter((id) => id != null)), [items]);

  const errors = useMemo(
    () => {
      const durationMin = Number(form.durationMin);
      return {
        name: form.name.trim() ? '' : 'Enter a plan name.',
        duration:
          Number.isInteger(durationMin) && durationMin > 0 && durationMin <= 2147483647
            ? ''
            : 'Enter a positive whole number of minutes.',
        category:
          form.category.trim().length > 0 && form.category.trim().length <= 40
            ? ''
            : 'Enter a focus between 1 and 40 characters.',
        items: items.length ? '' : 'Add at least one exercise.',
        targets: items.some((item) => {
          const sets = Number(item.sets);
          const reps = Number(item.reps);
          return (
            !Number.isInteger(sets) ||
            sets < 1 ||
            sets > MAX_SETS ||
            !Number.isInteger(reps) ||
            reps < 1 ||
            reps > 2147483647
          );
        })
          ? `Each exercise needs 1-${MAX_SETS} sets and a positive whole-number reps target.`
          : '',
      };
    },
    [form.name, form.durationMin, form.category, items],
  );

  const hasErrors = Boolean(errors.name || errors.duration || errors.category || errors.items || errors.targets);

  const isView = mode === 'view';
  const isEditing = mode === 'edit';
  const title = isView ? form.name || 'Workout plan' : isEditing ? 'Edit plan' : 'New plan';
  const itemsLabel = `${items.length} ${items.length === 1 ? 'exercise' : 'exercises'}`;

  const setField = (field) => (event) => setForm((previous) => ({ ...previous, [field]: event.target.value }));

  const updateItem = (key, field, value) =>
    setItems((previous) =>
      previous.map((item) => (item.key === key ? { ...item, [field]: value } : item)),
    );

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

  const handleSave = () => {
    setSubmitted(true);
    if (hasErrors) return;

    onSubmit?.({
      name: form.name.trim(),
      subtitle: form.subtitle.trim(),
      category: form.category.trim(),
      difficulty: form.difficulty,
      durationMin: Number(form.durationMin),
      items: items.map((item) => ({
        exerciseId: item.exerciseId,
        sets: Number(item.sets),
        reps: Number(item.reps),
      })),
    });
  };

  const sidebar = (
    <>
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
        <PlanFormFields form={form} errors={errors} submitted={submitted} categories={categories} onChange={setField} />
      )}
    </>
  );

  const header = (
    <div className="pm-head">
      {picking && (
        <button type="button" className="pm-back" onClick={() => setPicking(false)}>
          ‹ Back
        </button>
      )}
      <h3 className="pm-head-title">{picking ? 'Add exercises' : 'Exercises'}</h3>
      <span className="pm-head-count">{picking ? `${selected.size} selected` : itemsLabel}</span>
    </div>
  );

  const footer = picking ? (
    <>
      <button type="button" className="btn btn-secondary" onClick={() => setPicking(false)}>
        Cancel
      </button>
      <button type="button" className="btn btn-primary" disabled={selected.size === 0} onClick={confirmPicked}>
        {selected.size === 1 ? 'Add 1 exercise' : `Add ${selected.size} exercises`}
      </button>
    </>
  ) : isView ? (
    <>
      {plan && !plan.isPreset && (
        <>
          <button type="button" className="btn btn-secondary" onClick={() => onEdit?.(plan)}>
            Edit plan
          </button>
          <button
            type="button"
            className="btn btn-secondary pm-delete"
            disabled={deletingPlanId === plan.id}
            onClick={() => onDelete?.(plan)}
          >
            {deletingPlanId === plan.id ? 'Deleting…' : 'Delete plan'}
          </button>
        </>
      )}
      <button type="button" className="btn btn-primary" onClick={() => onStart?.(plan)}>
        ▷ Start workout
      </button>
    </>
  ) : (
    <>
      <button type="button" className="btn btn-secondary" onClick={onClose}>
        Cancel
      </button>
      <button type="button" className="btn btn-primary" disabled={isSaving} onClick={handleSave}>
        {isSaving ? 'Saving…' : isEditing ? 'Save changes' : 'Create plan'}
      </button>
    </>
  );

  return (
    <>
      <Modal
        onClose={onClose}
        labelledBy="pm-title"
        closeLabel="Close plan"
        sidebar={sidebar}
        header={header}
        footer={footer}
        zIndex={zIndex}
      >
        {actionError && (
          <p className="pm-error" role="alert">
            {actionError}
          </p>
        )}

        {warning && (
          <p className="pm-error" role="alert">
            {warning}
          </p>
        )}
        {picking ? (
          <ExercisePicker
            exercises={exercises}
            loading={exercisesLoading}
            error={exercisesError}
            addedIds={addedIds}
            selected={selected}
            onToggle={togglePicked}
            onOpenDetails={setDetail}
            search={search}
            onSearch={setSearch}
            muscle={muscle}
            onMuscle={setMuscle}
          />
        ) : isView ? (
          <PlanItemsView items={items} getExercise={getExercise} onOpenDetails={setDetail} />
        ) : (
          <PlanItemsEditor
            items={items}
            error={submitted ? errors.items : ''}
            targetsError={submitted ? errors.targets : ''}
            getExercise={getExercise}
            onOpenDetails={setDetail}
            onItemChange={updateItem}
            onRemove={removeItem}
            onAdd={openPicker}
          />
        )}
      </Modal>

      {detail && <ExerciseDetails exercise={detail} onClose={() => setDetail(null)} />}
    </>
  );
};

const PlanModal = ({ isOpen, mode = 'view', plan = null, ...rest }) => {
  if (!isOpen) return null;

  return <PlanModalContent key={`${mode}-${plan?.id ?? 'new'}`} initialMode={mode} plan={plan} {...rest} />;
};

export default PlanModal;
