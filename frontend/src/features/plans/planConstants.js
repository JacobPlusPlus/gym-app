export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const ALL_MUSCLES = 'All muscles';
export const getMuscleGroup = (exercise) => exercise.muscleGroup || exercise.muscle_group || 'General';
