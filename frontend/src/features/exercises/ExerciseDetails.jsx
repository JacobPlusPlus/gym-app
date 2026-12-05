import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/useAuth';
import ExerciseDescriptions from './ExerciseDescriptions';
import { buildExerciseReportStats, formatNumber, formatShortDate } from './ExercisesStats';
import SessionChart from './SessionChart';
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

const TABS = [
  { id: 'instructions', label: 'Instructions' },
  { id: 'reports', label: 'Reports' },
];

const tabId = (id) => `exd-tab-${id}`;
const panelId = (id) => `exd-panel-${id}`;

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

const BulletList = ({ items }) => (
  <ul className="exd-list">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

const InstructionsTab = ({ description, setup, instructions, tips, mistakes }) => (
  <div className="exd-panel" role="tabpanel" id={panelId('instructions')} aria-labelledby={tabId('instructions')}>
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

    {tips.length > 0 && (
      <section className="exd-tips-box">
        <h3>Tips</h3>
        <BulletList items={tips} />
      </section>
    )}

    {mistakes.length > 0 && (
      <section className="exd-tips-box exd-mistakes-box">
        <h3>Common mistakes</h3>
        <BulletList items={mistakes} />
      </section>
    )}
  </div>
);

const Message = ({ title, children }) => (
  <div className="exd-panel" role="tabpanel" id={panelId('reports')} aria-labelledby={tabId('reports')}>
    <div className="exd-empty">
      {title && <p>{title}</p>}
      {children && <span>{children}</span>}
    </div>
  </div>
);

const ReportsTab = ({ exerciseName, loading, error, stats }) => {
  const [metric, setMetric] = useState('volume');

  if (loading) return <Message>Loading workout history...</Message>;
  if (error) return <Message title="Could not load workout reports.">{error}</Message>;
  if (!stats.sessions.length) {
    return (
      <Message title="No workout history for this exercise.">
        Log a workout with {exerciseName} and your stats will show up here.
      </Message>
    );
  }

  const statCards = [
    { id: 'weight', label: 'Max weight', value: stats.maxWeight },
    { id: 'oneRm', label: 'Best est. 1RM', value: stats.bestOneRepMax },
    { id: 'volume', label: 'Max workout volume', value: stats.maxVolume },
  ];

  return (
    <div className="exd-panel" role="tabpanel" id={panelId('reports')} aria-labelledby={tabId('reports')}>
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
            const isMaxWeightSession = stats.maxWeight > 0 && session.workoutId === stats.maxWeightWorkoutId;
            const isBestOneRmSession = stats.bestOneRepMax > 0 && session.workoutId === stats.bestOneRepMaxWorkoutId;
            const hasRecord = isMaxWeightSession || isBestOneRmSession;

            return (
              <div className={`exd-session-row ${hasRecord ? 'is-record' : ''}`} key={session.workoutId}>
                <div className="exd-session-info">
                  <div className="exd-session-head">
                    <span className="exd-session-name">{session.planName}</span>
                    {hasRecord && (
                      <div className="exd-session-badges">
                        {isMaxWeightSession && <span className="exd-record-badge">Max weight</span>}
                        {isBestOneRmSession && <span className="exd-record-badge">Best est. 1RM</span>}
                      </div>
                    )}
                  </div>

                  <span className="exd-session-meta">
                    {formatShortDate(session.date)}
                    {` · ${session.sets.length} ${session.sets.length === 1 ? 'set' : 'sets'}`}
                  </span>

                  <div className="exd-session-sets">
                    {session.groupedSets.map((group) => (
                      <span key={`${group.reps}x${group.weight}`} className="exd-set-chip">
                        <em className="exd-set-count">
                          {group.count} {group.count === 1 ? 'set' : 'sets'} ·
                        </em>
                        {group.reps} × {formatNumber(group.weight)} kg
                      </span>
                    ))}
                  </div>
                </div>

                <div className={`exd-session-total ${isBestOneRmSession ? 'is-record' : ''}`}>
                  <small>Est. 1RM</small>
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
  const [loadingReports, setLoadingReports] = useState(true);
  const [reportsError, setReportsError] = useState('');
  const dialogRef = useRef(null);

  const exerciseId = exercise?.id;

  useModal(Boolean(exerciseId), onClose, dialogRef);

  useEffect(() => {
    setActiveTab('instructions');
    setRawSets([]);
    setReportsError('');
    setLoadingReports(true);
  }, [exerciseId]);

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

  const reportStats = useMemo(() => buildExerciseReportStats(rawSets), [rawSets]);

  if (!exercise) return null;

  const muscleGroup = exercise.muscleGroup || exercise.muscle_group || 'General';
  const details = ExerciseDescriptions[exercise.name] || {};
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
    mistakes: details.mistakes || [],
  };

  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section
        ref={dialogRef}
        tabIndex={-1}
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
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  id={tabId(tab.id)}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={panelId(tab.id)}
                  tabIndex={activeTab === tab.id ? 0 : -1}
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
