"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useGame } from "@/context/GameContext";
import { GameLayout } from "@/components/GameLayout";

export default function RoulettePage() {
  const { prizes, settings, drawOne } = useGame();
  const [drawnBy, setDrawnBy] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const spinRef = useRef(0);

  const available = prizes.filter((p) => p.quantity > 0);
  const segmentAngle = available.length > 0 ? 360 / available.length : 0;

  const handleSpin = () => {
    if (available.length === 0 || spinning) return;
    const name = drawnBy.trim() || "匿名";
    const picked = drawOne(name);
    if (!picked) return;
    setSpinning(true);
    setResult(null);
    const extraRotations = 5 + Math.random() * 3;
    const idx = available.findIndex((p) => p.id === picked.id);
    const targetAngle = 360 - (idx * segmentAngle + segmentAngle / 2);
    spinRef.current = rotation + 360 * extraRotations + targetAngle;
    setRotation(spinRef.current);
    setTimeout(() => {
      setResult(picked.name);
      setSpinning(false);
    }, 4000);
  };

  return (
    <GameLayout title="轉盤">
      <div className="flex flex-col items-center gap-6">
        {settings.rouletteImageUrl ? (
          <div className="relative h-48 w-48 overflow-hidden rounded-full">
            <Image
              src={settings.rouletteImageUrl}
              alt="轉盤"
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        ) : (
          <div className="relative">
            <div
              className="h-48 w-48 overflow-hidden rounded-full border-4 border-amber-400 shadow-xl"
              style={{
                background: available.length
                  ? `conic-gradient(${available
                      .map(
                        (p, i) =>
                          `hsl(${(i * 360) / Math.max(1, available.length)}, 70%, 60%) ${i * segmentAngle}deg ${(i + 1) * segmentAngle}deg`
                      )
                      .join(", ")})`
                  : "linear-gradient(amber, orange)",
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? "transform 4s cubic-bezier(0.2, 0.8, 0.2, 1)" : "none",
              }}
            />
            <div
              className="pointer-events-none absolute -bottom-2 left-1/2 h-0 w-0 -translate-x-1/2 border-b-[20px] border-l-[12px] border-r-[12px] border-amber-400 border-b-transparent border-l-transparent border-r-transparent"
              aria-hidden
            />
          </div>
        )}
        <div className="w-full max-w-xs space-y-3">
          <input
            type="text"
            placeholder="抽獎者名稱"
            value={drawnBy}
            onChange={(e) => setDrawnBy(e.target.value)}
            className="w-full rounded-xl border border-amber-300 bg-white px-4 py-2 text-amber-900 placeholder:text-amber-500 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100 dark:placeholder:text-amber-400"
          />
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning || available.length === 0}
            className="w-full rounded-xl bg-amber-500 px-4 py-3 font-bold text-white shadow-lg transition hover:bg-amber-600 disabled:opacity-50"
          >
            {spinning ? "轉動中…" : "開始轉動"}
          </button>
        </div>
        {result && (
          <p className="rounded-xl bg-amber-200 px-4 py-2 text-lg font-bold text-amber-900 dark:bg-amber-800 dark:text-amber-100">
            恭喜獲得：{result}
          </p>
        )}
      </div>
    </GameLayout>
  );
}
