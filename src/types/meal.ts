export const mealTypes = [
  "Breakfast",
  "Brunch",
  "Lunch",
  "Tea Time",
  "Dinner",
  "Supper",
  "Snack",
  "Drink",
  "Dessert",
  "Other",
] as const;

export type MealType =
  (typeof mealTypes)[number];

export type Meal = {
  id: string;
  name: string;
  mealType: MealType;
  loggedDate: string;
  loggedAt: string;
  calories: number;
  carbs: number;
  protein: number;
  fats: number;
  notes: string;
  photoUrl?: string;
};

export type DailyLog = {
  id: string;
  userId: string;
  date: string;
  exerciseToday: boolean;
  carbsMultiplier: number;
  proteinMultiplier: number;
  targetCarbsG: number | null;
  targetProteinG: number | null;
  targetFatG: number;
  targetCalories: number | null;
  totalCarbsG: number;
  totalProteinG: number;
  totalFatG: number;
  totalCalories: number;
  createdAt: string;
  updatedAt: string;
};
