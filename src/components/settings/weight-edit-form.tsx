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
      <section className="card space-y-4 p-4">
        <label className="block">
          <span className="field-label">
            Weight (kg)
          </span>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            value={weight}
            onChange={(event) => setWeight(event.target.valueAsNumber || 0)}
            className="input"
          />
        </label>
      </section>
    </EditActions>
  );
}
