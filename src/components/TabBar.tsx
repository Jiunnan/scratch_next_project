"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/roulette", label: "轉盤", icon: "🎡" },
  { href: "/scratch", label: "刮刮樂", icon: "🎫" },
  { href: "/lottery", label: "抽籤", icon: "🎋" },
  { href: "/gacha", label: "轉蛋（未完成）", icon: "🥚" },
  { href: "/socket-test", label: "Socket", icon: "🔌" },
  { href: "/settings", label: "設定", icon: "⚙️" },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#ffc5e0]/80 bg-[#fff0f8]/95 backdrop-blur supports-[backdrop-filter]:bg-[#fff0f8]/80 dark:border-[#a03a72]/60 dark:bg-[#3a1730]/95 dark:supports-[backdrop-filter]:dark:bg-[#3a1730]/85">
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
        {TABS.map(({ href, label, icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-gradient-to-b from-[#ff85bb] to-[#ff5ea4] text-white"
                  : "text-[#9a2f67] hover:bg-[#ffd6ea]/70 dark:text-[#ffd2e8] dark:hover:bg-[#7a2a59]/60"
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
