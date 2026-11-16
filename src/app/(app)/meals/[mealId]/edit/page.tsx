"use client";

import { useEffect, useState, use, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ImagePlus, Loader2, Sparkles } from "lucide-react";

import {
  MealItemsEditor,
  toEditable,
  type EditableItem,
} from "@/components/meal/meal-items-editor";
import { StickySaveBar } from "@/components/meal/sticky-save-bar";
import { BackLink } from "@/components/ui/back-link";
import { PageHeader } from "@/components/ui/page-header";
import { sumItems } from "@/lib/meal-items";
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
  const [items, setItems] = useState<EditableItem[]>([]);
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
        setItems(toEditable(m.items ?? []));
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
    if (items.length > 0 && !window.confirm("Replace the foods below with a new estimate?")) return;
    setAnalyzing(true);
    setError(null);

    try {
      let base64: string | null = null;

      if (photoBase64) {
        // Use the newly uploaded photo
        base64 = photoBase64;
      } else if (existingPhotoUrl) {
        // Fetch existing photo and convert to base64
        base64 = await urlToBase64(existingPhotoUrl);
      }

      if (!base64 && !aiContext.trim()) {
        setAnalyzing(false);
        return;
      }

      const body: Record<string, string> = {};
      if (base64) body.image = base64;
      if (aiContext.trim()) body.text = aiContext.trim();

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const body: Record<string, unknown> = {
      name: name.trim() || undefined,
      mealType,
      items: items.map(({ key: _key, ...item }) => item),
      notes,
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

    const result = await res.json().catch(() => ({}));
    if (result.photoError) {
      window.alert("Your changes were saved, but the new photo could not be uploaded.");
    }

    router.push(`/meals/${mealId}`);
    router.refresh();
  }

  const hasPhoto = !!(newPhotoBlob || existingPhotoUrl);
  const totals = sumItems(items);
  const canSave = items.length > 0 && items.every((i) => i.name.trim());

  if (loading) return null;

  return (
    <main className="space-y-6">
      <BackLink href={`/meals/${mealId}`} label="Back to meal" />

      <PageHeader title="Edit meal" />

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="card space-y-4 p-4">
          {newPhotoPreview ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={newPhotoPreview}
                alt="New meal photo"
                className="h-48 w-full rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={handleRemoveNewPhoto}
                className="absolute right-2 top-2 rounded-full bg-ink/70 px-3 py-1 text-xs font-medium text-white"
              >
                Remove
              </button>
            </div>
          ) : existingPhotoUrl ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={existingPhotoUrl}
                alt="Current meal photo"
                className="h-48 w-full rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-2 top-2 rounded-full bg-ink/70 px-3 py-1 text-xs font-medium text-white"
              >
                Change
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center gap-2 rounded-lg border border-dashed border-ink/25 py-8 text-sm font-medium text-ink/65 transition-colors hover:bg-mist/50"
            >
              <ImagePlus aria-hidden="true" size={24} strokeWidth={1.5} />
              Add a photo
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleNewPhoto(file);
            }}
          />

          <label className="block">
            <span className="field-label">
              {hasPhoto ? "Context for the AI (optional)" : "Describe the meal for the AI"}
            </span>
            <textarea
              value={aiContext}
              onChange={(e) => setAiContext(e.target.value)}
              placeholder={
                hasPhoto ? "This is a Coke Zero, not regular Coke" : "2 boiled eggs, toast and coffee"
              }
              rows={2}
              className="input resize-none"
            />
          </label>
          <button
            type="button"
            onClick={analyzeCurrentPhoto}
            disabled={analyzing || (!hasPhoto && !aiContext.trim())}
            className="btn btn-secondary w-full"
          >
            {analyzing ? (
              <Loader2 aria-hidden="true" size={18} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <Sparkles aria-hidden="true" size={18} strokeWidth={1.5} className="text-herb" />
            )}
            {analyzing ? "Analyzing" : "Re-estimate with AI"}
          </button>
        </section>

        <section className="card space-y-4 p-4">
          <label className="block">
            <span className="field-label">Meal name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required className="input" />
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

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="field-label">Date</span>
              <input
                type="date"
                value={eatenDate}
                onChange={(e) => setEatenDate(e.target.value)}
                className="input"
              />
            </label>
            <label className="block">
              <span className="field-label">Time</span>
              <input
                type="time"
                value={eatenTime}
                onChange={(e) => setEatenTime(e.target.value)}
                className="input"
              />
            </label>
          </div>
        </section>

        <MealItemsEditor items={items} onChange={setItems} />

        <label className="block">
          <span className="field-label">Notes</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="input resize-none"
          />
        </label>

        {error && <p className="text-sm text-tomato">{error}</p>}

        <StickySaveBar
          totals={totals}
          label="Save"
          busyLabel="Saving"
          busy={saving}
          disabled={!canSave}
        />
      </form>
    </main>
  );
}
