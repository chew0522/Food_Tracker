"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { EditActions } from "@/components/settings/edit-actions";

export function MultipliersEditForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [carbsMultiplier, setCarbsMultiplier] = useState(1.5);
  const [proteinMultiplier, setProteinMultiplier] = useState(1.5);

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        setCarbsMultiplier(Number(data.defaultCarbsMultiplier ?? 1.5));
        setProteinMultiplier(Number(data.defaultProteinMultiplier ?? 1.5));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleSave() {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        defaultCarbsMultiplier: carbsMultiplier,
        defaultProteinMultiplier: proteinMultiplier,
      }),
    });

    if (res.ok) {
      router.push("/settings");
      router.refresh();
    }
  }

  if (loading) return null;

  return (
    <EditActions onSave={handleSave}>
      <section className="space-y-4 rounded-lg bg-white/80 p-4 shadow-soft">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-ink">
            Carbs multiplier
          </span>
          <input
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={carbsMultiplier}
            onChange={(event) => setCarbsMultiplier(event.target.valueAsNumber || 0)}
            className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-ink">
            Protein multiplier
          </span>
          <input
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={proteinMultiplier}
            onChange={(event) => setProteinMultiplier(event.target.valueAsNumber || 0)}
            className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
          />
        </label>
        <div className="rounded-lg bg-mist/80 p-3 text-center text-sm text-ink/60">
          Daily targets are auto-calculated from your weight and multipliers.
        </div>

        <button
          type="button"
          onClick={() => { setCarbsMultiplier(1.5); setProteinMultiplier(1.5); }}
          className="flex w-full items-center justify-center rounded-lg border border-ink/15 bg-white/80 px-4 py-3 text-sm font-semibold text-ink"
        >
          Restore to default (1.5x)
        </button>
      </section>
    </EditActions>
  );
}
