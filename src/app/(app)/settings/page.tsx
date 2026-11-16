import { SettingsOverview } from "@/components/settings/settings-overview";
import { BackLink } from "@/components/ui/back-link";
import { PageHeader } from "@/components/ui/page-header";

export default function Page() {
  return (
    <main className="space-y-6">
      <BackLink href="/dashboard" label="Back to today" />

      <PageHeader title="Settings" />
      <SettingsOverview />
    </main>
  );
}
