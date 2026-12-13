const ActiveWorkoutLeaveView = ({ busy, onResume, onLeaveForMoment, onRestart, onDiscardWorkout }) => (
  <div className="awm-leave">
    <button type="button" className="awm-option" disabled={busy} onClick={onResume}>
      <strong>Resume</strong>
      <span>Go back to the workout.</span>
    </button>

    <button type="button" className="awm-option" disabled={busy} onClick={onLeaveForMoment}>
      <strong>Leave for a moment</strong>
      <span>Hide this window and keep the workout active.</span>
    </button>

    <button type="button" className="awm-option" disabled={busy} onClick={onRestart}>
      <strong>Restart</strong>
      <span>Clear all sets and reset the timer.</span>
    </button>

    <button type="button" className="awm-option is-danger" disabled={busy} onClick={onDiscardWorkout}>
      <strong>Discard workout</strong>
      <span>End without saving. Cannot be undone.</span>
    </button>
  </div>
);

export default ActiveWorkoutLeaveView;
