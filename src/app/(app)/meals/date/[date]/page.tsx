import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { MealCard } from "@/components/meal/meal-card";
import { PageHeader } from "@/components/ui/page-header";
import { formatMealDate, formatMealDay } from "@/lib/meals";
import { getMeals } from "@/lib/meals/db";

type MealsByDatePageProps = {
  params: Promise<{
    date: string;
  }>;
};

export default async function MealsByDatePage({ params }: MealsByDatePageProps) {
  const { date } = await params;
  const meals = await getMeals(date);

  return (
    <main className="space-y-5">
      <Link
        href="/meals"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ink shadow-soft"
        aria-label="Back to meal history"
      >
        <ArrowLeft aria-hidden="true" size={20} />
      </Link>

      <PageHeader eyebrow={formatMealDay(date)} title={formatMealDate(date)} />

      <section className="space-y-3">
        {meals.length > 0 ? (
          meals.map((meal) => <MealCard key={meal.id} meal={meal} />)
        ) : (
          <div className="rounded-lg bg-white/80 p-5 text-sm text-ink/60 shadow-soft">
            No placeholder meals for this date yet.
          </div>
        )}
      </section>
    </main>
  );
}
