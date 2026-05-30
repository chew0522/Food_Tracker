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
    <section className="space-y-5">
      <div className="rounded-lg bg-white/80 p-4 shadow-soft">
        <div className="flex flex-col items-center gap-3">
          <label className="relative flex h-28 w-28 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-mist text-herb shadow-soft">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt="Profile preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound aria-hidden="true" size={48} />
            )}
            <span className="absolute bottom-1 right-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-herb text-white shadow-soft">
              <Camera aria-hidden="true" size={17} />
            </span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handlePhotoChange}
            />
          </label>

          {editingName ? (
            <div className="flex w-full gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleNameSave(); if (e.key === "Escape") setEditingName(false); }}
                className="w-full rounded-lg border border-ink/10 bg-white px-3 py-2 text-base text-center font-bold outline-none ring-herb/30 focus:ring-4"
                autoFocus
              />
              <button
                type="button"
                onClick={handleNameSave}
                className="rounded-lg bg-herb px-4 py-2 text-sm font-semibold text-white"
              >
                Save
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              className="text-lg font-bold text-ink hover:underline"
            >
              {profile?.displayName || "Add display name"}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3 rounded-lg bg-white/80 p-2 shadow-soft">
        <SettingsLink
          href="/settings/weight"
          label="Weight"
          value={`${weight} ${profile?.weightUnit ?? "kg"}`}
        />
        <SettingsLink
          href="/settings/multipliers"
          label="Multipliers"
          value={`C ${carbsMul}x &middot; P ${proteinMul}x`}
        />
        <div className="px-3 py-2">
          <p className="text-sm font-semibold text-ink/60">Daily targets (auto-calculated)</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-mist/80 px-2 py-2 text-center">
              <p className="text-xs font-semibold text-ink/50">Carbs</p>
              <p className="text-sm font-bold text-ink">{targetCarbs}g</p>
            </div>
            <div className="rounded-lg bg-mist/80 px-2 py-2 text-center">
              <p className="text-xs font-semibold text-ink/50">Protein</p>
              <p className="text-sm font-bold text-ink">{targetProtein}g</p>
            </div>
            <div className="rounded-lg bg-mist/80 px-2 py-2 text-center">
              <p className="text-xs font-semibold text-ink/50">Fats</p>
              <p className="text-sm font-bold text-ink">{targetFats}g</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg bg-herb px-4 py-4 text-white">
          <p className="text-sm font-semibold opacity-80">Calories target</p>
          <p className="mt-2 text-3xl font-bold">{caloriesTarget}</p>
        </div>
      </div>

      <form action="/auth/signout" method="post">
        <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-tomato px-4 py-4 text-sm font-semibold text-white shadow-soft">
          <LogOut aria-hidden="true" size={18} />
          Log out
        </button>
      </form>
    </section>
  );
}

type SettingsLinkProps = {
  href: string;
  label: string;
  value: string;
};

function SettingsLink({ href, label, value }: SettingsLinkProps) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-4 rounded-lg px-3 py-4"
    >
      <div>
        <p className="text-base font-bold text-ink">{label}</p>
        <p className="mt-1 text-sm text-ink/60" dangerouslySetInnerHTML={{ __html: value }} />
      </div>
      <ChevronRight aria-hidden="true" className="text-ink/35" size={22} />
    </Link>
  );
}
