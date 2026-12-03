import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import exerciseDescriptions from './exerciseDescriptions';
import { WorkoutIcon, ExercisesIcon, ReportsIcon } from '../Icons';
import './ExerciseDetails.css';

const exerciseImages = import.meta.glob('../../assets/exercises/*.jpg', {
  eager: true,
  import: 'default',
  query: '?url',
});

const groupDescriptions = {
  Legs: 'Exercises targeting the lower body, including the quadriceps, hamstrings and glutes.',
  Back: 'Exercises focused on developing back strength and pulling movements.',
  Chest: 'Exercises designed to develop the chest muscles and pressing strength.',
  Shoulders: 'Exercises targeting shoulder strength, stability and development.',
  Arms: 'Exercises focused on the biceps, triceps and forearms.',
  Glutes: 'Exercises targeting the gluteal muscles and hip extension.',
  Core: 'Exercises designed to improve abdominal strength and trunk stability.',
};

/* ---------- helpers ---------- */

const formatDate = (value, withYear = true) => {
  if (!value) return 'Unknown date';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 10);
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    ...(withYear && { year: 'numeric' }),
  });
};

const formatWeight = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
};

const estimateOneRepMax = (weight, reps) => {
  if (!weight || !reps) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
};

/* ---------- chart ---------- */

