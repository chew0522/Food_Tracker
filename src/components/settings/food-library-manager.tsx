"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import type { FoodLibraryItem } from "@/types/meal";

type Draft = {
  id?: string;
  name: string;
  servingLabel: string;
  carbs: number;
  protein: number;
  fats: number;
};

const emptyDraft: Draft = { name: "", servingLabel: "1 serving", carbs: 0, protein: 0, fats: 0 };


export function FoodLibraryManager() {
  const [foods, setFoods] = useState<FoodLibraryItem[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/foods");
    if (!res.ok) {
      setError("Could not load your foods");
      setFoods([]);
      return;
    }
    setFoods(await res.json());
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/foods")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load your foods");
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setFoods(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load your foods");
        setFoods([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function save() {
    if (!draft) return;
    if (!draft.name.trim()) {
      setError("Name is required");
      return;
    }
    setSaving(true);
    setError(null);

    const res = await fetch(draft.id ? `/api/foods/${draft.id}` : "/api/foods", {
      method: draft.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });

    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not save food");
      return;
    }

    setDraft(null);
    await load();
  }

  async function remove(food: FoodLibraryItem) {
    if (!confirm(`Delete "${food.name}" from your foods? Past meals keep their data.`)) return;
    const res = await fetch(`/api/foods/${food.id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete food");
      return;
    }
    await load();
  }

  return (
    <section className="space-y-3">
      {draft ? (
        <div className="card space-y-3 p-4">
          <input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="Chicken breast"
            aria-label="Food name"
            className="input-sm"
          />
          <label className="block">
            <span className="field-label">1 serving is</span>
            <input
              value={draft.servingLabel}
              onChange={(e) => setDraft({ ...draft, servingLabel: e.target.value })}
              placeholder="100g"
              className="input-sm"
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ["carbs", "Carbs (g)"],
                ["protein", "Protein (g)"],
                ["fats", "Fats (g)"],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="block">
                <span className="field-label">{label}</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={draft[field]}
                  onChange={(e) => setDraft({ ...draft, [field]: e.target.valueAsNumber || 0 })}
                  className="input-sm"
                />
              </label>
            ))}
          </div>
          <p className="text-sm text-ink/65">Macros are per 1 serving, in grams</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setError(null);
              }}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="btn btn-primary"
            >
              {saving ? "Saving" : "Save"}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setDraft({ ...emptyDraft });
            setError(null);
          }}
          className="btn btn-primary w-full"
        >
          <Plus aria-hidden="true" size={18} strokeWidth={1.5} />
          Add food
        </button>
      )}

      {error && <p className="text-sm text-tomato">{error}</p>}

      {foods === null && <p className="text-sm text-ink/65">Loading</p>}
      {foods !== null && foods.length === 0 && !draft && (
        <p className="card p-4 text-sm text-ink/65">
          No foods yet. Add what you eat often, then pick it when you log a meal.
        </p>
      )}

      {(foods ?? []).map((food) => (
        <div
          key={food.id}
          className="card flex items-center justify-between gap-3 p-3"
        >
          <div className="min-w-0">
            <p className="truncate text-base font-medium text-ink">{food.name}</p>
            <p className="text-sm tabular-nums text-ink/65">
              {food.servingLabel} · {food.carbs} C · {food.protein} P · {food.fats} F
            </p>
          </div>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => {
                setDraft({ ...food });
                setError(null);
              }}
              aria-label={`Edit ${food.name}`}
              className="rounded-lg p-2 text-herb"
            >
              <Pencil aria-hidden="true" size={16} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => remove(food)}
              aria-label={`Delete ${food.name}`}
              className="rounded-lg p-2 text-tomato"
            >
              <Trash2 aria-hidden="true" size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
