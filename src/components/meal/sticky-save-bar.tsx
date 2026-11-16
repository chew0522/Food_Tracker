import { MacroLine } from "@/components/meal/macro-line";

type StickySaveBarProps = {
  totals: { calories: number; carbs: number; protein: number; fats: number };
  label: string;
  busyLabel: string;
  busy: boolean;
  disabled?: boolean;
};

/** Meal totals plus the save button, pinned just above the bottom navigation. */
export function StickySaveBar({ totals, label, busyLabel, busy, disabled }: StickySaveBarProps) {
  return (
    <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+96px)] z-10 flex items-center justify-between gap-3 rounded-xl border border-ink/10 bg-white p-3">
      <div className="min-w-0">
        <p className="text-lg font-semibold tabular-nums text-ink">
          {totals.calories} <span className="text-xs font-normal text-ink/55">kcal</span>
        </p>
        <MacroLine carbs={totals.carbs} protein={totals.protein} fats={totals.fats} />
      </div>
      <button type="submit" disabled={busy || disabled} className="btn btn-primary shrink-0">
        {busy ? busyLabel : label}
      </button>
    </div>
  );
}
