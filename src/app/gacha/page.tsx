"use client";

import { useState } from "react";
import Image from "next/image";
import { useGame } from "@/context/GameContext";
import { GameLayout } from "@/components/GameLayout";

export default function GachaPage() {
  const { prizes, settings, drawOne } = useGame();
  const [drawnBy, setDrawnBy] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const available = prizes.filter((p) => p.quantity > 0);

  const handleOpen = () => {
    if (available.length === 0 || opening) return;
    setOpening(true);
    setResult(null);
    setShowResult(false);
    const name = drawnBy.trim() || "匿名";
    const picked = drawOne(name);
    setTimeout(() => {
      setResult(picked?.name ?? null);
      setShowResult(true);
      setOpening(false);
    }, 2200);
  };

  return (
    <GameLayout title="轉蛋">
      <div className="flex flex-col items-center gap-6">
        {settings.gachaImageUrl ? (
          <div className="relative h-44 w-44 overflow-hidden rounded-full">
            <Image
              src={settings.gachaImageUrl}
              alt="轉蛋"
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        ) : (
          <div
            className={`flex h-44 w-44 flex-col items-center justify-center rounded-full border-4 border-amber-500 bg-gradient-to-b from-amber-200 to-amber-400 shadow-xl transition-all duration-300 dark:from-amber-600 dark:to-amber-800 ${
              opening ? "scale-110 rotate-12" : ""
            }`}
          >
            {opening && !showResult ? (
              <span className="text-4xl animate-bounce">🥚</span>
            ) : (
              <span className="text-5xl">🥚</span>
            )}
          </div>
        )}
        <input
          type="text"
          placeholder="抽獎者名稱"
          value={drawnBy}
          onChange={(e) => setDrawnBy(e.target.value)}
          className="w-full max-w-xs rounded-xl border border-amber-300 bg-white px-4 py-2 text-amber-900 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100"
        />
        <button
          type="button"
          onClick={handleOpen}
          disabled={opening || available.length === 0}
          className="w-full max-w-xs rounded-xl bg-amber-500 px-4 py-3 font-bold text-white shadow-lg disabled:opacity-50"
        >
          {opening ? "轉蛋開啟中…" : "扭一顆轉蛋"}
        </button>
        {showResult && result && (
          <div className="w-full max-w-xs animate-in fade-in rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-center dark:bg-amber-900/50">
            <p className="text-sm text-amber-700 dark:text-amber-300">獲得</p>
            <p className="text-xl font-bold text-amber-900 dark:text-amber-100">{result}</p>
          </div>
        )}
      </div>
    </GameLayout>
  );
}
