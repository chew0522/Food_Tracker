"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Pencil,
  Trash2,
  Utensils,
  X,
} from "lucide-react";

import { getMealTypeTagClasses } from "@/lib/meal-types";
import { getMealDateLabel } from "@/lib/meals";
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
      <main className="space-y-5">
        <Link
          href="/meals"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ink shadow-soft"
          aria-label="Back to meal history"
        >
          <ArrowLeft aria-hidden="true" size={20} />
        </Link>
        <div className="rounded-lg bg-white/80 p-8 text-center text-ink/60 shadow-soft">
          <p className="text-lg font-bold">Meal not found</p>
          <p className="mt-2 text-sm">This meal may have been deleted.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="space-y-5">
      <Link
        href={`/meals/date/${meal.loggedDate}`}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ink shadow-soft"
        aria-label="Back to meals for this date"
      >
        <ArrowLeft aria-hidden="true" size={20} />
      </Link>

      <section className="space-y-4 rounded-lg bg-white/80 p-5 shadow-soft">
        <div
          className="flex h-40 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-mist text-herb"
          onClick={() => meal.photoUrl && setZoomed(true)}
        >
          {meal.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={meal.photoUrl}
              alt={meal.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <Utensils aria-hidden="true" size={42} />
          )}
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-herb">
            {meal.mealType}
          </p>
          <h1 className="mt-2 text-3xl font-bold text-ink">{meal.name}</h1>
        </div>
        <div className="flex items-center gap-2 text-sm text-ink/60">
          <Clock aria-hidden="true" size={17} />
          {getMealDateLabel(meal.loggedDate)} - {meal.loggedAt}
        </div>
        <p className="leading-7 text-ink/70">{meal.notes}</p>
      </section>

      <section className="grid grid-cols-3 gap-3">
        <MacroBox label="Carbs" value={`${meal.carbs}g`} />
        <MacroBox label="Protein" value={`${meal.protein}g`} />
        <MacroBox label="Fats" value={`${meal.fats}g`} />
      </section>

      <section className="grid grid-cols-2 gap-3">
        <MacroBox label="Calories" value={`${meal.calories}`} />
        <MacroBox label="Meal type">
          <span
            className={`rounded-full px-3 py-1 text-sm font-bold ${getMealTypeTagClasses(meal.mealType)}`}
          >
            {meal.mealType}
          </span>
        </MacroBox>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link
          href={`/meals/${mealId}/edit`}
          className="flex items-center justify-center gap-2 rounded-lg bg-herb px-4 py-4 text-sm font-semibold text-white shadow-soft"
        >
          <Pencil aria-hidden="true" size={18} />
          Edit
        </Link>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center justify-center gap-2 rounded-lg bg-tomato px-4 py-4 text-sm font-semibold text-white shadow-soft disabled:opacity-50"
        >
          <Trash2 aria-hidden="true" size={18} />
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>

      {/* Photo fullscreen view */}
      {zoomed && meal.photoUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute right-4 top-4 z-10 rounded-full bg-white/20 p-2 text-white"
          >
            <X aria-hidden="true" size={24} />
          </button>

          <div
            className="h-full w-full overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={meal.photoUrl}
              alt={meal.name}
              className="max-w-none"
              draggable={false}
            />
          </div>
        </div>
      )}
    </main>
  );
}

function MacroBox({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-white/70 p-3 text-center">
      <p className="text-xs font-semibold text-ink/50">{label}</p>
      {children ?? <p className="mt-1 text-lg font-bold text-ink">{value}</p>}
    </div>
  );
}
