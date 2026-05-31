export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseUrl } from "@/lib/supabase/env";
import type { Meal, MealType } from "@/types/meal";

export async function GET(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const tzOffset = parseInt(searchParams.get("tzOffset") ?? "0");

  let query = supabase
    .from("meals")
    .select("*")
    .eq("user_id", user.id)
    .order("eaten_at", { ascending: false });

  if (date) {
    const dayStart = new Date(`${date}T00:00:00.000Z`);
    dayStart.setMinutes(dayStart.getMinutes() + tzOffset);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    dayEnd.setMilliseconds(-1);

    query = query
      .gte("eaten_at", dayStart.toISOString())
      .lte("eaten_at", dayEnd.toISOString());
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Fetch photos for all returned meals
  const mealIds = (data ?? []).map((row: any) => row.id);
  const photoMap: Record<string, string> = {};

  if (mealIds.length > 0) {
    const { data: photos } = await supabase
      .from("meal_photos")
      .select("meal_id, storage_path")
      .in("meal_id", mealIds);

    if (photos) {
      const supabaseUrl = getSupabaseUrl();
      for (const p of photos) {
        photoMap[p.meal_id] = `${supabaseUrl}/storage/v1/object/public/food-photos/${p.storage_path}`;
      }
    }
  }

  const meals: Meal[] = (data ?? []).map((row: any) => {
    const eatenAt = new Date(row.eaten_at);
    const useManual = row.use_manual_values;
    const pad = (n: number) => n.toString().padStart(2, "0");

    return {
      id: row.id,
      name: row.title,
      mealType: row.meal_type as MealType,
      loggedDate: `${eatenAt.getFullYear()}-${pad(eatenAt.getMonth() + 1)}-${pad(eatenAt.getDate())}`,
      loggedAt: eatenAt.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      calories: useManual ? (row.manual_calories ?? 0) : (row.ai_calories ?? 0),
      carbs: useManual ? Number(row.manual_carbs_g ?? 0) : Number(row.ai_carbs_g ?? 0),
      protein: useManual ? Number(row.manual_protein_g ?? 0) : Number(row.ai_protein_g ?? 0),
      fats: useManual ? Number(row.manual_fat_g ?? 0) : Number(row.ai_fat_g ?? 0),
      notes: row.description ?? "",
      photoUrl: photoMap[row.id],
    };
  });

  return NextResponse.json(meals);
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json();
  const { name, mealType, notes, carbs, protein, fats, imageBase64, eatenAt } = body;

  if (!name || !mealType) {
    return NextResponse.json({ error: "Name and meal type required" }, { status: 400 });
  }

  const calories = Math.round((carbs || 0) * 4 + (protein || 0) * 4 + (fats || 0) * 9);

  // Create the meal
  const { data: mealData, error: mealError } = await supabase
    .from("meals")
    .insert({
      user_id: user.id,
      title: name,
      meal_type: mealType,
      eaten_at: eatenAt ?? new Date().toISOString(),
      description: notes || null,
      ai_carbs_g: carbs || 0,
      ai_protein_g: protein || 0,
      ai_fat_g: fats || 0,
      ai_calories: calories,
    })
    .select()
    .single();

  if (mealError) {
    return NextResponse.json({ error: mealError.message }, { status: 500 });
  }

  let photoUrl: string | undefined;

  // Upload photo if provided
  if (imageBase64) {
    try {
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");
      const timestamp = Date.now();
      const storagePath = `${user.id}/${mealData.id}_${timestamp}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("food-photos")
        .upload(storagePath, buffer, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (!uploadError) {
        // Record in meal_photos table
        await supabase.from("meal_photos").insert({
          meal_id: mealData.id,
          user_id: user.id,
          storage_path: storagePath,
          image_type: "food",
          compressed_size_bytes: buffer.byteLength,
        });

        const supabaseUrl = getSupabaseUrl();
        photoUrl = `${supabaseUrl}/storage/v1/object/public/food-photos/${storagePath}`;
      }
    } catch {
      // Photo upload failed — meal was still created
    }
  }

  return NextResponse.json({ meal: { ...mealData, photoUrl } });
}
