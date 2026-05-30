export function calculateDefaultTarget(weight: number) {
  return Math.round(weight * 1.5);
}

export function calculateCaloriesTarget(
  carbs: number,
  protein: number,
  fats: number,
) {
  return carbs * 4 + protein * 4 + fats * 9;
}

export function calculateTargetCarbs(weight: number, multiplier: number) {
  return Math.round(weight * multiplier);
}

export function calculateTargetProtein(weight: number, multiplier: number) {
  return Math.round(weight * multiplier);
}

export function getExerciseMultipliers(
  exerciseToday: boolean,
): { carbs: number; protein: number } {
  return exerciseToday
    ? { carbs: 2.0, protein: 2.0 }
    : { carbs: 1.5, protein: 1.5 };
}
