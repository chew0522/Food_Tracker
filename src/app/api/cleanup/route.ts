import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "Cleanup not configured" }, { status: 500 });
  }

  // Validate the secret from the request header
  const authHeader = request.headers.get("x-cron-secret");
  const a = Buffer.from(authHeader ?? "");
  const b = Buffer.from(cronSecret);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const cutoff = sevenDaysAgo.toISOString();

    // Find old meals with photos
    const { data: oldMeals, error: selectError } = await supabase
      .from("meals")
      .select("id, user_id")
      .lt("eaten_at", cutoff);

    if (selectError) throw selectError;

    if (!oldMeals || oldMeals.length === 0) {
      return NextResponse.json({ deleted: 0 });
    }

    const mealIds = oldMeals.map((m) => m.id);

    // Get storage paths for photos to delete
    const { data: photos, error: photosError } = await supabase
      .from("meal_photos")
      .select("storage_path")
      .in("meal_id", mealIds);

    if (photosError) throw photosError;

    // Delete storage files
    if (photos && photos.length > 0) {
      const storagePaths = photos
        .map((p) => p.storage_path)
        .filter(Boolean) as string[];

      if (storagePaths.length > 0) {
        const { error: removeError } = await supabase.storage
          .from("food-photos")
          .remove(storagePaths);
        if (removeError) throw removeError;
      }
    }

    // Delete meals (cascades to meal_photos)
    const { error } = await supabase
      .from("meals")
      .delete()
      .in("id", mealIds);

    if (error) throw error;

    return NextResponse.json({ deleted: oldMeals.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cleanup failed" },
      { status: 500 },
    );
  }
}
