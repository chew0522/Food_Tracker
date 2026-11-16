export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signPhotoUrls } from "@/lib/photos";
import { defaultMealTitle, parseItems, sumItems } from "@/lib/meal-items";
import { insertMealItems, mealTotalsColumns } from "@/lib/meal-items-db";
import {
  isMealType,
  isValidImage,
  localDateString,
  parseDateString,
  parseString,
  parseTzOffset,
} from "@/lib/validation";
import type { Meal, MealType } from "@/types/meal";

export async function GET(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const tzOffset = parseTzOffset(searchParams.get("tzOffset"));

  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  let query = supabase
    .from("meals")
    .select("*")
    .eq("user_id", user.id)
    .order("eaten_at", { ascending: false });

  if (date) {
    const dayStart = new Date(`${date}T00:00:00.000Z`);
    dayStart.setMinutes(dayStart.getMinutes() + tzOffset);
    const dayEnd = new Date(dayStart.getTime() + 86400000 - 1);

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
  const pathByMeal: Record<string, string> = {};

  if (mealIds.length > 0) {
    const { data: photos } = await supabase
      .from("meal_photos")
      .select("meal_id, storage_path")
      .in("meal_id", mealIds);

    for (const p of photos ?? []) {
      pathByMeal[p.meal_id] = p.storage_path;
    }
  }

  const signed = await signPhotoUrls(supabase, Object.values(pathByMeal));

  const meals: Meal[] = (data ?? []).map((row: any) => {
    const useManual = row.use_manual_values;

    return {
      id: row.id,
      name: row.title,
      mealType: row.meal_type as MealType,
      loggedDate: localDateString(row.eaten_at, tzOffset),
      loggedAt: row.eaten_at,
      calories: useManual ? (row.manual_calories ?? 0) : (row.ai_calories ?? 0),
      carbs: useManual ? Number(row.manual_carbs_g ?? 0) : Number(row.ai_carbs_g ?? 0),
      protein: useManual ? Number(row.manual_protein_g ?? 0) : Number(row.ai_protein_g ?? 0),
      fats: useManual ? Number(row.manual_fat_g ?? 0) : Number(row.ai_fat_g ?? 0),
      notes: row.description ?? "",
      photoUrl: pathByMeal[row.id] ? signed[pathByMeal[row.id]] : undefined,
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

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const items = parseItems(body.items);
  if (!items || !isMealType(body.mealType)) {
    return NextResponse.json(
      { error: "Meal type and at least one valid food are required" },
      { status: 400 },
    );
  }

  const name = body.name ? parseString(body.name, 200) : defaultMealTitle(items);
  if (!name) {
    return NextResponse.json({ error: "Invalid meal name" }, { status: 400 });
  }

  const notes = typeof body.notes === "string" ? body.notes.slice(0, 2000) : null;

  let eatenAt = new Date().toISOString();
  if (body.eatenAt != null) {
    const parsedDate = parseDateString(body.eatenAt);
    if (!parsedDate) {
      return NextResponse.json({ error: "Invalid eatenAt" }, { status: 400 });
    }
    eatenAt = parsedDate;
  }

  if (body.imageBase64 != null && !isValidImage(body.imageBase64)) {
    return NextResponse.json({ error: "Image is too large" }, { status: 413 });
  }

  const totals = sumItems(items);

  // Create the meal
  const { data: mealData, error: mealError } = await supabase
    .from("meals")
    .insert({
      user_id: user.id,
      title: name,
      meal_type: body.mealType,
      eaten_at: eatenAt,
      description: notes || null,
      ai_carbs_g: totals.carbs,
      ai_protein_g: totals.protein,
      ai_fat_g: totals.fats,
      ai_calories: totals.calories,
      ...mealTotalsColumns(items),
    })
    .select()
    .single();

  if (mealError) {
    return NextResponse.json({ error: mealError.message }, { status: 500 });
  }

  const itemsError = await insertMealItems(supabase, user.id, mealData.id, items);
  if (itemsError) {
    await supabase.from("meals").delete().eq("id", mealData.id).eq("user_id", user.id);
    return NextResponse.json({ error: itemsError }, { status: 500 });
  }

  let photoUrl: string | undefined;
  let photoError = false;

  // Upload photo if provided
  if (body.imageBase64) {
    try {
      const base64Data = (body.imageBase64 as string).replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");
      const storagePath = `${user.id}/${mealData.id}_${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("food-photos")
        .upload(storagePath, buffer, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: photoRowError } = await supabase.from("meal_photos").insert({
        meal_id: mealData.id,
        user_id: user.id,
        storage_path: storagePath,
        image_type: "food",
        compressed_size_bytes: buffer.byteLength,
      });

      if (photoRowError) {
        await supabase.storage.from("food-photos").remove([storagePath]);
        throw photoRowError;
      }

      const signed = await signPhotoUrls(supabase, [storagePath]);
      photoUrl = signed[storagePath];
    } catch (err) {
      // Meal was still created; tell the client the photo did not save
      console.error("Photo upload failed:", err);
      photoError = true;
    }
  }

  return NextResponse.json({ meal: { ...mealData, photoUrl }, photoError });
}
