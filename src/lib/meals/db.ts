import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Meal, MealType } from "@/types/meal";

type MealRow = {
  id: string;
  user_id: string;
  title: string;
  meal_type: string;
  description: string | null;
  portion_text: string | null;
  eaten_at: string;
  ai_carbs_g: number | null;
  ai_protein_g: number | null;
  ai_fat_g: number | null;
  ai_calories: number | null;
  ai_confidence: number | null;
  ai_notes: string | null;
  manual_carbs_g: number | null;
  manual_protein_g: number | null;
  manual_fat_g: number | null;
  manual_calories: number | null;
  use_manual_values: boolean;
};

function toMeal(row: MealRow): Meal {
  const eatenAt = new Date(row.eaten_at);
  const loggedDate = eatenAt.toISOString().split("T")[0];
  const loggedAt = eatenAt.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const useManual = row.use_manual_values;

  return {
    id: row.id,
    name: row.title,
    mealType: row.meal_type as MealType,
    loggedDate,
    loggedAt,
    calories: useManual ? (row.manual_calories ?? 0) : (row.ai_calories ?? 0),
    carbs: useManual
      ? Number(row.manual_carbs_g ?? 0)
      : Number(row.ai_carbs_g ?? 0),
    protein: useManual
      ? Number(row.manual_protein_g ?? 0)
      : Number(row.ai_protein_g ?? 0),
    fats: useManual
      ? Number(row.manual_fat_g ?? 0)
      : Number(row.ai_fat_g ?? 0),
    notes: row.description ?? "",
  };
}

export async function getMeals(date?: string): Promise<Meal[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  let query = supabase
    .from("meals")
    .select("*")
    .eq("user_id", user.id)
    .order("eaten_at", { ascending: false });

  if (date) {
    const dayStart = `${date}T00:00:00.000Z`;
    const dayEnd = `${date}T23:59:59.999Z`;
    query = query.gte("eaten_at", dayStart).lte("eaten_at", dayEnd);
  }

  const { data } = await query;

  return (data ?? []).map(toMeal);
}

export async function getMealById(mealId: string): Promise<Meal | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("meals")
    .select("*")
    .eq("id", mealId)
    .eq("user_id", user.id)
    .single();

  return data ? toMeal(data) : null;
}

type CreateMealInput = {
  name: string;
  mealType: MealType;
  eatenAt: string;
  notes?: string;
  carbs?: number;
  protein?: number;
  fats?: number;
  calories?: number;
};

export async function createMeal(input: CreateMealInput): Promise<Meal | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("meals")
    .insert({
      user_id: user.id,
      title: input.name,
      meal_type: input.mealType,
      eaten_at: input.eatenAt,
      description: input.notes ?? null,
      ai_carbs_g: input.carbs ?? null,
      ai_protein_g: input.protein ?? null,
      ai_fat_g: input.fats ?? null,
      ai_calories: input.calories ?? null,
    })
    .select()
    .single();

  if (error) throw error;
  return data ? toMeal(data) : null;
}

type UpdateMealInput = {
  name?: string;
  mealType?: MealType;
  eatenAt?: string;
  notes?: string;
  carbs?: number;
  protein?: number;
  fats?: number;
  calories?: number;
};

export async function updateMeal(
  mealId: string,
  input: UpdateMealInput,
): Promise<Meal | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.title = input.name;
  if (input.mealType !== undefined) updates.meal_type = input.mealType;
  if (input.eatenAt !== undefined) updates.eaten_at = input.eatenAt;
  if (input.notes !== undefined) updates.description = input.notes;
  if (input.carbs !== undefined) updates.manual_carbs_g = input.carbs;
  if (input.protein !== undefined) updates.manual_protein_g = input.protein;
  if (input.fats !== undefined) updates.manual_fat_g = input.fats;
  if (input.calories !== undefined) updates.manual_calories = input.calories;
  updates.use_manual_values = true;

  const { data } = await supabase
    .from("meals")
    .update(updates)
    .eq("id", mealId)
    .eq("user_id", user.id)
    .select()
    .single();

  return data ? toMeal(data) : null;
}

export async function deleteMeal(mealId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  await supabase
    .from("meals")
    .delete()
    .eq("id", mealId)
    .eq("user_id", user.id);
}
