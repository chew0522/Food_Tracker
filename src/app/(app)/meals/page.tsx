import Link from "next/link";
import { CalendarDays, ChevronRight } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { groupMealsByDate } from "@/lib/meals";
import { getMeals } from "@/lib/meals/db";

export default async function MealHistoryPage() {
  const meals = await getMeals();
  const mealGroups = groupMealsByDate(meals);

  return (
    <main className="space-y-5">
      <PageHeader eyebrow="History" title="Meal history" />

      <section className="space-y-3">
        {mealGroups.map((group) => (
          <Link
            key={group.date}
            href={`/meals/date/${group.date}`}
            className="flex items-center gap-3 rounded-lg bg-white/80 p-4 shadow-soft"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-mist text-herb">
              <CalendarDays aria-hidden="true" size={24} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-herb">
                {group.day}
              </p>
              <h2 className="mt-1 truncate text-lg font-bold text-ink">
                {group.displayDate}
              </h2>
              <p className="mt-1 text-sm text-ink/60">
                {group.meals.length} meals - {group.totalCalories} calories
              </p>
            </div>
            <ChevronRight aria-hidden="true" className="text-ink/35" size={20} />
          </Link>
        ))}
      </section>
    </main>
  );
}
