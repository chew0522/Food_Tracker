import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseUrl } from "@/lib/supabase/env";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("meals")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  // Fetch photo separately
  const { data: photo } = await supabase
    .from("meal_photos")
    .select("storage_path")
    .eq("meal_id", id)
    .maybeSingle();

  const photoUrl = photo?.storage_path
    ? `${getSupabaseUrl()}/storage/v1/object/public/food-photos/${photo.storage_path}`
    : undefined;

  return NextResponse.json({ meal: { ...data, photoUrl } });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json();
  const updates: Record<string, unknown> = {};

  if (body.name !== undefined) updates.title = body.name;
  if (body.mealType !== undefined) updates.meal_type = body.mealType;
  if (body.notes !== undefined) updates.description = body.notes;
  if (body.eatenAt !== undefined) updates.eaten_at = body.eatenAt;
  if (body.carbs !== undefined) {
    updates.manual_carbs_g = body.carbs;
    updates.use_manual_values = true;
  }
  if (body.protein !== undefined) {
    updates.manual_protein_g = body.protein;
    updates.use_manual_values = true;
  }
  if (body.fats !== undefined) {
    updates.manual_fat_g = body.fats;
    updates.use_manual_values = true;
  }
  if (body.carbs !== undefined || body.protein !== undefined || body.fats !== undefined) {
    const c = body.carbs ?? 0;
    const p = body.protein ?? 0;
    const f = body.fats ?? 0;
    updates.manual_calories = Math.round(c * 4 + p * 4 + f * 9);
  }

  const { data, error } = await supabase
    .from("meals")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Handle photo replacement if a new image is provided
  if (body.imageBase64) {
    try {
      // Delete old photo from storage
      const { data: oldPhoto } = await supabase
        .from("meal_photos")
        .select("storage_path")
        .eq("meal_id", id)
        .maybeSingle();

      if (oldPhoto?.storage_path) {
        await supabase.storage.from("food-photos").remove([oldPhoto.storage_path]);
      }

      // Delete old meal_photos row
      await supabase.from("meal_photos").delete().eq("meal_id", id);

      // Upload new photo with unique path (cache-busting)
      const base64Data = body.imageBase64.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");
      const timestamp = Date.now();
      const storagePath = `${user.id}/${id}_${timestamp}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("food-photos")
        .upload(storagePath, buffer, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (!uploadError) {
        await supabase.from("meal_photos").insert({
          meal_id: id,
          user_id: user.id,
          storage_path: storagePath,
          image_type: "food",
          compressed_size_bytes: buffer.byteLength,
        });
      }
    } catch {
      // Photo replacement failed — meal was still updated
    }
  }

  return NextResponse.json({ meal: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Get storage path before deleting the meal
  const { data: photo } = await supabase
    .from("meal_photos")
    .select("storage_path")
    .eq("meal_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  // Delete the meal (cascades to meal_photos)
  const { error } = await supabase
    .from("meals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Clean up storage
  if (photo?.storage_path) {
    await supabase.storage.from("food-photos").remove([photo.storage_path]);
  }

  return NextResponse.json({ success: true });
}
