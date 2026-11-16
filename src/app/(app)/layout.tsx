import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { MobileNav } from "@/components/layout/mobile-nav";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell>
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-32 pt-5">
        {children}
      </div>
      <MobileNav />
    </AppShell>
  );
}
