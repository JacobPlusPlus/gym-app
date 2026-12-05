import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/useAuth';
import exerciseDescriptions from './exerciseDescriptions';
import './ExerciseDetails.css';

const exerciseImages = import.meta.glob('../../assets/exercises/*.jpg', {
  eager: true,
  import: 'default',
  query: '?url',
});

const groupDescriptions = {
  Legs: 'A lower-body lift that builds strength through lower-extremity movements.',
  Back: 'Exercises focused on developing back strength and pulling movements.',
  Chest: 'Exercises designed to develop the chest muscles and pressing strength.',
  Shoulders: 'Exercises targeting shoulder strength, stability and development.',
  Arms: 'Exercises focused on the biceps, triceps and forearms.',
  Glutes: 'Exercises targeting the gluteal muscles and hip extension.',
  Core: 'Exercises designed to improve abdominal strength and trunk stability.',
};

const formatShortDate = (value) => {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 10);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const formatNumber = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? num.toLocaleString('en-US') : num.toFixed(1);
};

// Epley formula; a single rep is already the 1RM.
const estimateOneRepMax = (weight, reps) => {
  if (weight <= 0 || reps <= 0) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
};

const METRICS = {
  weight: {
    title: 'Max weight by session',
    bestLabel: 'Best max weight',
    pick: (s) => s.maxWeight,
  },
  oneRm: {
    title: 'Est. 1RM by session',
    bestLabel: 'Best est. 1RM',
    pick: (s) => s.oneRepMax,
  },
  volume: {
    title: 'Volume by session',
    bestLabel: 'Best volume',
    pick: (s) => s.totalVolume,
  },
};

// Round axis values (1, 2, 2.5, 5 x 10^n) so the Y-axis reads cleanly for any metric.
const buildScale = (maxValue, targetTicks = 4) => {
  const max = maxValue > 0 ? maxValue : 1;
  const rawStep = max / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;
  const factor = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 2.5 ? 2.5 : residual <= 5 ? 5 : 10;
  const step = factor * magnitude;
  const top = Math.ceil(max / step - 1e-9) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => +(i * step).toFixed(2));
  return { top, ticks };
};

const formatTick = (value) => (value >= 1000 ? `${+(value / 1000).toFixed(1)}k` : String(+value.toFixed(1)));

