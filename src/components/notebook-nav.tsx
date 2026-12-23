"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/dashboard", label: "Home", color: "bg-tab-home" },
  { href: "/diary", label: "Diary", color: "bg-tab-diary" },
  { href: "/calendar", label: "Calendar", color: "bg-tab-calendar" },
  { href: "/capsule", label: "Capsule", color: "bg-tab-capsule" },
  // Made by another member. Replace src/app/(app)/graduation/page.tsx.
  { href: "/graduation", label: "Graduation", color: "bg-tab-graduation", note: "Soon" },
];

/** Notebook side tabs on wide screens, bottom bar on phones. */
export function NotebookNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t-2 border-foreground bg-background pb-[env(safe-area-inset-bottom)] md:static md:flex-col md:gap-2 md:border-0 md:bg-transparent md:pt-9"
    >
      {TABS.map(({ href, label, color, note }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center text-[0.8rem] font-bold md:ml-3.5 md:min-h-12 md:flex-none md:items-start md:px-3.5 md:py-2 md:text-base md:aria-[current=page]:ml-0"
          >
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-0 top-0 h-1.5 md:h-full md:rounded-l-[10px]",
                color,
                active ? "md:bg-background" : "max-md:hidden",
              )}
            />
            <span className="relative">{label}</span>
            {note && <span className="relative text-xs font-normal">{note}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
