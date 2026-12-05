import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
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

const VolumeBySessionChart = ({ points }) => {
  if (!points.length) return null;

  const maxVal = Math.max(...points.map((p) => p.totalVolume), 1);

  return (
    <div className="exd-chart-card">
      <h3 className="exd-chart-title">Volume by session</h3>

      <div
        className="exd-bar-chart"
        role="img"
        aria-label="Volume by session chart"
        style={{ '--exd-cols': points.length }}
      >
        {points.map((pt, i) => {
          const heightPct = Math.max(8, Math.round((pt.totalVolume / maxVal) * 100));
          return (
            <div className="exd-bar-col" key={pt.workoutId ?? i}>
              <span className="exd-bar-value">{formatNumber(pt.totalVolume)} kg</span>
              <div className="exd-bar-track">
                <div
                  className="exd-bar-fill"
                  style={{ height: `${heightPct}%` }}
                  title={`${formatShortDate(pt.date)}: ${formatNumber(pt.totalVolume)} kg`}
                />
              </div>
              <span className="exd-bar-label">{formatShortDate(pt.date)}</span>
            </div>
          );
        })}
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
          <p>No workouts logged for this exercise yet.</p>
          <span>Complete a workout with {exerciseName} to view your volume and session history.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="exd-panel" role="tabpanel">
      <div className="exd-stats">
        <article className="exd-stat-card">
          <small>Max weight</small>
          <strong>{formatNumber(stats.maxWeight)} kg</strong>
        </article>
        <article className="exd-stat-card">
          <small>Max volume</small>
          <strong>{formatNumber(stats.maxVolume)} kg</strong>
        </article>
        <article className="exd-stat-card">
          <small>Total volume</small>
          <strong>{formatNumber(stats.totalVolume)} kg</strong>
        </article>
      </div>

      <VolumeBySessionChart points={stats.chartPoints} />

      <section className="exd-section">
        <h3 className="exd-recent-heading">Recent sessions</h3>

        <div className="exd-history">
          {stats.sessions.map((session) => (
            <div className="exd-session-row" key={session.workoutId}>
              <span className="exd-session-date">{formatShortDate(session.date)}</span>
              <span className="exd-session-sets">{session.setsSummary}</span>
              <span className="exd-session-volume">Volume: {formatNumber(session.totalVolume)} kg</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const ExerciseDetails = ({ exercise, onClose }) => {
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
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [exerciseId, onClose]);

  useEffect(() => {
    if (!exerciseId || activeTab !== 'reports') return undefined;

    const controller = new AbortController();
    setLoadingReports(true);
    setReportsError('');

    fetch(`/api/exercises/${exerciseId}/progress`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((res) => {
        if (res.status === 401) throw new Error('Sign in to view your personal workout reports.');
        if (!res.ok) throw new Error('Server error. Please try again later.');
        return res.json();
      })
      .then((data) => setRawSets(Array.isArray(data) ? data : []))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setRawSets([]);
        setReportsError(err.message || 'Something went wrong.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingReports(false);
      });

    return () => controller.abort();
  }, [exerciseId, activeTab]);

  const reportStats = useMemo(() => {
    const empty = { maxWeight: 0, maxVolume: 0, totalVolume: 0, sessions: [], chartPoints: [] };
    if (!rawSets.length) return empty;

    let maxWeight = 0;
    let totalVolume = 0;
    const sessionsMap = new Map();

    rawSets.forEach((row) => {
      const weight = Number(row.weight_kg ?? row.weight ?? 0);
      const reps = Number(row.reps ?? 0);
      const setVolume = weight * reps;

      maxWeight = Math.max(maxWeight, weight);
      totalVolume += setVolume;

      const workoutId = row.workout_id ?? row.workoutId ?? row.workout_date;
      if (!sessionsMap.has(workoutId)) {
        sessionsMap.set(workoutId, {
          workoutId,
          date: row.workout_date ?? row.date,
          sets: [],
          totalVolume: 0,
        });
      }

      const session = sessionsMap.get(workoutId);
      session.sets.push({
        id: row.set_id ?? row.id ?? session.sets.length + 1,
        setNumber: row.set_number ?? session.sets.length + 1,
        reps,
        weight,
      });
      session.totalVolume += setVolume;
    });

    const chronological = [...sessionsMap.values()]
      .map((s) => {
        const sortedSets = [...s.sets].sort((a, b) => a.setNumber - b.setNumber);
        const allSame =
          sortedSets.length > 0 &&
          sortedSets.every((st) => st.reps === sortedSets[0].reps && st.weight === sortedSets[0].weight);

        const setsSummary = allSame
          ? `${sortedSets.length} × ${sortedSets[0].reps} × ${formatNumber(sortedSets[0].weight)} kg`
          : sortedSets.map((st) => `${st.reps} × ${formatNumber(st.weight)} kg`).join(', ');

        return { ...s, sets: sortedSets, setsSummary };
      })
      .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));

    return {
      maxWeight,
      maxVolume: Math.max(0, ...chronological.map((s) => s.totalVolume)),
      totalVolume,
      chartPoints: chronological.slice(-4),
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
