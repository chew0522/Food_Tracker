import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signPhotoUrls } from "@/lib/photos";
import { parseItems } from "@/lib/meal-items";
import { fetchMealItems, insertMealItems, mealTotalsColumns } from "@/lib/meal-items-db";
import {
  isMealType,
  isValidImage,
  parseDateString,
  parseString,
} from "@/lib/validation";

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
    ? (await signPhotoUrls(supabase, [photo.storage_path]))[photo.storage_path]
    : undefined;

  const items = await fetchMealItems(supabase, id);

  return NextResponse.json({ meal: { ...data, photoUrl, items } });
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

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  const bad = (msg: string) => NextResponse.json({ error: msg }, { status: 400 });

  if (body.name !== undefined) {
    const name = parseString(body.name, 200);
    if (!name) return bad("Invalid name");
    updates.title = name;
  }
  if (body.mealType !== undefined) {
    if (!isMealType(body.mealType)) return bad("Invalid meal type");
    updates.meal_type = body.mealType;
  }
  if (body.notes !== undefined) {
    if (typeof body.notes !== "string") return bad("Invalid notes");
    updates.description = body.notes.slice(0, 2000);
  }
  if (body.eatenAt !== undefined) {
    const eatenAt = parseDateString(body.eatenAt);
    if (!eatenAt) return bad("Invalid eatenAt");
    updates.eaten_at = eatenAt;
  }
  if (body.imageBase64 != null && !isValidImage(body.imageBase64)) {
    return NextResponse.json({ error: "Image is too large" }, { status: 413 });
  }

  let items: ReturnType<typeof parseItems> = null;
  if (body.items !== undefined) {
    items = parseItems(body.items);
    if (!items) return bad("Invalid foods");
    Object.assign(updates, mealTotalsColumns(items));
  }

  if (Object.keys(updates).length === 0) {
    if (!body.imageBase64) return bad("Nothing to update");
    updates.updated_at = new Date().toISOString(); // photo-only change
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

  if (items) {
    // Replace the whole item list; roll back to the old list if the insert fails
    const { data: oldRows } = await supabase
      .from("meal_items")
      .select("*")
      .eq("meal_id", id)
      .eq("user_id", user.id);

    await supabase.from("meal_items").delete().eq("meal_id", id).eq("user_id", user.id);
    const itemsError = await insertMealItems(supabase, user.id, id, items);

    if (itemsError) {
      if (oldRows && oldRows.length > 0) {
        await supabase.from("meal_items").insert(oldRows);
      }
      return NextResponse.json({ error: itemsError }, { status: 500 });
    }
  }

  // Handle photo replacement if a new image is provided
  let photoError = false;
  if (body.imageBase64) {
    try {
      const { data: oldPhoto } = await supabase
        .from("meal_photos")
        .select("storage_path")
        .eq("meal_id", id)
        .maybeSingle();

      // Upload the new photo first (unique path for cache-busting) so a failure keeps the old one
      const base64Data = body.imageBase64.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");
      const storagePath = `${user.id}/${id}_${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("food-photos")
        .upload(storagePath, buffer, {
          contentType: "image/jpeg",
          upsert: false,
        });
      if (uploadError) throw uploadError;

      await supabase.from("meal_photos").delete().eq("meal_id", id);

      const { error: rowError } = await supabase.from("meal_photos").insert({
        meal_id: id,
        user_id: user.id,
        storage_path: storagePath,
        image_type: "food",
        compressed_size_bytes: buffer.byteLength,
      });
      if (rowError) {
        await supabase.storage.from("food-photos").remove([storagePath]);
        throw rowError;
      }

      if (oldPhoto?.storage_path) {
        await supabase.storage.from("food-photos").remove([oldPhoto.storage_path]);
      }
    } catch (err) {
      console.error("Photo replacement failed:", err);
      photoError = true;
    }
  }

  return NextResponse.json({ meal: data, photoError });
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
