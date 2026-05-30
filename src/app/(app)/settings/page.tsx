import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { SettingsOverview } from "@/components/settings/settings-overview";
import { PageHeader } from "@/components/ui/page-header";

export default function SettingsPage() {
  return (
    <main className="space-y-5">
      <Link
        href="/dashboard"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ink shadow-soft"
        aria-label="Back to dashboard"
      >
        <ArrowLeft aria-hidden="true" size={20} />
      </Link>

      <PageHeader eyebrow="Profile" title="Settings" />
      <SettingsOverview />
    </main>
  );
}
