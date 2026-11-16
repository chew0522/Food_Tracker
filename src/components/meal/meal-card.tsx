import Link from "next/link";
import { Utensils } from "lucide-react";

import { MacroLine } from "@/components/meal/macro-line";
import type { Meal } from "@/types/meal";

type MealCardProps = {
  meal: Meal;
};

function formatLocalTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function MealCard({ meal }: MealCardProps) {
  return (
    <Link
      href={`/meals/${meal.id}`}
      className="card flex items-center gap-3 p-3 transition-colors hover:bg-mist/50"
    >
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-mist text-ink/35">
        {meal.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={meal.photoUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <Utensils aria-hidden="true" size={22} strokeWidth={1.5} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-medium text-ink">{meal.name}</p>
        <p className="text-sm text-ink/65">
          {formatLocalTime(meal.loggedAt)} · {meal.mealType}
        </p>
        <MacroLine carbs={meal.carbs} protein={meal.protein} fats={meal.fats} />
      </div>
      <div className="shrink-0 text-right">
        <p className="text-lg font-semibold tabular-nums text-ink">{meal.calories}</p>
        <p className="text-xs text-ink/55">kcal</p>
      </div>
    </Link>
  );
}
