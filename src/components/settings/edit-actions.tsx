import Link from "next/link";
import type { ReactNode } from "react";

type EditActionsProps = {
  saveLabel?: string;
  cancelHref?: string;
  onSave?: () => void;
  saving?: boolean;
  children?: ReactNode;
};

export function EditActions({
  saveLabel = "Save",
  cancelHref = "/settings",
  onSave,
  saving,
  children,
}: EditActionsProps) {
  return (
    <div className="space-y-3">
      {children}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href={cancelHref}
          className="flex items-center justify-center rounded-lg border border-ink/15 bg-white/80 px-4 py-4 text-sm font-semibold text-ink"
        >
          Cancel
        </Link>
        {onSave ? (
          <button
            onClick={onSave}
            disabled={saving}
            className="flex items-center justify-center rounded-lg bg-herb px-4 py-4 text-sm font-semibold text-white shadow-soft disabled:opacity-50"
          >
            {saving ? "Saving..." : saveLabel}
          </button>
        ) : (
          <Link
            href="/settings"
            className="flex items-center justify-center rounded-lg bg-herb px-4 py-4 text-sm font-semibold text-white shadow-soft"
          >
            {saveLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
