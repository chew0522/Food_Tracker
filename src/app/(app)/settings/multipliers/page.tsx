import { MultipliersEditForm } from "@/components/settings/multipliers-edit-form";
import { BackLink } from "@/components/ui/back-link";
import { PageHeader } from "@/components/ui/page-header";

export default function Page() {
  return (
    <main className="space-y-6">
      <BackLink href="/settings" label="Back to settings" />

      <PageHeader title="Multipliers" />
      <MultipliersEditForm />
    </main>
  );
}
