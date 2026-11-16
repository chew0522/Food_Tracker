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
      <section className="card space-y-4 p-4">
        <label className="block">
          <span className="field-label">
            Carbs (× body weight)
          </span>
          <input
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={carbsMultiplier}
            onChange={(event) => setCarbsMultiplier(event.target.valueAsNumber || 0)}
            className="input"
          />
        </label>
        <label className="block">
          <span className="field-label">
            Protein (× body weight)
          </span>
          <input
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={proteinMultiplier}
            onChange={(event) => setProteinMultiplier(event.target.valueAsNumber || 0)}
            className="input"
          />
        </label>
        <div className="rounded-lg bg-mist p-3 text-sm text-ink/65">
          Daily carb and protein targets are your weight times these multipliers.
        </div>

        <button
          type="button"
          onClick={() => { setCarbsMultiplier(1.5); setProteinMultiplier(1.5); }}
          className="btn btn-secondary w-full"
        >
          Reset to 1.5×
        </button>
      </section>
    </EditActions>
  );
}
