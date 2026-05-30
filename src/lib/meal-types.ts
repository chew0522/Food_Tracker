import type { MealType } from "@/types/meal";

const greenMealTypes: MealType[] = ["Breakfast", "Lunch", "Dinner"];

export function getMealTypeTagClasses(mealType: MealType) {
  return greenMealTypes.includes(mealType)
    ? "bg-herb/10 text-herb"
    : "bg-tomato/10 text-tomato";
}
