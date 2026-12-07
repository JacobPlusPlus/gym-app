import './WorkoutCard.css';

const WorkoutCard = ({
  workout,
  onSelect,
  icon = '▤',
  markClassName = 'workout-card-mark',
  subtitle,
  meta,
  className = '',
}) => {
  const exerciseCount = Array.isArray(workout.items) ? workout.items.length : 0;
  const resolvedSubtitle = subtitle !== undefined ? subtitle : workout.subtitle;
  const resolvedMeta =
    meta !== undefined ? (
      meta
    ) : (
      <>
        {workout.category && <span>{workout.category}</span>}
        {workout.durationMin != null && <span>{workout.durationMin} min</span>}
        <span>
          {exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'}
        </span>
      </>
    );

  return (
    <article
      className={`card catalog-card ${className}`.trim()}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      aria-haspopup={onSelect ? 'dialog' : undefined}
      onClick={(event) => {
        if (!onSelect) return;
        event.currentTarget.focus();
        onSelect(workout);
      }}
      onKeyDown={(event) => {
        if (!onSelect || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        onSelect(workout);
      }}
    >
      <div className="catalog-card-top">
        <span className={markClassName} aria-hidden="true">
          {icon}
        </span>

        {workout.difficulty && <span className="badge">{workout.difficulty}</span>}
      </div>

      <h3>{workout.name}</h3>

      {resolvedSubtitle && <p className="workout-card-subtitle">{resolvedSubtitle}</p>}

      {resolvedMeta && <p className="catalog-card-meta">{resolvedMeta}</p>}
    </article>
  );
};

export default WorkoutCard;
