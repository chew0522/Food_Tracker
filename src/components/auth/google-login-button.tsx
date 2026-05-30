"use client";

import { Chrome } from "lucide-react";

import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function GoogleLoginButton() {
  async function handleGoogleLogin() {
    const supabase = createSupabaseBrowserClient();
    const redirectTo = `${window.location.origin}/auth/callback`;

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
      },
    });
  }

  return (
    <button
      type="button"
      onClick={handleGoogleLogin}
      className="flex min-h-14 w-full items-center justify-center gap-3 rounded-lg bg-ink px-4 py-4 text-sm font-semibold text-white"
    >
      <Chrome aria-hidden="true" size={18} />
      Continue with Google
    </button>
  );
}
