"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useGame } from "@/context/GameContext";
import { GameLayout } from "@/components/GameLayout";
import { getAvailablePrizes } from "@/lib/draw";

const SHAKE_DURATION_MS = 1800;

export default function LotteryPage() {
  const { prizes, settings, previewDrawOne, finalizeDraw, drawMode } = useGame();
  const [drawnBy, setDrawnBy] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const available = getAvailablePrizes(prizes, drawMode);
  const tubeImage = settings.lotteryImageUrl || "/lottery-tube.png";

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, []);

  const handleDraw = () => {
    if (available.length === 0 || drawing) return;
    setDrawing(true);
    setResult(null);
    setShowResultModal(false);
    const name = drawnBy.trim() || "匿名";
    const picked = previewDrawOne();
    if (!picked) {
      setDrawing(false);
      return;
    }
    setTimeout(() => {
      setResult(picked.name);
      finalizeDraw(picked.id, name);
      setDrawing(false);
      setShowResultModal(true);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        setShowResultModal(false);
      }, 3000);
    }, SHAKE_DURATION_MS);
  };

  return (
    <GameLayout title="抽籤">
      <div className="flex flex-col items-center gap-6">
        {/* 籤筒 + 籤：螢幕一半 */}
        <div
          className="relative flex shrink-0 flex-col items-center justify-center"
          style={{
            width: "50vmin",
            height: "50vmin",
            minWidth: 200,
            minHeight: 200,
          }}
        >
          <div
            className={`relative h-3/5 w-2/5 transition-transform ${
              drawing ? "animate-[shake-diagonal_0.24s_ease-in-out_infinite]" : ""
            }`}
          >
            <Image
              src={tubeImage}
              alt="籤筒"
              fill
              className="object-contain"
              unoptimized
            />
          </div>

        </div>
        <input
          type="text"
          placeholder="抽獎者名稱"
          value={drawnBy}
          onChange={(e) => setDrawnBy(e.target.value)}
          className="sakura-input w-full max-w-xs px-4 py-2"
        />
        <button
          type="button"
          onClick={handleDraw}
          disabled={drawing || available.length === 0}
          className="sakura-btn w-full max-w-xs px-4 py-3 font-bold text-white disabled:opacity-50"
        >
          {drawing ? "抽籤中…" : "抽一支籤"}
        </button>

        {result && (
          <div className="sakura-soft w-full max-w-xs p-4 text-center">
            <p className="sakura-text text-sm">抽中</p>
            <p className="sakura-title text-xl font-bold">{result}</p>
          </div>
        )}
      </div>

      {showResultModal && result && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-transparent px-4">
          <div className="relative w-full max-w-sm overflow-hidden rounded-md border-2 border-[#ff8fc2] px-6 py-8 text-center">
            <div className="absolute left-0 right-0 top-0 h-2 bg-[#ffb9db]" />
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-[#ffb9db]" />
            <div className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(0deg,#ffeaf4_0px,#ffeaf4_16px,#ffd9ea_16px,#ffd9ea_19px)]" />
            <p className="mb-2 text-sm text-[#b34f82]">抽籤結果</p>
            <p className="text-2xl font-extrabold tracking-widest text-[#9a2f67]">
              {result}
            </p>
          </div>
        </div>
      )}
    </GameLayout>
  );
}
