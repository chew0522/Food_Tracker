"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { groupMealsByDate } from "@/lib/meals";
import type { Meal } from "@/types/meal";

export default function MealHistoryPage() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/meals?tzOffset=${new Date().getTimezoneOffset()}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setMeals(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, []);

  const mealGroups = groupMealsByDate(meals);

  return (
    <main className="space-y-6">
      <PageHeader title="History" subtitle="Your last 7 days" />

      <section className="space-y-2">
        {loading && <p className="text-sm text-ink/65">Loading</p>}
        {!loading && mealGroups.length === 0 && (
          <div className="card p-4 text-sm text-ink/65">No meals logged yet</div>
        )}
        {mealGroups.map((group) => (
          <Link
            key={group.date}
            href={`/meals/date/${group.date}`}
            className="card flex items-center gap-3 p-4 transition-colors hover:bg-mist/50"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink/65">{group.day}</p>
              <h2 className="truncate text-base font-medium text-ink">{group.displayDate}</h2>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold tabular-nums text-ink">{group.totalCalories}</p>
              <p className="text-xs text-ink/55">
                kcal · {group.meals.length} {group.meals.length === 1 ? "meal" : "meals"}
              </p>
            </div>
            <ChevronRight aria-hidden="true" className="text-ink/35" size={20} strokeWidth={1.5} />
          </Link>
        ))}
      </section>
    </main>
  );
}
