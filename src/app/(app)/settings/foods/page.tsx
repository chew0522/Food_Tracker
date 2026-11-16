import { FoodLibraryManager } from "@/components/settings/food-library-manager";
import { BackLink } from "@/components/ui/back-link";
import { PageHeader } from "@/components/ui/page-header";

export default function Page() {
  return (
    <main className="space-y-6">
      <BackLink href="/settings" label="Back to settings" />

      <PageHeader title="My foods" subtitle="Foods you eat often, ready to pick when logging" />
      <FoodLibraryManager />
    </main>
  );
}
