const exerciseImages = import.meta.glob('../assets/exercises/*.jpg', {
  eager: true,
  import: 'default',
  query: '?url',
})

const ExerciseCard = ({ exercise }) => {
  const image = exerciseImages[`../assets/exercises/${exercise.image}`]

  return (
    <article className="card">
      <div className="exercise-card-top">
        {image ? (
          <span className="exercise-mark">
            <img src={image} alt="" />
          </span>
        ) : (
          <span className="exercise-mark exercise-mark-placeholder" aria-hidden="true">
            {exercise.name.slice(0, 1)}
          </span>
        )}
        <span className="badge">{exercise.difficulty}</span>
      </div>

      <h2>{exercise.name}</h2>
      <p className="exercise-meta">
        <span>{exercise.muscleGroup}</span>
        <span>{exercise.equipment}</span>
      </p>
    </article>
  )
}

export default ExerciseCard
