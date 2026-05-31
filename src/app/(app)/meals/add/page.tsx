"use client";

import { useState, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { compressImage } from "@/lib/gemini/compress";
import { mealTypes } from "@/types/meal";

export default function AddMealPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);

  const [name, setName] = useState("");
  const [mealType, setMealType] = useState("Lunch");
  const [carbs, setCarbs] = useState(0);
  const [protein, setProtein] = useState(0);
  const [fats, setFats] = useState(0);
  const [notes, setNotes] = useState("");
  const [foodDescription, setFoodDescription] = useState("");

  async function handlePhoto(file: File) {
    setError(null);

    // Show preview
    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);

    // Compress
    const compressed = await compressImage(file, 1024, 0.75);
    setPhotoBlob(compressed);
  }

  async function handleAnalyze() {
    if (!photoBlob && !foodDescription.trim()) return;
    setAnalyzing(true);
    setError(null);

    try {
      const body: Record<string, string> = {};

      if (foodDescription.trim()) {
        body.text = foodDescription.trim();
      }

      if (photoBlob) {
        const reader = new FileReader();
        const base64 = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(photoBlob);
        });
        body.image = base64;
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

  function handleRemovePhoto() {
    setPhotoPreview(null);
    setPhotoBlob(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    const offset = -d.getTimezoneOffset();
    const sign = offset >= 0 ? "+" : "-";
    const tz = `${sign}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
    const localISO = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.000${tz}`;

    const body: Record<string, unknown> = { name, mealType, carbs, protein, fats, notes, eatenAt: localISO };

    // Include photo if available
    if (photoBlob) {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(photoBlob);
      });
      body.imageBase64 = base64;
    }

    const res = await fetch("/api/meals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Failed to save meal");
      setPending(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="space-y-5">
      <PageHeader eyebrow="Log" title="Add meal" />

      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="space-y-4 rounded-lg bg-white/80 p-4 shadow-soft">
          {/* Photo upload */}
          {photoPreview ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoPreview}
                alt="Food preview"
                className="h-48 w-full rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="absolute right-2 top-2 rounded-full bg-ink/60 px-3 py-1 text-xs text-white"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-herb/40 bg-mist px-4 py-6 text-sm font-semibold text-herb"
            >
              <Camera aria-hidden="true" size={19} />
              Take or upload a photo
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
              if (file) handlePhoto(file);
            }}
          />

          {/* AI Analyze button — shown when photo or description is available and no name set yet */}
          {(photoBlob || foodDescription.trim()) && !name && (
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-citrus px-4 py-3 text-sm font-semibold text-ink shadow-soft disabled:opacity-50"
            >
              {analyzing ? (
                <Loader2 aria-hidden="true" size={18} className="animate-spin" />
              ) : (
                <Sparkles aria-hidden="true" size={18} />
              )}
              {analyzing ? "Analyzing..." : "Analyze with AI"}
            </button>
          )}

          {/* Describe what you ate — shown alongside photo or on its own */}
          {!name && (
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                {photoBlob ? "Add more details (optional)" : "Or describe what you ate"}
              </label>
              <textarea
                value={foodDescription}
                onChange={(e) => setFoodDescription(e.target.value)}
                placeholder={photoBlob ? "e.g. Large portion of Pan Mee" : "e.g. 2 full boiled eggs with toast and coffee"}
                rows={3}
                className="w-full resize-none rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
              />
            </div>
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
              placeholder="Chicken rice"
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

          {/* Macros */}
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

          {/* Notes */}
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-ink">Notes</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you eat?"
              rows={5}
              className="w-full resize-none rounded-lg border border-ink/10 bg-white px-3 py-3 text-base outline-none ring-herb/30 focus:ring-4"
            />
          </label>
        </section>

        {/* Submit */}
        <button
          type="submit"
          disabled={pending || !name}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-herb px-4 py-4 text-sm font-semibold text-white shadow-soft disabled:opacity-50"
        >
          {pending ? "Saving..." : "Save meal"}
        </button>

        {error && (
          <p className="text-center text-sm text-tomato">{error}</p>
        )}
      </form>
    </main>
  );
}
