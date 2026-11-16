import type { SupabaseClient } from "@supabase/supabase-js";

import { sumItems } from "@/lib/meal-items";
import type { MealItem } from "@/types/meal";

/** Columns on `meals` that hold the summed totals of its items. */
export function mealTotalsColumns(items: MealItem[]) {
  const t = sumItems(items);
  return {
    manual_carbs_g: t.carbs,
    manual_protein_g: t.protein,
    manual_fat_g: t.fats,
    manual_calories: t.calories,
    use_manual_values: true,
  };
}

/** Inserts items for a meal. Returns an error message, or null on success. */
export async function insertMealItems(
  supabase: SupabaseClient,
  userId: string,
  mealId: string,
  items: MealItem[],
): Promise<string | null> {
  // Only keep food_id links that really belong to this user
  const requestedIds = Array.from(new Set(items.map((i) => i.foodId).filter(Boolean))) as string[];
  const ownedIds = new Set<string>();
  if (requestedIds.length > 0) {
    const { data } = await supabase
      .from("food_library")
      .select("id")
      .eq("user_id", userId)
      .in("id", requestedIds);
    for (const row of data ?? []) ownedIds.add(row.id);
  }

  const rows = items.map((item, index) => ({
    meal_id: mealId,
    user_id: userId,
    food_id: item.foodId && ownedIds.has(item.foodId) ? item.foodId : null,
    name: item.name,
    serving_label: item.servingLabel,
    quantity: item.quantity,
    carbs_g: item.carbs,
    protein_g: item.protein,
    fat_g: item.fats,
    sort_order: index,
  }));

  const { error } = await supabase.from("meal_items").insert(rows);
  if (error) return error.message;

  if (ownedIds.size > 0) {
    await supabase
      .from("food_library")
      .update({ last_used_at: new Date().toISOString() })
      .eq("user_id", userId)
      .in("id", Array.from(ownedIds));
  }
  return null;
}

export async function fetchMealItems(
  supabase: SupabaseClient,
  mealId: string,
): Promise<MealItem[]> {
  const { data } = await supabase
    .from("meal_items")
    .select("id, food_id, name, serving_label, quantity, carbs_g, protein_g, fat_g")
    .eq("meal_id", mealId)
    .order("sort_order", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    foodId: row.food_id,
    name: row.name,
    servingLabel: row.serving_label,
    quantity: Number(row.quantity),
    carbs: Number(row.carbs_g),
    protein: Number(row.protein_g),
    fats: Number(row.fat_g),
  }));
}
