const exerciseDescriptions = {
  'Barbell Back Squat': {
    description: 'Compound lower-body lift that builds strength across the quadriceps, glutes, and core.',
    muscles: ['Quadriceps', 'Glutes', 'Core'],
    secondaryMuscles: ['Hamstrings', 'Lower back'],
    instructions: [
      'Position the barbell across your upper back and grip it firmly.',
      'Stand with feet roughly shoulder-width apart and brace your core.',
      'Push your hips back and bend your knees while keeping your chest lifted.',
      'Lower to a controlled depth without losing torso posture.',
      'Drive through your feet to stand back up.',
    ],
    tips: [
      'Inhale and brace on the way down, then exhale as you drive up.',
      'Keep your knees tracking in line with your toes.',
    ],
    mistakes: ['Rounding the lower back at the bottom.', 'Letting knees cave inward.', 'Lifting heels off the floor.'],
  },

  'Barbell Deadlift': {
    description: 'Posterior-chain compound lift developing strength in the glutes, hamstrings, and back.',
    muscles: ['Glutes', 'Hamstrings', 'Back'],
    secondaryMuscles: ['Core', 'Forearms'],
    instructions: [
      'Stand with the bar over mid-foot and feet hip- to shoulder-width apart.',
      'Hinge and grip the bar just outside your shins.',
      'Brace your core, keep your spine neutral, and take slack out of the bar.',
      'Push through the floor and extend hips and knees together to lock out.',
      'Lower the bar under control back to the floor.',
    ],
    tips: [
      'Brace before the pull and exhale smoothly once locked out at the top.',
      'Keep the bar close to your legs throughout the lift.',
    ],
    mistakes: [
      'Rounding the lower back.',
      'Letting the bar drift away from the body.',
      'Jerking the weight off the floor.',
    ],
  },

  'Barbell Bench Press': {
    description: 'Upper-body pressing movement focused on chest strength, triceps, and anterior deltoids.',
    muscles: ['Chest', 'Triceps'],
    secondaryMuscles: ['Front deltoids'],
    instructions: [
      'Lie on the bench with eyes under the bar, shoulder blades retracted, and feet planted.',
      'Grip the bar slightly wider than shoulder-width and unrack over your chest.',
      'Lower the bar under control toward your mid-chest.',
      'Press back up to lockout while keeping upper-back tension.',
    ],
    tips: [
      'Inhale while lowering the bar and exhale as you press up.',
      'Keep wrists stacked cleanly over your forearms.',
    ],
    mistakes: ['Bouncing the bar off the chest.', 'Lifting hips off the bench.', 'Flaring elbows excessively.'],
  },

  'Overhead Press': {
    description: 'Strict vertical press that builds shoulder strength, stability, and triceps lockout power.',
    muscles: ['Shoulders', 'Triceps'],
    secondaryMuscles: ['Core', 'Upper chest'],
    instructions: [
      'Start with the bar racked on your upper chest and front shoulders.',
      'Brace glutes and core to keep your torso steady.',
      'Press the bar overhead while moving your head slightly back, then through.',
      'Lower the bar under control back to the starting position.',
    ],
    tips: [
      'Brace and inhale at the start, then exhale as you press overhead.',
      'Keep ribs tucked to protect the lower back.',
    ],
    mistakes: ['Leaning excessively backward.', 'Using leg drive when aiming for a strict press.'],
  },

  'Dumbbell Bicep Curl': {
    description: 'Isolation arm exercise focused on developing the biceps with controlled elbow flexion.',
    muscles: ['Biceps'],
    secondaryMuscles: ['Forearms'],
    instructions: [
      'Stand tall holding dumbbells at your sides with palms forward or neutral.',
      'Keep your elbows close to your torso.',
      'Curl the weights up without swinging and lower slowly to full extension.',
    ],
    tips: ['Exhale on the curl and inhale during the controlled lowering phase.'],
    mistakes: ['Swinging the torso for momentum.', 'Moving elbows far forward.'],
  },

  'Hammer Curl': {
    description: 'Neutral-grip curl targeting the brachialis, forearms, and long head of the biceps.',
    muscles: ['Brachialis', 'Forearms'],
    secondaryMuscles: ['Biceps'],
    instructions: [
      'Hold dumbbells with palms facing each other and elbows by your sides.',
      'Curl upward while keeping wrists neutral and elbows steady.',
      'Lower under control back to the starting position.',
    ],
    tips: ['Keep breathing steady and avoid twisting your wrists at the top.'],
    mistakes: ['Using body swing to lift heavier dumbbells.', 'Cutting the lowering phase short.'],
  },

  'Pull-Up': {
    description: 'Bodyweight vertical pull that develops lat width, upper-back strength, and biceps.',
    muscles: ['Latissimus dorsi', 'Upper back'],
    secondaryMuscles: ['Biceps', 'Forearms', 'Core'],
    instructions: [
      'Grip the bar slightly wider than shoulder-width and hang with engaged shoulders.',
      'Pull your chest toward the bar by driving elbows down and back.',
      'Lower under control until arms are straight.',
    ],
    tips: ['Exhale on the way up and inhale as you lower yourself down.'],
    mistakes: ['Swinging or kipping through reps.', 'Incomplete range of motion at the bottom or top.'],
  },

  'Romanian Deadlift': {
    description: 'Hip-hinge movement targeting the hamstrings and glutes with a controlled stretch.',
    muscles: ['Hamstrings', 'Glutes'],
    secondaryMuscles: ['Lower back', 'Core'],
    instructions: [
      'Hold the barbell at hip height with a soft knee bend and neutral spine.',
      'Push your hips back while keeping the bar close to your thighs.',
      'Lower until you feel a firm hamstring stretch with a flat back, then drive hips forward.',
    ],
    tips: ['Inhale as you hinge back and exhale as you return upright.'],
    mistakes: ['Rounding the lower back.', 'Letting the bar drift away from your legs.'],
  },
};

export default exerciseDescriptions;
