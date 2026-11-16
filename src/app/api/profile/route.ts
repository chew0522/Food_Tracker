import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseNumber, parseString } from "@/lib/validation";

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

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  const bad = (field: string) =>
    NextResponse.json({ error: `Invalid ${field}` }, { status: 400 });

  function numField(key: string, column: string, min: number, max: number) {
    if (body[key] === undefined) return null;
    const v = parseNumber(body[key], min, max);
    if (v === null) return false;
    updates[column] = v;
    return true;
  }

  if (body.weightUnit !== undefined) {
    if (body.weightUnit !== "kg" && body.weightUnit !== "lb") return bad("weightUnit");
    updates.weight_unit = body.weightUnit;
  }
  if (numField("weightValue", "weight_value", 1, 1000) === false) return bad("weightValue");
  if (numField("dailyCalorieTarget", "daily_calorie_target", 0, 20000) === false) return bad("dailyCalorieTarget");
  if (numField("dailyCarbsTargetG", "daily_carbs_target_g", 0, 5000) === false) return bad("dailyCarbsTargetG");
  if (numField("dailyProteinTargetG", "daily_protein_target_g", 0, 5000) === false) return bad("dailyProteinTargetG");
  if (numField("dailyFatTargetG", "daily_fat_target_g", 0, 5000) === false) return bad("dailyFatTargetG");
  if (numField("defaultCarbsMultiplier", "default_carbs_multiplier", 0, 10) === false) return bad("defaultCarbsMultiplier");
  if (numField("defaultProteinMultiplier", "default_protein_multiplier", 0, 10) === false) return bad("defaultProteinMultiplier");
  if (body.displayName !== undefined) {
    const name = parseString(body.displayName, 100);
    if (!name) return bad("displayName");
    updates.display_name = name;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Log to weight history only once the profile update succeeded
  if (updates.weight_value !== undefined) {
    const { error: logError } = await supabase.from("weight_logs").insert({
      user_id: user.id,
      weight_value: updates.weight_value,
      weight_unit: (updates.weight_unit as string | undefined) ?? data.weight_unit ?? "kg",
    });

    if (logError) {
      console.error("Failed to log weight:", logError);
    }
  }

  return NextResponse.json({ success: true });
}
