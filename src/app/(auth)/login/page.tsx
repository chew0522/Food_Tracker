import { redirect } from "next/navigation";

import { GoogleLoginButton } from "@/components/auth/google-login-button";
import { AppShell } from "@/components/layout/app-shell";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const previewRows = [
  { label: "Carbs", dot: "bg-carb", value: "96", target: "150", pct: 64 },
  { label: "Protein", dot: "bg-protein", value: "71", target: "140", pct: 51 },
  { label: "Fats", dot: "bg-fat", value: "28", target: "50", pct: 56 },
];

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
      <main className="flex min-h-dvh flex-col justify-between px-6 py-8">
        <div>
          <p className="text-lg font-semibold text-ink">Food Tracker</p>

          <section className="pt-12">
            <h1 className="max-w-xs text-4xl font-semibold leading-tight text-ink">
              Photograph a meal. Know your macros.
            </h1>
            <p className="mt-4 max-w-sm text-base leading-7 text-ink/65">
              Log what you eat by photo or description, then track carbs, protein and fats against a
              daily target.
            </p>
          </section>

          <section aria-hidden="true" className="card mt-10 p-4">
            <p className="text-4xl font-semibold tabular-nums text-ink">844</p>
            <p className="mt-1 text-sm text-ink/65">kcal left · 1,256 eaten of 2,100</p>
            <div className="mt-4 border-t-2 border-ink">
              {previewRows.map((row) => (
                <div key={row.label} className="border-b border-ink/10 py-3 last:border-b-0">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="flex items-center gap-2 font-medium text-ink">
                      <span className={`h-2 w-2 rounded-full ${row.dot}`} />
                      {row.label}
                    </span>
                    <span className="tabular-nums text-ink/65">
                      <span className="font-semibold text-ink">{row.value}</span> / {row.target} g
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-mist">
                    <div className={`h-full rounded-full ${row.dot}`} style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="pt-8">
          <GoogleLoginButton />
        </section>
      </main>
    </AppShell>
  );
}
