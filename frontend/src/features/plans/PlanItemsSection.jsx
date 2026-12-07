const PlanRowBase = ({ index, name, muscleGroup, children }) => (
  <div className="pm-row">
    <span className="pm-num">{index + 1}</span>
    <span className="pm-row-info">
      <strong>{name}</strong>
      <small>{muscleGroup}</small>
    </span>
    {children}
  </div>
);

const PlanItemsView = ({ items }) => {
  if (!items.length) {
    return (
      <div className="pm-panel">
        <div className="pm-empty">
          <p>This plan has no exercises.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pm-panel">
      {items.map((item, index) => (
        <PlanRowBase key={item.key} index={index} name={item.name} muscleGroup={item.muscleGroup}>
          <span className="pm-sets">
            {item.sets} × {item.reps}
          </span>
        </PlanRowBase>
      ))}
    </div>
  );
};

const PlanItemsEditor = ({ items, error, onChange, onRemove, onAdd }) => (
  <div className="pm-panel">
    {items.map((item, index) => (
      <PlanRowBase key={item.key} index={index} name={item.name} muscleGroup={item.muscleGroup}>
        <label className="pm-mini">
          <span>Sets</span>
          <input
            className="pm-input"
            type="number"
            min="1"
            max="20"
            inputMode="numeric"
            value={item.sets}
            onChange={(e) => onChange(item.key, 'sets', e.target.value)}
          />
        </label>

        <label className="pm-mini">
          <span>Reps</span>
          <input
            className="pm-input"
            type="text"
            maxLength={8}
            placeholder="8-10"
            value={item.reps}
            onChange={(e) => onChange(item.key, 'reps', e.target.value)}
          />
        </label>

        <button
          type="button"
          className="pm-remove"
          aria-label={`Remove ${item.name}`}
          onClick={() => onRemove(item.key)}
        >
          ×
        </button>
      </PlanRowBase>
    ))}

    <button type="button" className="pm-add-btn" onClick={onAdd}>
      + Add exercises
    </button>

    {error && (
      <small className="pm-error" role="alert">
        {error}
      </small>
    )}
  </div>
);

export { PlanItemsView, PlanItemsEditor };
