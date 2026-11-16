import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DailyLog } from "@/types/meal";

type DailyLogRow = {
  id: string;
  user_id: string;
  date: string;
  exercise_today: boolean;
  carbs_multiplier: number;
  protein_multiplier: number;
  target_carbs_g: number | null;
  target_protein_g: number | null;
  target_fat_g: number;
  target_calories: number | null;
  total_carbs_g: number;
  total_protein_g: number;
  total_fat_g: number;
  total_calories: number;
  created_at: string;
  updated_at: string;
};

type ProfileInfo = {
  weight_value: number | null;
  daily_calorie_target: number | null;
  default_carbs_multiplier: number;
  default_protein_multiplier: number;
};

function toDailyLog(row: DailyLogRow): DailyLog {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    exerciseToday: row.exercise_today,
    carbsMultiplier: row.carbs_multiplier,
    proteinMultiplier: row.protein_multiplier,
    targetCarbsG: row.target_carbs_g,
    targetProteinG: row.target_protein_g,
    targetFatG: row.target_fat_g,
    targetCalories: row.target_calories,
    totalCarbsG: row.total_carbs_g,
    totalProteinG: row.total_protein_g,
    totalFatG: row.total_fat_g,
    totalCalories: row.total_calories,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function getUserAndProfile(): Promise<{ userId: string; profile: ProfileInfo } | null> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("weight_value, daily_calorie_target, default_carbs_multiplier, default_protein_multiplier")
    .eq("id", user.id)
    .single();

  return {
    userId: user.id,
    profile: {
      weight_value: profile?.weight_value ?? null,
      daily_calorie_target: profile?.daily_calorie_target ?? null,
      default_carbs_multiplier: Number(profile?.default_carbs_multiplier ?? 1.5),
      default_protein_multiplier: Number(profile?.default_protein_multiplier ?? 1.5),
    },
  };
}

async function sumTodayMeals(userId: string, date: string, tzOffset = 0) {
  const supabase = await createSupabaseServerClient();

  const dayStart = new Date(`${date}T00:00:00.000Z`);
  dayStart.setMinutes(dayStart.getMinutes() + tzOffset);

  const { data: meals } = await supabase
    .from("meals")
    .select("ai_carbs_g, ai_protein_g, ai_fat_g, ai_calories, manual_carbs_g, manual_protein_g, manual_fat_g, manual_calories, use_manual_values")
    .eq("user_id", userId)
    .gte("eaten_at", dayStart.toISOString())
    .lte("eaten_at", new Date(dayStart.getTime() + 86400000 - 1).toISOString());

  let totalCarbs = 0, totalProtein = 0, totalFat = 0, totalCalories = 0;

  if (meals) {
    for (const meal of meals) {
      if (meal.use_manual_values) {
        totalCarbs += Number(meal.manual_carbs_g ?? 0);
        totalProtein += Number(meal.manual_protein_g ?? 0);
        totalFat += Number(meal.manual_fat_g ?? 0);
        totalCalories += meal.manual_calories ?? 0;
      } else {
        totalCarbs += Number(meal.ai_carbs_g ?? 0);
        totalProtein += Number(meal.ai_protein_g ?? 0);
        totalFat += Number(meal.ai_fat_g ?? 0);
        totalCalories += meal.ai_calories ?? 0;
      }
    }
  }

  return { totalCarbs, totalProtein, totalFat, totalCalories };
}

function calculateTargets(profile: ProfileInfo, carbsMultiplier: number, proteinMultiplier: number, targetFatG: number) {
  const weight = profile.weight_value ?? 0;
  const targetCarbsG = weight > 0 ? Math.round(weight * carbsMultiplier) : null;
  const targetProteinG = weight > 0 ? Math.round(weight * proteinMultiplier) : null;
  const targetCalories = profile.daily_calorie_target
    ?? (targetCarbsG && targetProteinG
      ? targetCarbsG * 4 + targetProteinG * 4 + targetFatG * 9
      : null);

  return {
    targetCarbsG,
    targetProteinG,
    targetFatG,
    targetCalories,
  };
}

