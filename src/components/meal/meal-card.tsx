import Link from "next/link";
import { ChevronRight, Utensils } from "lucide-react";

import { getMealTypeTagClasses } from "@/lib/meal-types";
import { getMealDateLabel } from "@/lib/meals";
import type { Meal } from "@/types/meal";

type MealCardProps = {
  meal: Meal;
};

export function MealCard({ meal }: MealCardProps) {
  function formatLocalTime(iso: string) {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", {
      hour: "numeric", minute: "2-digit", hour12: true,
    });
  }

  return (
    <Link
      href={`/meals/${meal.id}`}
      className="flex items-center gap-3 rounded-lg bg-white/80 p-3 shadow-soft"
    >
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-mist text-herb">
        <Utensils aria-hidden="true" size={24} />
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <p className="truncate text-base font-bold text-ink">{meal.name}</p>
        <p className="text-sm text-ink/60">
          {getMealDateLabel(meal.loggedDate)} - {formatLocalTime(meal.loggedAt)}
        </p>
        <div className="grid grid-cols-3 gap-2 text-center">
          <MacroValue label="Carbs" value={`${meal.carbs}g`} />
          <MacroValue label="Protein" value={`${meal.protein}g`} />
          <MacroValue label="Fats" value={`${meal.fats}g`} />
        </div>
        <div className="grid grid-cols-2 gap-2 text-center">
          <MacroValue label="Calories" value={`${meal.calories}`} />
          <MealTypeValue mealType={meal.mealType} />
        </div>
      </div>
      <ChevronRight aria-hidden="true" className="text-ink/35" size={20} />
    </Link>
  );
}

type MacroValueProps = {
  label: string;
  value: string;
};

function MacroValue({ label, value }: MacroValueProps) {
  return (
    <div className="rounded-lg bg-mist/70 px-2 py-2">
      <p className="text-[11px] font-semibold uppercase text-ink/50">{label}</p>
      <p className="mt-1 truncate text-sm font-bold text-ink">{value}</p>
    </div>
  );
}

function MealTypeValue({ mealType }: Pick<Meal, "mealType">) {
  return (
    <div className="rounded-lg bg-mist/70 px-2 py-2">
      <p className="text-[11px] font-semibold uppercase text-ink/50">
        Meal type
      </p>
      <p
        className={`mt-1 truncate rounded-full px-2 py-1 text-xs font-bold ${getMealTypeTagClasses(
          mealType,
        )}`}
      >
        {mealType}
      </p>
    </div>
  );
}
