import { useEffect, useState } from 'react';
import { formatNumber, formatShortDate } from './ExercisesStats';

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
  const [selection, setSelection] = useState(null); // { metric, id } | null
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!points.length) return null;

  const selectedId = selection && selection.metric === metric ? selection.id : null;
  const { title, bestLabel, pick } = METRICS[metric];
  const maxMetricValue = Math.max(0, ...points.map(pick));

  const bestWorkoutId =
    maxMetricValue > 0 ? (points.findLast((p) => Math.abs(pick(p) - maxMetricValue) < 1e-6)?.workoutId ?? null) : null;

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
              const isBest = pt.workoutId === bestWorkoutId;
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
                  onClick={() => setSelection(isSelected ? null : { metric, id: pt.workoutId })}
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

export default SessionChart;
