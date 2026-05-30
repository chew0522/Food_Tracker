import { redirect } from "next/navigation";
import { Apple } from "lucide-react";

import { GoogleLoginButton } from "@/components/auth/google-login-button";
import { AppShell } from "@/components/layout/app-shell";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function LoginPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <AppShell showNav={false}>
      <main className="flex min-h-dvh flex-col justify-between px-5 py-8">
        <section className="pt-12">
          <div className="mb-8 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-herb text-white shadow-soft">
            <Apple aria-hidden="true" size={28} />
          </div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-herb">
            Food Tracker
          </p>
          <h1 className="max-w-xs text-4xl font-bold leading-tight text-ink">
            Track meals with less friction.
          </h1>
          <p className="mt-4 max-w-sm text-base leading-7 text-ink/70">
            A calm place to log food, review patterns, and build a useful meal
            history over time.
          </p>
        </section>

        <section className="space-y-3 pb-4">
          <GoogleLoginButton />
        </section>
      </main>
    </AppShell>
  );
}
