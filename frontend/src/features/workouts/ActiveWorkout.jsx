import { useEffect, useMemo, useState } from 'react';
import Modal from '../../components/modal/Modal';
import ExerciseDetails from '../exercises/ExerciseDetails';
import ExercisePicker from '../plans/ExercisePicker';
import { ALL_MUSCLES, getMuscleGroup } from '../plans/planConstants';
import ActiveWorkoutExercises from './ActiveWorkoutExercises';
import ActiveWorkoutLeaveView from './ActiveWorkoutLeaveView';
import ActiveWorkoutSidebar from './ActiveWorkoutSidebar';
import {
  DEFAULT_REPS,
  DEFAULT_SETS,
  clearStored,
  emptyLogs,
  emptySet,
  formatTime,
  freshState,
  initState,
  markDiscarded,
  writeStored,
} from './activeWorkoutStorage';
import './ActiveWorkout.css';

const ActiveWorkout = ({
  open,
  workout,
  exercises = [],
  exercisesLoading = false,
  exercisesError = '',
  onClose,
  onFinish,
  onComplete,
  onDiscard,
  onPauseChange,
  error = '',
}) => {
  const workoutId = workout?.workoutId;
  const [state, setState] = useState(() => initState(workout));
  const { items, logs, origin, pausedAt, pausedTotal, defaultRestSeconds, restEndsAt, restTotal, restRemainingMs } =
    state;

  const [openIndex, setOpenIndex] = useState(0);
  const [view, setView] = useState('list'); // 'list' | 'leave' | 'summary' | 'pick-add' | 'pick-replace'
  const [confirmingFinish, setConfirmingFinish] = useState(false);
  const [finishedSnapshot, setFinishedSnapshot] = useState(null);
  const [replaceIndex, setReplaceIndex] = useState(null);
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState(null);

  const [selected, setSelected] = useState(() => new Set());
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState(ALL_MUSCLES);

  const isPicking = view === 'pick-add' || view === 'pick-replace';

  const exerciseById = useMemo(() => new Map(exercises.map((exercise) => [exercise.id, exercise])), [exercises]);
  const getExercise = (item) =>
    exerciseById.get(item.exerciseId) ?? {
      id: item.exerciseId,
      name: item.name,
      muscleGroup: item.muscleGroup,
      image: item.image,
    };
  const addedIds = useMemo(() => new Set(items.map((item) => item.exerciseId).filter((id) => id != null)), [items]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const paused = pausedAt != null;
  const liveElapsed = Math.max(0, ((paused ? pausedAt : now) - origin - pausedTotal) / 1000);
  const elapsed = finishedSnapshot ? finishedSnapshot.elapsed : liveElapsed;
  const restLeft = paused
    ? Math.ceil(restRemainingMs / 1000)
    : restEndsAt
      ? Math.max(0, Math.ceil((restEndsAt - now) / 1000))
      : 0;

  useEffect(() => {
    onPauseChange?.(paused);
  }, [paused, onPauseChange]);

  useEffect(() => {
    if (!workout) return;
    setState(initState(workout));
    setOpenIndex(0);
    setView('list');
    setConfirmingFinish(false);
    setFinishedSnapshot(null);
  }, [workoutId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (workoutId != null && !finishedSnapshot) {
      writeStored(workoutId, state);
    }
  }, [workoutId, state, finishedSnapshot]);

  useEffect(() => {
    if (!paused && restEndsAt && now >= restEndsAt) {
      setState((previous) => ({ ...previous, restEndsAt: null }));
    }
  }, [now, restEndsAt, paused]);

  useEffect(() => {
    if (!isPicking || detail) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setReplaceIndex(null);
        setView('list');
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isPicking, detail]);

  const togglePause = () =>
    setState((previous) => {
      const t = Date.now();
      if (previous.pausedAt != null) {
        return {
          ...previous,
          pausedTotal: previous.pausedTotal + (t - previous.pausedAt),
          pausedAt: null,
          restEndsAt: previous.restRemainingMs > 0 ? t + previous.restRemainingMs : null,
          restRemainingMs: 0,
        };
      }
      return {
        ...previous,
        pausedAt: t,
        restRemainingMs: previous.restEndsAt ? Math.max(0, previous.restEndsAt - t) : 0,
        restEndsAt: null,
      };
    });

  const skipRest = () => setState((previous) => ({ ...previous, restEndsAt: null, restRemainingMs: 0 }));

  const addRest = (seconds) =>
    setState((previous) =>
      previous.pausedAt != null
        ? {
            ...previous,
            restRemainingMs: previous.restRemainingMs + seconds * 1000,
            restTotal: previous.restTotal + seconds,
          }
        : {
            ...previous,
            restEndsAt: (previous.restEndsAt ?? Date.now()) + seconds * 1000,
            restTotal: previous.restEndsAt ? previous.restTotal + seconds : seconds,
          },
    );

  const changeDefaultRest = (seconds) => {
    const safeSec = Math.max(0, Math.min(600, Number(seconds) || 0));
    setState((previous) => ({ ...previous, defaultRestSeconds: safeSec }));
  };

  const totalSets = logs.reduce((sum, sets) => sum + sets.length, 0);
  const doneSets = logs.reduce((sum, sets) => sum + sets.filter((set) => set.done).length, 0);
  const isExerciseDone = (sets) => sets.length > 0 && sets.every((set) => set.done);
  const doneExercises = logs.filter(isExerciseDone).length;

  const totalVolumeKg = useMemo(() => {
    let sum = 0;
    logs.forEach((sets) => {
      sets.forEach((set) => {
        if (!set.done) return;
        sum += (Number(set.reps) || 0) * (Number(set.weight) || 0);
      });
    });
    return Math.round(sum * 10) / 10;
  }, [logs]);

  const updateSet = (exerciseIndex, setIndex, patch) => {
    const next = { ...logs[exerciseIndex][setIndex], ...patch };

    if (patch.done) {
      if (next.reps === '') next.reps = String(items[exerciseIndex].reps ?? '');
      if (next.weight === '') {
        const previousWithWeight = logs[exerciseIndex]
          .slice(0, setIndex)
          .reverse()
          .find((set) => set.weight !== '');
        if (previousWithWeight) next.weight = previousWithWeight.weight;
      }
    }

    const nextLogs = logs.map((sets, i) =>
      i === exerciseIndex ? sets.map((set, j) => (j === setIndex ? next : set)) : sets,
    );
    const workoutDone = nextLogs.every(isExerciseDone);
    const customRest = items[exerciseIndex]?.restSeconds;
    const exRest = customRest != null ? Number(customRest) : defaultRestSeconds;

    setState((previous) => {
      const update = { ...previous, logs: nextLogs };
      if (patch.done !== undefined) {
        const startRest = patch.done && !workoutDone && previous.pausedAt == null && exRest > 0;
        update.restEndsAt = startRest ? Date.now() + exRest * 1000 : null;
        update.restTotal = exRest;
        update.restRemainingMs = 0;
      }
      return update;
    });

    if (patch.done && isExerciseDone(nextLogs[exerciseIndex])) {
      setOpenIndex(nextLogs.findIndex((sets, k) => k > exerciseIndex && !isExerciseDone(sets)));
    }
  };

  const addSet = (exerciseIndex) => {
    setState((previous) => ({
      ...previous,
      logs: previous.logs.map((sets, i) => (i === exerciseIndex ? [...sets, emptySet()] : sets)),
    }));
  };

  const removeLastSet = (exerciseIndex) =>
    setState((previous) => ({
      ...previous,
      logs: previous.logs.map((sets, i) =>
        i === exerciseIndex && sets.length > 1 && !sets[sets.length - 1].done ? sets.slice(0, -1) : sets,
      ),
    }));

  const moveExercise = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;
    setState((previous) => {
      const nextItems = [...previous.items];
      const nextLogs = [...previous.logs];
      const [movedItem] = nextItems.splice(fromIndex, 1);
      const [movedLogs] = nextLogs.splice(fromIndex, 1);
      nextItems.splice(toIndex, 0, movedItem);
      nextLogs.splice(toIndex, 0, movedLogs);
      return { ...previous, items: nextItems, logs: nextLogs };
    });
    setOpenIndex((prev) => {
      if (prev === fromIndex) return toIndex;
      if (fromIndex < prev && toIndex >= prev) return prev - 1;
      if (fromIndex > prev && toIndex <= prev) return prev + 1;
      return prev;
    });
  };

  const changeSetCount = (exerciseIndex, count) => {
    const safeCount = Math.max(1, Math.min(20, Number(count) || 1));
    setState((previous) => ({
      ...previous,
      items: previous.items.map((it, i) => (i === exerciseIndex ? { ...it, sets: String(safeCount) } : it)),
      logs: previous.logs.map((sets, i) => {
        if (i !== exerciseIndex) return sets;
        if (safeCount === sets.length) return sets;
        if (safeCount > sets.length) {
          return [...sets, ...Array.from({ length: safeCount - sets.length }, emptySet)];
        }
        const undone = sets.filter((s) => !s.done);
        const done = sets.filter((s) => s.done);
        const keptUndone = undone.slice(0, Math.max(0, safeCount - done.length));
        return [...done, ...keptUndone].slice(0, safeCount);
      }),
    }));
  };

  const changeExerciseRest = (exerciseIndex, seconds) => {
    const nextRest = seconds == null ? null : Math.max(0, Math.min(600, Number(seconds) || 0));
    setState((previous) => ({
      ...previous,
      items: previous.items.map((it, i) => (i === exerciseIndex ? { ...it, restSeconds: nextRest } : it)),
    }));
  };

  const removeExercise = (exerciseIndex) => {
    if (items.length <= 1) return;
    setState((previous) => ({
      ...previous,
      items: previous.items.filter((_, i) => i !== exerciseIndex),
      logs: previous.logs.filter((_, i) => i !== exerciseIndex),
    }));
    setOpenIndex((prev) => {
      if (prev === exerciseIndex) return 0;
      if (prev > exerciseIndex) return prev - 1;
      return prev;
    });
  };

  const openAddPicker = () => {
    setConfirmingFinish(false);
    setReplaceIndex(null);
    setSelected(new Set());
    setSearch('');
    setMuscle(ALL_MUSCLES);
    setView('pick-add');
  };

  const openReplacePicker = (exerciseIndex) => {
    setConfirmingFinish(false);
    setReplaceIndex(exerciseIndex);
    const currentId = items[exerciseIndex]?.exerciseId;
    setSelected(new Set(currentId != null ? [currentId] : []));
    setSearch('');
    setMuscle(ALL_MUSCLES);
    setView('pick-replace');
  };

  const togglePicked = (id) => {
    if (view === 'pick-replace') {
      setSelected(new Set([id]));
      return;
    }
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const confirmPicker = () => {
    if (view === 'pick-replace' && replaceIndex != null) {
      const chosenId = [...selected][0];
      const chosenExercise = exercises.find((ex) => ex.id === chosenId);
      if (chosenExercise) {
        setState((previous) => ({
          ...previous,
          items: previous.items.map((it, i) =>
            i === replaceIndex
              ? {
                  ...it,
                  exerciseId: chosenExercise.id,
                  name: chosenExercise.name,
                  muscleGroup: getMuscleGroup(chosenExercise),
                  image: chosenExercise.image,
                }
              : it,
          ),
        }));
      }
      setReplaceIndex(null);
      setView('list');
      return;
    }

    const toAdd = exercises
      .filter((exercise) => selected.has(exercise.id) && !addedIds.has(exercise.id))
      .map((exercise) => ({
        exerciseId: exercise.id,
        name: exercise.name,
        muscleGroup: getMuscleGroup(exercise),
        image: exercise.image,
        sets: DEFAULT_SETS,
        reps: DEFAULT_REPS,
      }));

    if (toAdd.length > 0) {
      const firstNewIndex = items.length;
      setState((previous) => ({
        ...previous,
        items: [...previous.items, ...toAdd],
        logs: [...previous.logs, ...emptyLogs(toAdd)],
      }));
      setOpenIndex(firstNewIndex);
    }
    setView('list');
  };

  const completeAndDismiss = () => {
    setFinishedSnapshot(null);
    setConfirmingFinish(false);
    setView('list');
    (onComplete ?? onClose)?.();
  };

  const requestClose = () => {
    if (view === 'summary') {
      completeAndDismiss();
    } else if (isPicking) {
      setReplaceIndex(null);
      setView('list');
    } else if (view === 'leave') {
      setView('list');
    } else {
      setConfirmingFinish(false);
      setView('leave');
    }
  };

  const leaveForMoment = () => {
    setConfirmingFinish(false);
    setView('list');
    onClose?.();
  };

  const restart = () => {
    setConfirmingFinish(false);
    setState(freshState(workout));
    setOpenIndex(0);
    setView('list');
  };

  const discardWorkout = async () => {
    setBusy(true);
    const ok = await onDiscard?.();
    setBusy(false);
    if (ok) {
      markDiscarded(workoutId);
      clearStored(workoutId);
      setConfirmingFinish(false);
      setView('list');
    }
  };

  /* Krok 2 potwierdzenia: faktyczne zakończenie i zapis na backendzie, a potem pokazanie podsumowania. */
  const executeFinishSession = async () => {
    setBusy(true);
    const snapshot = {
      elapsed: Math.floor(liveElapsed),
      doneSets,
      totalSets,
      doneExercises,
      totalExercises: items.length,
      totalVolumeKg,
    };

    const ok = await onFinish?.({ elapsedSeconds: snapshot.elapsed, logs, items });
    setBusy(false);

    if (ok) {
      clearStored(workoutId);
      setConfirmingFinish(false);
      setFinishedSnapshot(snapshot);
      setView('summary');
    }
  };

  const header =
    view === 'pick-add' ? (
      <div className="awm-head">
        <button
          type="button"
          className="awm-back"
          onClick={() => {
            setReplaceIndex(null);
            setView('list');
          }}
        >
          ‹ Back
        </button>
        <h3 className="awm-head-title">Add exercises</h3>
        <span className="awm-head-count">{selected.size} selected</span>
      </div>
    ) : view === 'pick-replace' ? (
      <div className="awm-head">
        <button
          type="button"
          className="awm-back"
          onClick={() => {
            setReplaceIndex(null);
            setView('list');
          }}
        >
          ‹ Back
        </button>
        <h3 className="awm-head-title">Change exercise</h3>
      </div>
    ) : view === 'leave' ? (
      <div className="awm-head">
        <h3 className="awm-head-title">Leave workout</h3>
      </div>
    ) : view === 'summary' ? (
      <div className="awm-head">
        <h3 className="awm-head-title">Workout completed</h3>
      </div>
    ) : (
      <div className="awm-head">
        <h3 className="awm-head-title">Exercises</h3>
        <span className="awm-head-count">
          {doneExercises} of {items.length} done
        </span>
      </div>
    );

  const footer =
    view === 'pick-add' ? (
      <>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setReplaceIndex(null);
            setView('list');
          }}
        >
          Cancel
        </button>
        <button type="button" className="btn btn-primary" disabled={selected.size === 0} onClick={confirmPicker}>
          {selected.size === 1 ? 'Add 1 exercise' : `Add ${selected.size} exercises`}
        </button>
      </>
    ) : view === 'pick-replace' ? (
      <>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setReplaceIndex(null);
            setView('list');
          }}
        >
          Cancel
        </button>
        <button type="button" className="btn btn-primary" disabled={selected.size === 0} onClick={confirmPicker}>
          Use exercise
        </button>
      </>
    ) : view === 'leave' ? null : view === 'summary' ? (
      <button type="button" className="btn btn-primary" onClick={completeAndDismiss}>
        Done
      </button>
    ) : confirmingFinish ? (
      <>
        <span className="awm-confirm-text">Finish and save this workout?</span>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setConfirmingFinish(false)}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={executeFinishSession}>
          {busy ? 'Saving…' : 'Yes, finish'}
        </button>
      </>
    ) : (
      <>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => {
            setConfirmingFinish(false);
            setView('leave');
          }}
        >
          Close
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => setConfirmingFinish(true)}>
          Finish session
        </button>
      </>
    );

  const sidebar = (
    <ActiveWorkoutSidebar
      workoutName={workout?.name}
      elapsed={elapsed}
      paused={finishedSnapshot ? false : paused}
      restLeft={finishedSnapshot ? 0 : restLeft}
      restTotal={restTotal}
      defaultRestSeconds={defaultRestSeconds}
      doneSets={doneSets}
      totalSets={totalSets}
      onTogglePause={finishedSnapshot ? () => {} : togglePause}
      onAddRest={addRest}
      onSkipRest={skipRest}
      onChangeDefaultRest={changeDefaultRest}
    />
  );

  const summaryData = finishedSnapshot ?? {
    elapsed: Math.floor(liveElapsed),
    doneSets,
    totalSets,
    doneExercises,
    totalExercises: items.length,
    totalVolumeKg,
  };

  const summaryView = (
    <div className="awm-summary">
      <p className="awm-summary-lead">Great job! Your workout session has been saved.</p>

      <div className="awm-summary-grid">
        <div className="awm-summary-card">
          <span>Workout time</span>
          <strong>{formatTime(summaryData.elapsed)}</strong>
        </div>

        <div className="awm-summary-card">
          <span>Completed sets</span>
          <strong>
            {summaryData.doneSets} / {summaryData.totalSets}
          </strong>
        </div>

        <div className="awm-summary-card">
          <span>Completed exercises</span>
          <strong>
            {summaryData.doneExercises} / {summaryData.totalExercises}
          </strong>
        </div>

        <div className="awm-summary-card">
          <span>Total volume</span>
          <strong>{summaryData.totalVolumeKg} kg</strong>
        </div>
      </div>
    </div>
  );

  const pickerAddedIds =
    view === 'pick-replace' && replaceIndex != null
      ? new Set(
          items
            .filter((_, i) => i !== replaceIndex)
            .map((it) => it.exerciseId)
            .filter((id) => id != null),
        )
      : addedIds;

  return (
    <>
      <Modal
        open={open}
        onClose={requestClose}
        labelledBy="workout-session-title"
        closeLabel="Close workout"
        sidebar={sidebar}
        header={header}
        footer={footer}
      >
        {error && (
          <p className="awm-error" role="alert">
            {error}
          </p>
        )}

        {isPicking ? (
          <ExercisePicker
            exercises={exercises}
            loading={exercisesLoading}
            error={exercisesError}
            addedIds={pickerAddedIds}
            selected={selected}
            onToggle={togglePicked}
            onOpenDetails={setDetail}
            search={search}
            onSearch={setSearch}
            muscle={muscle}
            onMuscle={setMuscle}
          />
        ) : view === 'leave' ? (
          <ActiveWorkoutLeaveView
            busy={busy}
            onResume={() => setView('list')}
            onLeaveForMoment={leaveForMoment}
            onRestart={restart}
            onDiscardWorkout={discardWorkout}
          />
        ) : view === 'summary' ? (
          summaryView
        ) : (
          <ActiveWorkoutExercises
            items={items}
            logs={logs}
            openIndex={openIndex}
            defaultRestSeconds={defaultRestSeconds}
            isExerciseDone={isExerciseDone}
            getExercise={getExercise}
            onToggleExercise={(index, expanded) => setOpenIndex(expanded ? -1 : index)}
            onOpenDetail={setDetail}
            onUpdateSet={updateSet}
            onAddSet={addSet}
            onRemoveLastSet={removeLastSet}
            onMoveExercise={moveExercise}
            onChangeExercise={openReplacePicker}
            onChangeSetCount={changeSetCount}
            onChangeExerciseRest={changeExerciseRest}
            onRemoveExercise={removeExercise}
            onOpenAddPicker={openAddPicker}
          />
        )}
      </Modal>

      {detail && <ExerciseDetails exercise={detail} onClose={() => setDetail(null)} />}
    </>
  );
};

export default ActiveWorkout;
