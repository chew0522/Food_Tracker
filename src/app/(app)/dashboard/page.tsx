"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Camera, BarChart3, Dumbbell, Flame, Settings } from "lucide-react";

import { MealCard } from "@/components/meal/meal-card";
import { PageHeader } from "@/components/ui/page-header";
import type { DailyLog, Meal } from "@/types/meal";

export default function DashboardPage() {
  const [log, setLog] = useState<DailyLog | null>(null);
  const [todayMeals, setTodayMeals] = useState<Meal[]>([]);
  const [saving, setSaving] = useState(false);
  const [defaultMultipliers, setDefaultMultipliers] = useState({ carbs: 1.5, protein: 1.5 });
  const [displayName, setDisplayName] = useState("");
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

  const fetchData = useCallback(async () => {
    const today = getLocalDate();
    const tzOffset = new Date().getTimezoneOffset();

    const [logRes, mealsRes, profileRes] = await Promise.all([
      fetch(`/api/daily-logs?date=${today}&tzOffset=${tzOffset}`),
      fetch(`/api/meals?date=${today}&tzOffset=${tzOffset}`),
      fetch("/api/profile"),
    ]);

    if (logRes.ok) {
      setLog(await logRes.json());
    }

    if (mealsRes.ok) {
      setTodayMeals(await mealsRes.json());
    }

    if (profileRes.ok) {
      const p = await profileRes.json();
      setDefaultMultipliers({
        carbs: Number(p.defaultCarbsMultiplier ?? 1.5),
        protein: Number(p.defaultProteinMultiplier ?? 1.5),
      });
      setDisplayName(p.displayName ?? "");
      if (p.weightValue) {
        setCurrentWeight({ weight: p.weightValue, unit: p.weightUnit ?? "kg", loggedAt: new Date().toISOString() });
      }
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  const latestMeals = todayMeals.slice(0, 2);
  const mealsLogged = todayMeals.length;

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow={todayFormatted}
        title={`Good day${displayName ? `, ${displayName}` : ""}`}
        action={
          <Link
            href="/settings"
            aria-label="Open settings"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-herb text-white shadow-soft"
          >
            <Settings aria-hidden="true" size={22} />
          </Link>
        }
      />

      {/* Daily log targets */}
      <section className="space-y-4 rounded-lg bg-white/80 p-4 shadow-soft">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">Daily targets</h2>
          <button
            onClick={toggleExercise}
            disabled={saving}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              log?.exerciseToday
                ? "bg-citrus/20 text-citrus"
                : "bg-mist text-ink/50"
            }`}
          >
            <Dumbbell aria-hidden="true" size={14} />
            {log?.exerciseToday ? "Exercise today" : "No exercise"}
          </button>
        </div>

        {log && log.targetCarbsG == null && (
          <div className="rounded-lg bg-mist/80 p-3 text-center text-sm text-ink/60">
            Set your weight in{" "}
            <Link href="/settings" className="font-semibold text-herb underline">
              Settings
            </Link>{" "}
            to see custom targets.
          </div>
        )}

        {log && log.targetCarbsG != null && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-3">
                <MacroProgress
                  label="Carbs"
                  current={log.totalCarbsG}
                  target={log.targetCarbsG}
                  unit="g"
                />
                <MacroProgress
                  label="Protein"
                  current={log.totalProteinG}
                  target={log.targetProteinG}
                  unit="g"
                />
                <MacroProgress
                  label="Fats"
                  current={log.totalFatG}
                  target={log.targetFatG}
                  unit="g"
                />
              </div>

              <CaloriesDonut
                current={log.totalCalories}
                target={log.targetCalories}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-ink/50">
              <span>
                Multipliers: C {log.carbsMultiplier}x &middot; P{" "}
                {log.proteinMultiplier}x
              </span>
              <span>
                {mealsLogged} meal{mealsLogged !== 1 ? "s" : ""} logged
              </span>
            </div>
          </>
        )}
      </section>

      {/* Quick log */}
      <section className="rounded-lg bg-white/80 p-4 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">Quick log</h2>
            <p className="text-sm text-ink/60">Start with a note or photo.</p>
          </div>
          <Camera aria-hidden="true" className="text-herb" size={24} />
        </div>
        <Link
          href="/meals/add"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-herb px-4 py-3 text-sm font-semibold text-white"
        >
          <Flame aria-hidden="true" size={18} />
          Add a meal
        </Link>
      </section>

      {/* Weight tracker */}
      {currentWeight && (
        <Link
          href="/settings/weight/history"
          className="flex items-center justify-between rounded-lg bg-white/80 p-4 shadow-soft"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-herb/10 text-herb">
              <BarChart3 aria-hidden="true" size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">Weight</p>
              <p className="text-xs text-ink/60">View history</p>
            </div>
          </div>
          <p className="text-lg font-bold text-ink">
            {currentWeight.weight}
            <span className="ml-1 text-sm font-medium text-ink/40">
              {currentWeight.unit}
            </span>
          </p>
        </Link>
      )}

      {/* Recent meals */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Recent meals</h2>
          <Link href="/meals" className="text-sm font-semibold text-herb">
            View all
          </Link>
        </div>
        {latestMeals.length > 0 ? (
          latestMeals.map((meal) => (
            <MealCard key={meal.id} meal={meal} />
          ))
        ) : (
          <div className="rounded-lg bg-white/80 p-5 text-sm text-ink/60 shadow-soft">
            No meals logged today yet.
          </div>
        )}
      </section>
    </main>
  );
}

type MacroProgressProps = {
  label: string;
  current: number;
  target: number | null;
  unit: string;
};

function MacroProgress({ label, current, target, unit }: MacroProgressProps) {
  const pct = target && target > 0 ? Math.round((current / target) * 100) : 0;
  const isOver = pct >= 100;
  const color = isOver ? "#C2412D" : "#246B52";
  const clamped = Math.min(pct, 100);

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="flex items-center gap-4 rounded-lg bg-mist/80 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase text-ink/50">{label}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-ink" style={{ color }}>
            {current}{unit}
          </span>
          {target != null && (
            <span className="text-base text-ink/40">/ {target}{unit}</span>
          )}
        </div>
      </div>

      {target != null && target > 0 && (
        <div className="relative shrink-0" style={{ width: 56, height: 56 }}>
          <svg width="56" height="56" viewBox="0 0 56 56">
            <circle
              cx="28"
              cy="28"
              r={radius}
              fill="none"
              stroke="#E7ECE9"
              strokeWidth="6"
            />
            <circle
              cx="28"
              cy="28"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform="rotate(-90 28 28)"
              className="transition-all duration-500"
            />
            <text
              x="28"
              y="28"
              textAnchor="middle"
              dominantBaseline="central"
              fill={color}
              fontSize="12"
              fontWeight="bold"
            >
              {pct}%
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}

type CaloriesDonutProps = {
  current: number;
  target: number | null;
};

function CaloriesDonut({ current, target }: CaloriesDonutProps) {
  const pct = target && target > 0 ? Math.round((current / target) * 100) : 0;
  const isOver = pct >= 100;
  const color = isOver ? "#C2412D" : "#246B52";
  const clamped = Math.min(pct, 100);

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col rounded-lg bg-mist/80 px-4 py-3">
      <p className="text-xs font-semibold uppercase text-ink/50">Calories</p>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-base font-bold text-ink" style={{ color }}>
          {current}
        </span>
        {target != null && (
          <span className="text-base text-ink/40">/ {target}</span>
        )}
      </div>

      {target != null && target > 0 ? (
        <div className="mt-3 self-center">
          <div className="relative" style={{ width: 120, height: 120 }}>
            <svg width="120" height="120" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="#E7ECE9"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                transform="rotate(-90 60 60)"
                className="transition-all duration-500"
              />
              <text
                x="60"
                y="60"
                textAnchor="middle"
                dominantBaseline="central"
                fill={color}
                fontSize="20"
                fontWeight="bold"
              >
                {pct}%
              </text>
            </svg>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-1 items-center justify-center">
          <p className="text-xs text-ink/40">
            Set a calorie target in{" "}
            <Link href="/settings" className="font-semibold text-herb underline">
              Settings
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
