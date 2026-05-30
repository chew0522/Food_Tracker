import type { ReactNode } from "react";

type AppShellProps = {
  children: ReactNode;
  showNav?: boolean;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-dvh bg-transparent text-ink">
      <div className="mx-auto min-h-dvh w-full max-w-md bg-white/20 shadow-[0_0_80px_rgba(31,41,51,0.08)]">
        {children}
      </div>
    </div>
  );
}
