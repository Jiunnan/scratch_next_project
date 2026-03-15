"use client";

import { useGame } from "@/context/GameContext";
import { PrizeItemsPanel, RecentWinnersPanel } from "./PrizePanel";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

interface GameLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function GameLayout({ title, children }: GameLayoutProps) {
  const { drawMode, setDrawMode, probabilityConfirmed } = useGame();
  const pathname = usePathname();
  const warnedRef = useRef(false);
  const isLocked = !probabilityConfirmed;

  useEffect(() => {
    if (!isLocked || pathname === "/settings" || warnedRef.current) return;
    warnedRef.current = true;
    window.alert("尚未儲存機率設定，請先到設定頁按下「確定機率設定」。");
  }, [isLocked, pathname]);

  return (
    <div className="flex min-h-[100dvh] flex-col gap-4 px-4 pb-24 pt-6">
      <h1 className="sakura-title text-center text-xl font-bold">
        {title}
      </h1>
      <section className="sakura-card p-3">
        <p className="sakura-text mb-2 text-xs font-semibold">
          抽獎模式
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDrawMode("pure_draw")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              drawMode === "pure_draw"
                ? "sakura-btn text-white"
                : "sakura-soft text-[#9a2f67]"
            }`}
          >
            純抽獎模式（不扣數量）
          </button>
          <button
            type="button"
            onClick={() => setDrawMode("physical_draw")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              drawMode === "physical_draw"
                ? "sakura-btn text-white"
                : "sakura-soft text-[#9a2f67]"
            }`}
          >
            實物抽獎模式（扣數量）
          </button>
        </div>
      </section>
      <div className="flex-1 overflow-x-auto">
        <div className="grid min-w-[980px] grid-cols-[minmax(260px,1fr)_minmax(420px,1.4fr)_minmax(260px,1fr)] items-start gap-4">
          <PrizeItemsPanel />
          <div className="relative h-fit">
            {isLocked && pathname !== "/settings" && (
              <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/45 p-4 text-center">
                <p className="rounded-xl bg-[#fff0f8] px-4 py-3 text-sm font-semibold text-[#9a2f67]">
                  尚未儲存機率設定，請先至設定頁按「確定機率設定」。
                </p>
              </div>
            )}
            <div className={isLocked && pathname !== "/settings" ? "pointer-events-none opacity-40" : ""}>
              {children}
            </div>
          </div>
          <RecentWinnersPanel />
        </div>
      </div>
    </div>
  );
}
