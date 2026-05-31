"use client";

import { useEffect, useState, use, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Camera, Loader2, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { compressImage } from "@/lib/gemini/compress";
import { mealTypes } from "@/types/meal";

type EditMealPageProps = {
  params: Promise<{
    mealId: string;
  }>;
};

async function urlToBase64(url: string): Promise<string> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export default function EditMealPage({ params }: EditMealPageProps) {
  const { mealId } = use(params);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [mealType, setMealType] = useState("Lunch");
  const [carbs, setCarbs] = useState(0);
  const [protein, setProtein] = useState(0);
  const [fats, setFats] = useState(0);
  const [notes, setNotes] = useState("");
  const [eatenDate, setEatenDate] = useState("");
  const [eatenTime, setEatenTime] = useState("");
  const [aiContext, setAiContext] = useState("");

  // Photo state
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(null);
  const [newPhotoBlob, setNewPhotoBlob] = useState<Blob | null>(null);
  const [newPhotoPreview, setNewPhotoPreview] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/meals/${mealId}`)
      .then((res) => res.json())
      .then((data) => {
        const m = data.meal;
        setName(m.title);
        setMealType(m.meal_type);
        setCarbs(Number(m.manual_carbs_g ?? m.ai_carbs_g ?? 0));
        setProtein(Number(m.manual_protein_g ?? m.ai_protein_g ?? 0));
        setFats(Number(m.manual_fat_g ?? m.ai_fat_g ?? 0));
        setNotes(m.description ?? "");
        setExistingPhotoUrl(m.photoUrl ?? null);

        // Convert UTC eaten_at to local date and time
        const d = new Date(m.eaten_at);
        const pad = (n: number) => n.toString().padStart(2, "0");
        setEatenDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
        setEatenTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
        setLoading(false);
      });
  }, [mealId]);

  async function handleNewPhoto(file: File) {
    setError(null);

    const previewUrl = URL.createObjectURL(file);
    setNewPhotoPreview(previewUrl);

    const compressed = await compressImage(file, 1024, 0.75);
    setNewPhotoBlob(compressed);

    // Convert to base64 for analyze/save
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(compressed);
    });
    setPhotoBase64(base64);
  }

  function handleRemoveNewPhoto() {
    setNewPhotoPreview(null);
    setNewPhotoBlob(null);
    setPhotoBase64(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function analyzeCurrentPhoto() {
    setAnalyzing(true);
    setError(null);

    try {
      let base64: string;

      if (photoBase64) {
        // Use the newly uploaded photo
        base64 = photoBase64;
      } else if (existingPhotoUrl) {
        // Fetch existing photo and convert to base64
        base64 = await urlToBase64(existingPhotoUrl);
      } else {
        setAnalyzing(false);
        return;
      }

      const body: Record<string, string> = { image: base64 };
      if (aiContext.trim()) {
        body.text = aiContext.trim();
      }

      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Analysis failed");
        setAnalyzing(false);
        return;
      }

      setName(data.name ?? "");
      setMealType(data.mealType ?? "Lunch");
      setCarbs(data.carbs ?? 0);
      setProtein(data.protein ?? 0);
      setFats(data.fats ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    }

    setAnalyzing(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const body: Record<string, unknown> = {
      name, mealType, carbs, protein, fats, notes,
    };

    // Build local timestamp from date + time
    if (eatenDate && eatenTime) {
      const d = new Date(`${eatenDate}T${eatenTime}:00`);
      const pad = (n: number) => n.toString().padStart(2, "0");
      const offset = -d.getTimezoneOffset();
      const sign = offset >= 0 ? "+" : "-";
      const tz = `${sign}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
      body.eatenAt = `${eatenDate}T${eatenTime}:00.000${tz}`;
    }

    // Include new photo if one was uploaded
    if (photoBase64) {
      body.imageBase64 = photoBase64;
    }

    const res = await fetch(`/api/meals/${mealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to save");
      setSaving(false);
      return;
    }

    router.push(`/meals/${mealId}`);
    router.refresh();
  }

  const hasPhoto = !!(newPhotoBlob || existingPhotoUrl);

  if (loading) return null;

  return (
    <main className="space-y-5">
      <Link
        href={`/meals/${mealId}`}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ink shadow-soft"
        aria-label="Back to meal"
      >
        <ArrowLeft aria-hidden="true" size={20} />
      </Link>

      <PageHeader eyebrow="Edit" title="Edit meal" />

      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="space-y-4 rounded-lg bg-white/80 p-4 shadow-soft">
          {/* Photo section */}
          {newPhotoPreview ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={newPhotoPreview}
                alt="New food photo"
                className="h-48 w-full rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={handleRemoveNewPhoto}
                className="absolute right-2 top-2 rounded-full bg-ink/60 px-3 py-1 text-xs text-white"
              >
                Remove
              </button>
            </div>
          ) : existingPhotoUrl ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={existingPhotoUrl}
                alt="Current food photo"
                className="h-48 w-full rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-2 top-2 rounded-full bg-herb/80 px-3 py-1 text-xs text-white"
              >
                Change
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-herb/40 bg-mist px-4 py-6 text-sm font-semibold text-herb"
            >
              <Camera aria-hidden="true" size={19} />
              Add a photo
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleNewPhoto(file);
            }}
          />

          {/* Analyze with AI button — re-analyzes current or new photo */}
          {hasPhoto && (
            <>
              <button
                type="button"
                onClick={analyzeCurrentPhoto}
                disabled={analyzing}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-citrus px-4 py-3 text-sm font-semibold text-ink shadow-soft disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 aria-hidden="true" size={18} className="animate-spin" />
                ) : (
                  <Sparkles aria-hidden="true" size={18} />
                )}
                {analyzing ? "Analyzing..." : "Re-analyze with AI"}
              </button>

              <div>
                <label className="mb-2 block text-sm font-semibold text-ink">
                  Add context (optional)
                </label>
                <textarea
                  value={aiContext}
                  onChange={(e) => setAiContext(e.target.value)}
                  placeholder="e.g. This is a coke zero, not regular coke"
                  rows={2}
                  className="w-full resize-none rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {/* Meal name */}
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-ink">
              Meal name
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
            />
          </label>

          {/* Meal type */}
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-ink">
              Meal type
            </span>
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base text-ink outline-none ring-herb/30 focus:ring-4"
            >
              {mealTypes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>

          {/* Date & time */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">Date</span>
              <input
                type="date"
                value={eatenDate}
                onChange={(e) => setEatenDate(e.target.value)}
                className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base text-ink outline-none ring-herb/30 focus:ring-4"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">Time</span>
              <input
                type="time"
                value={eatenTime}
                onChange={(e) => setEatenTime(e.target.value)}
                className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base text-ink outline-none ring-herb/30 focus:ring-4"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">Carbs (g)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={carbs}
                onChange={(e) => setCarbs(e.target.valueAsNumber || 0)}
                className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">Protein (g)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={protein}
                onChange={(e) => setProtein(e.target.valueAsNumber || 0)}
                className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">Fats (g)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={fats}
                onChange={(e) => setFats(e.target.valueAsNumber || 0)}
                className="w-full rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-ink">Notes</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              className="w-full resize-none rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
            />
          </label>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <Link
            href={`/meals/${mealId}`}
            className="flex items-center justify-center rounded-lg border border-ink/15 bg-white/80 px-4 py-4 text-sm font-semibold text-ink"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center rounded-lg bg-herb px-4 py-4 text-sm font-semibold text-white shadow-soft disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>

        {error && (
          <p className="text-center text-sm text-tomato">{error}</p>
        )}
      </form>
    </main>
  );
}