const ProgressChart = ({ points, metric }) => {
  const gradientId = `exd-fill-${useId().replace(/:/g, '')}`;
  if (points.length === 0) return null;

  const width = 560;
  const height = 190;
  const pad = { left: 42, right: 18, top: 18, bottom: 30 };
  const chartW = width - pad.left - pad.right;
  const chartH = height - pad.top - pad.bottom;
  const baseline = pad.top + chartH;

  const getValue = (p) => (metric === '1rm' ? p.best1rm : p.maxWeight);
  const values = points.map(getValue);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin;
  const margin = spread > 0 ? spread * 0.2 : Math.max(5, rawMax * 0.1);
  const minVal = Math.max(0, rawMin - margin);
  const maxVal = rawMax + margin;
  const range = maxVal - minVal || 1;

  const coords = points.map((p, i) => {
    const val = getValue(p);
    const x = points.length === 1 ? pad.left + chartW / 2 : pad.left + (i / (points.length - 1)) * chartW;
    const y = baseline - ((val - minVal) / range) * chartH;
    return { ...p, val, x, y };
  });

  const line = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const area = coords.length > 1 ? `${coords[0].x},${baseline} ${line} ${coords.at(-1).x},${baseline}` : '';
  const yTicks = [0, 0.5, 1].map((r) => ({ value: minVal + r * range, y: baseline - r * chartH }));
  const labelStep = Math.max(1, Math.ceil(coords.length / 6));

  return (
    <div className="exd-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Exercise strength progress chart">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--exd-accent)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--exd-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={pad.left} y1={t.y} x2={width - pad.right} y2={t.y} className="exd-chart-grid" />
            <text x={pad.left - 8} y={t.y + 4} textAnchor="end" className="exd-chart-axis">
              {formatWeight(t.value)}
            </text>
          </g>
        ))}

        {area && <polygon points={area} fill={`url(#${gradientId})`} />}
        {coords.length > 1 && (
          <polyline
            points={line}
            fill="none"
            stroke="var(--exd-accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((c, i) => (
          <g key={c.workoutId ?? i}>
            <circle cx={c.x} cy={c.y} r="4.5" className="exd-chart-dot">
              <title>{`${formatDate(c.date)}: ${formatWeight(c.val)} kg`}</title>
            </circle>
            {(i % labelStep === 0 || i === coords.length - 1) && (
              <text x={c.x} y={height - 8} textAnchor="middle" className="exd-chart-axis">
                {formatDate(c.date, false)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};

/* ---------- tabs ---------- */

const MusclesBlock = ({ muscles, secondaryMuscles }) => (
  <div className="exd-muscles">
    <h3>Muscles worked</h3>
    <div className="exd-muscle-row">
      <span>Primary</span>
      <div className="exd-pills is-primary">
        {muscles.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
    </div>
    <div className="exd-muscle-row">
      <span>Secondary</span>
      <div className="exd-pills is-secondary">
        {secondaryMuscles.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
    </div>
  </div>
);

const InstructionsTab = ({ description, instructions, tips, mistakes }) => (
  <div className="exd-panel" role="tabpanel">
    <section className="exd-section">
      <h3>About this exercise</h3>
      <p className="exd-text">{description}</p>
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

    <div className="exd-guidance">
      <section className="exd-card is-tips">
        <h3>Training tips</h3>
        <ul>
          {tips.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ul>
      </section>

      <section className="exd-card is-mistakes">
        <h3>Common mistakes</h3>
        <ul>
          {mistakes.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      </section>
    </div>
  </div>
);

const ProgressTab = ({ exerciseName, loading, error, stats, chartMetric, onChangeMetric }) => {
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
          <p>Could not load workout progress.</p>
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (stats.sessions.length === 0) {
    return (
      <div className="exd-panel" role="tabpanel">
        <div className="exd-empty">
          <p>No workouts logged for this exercise yet.</p>
          <span>Complete a workout with {exerciseName} to track your 1RM, volume, and progress chart.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="exd-panel" role="tabpanel">
      <div className="exd-stats">
        <article className="is-highlight">
          <small>Best 1RM</small>
          <strong>
            {formatWeight(stats.best1rm)}
            <em>kg</em>
          </strong>
          <span>Estimated max</span>
        </article>
        <article>
          <small>Max weight</small>
          <strong>
            {formatWeight(stats.maxWeight)}
            <em>kg</em>
          </strong>
          <span>Heaviest lift</span>
        </article>
        <article>
          <small>Max volume</small>
          <strong>
            {formatWeight(stats.maxVolume)}
            <em>kg</em>
          </strong>
          <span>Best session total</span>
        </article>
      </div>

      <section className="exd-section">
        <div className="exd-row">
          <h3>Strength progress</h3>
          <div className="exd-toggle" role="group" aria-label="Chart metric">
            <button
              type="button"
              className={chartMetric === 'maxWeight' ? 'is-active' : ''}
              aria-pressed={chartMetric === 'maxWeight'}
              onClick={() => onChangeMetric('maxWeight')}
            >
              Max weight
            </button>
            <button
              type="button"
              className={chartMetric === '1rm' ? 'is-active' : ''}
              aria-pressed={chartMetric === '1rm'}
              onClick={() => onChangeMetric('1rm')}
            >
              Est. 1RM
            </button>
          </div>
        </div>
        <ProgressChart points={stats.chartPoints} metric={chartMetric} />
      </section>

      <section className="exd-section">
        <h3>
          Workout history <span className="exd-count">{stats.sessions.length}</span>
        </h3>

        <div className="exd-history">
          {stats.sessions.map((session) => (
            <article className="exd-session" key={session.workoutId}>
              <div className="exd-session-top">
                <div className="exd-session-date">
                  <strong>{formatDate(session.date)}</strong>
                  {session.durationMin ? <span>{session.durationMin} min</span> : null}
                </div>
                <span className="exd-volume">Volume: {formatWeight(session.totalVolume)} kg</span>
              </div>

              <div className="exd-sets">
                {session.sets.map((s) => (
                  <span className="exd-set" key={s.id}>
                    <b>{s.setNumber}</b>
                    <span>
                      <strong>{formatWeight(s.weight)} kg</strong> × {s.reps}
                    </span>
                  </span>
                ))}
              </div>

              {session.notes && <p className="exd-notes">{session.notes}</p>}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

/* ---------- main ---------- */

const ExerciseDetails = ({ exercise, onClose }) => {
  const [activeTab, setActiveTab] = useState('instructions');
  const [chartMetric, setChartMetric] = useState('maxWeight');
  const [rawSets, setRawSets] = useState([]);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [progressError, setProgressError] = useState('');

  const exerciseId = exercise?.id;

  useEffect(() => {
    setActiveTab('instructions');
    setRawSets([]);
    setProgressError('');
  }, [exerciseId]);

  // Escape closes, page scroll locked while open
  useEffect(() => {
    if (!exerciseId) return undefined;
    const onKeyDown = (e) => e.key === 'Escape' && onClose();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [exerciseId, onClose]);

  // History (API optional: any failure other than 401 = empty state)
  useEffect(() => {
    if (!exerciseId || activeTab !== 'progress') return undefined;

    const controller = new AbortController();
    setLoadingProgress(true);
    setProgressError('');

    fetch(`/api/exercises/${exerciseId}/progress`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async (res) => {
        if (res.status === 401) throw new Error('Sign in to view your personal workout progress.');
        if (!res.ok) return [];
        try {
          return await res.json();
        } catch {
          return [];
        }
      })
      .then((data) => setRawSets(Array.isArray(data) ? data : []))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setRawSets([]);
        if (err.message?.startsWith('Sign in')) setProgressError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingProgress(false);
      });

    return () => controller.abort();
  }, [exerciseId, activeTab]);

  const progressStats = useMemo(() => {
    const empty = { best1rm: 0, maxWeight: 0, maxVolume: 0, sessions: [], chartPoints: [] };
    if (!rawSets.length) return empty;

    let best1rm = 0;
    let maxWeight = 0;
    const sessionsMap = new Map();

    rawSets.forEach((row) => {
      const weight = Number(row.weight_kg ?? row.weight ?? 0);
      const reps = Number(row.reps ?? 0);
      const est1rm = estimateOneRepMax(weight, reps);

      maxWeight = Math.max(maxWeight, weight);
      best1rm = Math.max(best1rm, est1rm);

      const workoutId = row.workout_id ?? row.workoutId ?? row.workout_date;
      if (!sessionsMap.has(workoutId)) {
        sessionsMap.set(workoutId, {
          workoutId,
          date: row.workout_date ?? row.date,
          durationMin: row.duration_min ?? null,
          notes: row.notes ?? '',
          sets: [],
          totalVolume: 0,
          maxWeight: 0,
          best1rm: 0,
        });
      }

      const session = sessionsMap.get(workoutId);
      session.sets.push({
        id: row.set_id ?? row.id ?? session.sets.length + 1,
        setNumber: row.set_number ?? session.sets.length + 1,
        reps,
        weight,
      });
      session.totalVolume += weight * reps;
      session.maxWeight = Math.max(session.maxWeight, weight);
      session.best1rm = Math.max(session.best1rm, est1rm);
    });

    const chronological = [...sessionsMap.values()]
      .map((s) => ({ ...s, sets: [...s.sets].sort((a, b) => a.setNumber - b.setNumber) }))
      .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));

    return {
      best1rm,
      maxWeight,
      maxVolume: Math.max(0, ...chronological.map((s) => s.totalVolume)),
      chartPoints: chronological,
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
    muscles: details.muscles || [muscleGroup],
    secondaryMuscles: details.secondaryMuscles || ['Supporting muscles'],
    instructions: details.instructions || [
      'Prepare the required equipment.',
      'Position yourself correctly before starting the exercise.',
      'Perform the movement in a controlled manner.',
      'Return slowly to the starting position.',
      'Repeat for the planned number of repetitions.',
    ],
    tips: details.tips || [
      'Maintain proper technique throughout the movement.',
      'Use a controlled range of motion.',
      'Choose a weight appropriate for your experience.',
    ],
    mistakes: details.mistakes || [
      'Using excessive momentum.',
      'Losing control of the movement.',
      'Using incorrect technique.',
    ],
  };

  const tabs = [
    { id: 'instructions', label: 'Instructions' },
    { id: 'progress', label: 'Progress & History' },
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
        <button type="button" className="modal-close exd-close" onClick={onClose} aria-label="Close exercise details">
          ×
        </button>

        <aside className="exd-side">
          <div className="exd-side-head">
            <div className="exd-thumb">
              {image ? <img src={image} alt={exercise.name} /> : <span aria-hidden="true">💪</span>}
            </div>

            <div className="exd-heading">
              <span className="exd-eyebrow">Exercise details</span>
              <h2 id="exd-title">{exercise.name}</h2>
            </div>
          </div>

          <ul className="exd-facts">
            <li>
              <WorkoutIcon />
              <span>Equipment</span>
              <strong>{exercise.equipment || 'N/A'}</strong>
            </li>
            <li>
              <ExercisesIcon />
              <span>Muscle group</span>
              <strong>{muscleGroup}</strong>
            </li>
            <li>
              <ReportsIcon />
              <span>Difficulty</span>
              <strong>{exercise.difficulty || 'N/A'}</strong>
            </li>
          </ul>

          <MusclesBlock muscles={content.muscles} secondaryMuscles={content.secondaryMuscles} />
        </aside>

        <div className="exd-main">
          <div className="exd-tabs" role="tablist" aria-label="Exercise details sections">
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

          <div className="exd-body">
            {activeTab === 'instructions' ? (
              <InstructionsTab {...content} />
            ) : (
              <ProgressTab
                exerciseName={exercise.name}
                loading={loadingProgress}
                error={progressError}
                stats={progressStats}
                chartMetric={chartMetric}
                onChangeMetric={setChartMetric}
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
