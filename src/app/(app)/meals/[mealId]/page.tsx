"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Utensils, X } from "lucide-react";

import { itemTotals, sumItems } from "@/lib/meal-items";
import { BackLink } from "@/components/ui/back-link";
import { formatMealDate, formatMealDay } from "@/lib/meals";
import type { Meal } from "@/types/meal";

type MealDetailPageProps = {
  params: Promise<{
    mealId: string;
  }>;
};

export default function MealDetailPage({ params }: MealDetailPageProps) {
  const { mealId } = use(params);
  const router = useRouter();
  const [meal, setMeal] = useState<Meal | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    fetch(`/api/meals/${mealId}`)
      .then((res) => res.json())
      .then((data) => {
        const row = data.meal;
        if (!row) { setLoading(false); return; }

        const eatenAt = new Date(row.eaten_at);
        const useManual = row.use_manual_values;
        const pad = (n: number) => n.toString().padStart(2, "0");

        setMeal({
          id: row.id,
          name: row.title,
          mealType: row.meal_type,
          loggedDate: `${eatenAt.getFullYear()}-${pad(eatenAt.getMonth() + 1)}-${pad(eatenAt.getDate())}`,
          loggedAt: eatenAt.toLocaleTimeString("en-US", {
            hour: "numeric", minute: "2-digit", hour12: true,
          }),
          calories: useManual ? (row.manual_calories ?? 0) : (row.ai_calories ?? 0),
          carbs: useManual ? Number(row.manual_carbs_g ?? 0) : Number(row.ai_carbs_g ?? 0),
          protein: useManual ? Number(row.manual_protein_g ?? 0) : Number(row.ai_protein_g ?? 0),
          fats: useManual ? Number(row.manual_fat_g ?? 0) : Number(row.ai_fat_g ?? 0),
          notes: row.description ?? "",
          photoUrl: row.photoUrl,
          items: row.items ?? [],
        });
        setLoading(false);
      });
  }, [mealId]);

  useEffect(() => {
    if (zoomed) {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setZoomed(false);
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [zoomed]);

  async function handleDelete() {
    if (!confirm("Delete this meal?")) return;
    setDeleting(true);

    const res = await fetch(`/api/meals/${mealId}`, { method: "DELETE" });

    if (res.ok) {
      router.push(`/meals/date/${meal?.loggedDate ?? ""}`);
      router.refresh();
    } else {
      setDeleting(false);
    }
  }

  if (loading) return null;

  if (!meal) {
    return (
      <main className="space-y-6">
        <BackLink href="/meals" label="Back to history" />
        <div className="card p-6 text-center">
          <p className="text-lg font-semibold text-ink">Meal not found</p>
          <p className="mt-1 text-sm text-ink/65">It may have been deleted.</p>
        </div>
      </main>
    );
  }

  const items = meal.items ?? [];
  const totals = sumItems(items);

  return (
    <main className="space-y-6">
      <BackLink href={`/meals/date/${meal.loggedDate}`} label="Back to this day" />

      <section className="space-y-4">
        <button
          type="button"
          className={`flex h-56 w-full items-center justify-center overflow-hidden rounded-xl bg-mist text-ink/35 ${
            meal.photoUrl ? "cursor-zoom-in" : "cursor-default"
          }`}
          onClick={() => meal.photoUrl && setZoomed(true)}
          aria-label={meal.photoUrl ? "View photo full size" : undefined}
        >
          {meal.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={meal.photoUrl} alt={meal.name} className="h-full w-full object-cover" />
          ) : (
            <Utensils aria-hidden="true" size={40} strokeWidth={1.5} />
          )}
        </button>

        <div>
          <h1 className="text-2xl font-semibold text-ink">{meal.name}</h1>
          <p className="mt-1 text-sm text-ink/65">
            {meal.mealType} · {formatMealDay(meal.loggedDate)}, {formatMealDate(meal.loggedDate)} ·{" "}
            {meal.loggedAt}
          </p>
        </div>

        {meal.notes && <p className="text-base leading-7 text-ink/75">{meal.notes}</p>}
      </section>

      <section className="card p-4">
        <h2 className="mb-2 text-base font-semibold text-ink">Nutrition</h2>
        <table className="w-full border-t-2 border-ink text-sm tabular-nums">
          <thead>
            <tr className="border-b border-ink/10 text-xs text-ink/55">
              <th scope="col" className="py-2 text-left font-medium">
                Food
              </th>
              <th scope="col" className="w-11 py-2 text-right font-medium text-carb">
                Carbs
              </th>
              <th scope="col" className="w-12 py-2 text-right font-medium text-protein">
                Protein
              </th>
              <th scope="col" className="w-9 py-2 text-right font-medium text-fat">
                Fat
              </th>
              <th scope="col" className="w-12 py-2 text-right font-medium">
                kcal
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const t = itemTotals(item);
              return (
                <tr key={item.id ?? index} className="border-b border-ink/10 align-top">
                  <td className="py-2 pr-2">
                    <span className="block font-medium text-ink">{item.name}</span>
                    <span className="block text-xs text-ink/55">
                      {item.quantity} × {item.servingLabel}
                    </span>
                  </td>
                  <td className="py-2 text-right text-ink/75">{t.carbs}</td>
                  <td className="py-2 text-right text-ink/75">{t.protein}</td>
                  <td className="py-2 text-right text-ink/75">{t.fats}</td>
                  <td className="py-2 text-right font-medium text-ink">{t.calories}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-ink font-semibold text-ink">
              <td className="py-2">Total</td>
              <td className="py-2 text-right">{totals.carbs}</td>
              <td className="py-2 text-right">{totals.protein}</td>
              <td className="py-2 text-right">{totals.fats}</td>
              <td className="py-2 text-right">{totals.calories}</td>
            </tr>
          </tfoot>
        </table>
        <p className="mt-2 text-xs text-ink/55">Carbs, protein and fat in grams</p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link href={`/meals/${mealId}/edit`} className="btn btn-primary">
          <Pencil aria-hidden="true" size={16} strokeWidth={1.5} />
          Edit
        </Link>
        <button type="button" onClick={handleDelete} disabled={deleting} className="btn btn-danger">
          <Trash2 aria-hidden="true" size={16} strokeWidth={1.5} />
          {deleting ? "Deleting" : "Delete"}
        </button>
      </div>

      {zoomed && meal.photoUrl && (
        <div className="fixed inset-0 z-50 bg-black/90" onClick={() => setZoomed(false)}>
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Close photo"
            className="absolute right-4 top-4 z-10 rounded-full bg-white/20 p-2 text-white"
          >
            <X aria-hidden="true" size={24} strokeWidth={1.5} />
          </button>

          <div className="h-full w-full overflow-auto" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meal.photoUrl} alt={meal.name} className="max-w-none" draggable={false} />
          </div>
        </div>
      )}
    </main>
  );
}
