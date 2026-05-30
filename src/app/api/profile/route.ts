import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, display_name, weight_value, weight_unit, daily_calorie_target, daily_carbs_target_g, daily_protein_target_g, daily_fat_target_g, default_carbs_multiplier, default_protein_multiplier")
    .eq("id", user.id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    id: data.id,
    email: data.email,
    displayName: data.display_name,
    weightValue: data.weight_value ? Number(data.weight_value) : null,
    weightUnit: data.weight_unit,
    dailyCalorieTarget: data.daily_calorie_target,
    dailyCarbsTargetG: data.daily_carbs_target_g ? Number(data.daily_carbs_target_g) : null,
    dailyProteinTargetG: data.daily_protein_target_g ? Number(data.daily_protein_target_g) : null,
    dailyFatTargetG: data.daily_fat_target_g ? Number(data.daily_fat_target_g) : null,
    defaultCarbsMultiplier: Number(data.default_carbs_multiplier),
    defaultProteinMultiplier: Number(data.default_protein_multiplier),
  });
}

export async function PATCH(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json();
  const updates: Record<string, unknown> = {};

  if (body.weightValue !== undefined) {
    updates.weight_value = body.weightValue;

    // Log to weight history
    const { error: logError } = await supabase.from("weight_logs").insert({
      user_id: user.id,
      weight_value: body.weightValue,
      weight_unit: body.weightUnit ?? "kg",
    });

    if (logError) {
      console.error("Failed to log weight:", logError);
    }
  }
  if (body.weightUnit !== undefined) updates.weight_unit = body.weightUnit;
  if (body.dailyCalorieTarget !== undefined) updates.daily_calorie_target = body.dailyCalorieTarget;
  if (body.dailyCarbsTargetG !== undefined) updates.daily_carbs_target_g = body.dailyCarbsTargetG;
  if (body.dailyProteinTargetG !== undefined) updates.daily_protein_target_g = body.dailyProteinTargetG;
  if (body.dailyFatTargetG !== undefined) updates.daily_fat_target_g = body.dailyFatTargetG;
  if (body.defaultCarbsMultiplier !== undefined) updates.default_carbs_multiplier = body.defaultCarbsMultiplier;
  if (body.defaultProteinMultiplier !== undefined) updates.default_protein_multiplier = body.defaultProteinMultiplier;
  if (body.displayName !== undefined) updates.display_name = body.displayName;

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
