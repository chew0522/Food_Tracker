"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, House, Plus } from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Today", icon: House },
  { href: "/meals/add", label: "Add meal", icon: Plus },
  { href: "/meals", label: "History", icon: History },
];

function isActive(pathname: string, href: string) {
  if (href === "/meals") {
    return pathname.startsWith("/meals") && !pathname.startsWith("/meals/add");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-10 mx-auto max-w-xs rounded-2xl border border-ink/10 bg-white px-2 py-2 shadow-[0_8px_24px_rgba(27,36,32,0.12)]"
    >
      <div className="grid grid-cols-3 items-center gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);

          if (item.href === "/meals/add") {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className="flex justify-center"
              >
                <span className="flex h-12 w-16 items-center justify-center rounded-xl bg-herb text-white transition-[background-color,transform] hover:bg-herb/90 active:scale-95">
                  <Icon aria-hidden="true" size={26} strokeWidth={1.75} />
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors ${
                active ? "font-medium text-herb" : "text-ink/55 hover:text-ink"
              }`}
            >
              <span
                className={`flex h-8 w-12 items-center justify-center rounded-lg transition-colors ${
                  active ? "bg-herb/10" : ""
                }`}
              >
                <Icon aria-hidden="true" size={20} strokeWidth={1.5} />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
