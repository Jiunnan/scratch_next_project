"use client";

import { useState } from "react";
import Image from "next/image";
import { useGame } from "@/context/GameContext";
import { GameLayout } from "@/components/GameLayout";

export default function LotteryPage() {
  const { prizes, settings, drawOne } = useGame();
  const [drawnBy, setDrawnBy] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);

  const available = prizes.filter((p) => p.quantity > 0);

  const handleDraw = () => {
    if (available.length === 0 || drawing) return;
    setDrawing(true);
    setResult(null);
    const name = drawnBy.trim() || "匿名";
    setTimeout(() => {
      const picked = drawOne(name);
      setResult(picked?.name ?? null);
      setDrawing(false);
    }, 1200);
  };

  return (
    <GameLayout title="抽籤">
      <div className="flex flex-col items-center gap-6">
        {settings.lotteryImageUrl ? (
          <div className="relative h-40 w-32 overflow-hidden rounded-lg">
            <Image
              src={settings.lotteryImageUrl}
              alt="籤筒"
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        ) : (
          <div className="flex h-40 w-32 flex-col items-center justify-end rounded-lg border-4 border-amber-600 bg-amber-100 pb-2 dark:bg-amber-900">
            <div className="flex flex-wrap justify-center gap-1">
              {available.slice(0, 8).map((p) => (
                <div
                  key={p.id}
                  className="h-4 w-3 rounded-sm bg-amber-600 dark:bg-amber-500"
                  title={p.name}
                />
              ))}
            </div>
            <p className="mt-2 text-xs text-amber-800 dark:text-amber-200">籤筒</p>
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
          onClick={handleDraw}
          disabled={drawing || available.length === 0}
          className="w-full max-w-xs rounded-xl bg-amber-500 px-4 py-3 font-bold text-white shadow-lg disabled:opacity-50"
        >
          {drawing ? "抽籤中…" : "抽一支籤"}
        </button>
        {result && (
          <div className="w-full max-w-xs rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-center dark:bg-amber-900/50">
            <p className="text-sm text-amber-700 dark:text-amber-300">抽中</p>
            <p className="text-xl font-bold text-amber-900 dark:text-amber-100">{result}</p>
          </div>
        )}
      </div>
    </GameLayout>
  );
}
