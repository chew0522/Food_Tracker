import type { Meal } from "@/types/meal";

export type MealDateGroup = {
  date: string;
  day: string;
  displayDate: string;
  meals: Meal[];
  totalCalories: number;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  timeZone: "UTC",
});

function toUtcDate(date: string) {
  return new Date(`${date}T00:00:00.000Z`);
}

export function formatMealDate(date: string) {
  return dateFormatter.format(toUtcDate(date));
}

export function formatMealDay(date: string) {
  return dayFormatter.format(toUtcDate(date));
}

export function getMealDateLabel(date: string) {
  return `${formatMealDate(date)} - ${formatMealDay(date)}`;
}

export function groupMealsByDate(meals: Meal[]): MealDateGroup[] {
  const groups = new Map<string, Meal[]>();

  meals.forEach((meal) => {
    const group = groups.get(meal.loggedDate) ?? [];
    group.push(meal);
    groups.set(meal.loggedDate, group);
  });

  return Array.from(groups.entries())
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([date, groupMeals]) => ({
      date,
      day: formatMealDay(date),
      displayDate: formatMealDate(date),
      meals: groupMeals,
      totalCalories: groupMeals.reduce((total, meal) => total + meal.calories, 0),
    }));
}
