"use client";

import { useEffect, useState } from "react";
import { BookmarkPlus, Check, ChevronDown, Plus, Search, Trash2, X } from "lucide-react";

import { itemTotals } from "@/lib/meal-items";
import type { FoodLibraryItem, MealItem } from "@/types/meal";

/** crypto.randomUUID only exists in secure contexts (https or localhost), not on a LAN http address. */
function makeKey() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** A meal item being edited. `key` is a local React key only. */
export type EditableItem = MealItem & { key: string };

export function newEditableItem(partial?: Partial<MealItem>): EditableItem {
  return {
    key: makeKey(),
    name: "",
    servingLabel: "1 serving",
    quantity: 1,
    carbs: 0,
    protein: 0,
    fats: 0,
    ...partial,
  };
}

export function toEditable(items: MealItem[]): EditableItem[] {
  return items.map((item) => newEditableItem(item));
}

type MealItemsEditorProps = {
  items: EditableItem[];
  onChange: (items: EditableItem[]) => void;
};

export function MealItemsEditor({ items, onChange }: MealItemsEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [saveError, setSaveError] = useState<string | null>(null);

  function update(key: string, patch: Partial<MealItem>) {
    onChange(items.map((item) => (item.key === key ? { ...item, ...patch } : item)));
    // Editing a food after saving it makes the saved copy out of date
    setSavedKeys((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }

  function remove(key: string) {
    onChange(items.filter((item) => item.key !== key));
    if (openKey === key) setOpenKey(null);
  }

  function addBlank() {
    const blank = newEditableItem();
    onChange([...items, blank]);
    setOpenKey(blank.key);
  }

  async function saveToLibrary(item: EditableItem) {
    setSaveError(null);
    if (!item.name.trim()) {
      setSaveError("Give the food a name before saving it");
      return;
    }

    const res = await fetch("/api/foods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: item.name,
        servingLabel: item.servingLabel,
        carbs: item.carbs,
        protein: item.protein,
        fats: item.fats,
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setSaveError(data.error ?? "Could not save food");
      return;
    }

    const saved: FoodLibraryItem = await res.json();
    onChange(items.map((i) => (i.key === item.key ? { ...i, foodId: saved.id } : i)));
    setSavedKeys((prev) => new Set(prev).add(item.key));
  }

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold text-ink">Foods</h2>
        <span className="text-sm text-ink/55">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg bg-mist p-4 text-sm text-ink/65">
          No foods yet. Analyze a photo, pick from your foods, or add one by hand.
        </p>
      ) : (
        <div className="card px-4">
          <div className="border-t-2 border-ink">
            {items.map((item) => {
              const line = itemTotals(item);
              const open = openKey === item.key;
              const saved = savedKeys.has(item.key);
              return (
                <div key={item.key} className="border-b border-ink/10 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => setOpenKey(open ? null : item.key)}
                    aria-expanded={open}
                    className="flex w-full items-center gap-3 py-3 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-base font-medium ${
                          item.name.trim() ? "text-ink" : "text-ink/45"
                        }`}
                      >
                        {item.name.trim() || "Unnamed food"}
                      </span>
                      <span className="block text-sm text-ink/65">
                        {item.quantity} × {item.servingLabel}
                      </span>
                    </span>
                    <span className="text-right tabular-nums">
                      <span className="block text-base font-semibold text-ink">{line.calories}</span>
                      <span className="block text-xs text-ink/55">kcal</span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      size={18}
                      strokeWidth={1.5}
                      className={`shrink-0 text-ink/45 transition-transform ${open ? "rotate-180" : ""}`}
                    />
                  </button>

                  {open && (
                    <div className="mb-3 space-y-3 rounded-lg bg-mist/60 p-3">
                      <label className="block">
                        <span className="field-label">Food name</span>
                        <input
                          value={item.name}
                          onChange={(e) => update(item.key, { name: e.target.value })}
                          placeholder="Chicken breast"
                          className="input-sm"
                        />
                      </label>

                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <span className="field-label">Portion (servings)</span>
                          <input
                            type="number"
                            min="0.25"
                            step="0.25"
                            inputMode="decimal"
                            value={item.quantity}
                            onChange={(e) => update(item.key, { quantity: e.target.valueAsNumber || 0 })}
                            className="input-sm"
                          />
                        </label>
                        <label className="block">
                          <span className="field-label">1 serving is</span>
                          <input
                            value={item.servingLabel}
                            onChange={(e) => update(item.key, { servingLabel: e.target.value })}
                            placeholder="100g"
                            className="input-sm"
                          />
                        </label>
                      </div>

                      <div>
                        <p className="field-label">Per 1 serving, in grams</p>
                        <div className="grid grid-cols-3 gap-3">
                          <MacroInput label="Carbs" dot="bg-carb" value={item.carbs} onChange={(v) => update(item.key, { carbs: v })} />
                          <MacroInput label="Protein" dot="bg-protein" value={item.protein} onChange={(v) => update(item.key, { protein: v })} />
                          <MacroInput label="Fats" dot="bg-fat" value={item.fats} onChange={(v) => update(item.key, { fats: v })} />
                        </div>
                      </div>

                      <p className="text-sm tabular-nums text-ink/65">
                        Eaten: {line.carbs} C · {line.protein} P · {line.fats} F · {line.calories} kcal
                      </p>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => saveToLibrary(item)}
                          disabled={saved}
                          className="inline-flex items-center gap-1 text-sm font-medium text-herb disabled:text-ink/55"
                        >
                          {saved ? (
                            <Check aria-hidden="true" size={16} strokeWidth={1.5} />
                          ) : (
                            <BookmarkPlus aria-hidden="true" size={16} strokeWidth={1.5} />
                          )}
                          {saved ? "In my foods" : "Save to my foods"}
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(item.key)}
                          className="inline-flex items-center gap-1 text-sm font-medium text-tomato"
                        >
                          <Trash2 aria-hidden="true" size={16} strokeWidth={1.5} />
                          Remove
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {saveError && <p className="text-sm text-tomato">{saveError}</p>}

      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setPickerOpen(true)} className="btn btn-secondary">
          <Search aria-hidden="true" size={16} strokeWidth={1.5} />
          From my foods
        </button>
        <button type="button" onClick={addBlank} className="btn btn-secondary">
          <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
          Add by hand
        </button>
      </div>

      {pickerOpen && (
        <FoodPicker
          onClose={() => setPickerOpen(false)}
          onPick={(food) => {
            const picked = newEditableItem({
              foodId: food.id,
              name: food.name,
              servingLabel: food.servingLabel,
              carbs: food.carbs,
              protein: food.protein,
              fats: food.fats,
            });
            onChange([...items, picked]);
            // A picked food is already in the library until the user edits it
            setSavedKeys((prev) => new Set(prev).add(picked.key));
            setPickerOpen(false);
          }}
        />
      )}
    </section>
  );
}

function MacroInput({
  label,
  dot,
  value,
  onChange,
}: {
  label: string;
  dot: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-sm text-ink/65">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dot}`} />
        {label}
      </span>
      <input
        type="number"
        min="0"
        step="0.1"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.valueAsNumber || 0)}
        className="input-sm"
      />
    </label>
  );
}

function FoodPicker({
  onPick,
  onClose,
}: {
  onPick: (food: FoodLibraryItem) => void;
  onClose: () => void;
}) {
  const [foods, setFoods] = useState<FoodLibraryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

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
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load your foods");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = (foods ?? []).filter((f) =>
    f.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50" onClick={onClose}>
      <div
        role="dialog"
        aria-label="My foods"
        className="mx-auto flex max-h-[80dvh] w-full max-w-md flex-col rounded-t-xl bg-oat p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">My foods</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-ink">
            <X aria-hidden="true" size={20} strokeWidth={1.5} />
          </button>
        </div>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search"
          aria-label="Search foods"
          className="input mb-3"
        />

        <div className="space-y-2 overflow-y-auto">
          {error && <p className="text-sm text-tomato">{error}</p>}
          {!error && foods === null && <p className="text-sm text-ink/65">Loading</p>}
          {foods !== null && foods.length === 0 && (
            <p className="card p-4 text-sm text-ink/65">
              Nothing saved yet. Use &quot;Save to my foods&quot; on a food, or add some in Settings.
            </p>
          )}
          {foods !== null && foods.length > 0 && filtered.length === 0 && (
            <p className="text-sm text-ink/65">No match</p>
          )}
          {filtered.map((food) => (
            <button
              key={food.id}
              type="button"
              onClick={() => onPick(food)}
              className="card flex w-full items-center justify-between gap-3 p-3 text-left transition-colors hover:bg-mist/50"
            >
              <span className="min-w-0">
                <span className="block truncate text-base font-medium text-ink">{food.name}</span>
                <span className="block text-sm tabular-nums text-ink/65">
                  {food.servingLabel} · {food.carbs} C · {food.protein} P · {food.fats} F
                </span>
              </span>
              <Plus aria-hidden="true" size={18} strokeWidth={1.5} className="shrink-0 text-herb" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
