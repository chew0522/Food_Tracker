import { mealTypes, type MealType } from "@/types/meal";

/** Returns a finite number within [min, max], or null if invalid. */
export function parseNumber(value: unknown, min = 0, max = 100000): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (value < min || value > max) return null;
  return value;
}

export function parseString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxLength) return null;
  return trimmed;
}

export function isMealType(value: unknown): value is MealType {
  return typeof value === "string" && (mealTypes as readonly string[]).includes(value);
}

export function parseDateString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Max accepted size of a base64 image payload (~4 MB of characters). */
export const MAX_IMAGE_CHARS = 4_000_000;

export function isValidImage(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= MAX_IMAGE_CHARS;
}

export function parseTzOffset(value: unknown): number {
  const n = typeof value === "string" ? parseInt(value, 10) : value;
  return typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 14 * 60 ? n : 0;
}

/** Local calendar date (YYYY-MM-DD) for an instant, given getTimezoneOffset() minutes. */
export function localDateString(iso: string, tzOffset: number): string {
  return new Date(new Date(iso).getTime() - tzOffset * 60000).toISOString().slice(0, 10);
}
