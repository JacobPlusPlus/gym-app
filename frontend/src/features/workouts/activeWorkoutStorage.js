export const REST_SECONDS = 90;
export const DEFAULT_SETS = '3';
export const DEFAULT_REPS = '10';

const storageKey = (workoutId) => `activeWorkout:v2:${workoutId}`;
const DISCARDED_KEY = 'activeWorkout:discardedIds';

export const readStored = (workoutId) => {
  try {
    const raw = localStorage.getItem(storageKey(workoutId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const writeStored = (workoutId, value) => {
  try {
    localStorage.setItem(storageKey(workoutId), JSON.stringify(value));
  } catch {
    /* brak miejsca / tryb prywatny */
  }
};

export const clearStored = (workoutId) => {
  try {
    localStorage.removeItem(storageKey(workoutId));
  } catch {
    /* ignore */
  }
};

export const markDiscarded = (workoutId) => {
  if (workoutId == null) return;
  try {
    const raw = localStorage.getItem(DISCARDED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = Array.from(new Set([...list, String(workoutId)])).slice(-50);
    localStorage.setItem(DISCARDED_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
};

export const isDiscarded = (workoutId) => {
  if (workoutId == null) return false;
  try {
    const raw = localStorage.getItem(DISCARDED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return list.includes(String(workoutId));
  } catch {
    return false;
  }
};

export const resolveStart = (value) => {
  const now = Date.now();
  if (!value) return now;

  const text = String(value)
    .trim()
    .replace(' ', 'T')
    .replace(/(\.\d{3})\d+/, '$1');
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
    const parsed = new Date(text).getTime();
    return Number.isNaN(parsed) || parsed > now ? now : parsed;
  }

  const candidates = [new Date(`${text}Z`).getTime(), new Date(text).getTime()].filter(
    (time) => !Number.isNaN(time) && time <= now,
  );
  return candidates.length ? Math.max(...candidates) : now;
};

export const formatTime = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

export const emptySet = () => ({ reps: '', weight: '', done: false });

export const emptyLogs = (items) =>
  items.map((item) => Array.from({ length: Math.max(1, Number(item.sets) || 1) }, emptySet));

export const baseItemsOf = (workout) => (Array.isArray(workout?.items) ? workout.items : []);

export const freshState = (workout) => ({
  items: baseItemsOf(workout),
  logs: emptyLogs(baseItemsOf(workout)),
  origin: Date.now(),
  pausedAt: null,
  pausedTotal: 0,
  defaultRestSeconds: REST_SECONDS,
  restEndsAt: null,
  restTotal: REST_SECONDS,
  restRemainingMs: 0,
});

export const initState = (workout) => {
  const baseItems = baseItemsOf(workout);
  const stored = readStored(workout?.workoutId);
  const items = Array.isArray(stored?.items) && stored.items.length > 0 ? stored.items : baseItems;
  const useStoredLogs = Array.isArray(stored?.logs) && stored.logs.length === items.length;
  const defaultRestSeconds =
    typeof stored?.defaultRestSeconds === 'number' && stored.defaultRestSeconds >= 0
      ? stored.defaultRestSeconds
      : REST_SECONDS;

  return {
    items,
    logs: useStoredLogs ? stored.logs : emptyLogs(items),
    origin: stored?.origin ?? (workout?.resumed ? resolveStart(workout.startedAt) : Date.now()),
    pausedAt: stored?.pausedAt ?? null,
    pausedTotal: stored?.pausedTotal ?? 0,
    defaultRestSeconds,
    restEndsAt: useStoredLogs ? (stored.restEndsAt ?? null) : null,
    restTotal: stored?.restTotal ?? defaultRestSeconds,
    restRemainingMs: useStoredLogs ? (stored.restRemainingMs ?? 0) : 0,
  };
};

export const getStoredBannerStats = (workout, now = Date.now()) => {
  const stored = readStored(workout?.workoutId);
  const items = Array.isArray(stored?.items) && stored.items.length > 0 ? stored.items : baseItemsOf(workout);
  const logs = Array.isArray(stored?.logs) ? stored.logs : emptyLogs(items);
  const paused = stored?.pausedAt != null;
  const origin = stored?.origin ?? (workout?.startedAt ? resolveStart(workout.startedAt) : now);
  const pausedTotal = stored?.pausedTotal ?? 0;
  const elapsed = Math.max(0, ((paused ? stored.pausedAt : now) - origin - pausedTotal) / 1000);

  const totalSets = logs.reduce((sum, sets) => sum + sets.length, 0);
  const doneSets = logs.reduce((sum, sets) => sum + sets.filter((set) => set.done).length, 0);

  return { paused, elapsed, doneSets, totalSets };
};
