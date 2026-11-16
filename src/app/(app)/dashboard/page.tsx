"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Settings } from "lucide-react";

import { MealCard } from "@/components/meal/meal-card";
import { PageHeader } from "@/components/ui/page-header";
import type { DailyLog, Meal } from "@/types/meal";

export default function DashboardPage() {
  const [log, setLog] = useState<DailyLog | null>(null);
  const [todayMeals, setTodayMeals] = useState<Meal[]>([]);
  const [saving, setSaving] = useState(false);
  const [defaultMultipliers, setDefaultMultipliers] = useState({ carbs: 1.5, protein: 1.5 });
  const [currentWeight, setCurrentWeight] = useState<{ weight: number; unit: string; loggedAt: string } | null>(null);

  function getLocalDate() {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const today = getLocalDate();
      const tzOffset = new Date().getTimezoneOffset();

      const [logRes, mealsRes, profileRes] = await Promise.all([
        fetch(`/api/daily-logs?date=${today}&tzOffset=${tzOffset}`),
        fetch(`/api/meals?date=${today}&tzOffset=${tzOffset}`),
        fetch("/api/profile"),
      ]);

      const logData = logRes.ok ? await logRes.json() : null;
      const mealsData = mealsRes.ok ? await mealsRes.json() : null;
      const p = profileRes.ok ? await profileRes.json() : null;
      if (cancelled) return;

      if (logData) setLog(logData);
      if (mealsData) setTodayMeals(mealsData);

      if (p) {
        setDefaultMultipliers({
          carbs: Number(p.defaultCarbsMultiplier ?? 1.5),
          protein: Number(p.defaultProteinMultiplier ?? 1.5),
        });
        if (p.weightValue) {
          setCurrentWeight({ weight: p.weightValue, unit: p.weightUnit ?? "kg", loggedAt: new Date().toISOString() });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleExercise() {
    if (!log || saving) return;
    setSaving(true);

    const exerciseToday = !log.exerciseToday;
    const newMultipliers = exerciseToday
      ? { carbsMultiplier: 2.0, proteinMultiplier: 2.0 }
      : { carbsMultiplier: defaultMultipliers.carbs, proteinMultiplier: defaultMultipliers.protein };

    const res = await fetch("/api/daily-logs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        exerciseToday,
        ...newMultipliers,
        tzOffset: new Date().getTimezoneOffset(),
      }),
    });

    if (res.ok) {
      const updated = await res.json();
      setLog(updated);
    }

    setSaving(false);
  }

  const latestMeals = todayMeals.slice(0, 3);
  const mealsLogged = todayMeals.length;

  const calorieTarget = log?.targetCalories ?? null;
  const eaten = log?.totalCalories ?? 0;
  const remaining = calorieTarget != null ? calorieTarget - eaten : null;
  const overTarget = remaining != null && remaining < 0;
  const caloriePct =
    calorieTarget && calorieTarget > 0 ? Math.min(100, (eaten / calorieTarget) * 100) : 0;

  return (
    <main className="space-y-6">
      <PageHeader
        title={todayFormatted}
        subtitle={`${mealsLogged} ${mealsLogged === 1 ? "meal" : "meals"} logged`}
        action={
          <Link
            href="/settings"
            aria-label="Open settings"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-white text-ink transition-colors hover:bg-mist"
          >
            <Settings aria-hidden="true" size={20} strokeWidth={1.5} />
          </Link>
        }
      />

      <section className="card space-y-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">Today</h2>
          <button
            type="button"
            role="switch"
            aria-checked={!!log?.exerciseToday}
            onClick={toggleExercise}
            disabled={saving || !log}
            className="flex items-center gap-2 text-sm text-ink/65 disabled:opacity-50"
          >
            Training day
            <span
              className={`relative inline-block h-6 w-10 rounded-full transition-colors ${
                log?.exerciseToday ? "bg-herb" : "bg-ink/20"
              }`}
            >
              <span
                className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  log?.exerciseToday ? "translate-x-4" : ""
                }`}
              />
            </span>
          </button>
        </div>

        {log && log.targetCarbsG == null && (
          <div className="rounded-lg bg-mist p-3 text-sm text-ink/65">
            Add your weight in{" "}
            <Link href="/settings/weight" className="font-medium text-herb underline">
              Settings
            </Link>{" "}
            to see daily targets.
          </div>
        )}

        {log && log.targetCarbsG != null && (
          <>
            <div>
              {remaining != null ? (
                <>
                  <p
                    className={`text-5xl font-semibold tabular-nums ${
                      overTarget ? "text-tomato" : "text-ink"
                    }`}
                  >
                    {Math.abs(remaining)}
                  </p>
                  <p className="mt-1 text-sm text-ink/65">
                    kcal {overTarget ? "over" : "left"} · {eaten} eaten of {calorieTarget}
                  </p>
                  <div className="mt-3 h-2 rounded-full bg-mist">
                    <div
                      className={`h-full rounded-full transition-[width] duration-500 ${
                        overTarget ? "bg-tomato" : "bg-herb"
                      }`}
                      style={{ width: `${caloriePct}%` }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <p className="text-5xl font-semibold tabular-nums text-ink">{eaten}</p>
                  <p className="mt-1 text-sm text-ink/65">kcal eaten</p>
                </>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 border-t-2 border-ink pt-4">
              <MacroDonut
                label="Carbs"
                colorClass="text-carb"
                dotClass="bg-carb"
                current={log.totalCarbsG}
                target={log.targetCarbsG}
              />
              <MacroDonut
                label="Protein"
                colorClass="text-protein"
                dotClass="bg-protein"
                current={log.totalProteinG}
                target={log.targetProteinG}
              />
              <MacroDonut
                label="Fats"
                colorClass="text-fat"
                dotClass="bg-fat"
                current={log.totalFatG}
                target={log.targetFatG}
              />
            </div>

            <p className="text-xs text-ink/55">
              Targets use {log.carbsMultiplier}× carbs and {log.proteinMultiplier}× protein per{" "}
              {currentWeight?.unit ?? "kg"} of body weight
            </p>
          </>
        )}
      </section>

      {currentWeight && (
        <Link
          href="/settings/weight/history"
          className="card flex items-center justify-between p-4 transition-colors hover:bg-mist/50"
        >
          <div>
            <p className="text-base font-medium text-ink">Weight</p>
            <p className="text-sm text-ink/65">View history</p>
          </div>
          <div className="flex items-center gap-2">
            <p className="text-lg font-semibold tabular-nums text-ink">
              {currentWeight.weight}
              <span className="ml-1 text-sm font-normal text-ink/55">{currentWeight.unit}</span>
            </p>
            <ChevronRight aria-hidden="true" className="text-ink/35" size={20} strokeWidth={1.5} />
          </div>
        </Link>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Today&apos;s meals</h2>
          <Link href="/meals" className="text-sm font-medium text-herb">
            View all
          </Link>
        </div>
        {latestMeals.length > 0 ? (
          <div className="space-y-2">
            {latestMeals.map((meal) => (
              <MealCard key={meal.id} meal={meal} />
            ))}
          </div>
        ) : (
          <div className="card p-4 text-sm text-ink/65">
            No meals logged today.{" "}
            <Link href="/meals/add" className="font-medium text-herb">
              Add a meal
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}

type MacroDonutProps = {
  label: string;
  colorClass: string;
  dotClass: string;
  current: number;
  target: number | null;
};

const fmt = (n: number) => `${Math.round(n * 10) / 10}`;

function MacroDonut({ label, colorClass, dotClass, current, target }: MacroDonutProps) {
  const pct = target && target > 0 ? Math.round((current / target) * 100) : 0;
  const clamped = Math.min(pct, 100);

  const size = 88;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center text-center">
      <div className={`relative ${colorClass}`} style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.15"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            className="transition-[stroke-dashoffset] duration-500"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-base font-semibold tabular-nums text-ink">
          {pct}%
        </span>
      </div>
      <p className="mt-2 flex items-center gap-1 text-sm font-medium text-ink">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dotClass}`} />
        {label}
      </p>
      <p className="text-xs tabular-nums text-ink/65">
        {fmt(current)}
        {target != null ? ` / ${target}` : ""} g
      </p>
    </div>
  );
}
