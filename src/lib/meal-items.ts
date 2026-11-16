import type { MealItem } from "@/types/meal";
import { parseNumber, parseString } from "@/lib/validation";

export const MAX_ITEMS_PER_MEAL = 30;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Totals for one item = per-serving macros * quantity. */
export function itemTotals(item: Pick<MealItem, "quantity" | "carbs" | "protein" | "fats">) {
  const carbs = round2(item.carbs * item.quantity);
  const protein = round2(item.protein * item.quantity);
  const fats = round2(item.fats * item.quantity);
  return { carbs, protein, fats, calories: Math.round(carbs * 4 + protein * 4 + fats * 9) };
}

export function sumItems(items: Pick<MealItem, "quantity" | "carbs" | "protein" | "fats">[]) {
  let carbs = 0;
  let protein = 0;
  let fats = 0;
  for (const item of items) {
    const t = itemTotals(item);
    carbs += t.carbs;
    protein += t.protein;
    fats += t.fats;
  }
  carbs = round2(carbs);
  protein = round2(protein);
  fats = round2(fats);
  return { carbs, protein, fats, calories: Math.round(carbs * 4 + protein * 4 + fats * 9) };
}

/** Validates untrusted request input. Returns null if anything is invalid. */
export function parseItems(raw: unknown): MealItem[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_ITEMS_PER_MEAL) return null;

  const items: MealItem[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) return null;
    const e = entry as Record<string, unknown>;

    const name = parseString(e.name, 200);
    const quantity = parseNumber(e.quantity ?? 1, 0.01, 1000);
    const carbs = parseNumber(e.carbs ?? 0, 0, 5000);
    const protein = parseNumber(e.protein ?? 0, 0, 5000);
    const fats = parseNumber(e.fats ?? 0, 0, 5000);
    if (!name || quantity === null || carbs === null || protein === null || fats === null) return null;

    const servingLabel =
      typeof e.servingLabel === "string" && e.servingLabel.trim()
        ? e.servingLabel.trim().slice(0, 60)
        : "1 serving";

    items.push({
      foodId: typeof e.foodId === "string" ? e.foodId : null,
      name,
      servingLabel,
      quantity,
      carbs,
      protein,
      fats,
    });
  }
  return items;
}

export function defaultMealTitle(items: Pick<MealItem, "name">[]): string {
  const title = items.map((i) => i.name).join(", ");
  return title.length > 200 ? `${title.slice(0, 197)}...` : title;
}
