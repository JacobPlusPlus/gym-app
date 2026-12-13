import { formatTime } from './activeWorkoutStorage';

const RING_RADIUS = 36;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const Digits = ({ seconds }) => {
  const parts = formatTime(seconds).split(':');
  return parts.map((part, index) => (
    <span key={index}>
      {part}
      {index < parts.length - 1 && <i className="awm-colon">:</i>}
    </span>
  ));
};

const ActiveWorkoutSidebar = ({
  workoutName,
  elapsed,
  paused,
  restLeft,
  restTotal,
  defaultRestSeconds,
  doneSets,
  totalSets,
  onTogglePause,
  onAddRest,
  onSkipRest,
  onChangeDefaultRest,
}) => {
  const restFraction = restTotal > 0 ? Math.min(1, restLeft / restTotal) : 0;
  const progressPercent = totalSets ? (doneSets / totalSets) * 100 : 0;

  return (
    <>
      <h2 id="workout-session-title" className="awm-title">
        {workoutName}
      </h2>

      <div className={`awm-clock ${paused ? 'is-paused' : ''}`} role="timer" aria-label="Workout time">
        <div className="awm-clock-top">
          <span className="awm-label">{paused ? 'Paused' : 'Workout time'}</span>
          <button type="button" className="awm-mini-btn" onClick={onTogglePause}>
            {paused ? '▶ Resume' : '❚❚ Pause'}
          </button>
        </div>
        <strong className="awm-clock-digits">
          <Digits seconds={elapsed} />
        </strong>
      </div>

      <div className={`awm-rest ${restLeft > 0 ? 'is-active' : ''}`}>
        <div className="awm-ring" role="timer" aria-label="Rest time">
          <svg viewBox="0 0 88 88" aria-hidden="true">
            <circle className="awm-ring-track" cx="44" cy="44" r={RING_RADIUS} />
            <circle
              className="awm-ring-fill"
              cx="44"
              cy="44"
              r={RING_RADIUS}
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - restFraction)}
              transform="rotate(-90 44 44)"
            />
          </svg>
          <span className="awm-ring-time">{restLeft > 0 ? formatTime(restLeft) : '–'}</span>
        </div>

        <div className="awm-rest-side">
          <span className="awm-label">Rest</span>
          {restLeft > 0 ? (
            <span className="awm-rest-actions">
              <button type="button" className="awm-mini-btn" onClick={() => onAddRest(15)}>
                +15 s
              </button>
              <button type="button" className="awm-mini-btn" onClick={onSkipRest}>
                Skip
              </button>
            </span>
          ) : (
            <div className="awm-default-rest">
              <small>Default: {defaultRestSeconds}s</small>
              <div className="awm-rest-actions">
                <button
                  type="button"
                  className="awm-mini-btn"
                  disabled={defaultRestSeconds <= 0}
                  onClick={() => onChangeDefaultRest(Math.max(0, defaultRestSeconds - 15))}
                >
                  −15s
                </button>
                <button
                  type="button"
                  className="awm-mini-btn"
                  onClick={() => onChangeDefaultRest(Math.min(600, defaultRestSeconds + 15))}
                >
                  +15s
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="awm-progress">
        <span className="awm-label">Progress</span>
        <strong>
          {doneSets} of {totalSets} sets
        </strong>
        <div className="awm-bar" aria-hidden="true">
          <div style={{ width: `${progressPercent}%` }} />
        </div>
      </div>
    </>
  );
};

export default ActiveWorkoutSidebar;
