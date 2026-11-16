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
    <div className="space-y-4">
      {children}
      <div className="grid grid-cols-2 gap-3">
        <Link href={cancelHref} className="btn btn-secondary">
          Cancel
        </Link>
        {onSave ? (
          <button type="button" onClick={onSave} disabled={saving} className="btn btn-primary">
            {saving ? "Saving" : saveLabel}
          </button>
        ) : (
          <Link href="/settings" className="btn btn-primary">
            {saveLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
