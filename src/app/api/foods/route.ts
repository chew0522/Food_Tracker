export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseNumber, parseString } from "@/lib/validation";
import type { FoodLibraryItem } from "@/types/meal";

export function toFood(row: any): FoodLibraryItem {
  return {
    id: row.id,
    name: row.name,
    servingLabel: row.serving_label,
    carbs: Number(row.carbs_g),
    protein: Number(row.protein_g),
    fats: Number(row.fat_g),
  };
}

export function parseFoodBody(body: any) {
  const name = parseString(body?.name, 200);
  const carbs = parseNumber(body?.carbs ?? 0, 0, 5000);
  const protein = parseNumber(body?.protein ?? 0, 0, 5000);
  const fats = parseNumber(body?.fats ?? 0, 0, 5000);
  if (!name || carbs === null || protein === null || fats === null) return null;

  const servingLabel =
    typeof body.servingLabel === "string" && body.servingLabel.trim()
      ? body.servingLabel.trim().slice(0, 60)
      : "1 serving";

  return { name, serving_label: servingLabel, carbs_g: carbs, protein_g: protein, fat_g: fats };
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("food_library")
    .select("*")
    .eq("user_id", user.id)
    .order("last_used_at", { ascending: false, nullsFirst: false })
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json((data ?? []).map(toFood));
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const fields = parseFoodBody(body);
  if (!fields) {
    return NextResponse.json({ error: "Invalid food" }, { status: 400 });
  }

  // Saving a name that already exists updates that entry instead of failing
  const { data, error } = await supabase
    .from("food_library")
    .upsert({ ...fields, user_id: user.id }, { onConflict: "user_id,name" })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(toFood(data));
}
