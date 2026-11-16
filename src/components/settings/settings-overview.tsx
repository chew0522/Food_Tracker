"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Camera, ChevronRight, LogOut, UserRound } from "lucide-react";

import { calculateCaloriesTarget } from "@/lib/settings";

type ProfileData = {
  displayName: string;
  weightValue: number | null;
  weightUnit: string;
  defaultCarbsMultiplier: number;
  defaultProteinMultiplier: number;
};

export function SettingsOverview() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((p) => {
        setProfile(p);
        setNameInput(p.displayName ?? "");
      });
  }, []);

  function handleNameSave() {
    if (!profile) return;
    fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: nameInput.trim() || null }),
    }).then(() => {
      setProfile({ ...profile, displayName: nameInput.trim() });
      setEditingName(false);
    });
  }

  const weight = profile?.weightValue ?? 70;
  const carbsMul = profile?.defaultCarbsMultiplier ?? 1.5;
  const proteinMul = profile?.defaultProteinMultiplier ?? 1.5;

  const targetCarbs = Math.round(weight * carbsMul);
  const targetProtein = Math.round(weight * proteinMul);
  const targetFats = 50;

  const caloriesTarget = useMemo(
    () => calculateCaloriesTarget(targetCarbs, targetProtein, targetFats),
    [targetCarbs, targetProtein, targetFats],
  );

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setPhotoUrl(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  }

  return (
    <section className="space-y-6">
      <div className="card p-4">
        <div className="flex flex-col items-center gap-3">
          <label className="relative flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-mist text-ink/35">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="Profile preview" className="h-full w-full object-cover" />
            ) : (
              <UserRound aria-hidden="true" size={40} strokeWidth={1.5} />
            )}
            <span className="absolute bottom-1 right-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/10 bg-white text-ink">
              <Camera aria-hidden="true" size={16} strokeWidth={1.5} />
            </span>
            <input type="file" accept="image/*" className="sr-only" onChange={handlePhotoChange} />
          </label>

          {editingName ? (
            <div className="flex w-full gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleNameSave();
                  if (e.key === "Escape") setEditingName(false);
                }}
                aria-label="Display name"
                className="input-sm text-center font-medium"
                autoFocus
              />
              <button type="button" onClick={handleNameSave} className="btn btn-primary min-h-0 py-2">
                Save
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              className="text-lg font-semibold text-ink hover:underline"
            >
              {profile?.displayName || "Add display name"}
            </button>
          )}
        </div>
      </div>

      <div className="card divide-y divide-ink/10">
        <SettingsLink
          href="/settings/weight"
          label="Weight"
          value={`${weight} ${profile?.weightUnit ?? "kg"}`}
        />
        <SettingsLink
          href="/settings/multipliers"
          label="Multipliers"
          value={`Carbs ${carbsMul}× · Protein ${proteinMul}×`}
        />
        <SettingsLink
          href="/settings/foods"
          label="My foods"
          value="Foods you eat often, ready to pick when logging"
        />
      </div>

      <div className="card p-4">
        <h2 className="text-base font-semibold text-ink">Daily targets</h2>
        <p className="mt-1 text-sm text-ink/65">Calculated from your weight and multipliers</p>
        <div className="mt-3 border-t-2 border-ink text-sm tabular-nums">
          <TargetRow label="Carbs" dot="bg-carb" value={`${targetCarbs} g`} />
          <TargetRow label="Protein" dot="bg-protein" value={`${targetProtein} g`} />
          <TargetRow label="Fats" dot="bg-fat" value={`${targetFats} g`} />
          <div className="flex items-baseline justify-between border-t-2 border-ink py-3">
            <span className="font-semibold text-ink">Calories</span>
            <span className="text-lg font-semibold text-ink">{caloriesTarget} kcal</span>
          </div>
        </div>
      </div>

      <form action="/auth/signout" method="post">
        <button className="btn btn-secondary w-full">
          <LogOut aria-hidden="true" size={16} strokeWidth={1.5} />
          Log out
        </button>
      </form>
    </section>
  );
}

function TargetRow({ label, dot, value }: { label: string; dot: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-ink/10 py-3">
      <span className="flex items-center gap-2 font-medium text-ink">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dot}`} />
        {label}
      </span>
      <span className="text-ink">{value}</span>
    </div>
  );
}

type SettingsLinkProps = {
  href: string;
  label: string;
  value: string;
};

function SettingsLink({ href, label, value }: SettingsLinkProps) {
  return (
    <Link href={href} className="flex items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-mist/50">
      <div className="min-w-0">
        <p className="text-base font-medium text-ink">{label}</p>
        <p className="mt-1 text-sm text-ink/65">{value}</p>
      </div>
      <ChevronRight aria-hidden="true" className="shrink-0 text-ink/35" size={20} strokeWidth={1.5} />
    </Link>
  );
}
