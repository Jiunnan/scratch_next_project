"use client";

import { PrizePanel } from "./PrizePanel";

interface GameLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function GameLayout({ title, children }: GameLayoutProps) {
  return (
    <div className="flex min-h-[100dvh] flex-col gap-4 px-4 pb-24 pt-6">
      <h1 className="text-center text-xl font-bold text-amber-900 dark:text-amber-100">
        {title}
      </h1>
      <PrizePanel />
      <div className="flex-1">{children}</div>
    </div>
  );
}
