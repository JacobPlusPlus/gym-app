const EmptyState = ({ title, message, actionLabel, onAction, role = 'status' }) => (
  <section className="empty-state" role={role}>
    <h2>{title}</h2>
    <p>{message}</p>
    {onAction && (
      <button className="btn btn-primary" type="button" onClick={onAction}>
        {actionLabel}
      </button>
    )}
  </section>
)

export default EmptyState
