"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/roulette", label: "轉盤", icon: "🎡" },
  { href: "/scratch", label: "刮刮樂", icon: "🎫" },
  { href: "/lottery", label: "抽籤", icon: "🎋" },
  { href: "/gacha", label: "轉蛋", icon: "🥚" },
  { href: "/settings", label: "設定", icon: "⚙️" },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-amber-200/50 bg-amber-50/95 backdrop-blur supports-[backdrop-filter]:bg-amber-50/80 dark:border-amber-800/50 dark:bg-amber-950/95 dark:supports-[backdrop-filter]:dark:bg-amber-950/80">
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
        {TABS.map(({ href, label, icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-amber-400 text-amber-950 dark:bg-amber-600 dark:text-amber-50"
                  : "text-amber-800 hover:bg-amber-200/60 dark:text-amber-200 dark:hover:bg-amber-800/60"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden>
                {icon}
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
