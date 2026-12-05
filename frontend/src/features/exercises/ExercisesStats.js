export const formatShortDate = (value) => {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 10);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

export const formatNumber = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? num.toLocaleString('en-US') : num.toFixed(1);
};

export const estimateOneRepMax = (weight, reps) => {
  if (weight <= 0 || reps <= 0) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
};

const groupSessionSets = (sortedSets) => {
  const grouped = [];
  const indexMap = new Map();

  sortedSets.forEach((st) => {
    const key = `${st.reps}x${st.weight}`;
    if (indexMap.has(key)) {
      grouped[indexMap.get(key)].count += 1;
    } else {
      indexMap.set(key, grouped.length);
      grouped.push({
        reps: st.reps,
        weight: st.weight,
        count: 1,
      });
    }
  });

  return grouped;
};

export const buildExerciseReportStats = (rawSets) => {
  const empty = {
    maxWeight: 0,
    maxWeightWorkoutId: null,
    bestOneRepMax: 0,
    bestOneRepMaxWorkoutId: null,
    maxVolume: 0,
    sessions: [],
    chartPoints: [],
  };
  if (!Array.isArray(rawSets) || !rawSets.length) return empty;

  let maxWeight = 0;
  let bestOneRepMax = 0;
  const sessionsMap = new Map();

  rawSets.forEach((row) => {
    const weight = Number(row.weightKg ?? 0);
    const reps = Number(row.reps ?? 0);

    maxWeight = Math.max(maxWeight, weight);
    bestOneRepMax = Math.max(bestOneRepMax, estimateOneRepMax(weight, reps));

    const workoutId = row.workoutId;
    if (!sessionsMap.has(workoutId)) {
      sessionsMap.set(workoutId, {
        workoutId,
        date: row.workoutDate,
        planName: row.planName || 'Workout',
        durationMin: row.durationMin,
        sets: [],
        totalVolume: 0,
      });
    }

    const session = sessionsMap.get(workoutId);
    session.sets.push({
      id: row.id,
      setNumber: row.setNumber ?? session.sets.length + 1,
      reps,
      weight,
    });
    session.totalVolume += weight * reps;
  });

  const chronological = [...sessionsMap.values()]
    .map((s) => {
      const sortedSets = [...s.sets].sort((a, b) => a.setNumber - b.setNumber);

      return {
        ...s,
        sets: sortedSets,
        groupedSets: groupSessionSets(sortedSets),
        oneRepMax: Math.max(0, ...sortedSets.map((st) => estimateOneRepMax(st.weight, st.reps))),
        maxWeight: Math.max(0, ...sortedSets.map((st) => st.weight)),
      };
    })
    .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));

  const maxWeightWorkoutId =
    maxWeight > 0 ? (chronological.findLast((s) => s.maxWeight === maxWeight)?.workoutId ?? null) : null;

  const bestOneRepMaxWorkoutId =
    bestOneRepMax > 0
      ? (chronological.findLast((s) => Math.abs(s.oneRepMax - bestOneRepMax) < 1e-6)?.workoutId ?? null)
      : null;

  return {
    maxWeight,
    maxWeightWorkoutId,
    bestOneRepMax,
    bestOneRepMaxWorkoutId,
    maxVolume: Math.max(0, ...chronological.map((s) => s.totalVolume)),
    chartPoints: chronological.slice(-8),
    sessions: [...chronological].reverse(),
  };
};
