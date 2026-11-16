"use client";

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
    <button type="button" onClick={handleGoogleLogin} className="btn btn-primary w-full">
      Continue with Google
    </button>
  );
}
