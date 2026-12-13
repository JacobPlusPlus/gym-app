import { useEffect, useState } from 'react';
import { formatTime, getStoredBannerStats } from './activeWorkoutStorage';

const ActiveWorkoutBanner = ({ workout, onResume }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!workout) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [workout]);

  if (!workout) return null;

  const { paused, elapsed, doneSets, totalSets } = getStoredBannerStats(workout, now);
  const progressPercent = totalSets > 0 ? Math.min(100, (doneSets / totalSets) * 100) : 0;

  return (
    <div className={`awm-banner ${paused ? 'is-paused' : ''}`}>
      <div className="awm-banner-main">
        <div className="awm-banner-meta">
          <span className={`awm-banner-dot ${paused ? 'is-paused' : ''}`} aria-hidden="true" />
          <small>{paused ? 'Paused' : 'Active workout'}</small>
          <span className="awm-banner-sep">·</span>
          <small className="awm-banner-stat">{formatTime(elapsed)}</small>
          <span className="awm-banner-sep">·</span>
          <small className="awm-banner-stat">
            {doneSets}/{totalSets} sets
          </small>
        </div>

        <strong>{workout.name}</strong>

        <div className="awm-banner-progress" aria-hidden="true">
          <div style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <button type="button" className="btn btn-primary" onClick={onResume}>
        Resume workout
      </button>
    </div>
  );
};

export default ActiveWorkoutBanner;
