import ExerciseCard from './ExerciseCard'

const ExerciseList = ({ exercises }) => (
  <div className="exercise-grid">
    {exercises.map((exercise) => (
      <ExerciseCard exercise={exercise} key={exercise.id} />
    ))}
  </div>
)

export default ExerciseList
