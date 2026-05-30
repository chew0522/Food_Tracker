"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { EditActions } from "@/components/settings/edit-actions";

export function WeightEditForm() {
  const router = useRouter();
  const [weight, setWeight] = useState(70);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.weightValue) setWeight(data.weightValue);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleSave() {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weightValue: weight }),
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
            Weight (kg)
          </span>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            value={weight}
            onChange={(event) => setWeight(event.target.valueAsNumber || 0)}
            className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
          />
        </label>
      </section>
    </EditActions>
  );
}
