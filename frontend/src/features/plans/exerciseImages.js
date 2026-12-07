const images = import.meta.glob('../../assets/exercises/*.jpg', {
  eager: true,
  import: 'default',
  query: '?url',
});

export const getExerciseImage = (exercise) =>
  exercise?.image ? images[`../../assets/exercises/${exercise.image}`] : undefined;
