import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "food-photos";
const SIGNED_URL_TTL_SECONDS = 60 * 60;

/** Returns a map of storage_path -> short-lived signed URL (bucket is private). */
export async function signPhotoUrls(
  supabase: SupabaseClient,
  paths: string[],
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  if (unique.length === 0) return {};

  const { data } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(unique, SIGNED_URL_TTL_SECONDS);

  const map: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
  }
  return map;
}
