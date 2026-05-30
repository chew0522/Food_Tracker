import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { MultipliersEditForm } from "@/components/settings/multipliers-edit-form";
import { PageHeader } from "@/components/ui/page-header";

export default function MultipliersSettingsPage() {
  return (
    <main className="space-y-5">
      <Link
        href="/settings"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ink shadow-soft"
        aria-label="Back to settings"
      >
        <ArrowLeft aria-hidden="true" size={20} />
      </Link>

      <PageHeader eyebrow="Edit" title="Multipliers" />
      <MultipliersEditForm />
    </main>
  );
}