const SessionChart = ({ points, metric }) => {
  const [selectedId, setSelectedId] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!points.length) return null;

  const { title, bestLabel, pick } = METRICS[metric];
  const values = points.map(pick);
  const maxMetricValue = Math.max(0, ...values);

  // On a tie for best value in the chart, mark the latest session.
  let bestWorkoutId = null;
  if (maxMetricValue > 0) {
    for (let i = points.length - 1; i >= 0; i -= 1) {
      if (Math.abs(pick(points[i]) - maxMetricValue) < 1e-6) {
        bestWorkoutId = points[i].workoutId;
        break;
      }
    }
  }

  const { top, ticks } = buildScale(maxMetricValue);
  const tickPos = (t) => `${(t / top) * 100}%`;

  return (
    <div className="exd-chart-card">
      <div className="exd-chart-head">
        <h3 className="exd-chart-title" key={metric}>
          {title}
        </h3>
        <span className="exd-chart-sub">
          Last {points.length} {points.length === 1 ? 'session' : 'sessions'} · tap a bar for value
        </span>
      </div>

      <div className="exd-plot">
        <div className="exd-y-axis" aria-hidden="true">
          <div className="exd-y-ticks" key={metric}>
            {ticks.map((t) => (
              <span key={t} className="exd-y-tick" style={{ bottom: tickPos(t) }}>
                {formatTick(t)}
              </span>
            ))}
          </div>
        </div>

        <div className="exd-plot-main">
          <div className="exd-gridlines" aria-hidden="true" key={`grid-${metric}`}>
            {ticks.map((t) => (
              <span key={t} className="exd-gridline" style={{ bottom: tickPos(t) }} />
            ))}
          </div>

          <div className="exd-bar-chart" role="group" aria-label={title}>
            {points.map((pt) => {
              const value = pick(pt);
              const isSelected = pt.workoutId === selectedId;
              const isBest = maxMetricValue > 0 && pt.workoutId === bestWorkoutId;
              const barPct = ready ? Math.max((value / top) * 100, value > 0 ? 1.5 : 0) : 0;
              return (
                <button
                  type="button"
                  key={pt.workoutId}
                  className={`exd-bar-col ${isSelected ? 'is-selected' : ''} ${
                    selectedId !== null && !isSelected ? 'is-dim' : ''
                  }`}
                  aria-pressed={isSelected}
                  aria-label={`${formatShortDate(pt.date)}, ${formatNumber(value)} kg${isBest ? `, ${bestLabel}` : ''}`}
                  onClick={() => setSelectedId(isSelected ? null : pt.workoutId)}
                >
                  <span className="exd-bar-track">
                    <span className="exd-bar-fill" style={{ height: `${barPct}%` }} />
                    <span className="exd-bar-value" style={{ bottom: `calc(${barPct}% + 6px)` }}>
                      <strong>{formatNumber(value)} kg</strong>
                      {isBest && <em className="exd-best-badge">{bestLabel}</em>}
                    </span>
                  </span>
                  <span className="exd-bar-label">{formatShortDate(pt.date)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const InstructionsTab = ({ description, setup, instructions, tips }) => (
  <div className="exd-panel" role="tabpanel">
    <section className="exd-section">
      <h3>About this exercise</h3>
      <p className="exd-text">{description}</p>
    </section>

    <section className="exd-section">
      <h3>Setup</h3>
      <p className="exd-text">{setup}</p>
    </section>

    <section className="exd-section">
      <h3>How to perform</h3>
      <ol className="exd-steps">
        {instructions.map((step, i) => (
          <li key={i}>
            <span className="exd-step-num">{i + 1}</span>
            <p>{step}</p>
          </li>
        ))}
      </ol>
    </section>

    {tips?.length > 0 && (
      <section className="exd-tips-box">
        <h3>Tips</h3>
        <p className="exd-text">{tips.join(' ')}</p>
      </section>
    )}
  </div>
);

const ReportsTab = ({ exerciseName, loading, error, stats }) => {
  const [metric, setMetric] = useState('volume');

  if (loading) {
    return (
      <div className="exd-panel" role="tabpanel">
        <div className="exd-empty">Loading workout history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="exd-panel" role="tabpanel">
        <div className="exd-empty">
          <p>Could not load workout reports.</p>
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (stats.sessions.length === 0) {
    return (
      <div className="exd-panel" role="tabpanel">
        <div className="exd-empty">
          <p>No workout history for this exercise.</p>
          <span>Log a workout with {exerciseName} and your stats will show up here.</span>
        </div>
      </div>
    );
  }

  const statCards = [
    { id: 'weight', label: 'Max weight', value: stats.maxWeight },
    { id: 'oneRm', label: 'Best est. 1RM', value: stats.bestOneRepMax },
    { id: 'volume', label: 'Max workout volume', value: stats.maxVolume },
  ];

  return (
    <div className="exd-panel" role="tabpanel">
      <div className="exd-stats">
        {statCards.map((card) => (
          <button
            type="button"
            key={card.id}
            className={`exd-stat-card ${metric === card.id ? 'is-active' : ''}`}
            aria-pressed={metric === card.id}
            onClick={() => setMetric(card.id)}
          >
            <small>{card.label}</small>
            <strong>{formatNumber(card.value)} kg</strong>
          </button>
        ))}
      </div>

      <SessionChart points={stats.chartPoints} metric={metric} />

      <section className="exd-section">
        <h3 className="exd-recent-heading">Recent sessions</h3>

        <div className="exd-history">
          {stats.sessions.map((session) => {
            const isLatestMaxWeight = stats.maxWeight > 0 && session.workoutId === stats.maxWeightWorkoutId;
            const isLatestBestOneRm = stats.bestOneRepMax > 0 && session.workoutId === stats.bestOneRepMaxWorkoutId;

            return (
              <div className="exd-session-row" key={session.workoutId}>
                <div className="exd-session-info">
                  <span className="exd-session-name">{session.planName}</span>
                  <span className="exd-session-meta">
                    {formatShortDate(session.date)}
                    {session.durationMin ? ` · ${session.durationMin} min` : ''}
                  </span>
                  <div className="exd-session-sets">
                    {session.sets.map((st, i) => {
                      const isMaxWeightSet = isLatestMaxWeight && st === session.topSet;
                      return (
                        <span key={st.id ?? i} className={`exd-set-chip ${isMaxWeightSet ? 'is-top' : ''}`}>
                          {st.reps} × {formatNumber(st.weight)} kg
                          {isMaxWeightSet && <em className="exd-top-label">Max weight</em>}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className={`exd-session-total ${isLatestBestOneRm ? 'is-record' : ''}`}>
                  <small>{isLatestBestOneRm ? 'Best est. 1RM · Top' : 'Best est. 1RM'}</small>
                  <strong>{formatNumber(session.oneRepMax)} kg</strong>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

const ExerciseDetails = ({ exercise, onClose }) => {
  const { apiFetch } = useAuth();
  const [activeTab, setActiveTab] = useState('instructions');
  const [rawSets, setRawSets] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportsError, setReportsError] = useState('');

  const exerciseId = exercise?.id;

  useEffect(() => {
    setActiveTab('instructions');
    setRawSets([]);
    setReportsError('');
  }, [exerciseId]);

  useEffect(() => {
    if (!exerciseId) return undefined;
    const onKeyDown = (e) => e.key === 'Escape' && onClose();

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [exerciseId, onClose]);

  useEffect(() => {
    if (!exerciseId || activeTab !== 'reports') return undefined;

    const controller = new AbortController();
    setLoadingReports(true);
    setReportsError('');

    apiFetch(`/api/exercises/${exerciseId}/progress`, { signal: controller.signal })
      .then((data) => setRawSets(Array.isArray(data) ? data : []))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setRawSets([]);
        setReportsError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingReports(false);
      });

    return () => controller.abort();
  }, [exerciseId, activeTab, apiFetch]);

  const reportStats = useMemo(() => {
    const empty = {
      maxWeight: 0,
      maxWeightWorkoutId: null,
      bestOneRepMax: 0,
      bestOneRepMaxWorkoutId: null,
      maxVolume: 0,
      sessions: [],
      chartPoints: [],
    };
    if (!rawSets.length) return empty;

    let maxWeight = 0;
    let bestOneRepMax = 0;
    const sessionsMap = new Map();

    rawSets.forEach((row) => {
      const weight = Number(row.weightKg ?? 0);
      const reps = Number(row.reps ?? 0);
      const setVolume = weight * reps;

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
      session.totalVolume += setVolume;
    });

    const chronological = [...sessionsMap.values()]
      .map((s) => {
        const sortedSets = [...s.sets].sort((a, b) => a.setNumber - b.setNumber);
        // Top set = highest weight; on a tie the last set in the session wins.
        const topSet = sortedSets.reduce((best, st) => (!best || st.weight >= best.weight ? st : best), null);
        const oneRepMax = Math.max(0, ...sortedSets.map((st) => estimateOneRepMax(st.weight, st.reps)));

        return { ...s, sets: sortedSets, topSet, oneRepMax, maxWeight: topSet ? topSet.weight : 0 };
      })
      .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));

    let maxWeightWorkoutId = null;
    if (maxWeight > 0) {
      for (let i = chronological.length - 1; i >= 0; i -= 1) {
        if (chronological[i].maxWeight === maxWeight) {
          maxWeightWorkoutId = chronological[i].workoutId;
          break;
        }
      }
    }

    let bestOneRepMaxWorkoutId = null;
    if (bestOneRepMax > 0) {
      for (let i = chronological.length - 1; i >= 0; i -= 1) {
        if (Math.abs(chronological[i].oneRepMax - bestOneRepMax) < 1e-6) {
          bestOneRepMaxWorkoutId = chronological[i].workoutId;
          break;
        }
      }
    }

    return {
      maxWeight,
      maxWeightWorkoutId,
      bestOneRepMax,
      bestOneRepMaxWorkoutId,
      maxVolume: Math.max(0, ...chronological.map((s) => s.totalVolume)),
      chartPoints: chronological.slice(-8),
      sessions: [...chronological].reverse(),
    };
  }, [rawSets]);

  if (!exercise) return null;

  const muscleGroup = exercise.muscleGroup || exercise.muscle_group || 'General';
  const details = exerciseDescriptions[exercise.name] || {};
  const image = exerciseImages[`../../assets/exercises/${exercise.image}`];

  const content = {
    description:
      details.description ||
      groupDescriptions[muscleGroup] ||
      'An exercise designed to improve strength and muscular development.',
    setup: details.setup || 'Set up your equipment and starting position safely before beginning the movement.',
    instructions: details.instructions || [
      'Prepare the required equipment.',
      'Position yourself correctly before starting the exercise.',
      'Perform the movement in a controlled manner.',
      'Return slowly to the starting position.',
      'Repeat for the planned number of repetitions.',
    ],
    tips: details.tips || ['Maintain proper technique and a controlled range of motion throughout the movement.'],
  };

  const tabs = [
    { id: 'instructions', label: 'Instructions' },
    { id: 'reports', label: 'Reports' },
  ];

  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section
        className="modal exd-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exd-title"
        onClick={(e) => e.stopPropagation()}
      >
        <aside className="exd-side">
          <div className="exd-thumb">
            {image ? <img src={image} alt={exercise.name} /> : <span aria-hidden="true">💪</span>}
          </div>

          <h2 id="exd-title" className="exd-title">
            {exercise.name}
          </h2>

          <div className="exd-facts">
            <div className="exd-fact-item">
              <span>Equipment</span>
              <strong>{exercise.equipment || 'N/A'}</strong>
            </div>
            <div className="exd-fact-item">
              <span>Muscle group</span>
              <strong>{muscleGroup}</strong>
            </div>
            <div className="exd-fact-item">
              <span>Difficulty</span>
              <strong>{exercise.difficulty || 'N/A'}</strong>
            </div>
          </div>
        </aside>

        <div className="exd-main">
          <div className="exd-tabs">
            <div className="exd-tablist" role="tablist" aria-label="Exercise details sections">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`exd-tab ${activeTab === tab.id ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button type="button" className="exd-close" onClick={onClose} aria-label="Close exercise details">
              ×
            </button>
          </div>

          <div className="exd-body">
            {activeTab === 'instructions' ? (
              <InstructionsTab {...content} />
            ) : (
              <ReportsTab
                exerciseName={exercise.name}
                loading={loadingReports}
                error={reportsError}
                stats={reportStats}
              />
            )}
          </div>
        </div>
      </section>
    </div>,
    document.body,
  );
};

export default ExerciseDetails;
