import type { ReactNode } from "react";

type AppShellProps = {
  children: ReactNode;
  showNav?: boolean;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-dvh bg-oat text-ink">
      <div className="mx-auto min-h-dvh w-full max-w-md">{children}</div>
    </div>
  );
}
