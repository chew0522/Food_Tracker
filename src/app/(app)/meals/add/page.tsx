"use client";

import { useState, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Sparkles } from "lucide-react";

import {
  MealItemsEditor,
  toEditable,
  type EditableItem,
} from "@/components/meal/meal-items-editor";
import { StickySaveBar } from "@/components/meal/sticky-save-bar";
import { PageHeader } from "@/components/ui/page-header";
import { sumItems } from "@/lib/meal-items";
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
  const [items, setItems] = useState<EditableItem[]>([]);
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
    if (items.length > 0 && !window.confirm("Replace the foods below with a new estimate?")) return;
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
      setItems(toEditable(data.items ?? []));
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

    const body: Record<string, unknown> = {
      name: name.trim() || undefined,
      mealType,
      items: items.map(({ key: _key, ...item }) => item),
      notes,
      eatenAt: localISO,
    };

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

    if (data.photoError) {
      window.alert("Your meal was saved, but the photo could not be uploaded. You can add it from the meal page.");
    }

    router.push("/dashboard");
    router.refresh();
  }

  const totals = sumItems(items);
  const canSave = items.length > 0 && items.every((i) => i.name.trim());

  return (
    <main className="space-y-6">
      <PageHeader title="Add meal" subtitle="Snap a photo or describe what you ate" />

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="card space-y-4 p-4">
          {photoPreview ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoPreview}
                alt="Meal preview"
                className="h-48 w-full rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="absolute right-2 top-2 rounded-full bg-ink/70 px-3 py-1 text-xs font-medium text-white"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center gap-2 rounded-lg border border-dashed border-ink/25 py-8 text-sm font-medium text-ink/65 transition-colors hover:bg-mist/50"
            >
              <ImagePlus aria-hidden="true" size={24} strokeWidth={1.5} />
              Take or choose a photo
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handlePhoto(file);
            }}
          />

          <label className="block">
            <span className="field-label">
              {photoBlob ? "Details (optional)" : "Or describe the meal"}
            </span>
            <textarea
              value={foodDescription}
              onChange={(e) => setFoodDescription(e.target.value)}
              placeholder={
                photoBlob
                  ? "Large portion, no sugar in the coffee"
                  : "2 boiled eggs, toast and coffee"
              }
              rows={3}
              className="input resize-none"
            />
          </label>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing || (!photoBlob && !foodDescription.trim())}
            className="btn btn-secondary w-full"
          >
            {analyzing ? (
              <Loader2 aria-hidden="true" size={18} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <Sparkles aria-hidden="true" size={18} strokeWidth={1.5} className="text-herb" />
            )}
            {analyzing ? "Analyzing" : items.length > 0 ? "Re-estimate with AI" : "Estimate with AI"}
          </button>
        </section>

        <section className="card space-y-4 p-4">
          <label className="block">
            <span className="field-label">Meal name (optional)</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Defaults to the foods you add"
              className="input"
            />
          </label>

          <label className="block">
            <span className="field-label">Meal type</span>
            <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="input">
              {mealTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </section>

        <MealItemsEditor items={items} onChange={setItems} />

        <label className="block">
          <span className="field-label">Notes</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything else to remember"
            rows={3}
            className="input resize-none"
          />
        </label>

        {error && <p className="text-sm text-tomato">{error}</p>}

        <StickySaveBar
          totals={totals}
          label="Save meal"
          busyLabel="Saving"
          busy={pending}
          disabled={!canSave}
        />
      </form>
    </main>
  );
}
