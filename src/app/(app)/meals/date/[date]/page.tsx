"use client";

import { use, useEffect, useState } from "react";

import { MealCard } from "@/components/meal/meal-card";
import { BackLink } from "@/components/ui/back-link";
import { PageHeader } from "@/components/ui/page-header";
import { formatMealDate, formatMealDay } from "@/lib/meals";
import type { Meal } from "@/types/meal";

type MealsByDatePageProps = {
  params: Promise<{
    date: string;
  }>;
};

export default function MealsByDatePage({ params }: MealsByDatePageProps) {
  const { date } = use(params);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/meals?date=${date}&tzOffset=${new Date().getTimezoneOffset()}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setMeals(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, [date]);

  const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);

  return (
    <main className="space-y-6">
      <BackLink href="/meals" label="Back to history" />

      <PageHeader
        title={formatMealDate(date)}
        subtitle={`${formatMealDay(date)} · ${totalCalories} kcal`}
      />

      <section className="space-y-2">
        {loading && <p className="text-sm text-ink/65">Loading</p>}
        {!loading && meals.length === 0 && (
          <div className="card p-4 text-sm text-ink/65">No meals on this date</div>
        )}
        {meals.map((meal) => (
          <MealCard key={meal.id} meal={meal} />
        ))}
      </section>
    </main>
  );
}