export async function getTodayLog(date?: string, tzOffset = 0): Promise<DailyLog | null> {
  const session = await getUserAndProfile();
  if (!session) return null;

  const supabase = await createSupabaseServerClient();
  const today = date ?? (() => {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  })();
  const { userId, profile } = session;

  // Try to find existing log
  const { data: existing } = await supabase
    .from("daily_logs")
    .select("*")
    .eq("user_id", userId)
    .eq("date", today)
    .maybeSingle();

  const mealTotals = await sumTodayMeals(userId, today, tzOffset);

  if (existing) {
    // Keep the exercise override while the toggle is on; otherwise follow profile defaults
    const effectiveCarbsMul = existing.exercise_today
      ? Number(existing.carbs_multiplier)
      : Number(profile.default_carbs_multiplier);
    const effectiveProteinMul = existing.exercise_today
      ? Number(existing.protein_multiplier)
      : Number(profile.default_protein_multiplier);

    const targets = calculateTargets(
      profile,
      effectiveCarbsMul,
      effectiveProteinMul,
      50,
    );

    const updates: Record<string, unknown> = {
      carbs_multiplier: effectiveCarbsMul,
      protein_multiplier: effectiveProteinMul,
      total_carbs_g: mealTotals.totalCarbs,
      total_protein_g: mealTotals.totalProtein,
      total_fat_g: mealTotals.totalFat,
      total_calories: mealTotals.totalCalories,
      target_carbs_g: targets.targetCarbsG,
      target_protein_g: targets.targetProteinG,
      target_fat_g: targets.targetFatG,
      target_calories: targets.targetCalories,
    };

    const { data: updated } = await supabase
      .from("daily_logs")
      .update(updates)
      .eq("id", existing.id)
      .select()
      .single();

    return updated ? toDailyLog(updated) : null;
  }

  // Create new log with defaults
  const carbsMultiplier = profile.default_carbs_multiplier;
  const proteinMultiplier = profile.default_protein_multiplier;
  const targetFatG = 50;
  const targets = calculateTargets(profile, carbsMultiplier, proteinMultiplier, targetFatG);

  const { data: created } = await supabase
    .from("daily_logs")
    .insert({
      user_id: userId,
      date: today,
      carbs_multiplier: carbsMultiplier,
      protein_multiplier: proteinMultiplier,
      target_carbs_g: targets.targetCarbsG,
      target_protein_g: targets.targetProteinG,
      target_fat_g: targets.targetFatG,
      target_calories: targets.targetCalories,
      total_carbs_g: mealTotals.totalCarbs,
      total_protein_g: mealTotals.totalProtein,
      total_fat_g: mealTotals.totalFat,
      total_calories: mealTotals.totalCalories,
    })
    .select()
    .single();

  return created ? toDailyLog(created) : null;
}

export type UpdateDailyLogInput = {
  exercise_today?: boolean;
  carbs_multiplier?: number;
  protein_multiplier?: number;
};

export async function updateTodayLog(input: UpdateDailyLogInput, date?: string, tzOffset = 0): Promise<DailyLog | null> {
  const session = await getUserAndProfile();
  if (!session) throw new Error("Not authenticated");

  const supabase = await createSupabaseServerClient();
  const today = date ?? (() => {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  })();
  const { userId, profile } = session;

  // Get or create today's log
  const { data: existing } = await supabase
    .from("daily_logs")
    .select("*")
    .eq("user_id", userId)
    .eq("date", today)
    .maybeSingle();

  const carbsMultiplier = input.carbs_multiplier ?? existing?.carbs_multiplier ?? profile.default_carbs_multiplier;
  const proteinMultiplier = input.protein_multiplier ?? existing?.protein_multiplier ?? profile.default_protein_multiplier;
  const exerciseToday = input.exercise_today ?? existing?.exercise_today ?? false;
  const targetFatG = 50;
  const targets = calculateTargets(profile, Number(carbsMultiplier), Number(proteinMultiplier), targetFatG);
  const mealTotals = await sumTodayMeals(userId, today, tzOffset);

  if (existing) {
    const { data: updated } = await supabase
      .from("daily_logs")
      .update({
        exercise_today: exerciseToday,
        carbs_multiplier: carbsMultiplier,
        protein_multiplier: proteinMultiplier,
        target_carbs_g: targets.targetCarbsG,
        target_protein_g: targets.targetProteinG,
        target_fat_g: targets.targetFatG,
        target_calories: targets.targetCalories,
        total_carbs_g: mealTotals.totalCarbs,
        total_protein_g: mealTotals.totalProtein,
        total_fat_g: mealTotals.totalFat,
        total_calories: mealTotals.totalCalories,
      })
      .eq("id", existing.id)
      .select()
      .single();

    return updated ? toDailyLog(updated) : null;
  }

  // Create new log
  const { data: created } = await supabase
    .from("daily_logs")
    .insert({
      user_id: userId,
      date: today,
      exercise_today: exerciseToday,
      carbs_multiplier: carbsMultiplier,
      protein_multiplier: proteinMultiplier,
      target_carbs_g: targets.targetCarbsG,
      target_protein_g: targets.targetProteinG,
      target_fat_g: targets.targetFatG,
      target_calories: targets.targetCalories,
      total_carbs_g: mealTotals.totalCarbs,
      total_protein_g: mealTotals.totalProtein,
      total_fat_g: mealTotals.totalFat,
      total_calories: mealTotals.totalCalories,
    })
    .select()
    .single();

  return created ? toDailyLog(created) : null;
}
