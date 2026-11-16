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

export type MealItem = {
  id?: string;
  foodId?: string | null;
  name: string;
  servingLabel: string;
  /** Number of servings eaten. Macros below are per ONE serving. */
  quantity: number;
  carbs: number;
  protein: number;
  fats: number;
};

export type FoodLibraryItem = {
  id: string;
  name: string;
  servingLabel: string;
  carbs: number;
  protein: number;
  fats: number;
};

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
  items?: MealItem[];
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
