"use client";

import { useRef, useState, useCallback } from "react";
import Image from "next/image";
import { useGame } from "@/context/GameContext";
import { GameLayout } from "@/components/GameLayout";

const SCRATCH_R = 24;

export default function ScratchPage() {
  const { prizes, settings, drawOne } = useGame();
  const [drawnBy, setDrawnBy] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [scratched, setScratched] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);

  const available = prizes.filter((p) => p.quantity > 0);

  const drawCircle = useCallback((ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, SCRATCH_R, 0, Math.PI * 2);
    ctx.fill();
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (scratched || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    isDrawing.current = true;
    drawCircle(ctx, x, y);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDrawing.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    drawCircle(ctx, x, y);
  };

  const handlePointerUp = () => {
    isDrawing.current = false;
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const transparent = [...imageData.data].filter((_, i) => i % 4 === 3 && imageData.data[i] < 200);
    const ratio = transparent.length / (canvas.width * canvas.height);
    if (ratio > 0.5 && !hasDrawn && available.length > 0) {
      setScratched(true);
      setHasDrawn(true);
      const name = drawnBy.trim() || "匿名";
      const picked = drawOne(name);
      if (picked) setResult(picked.name);
    }
  };

  const initCanvas = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const w = 300;
      const h = 160;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "rgba(120,120,120,0.9)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ccc";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("刮開查看結果", w / 2, h / 2);
    },
    []
  );

  const handleStart = () => {
    if (available.length === 0) return;
    setResult(null);
    setScratched(false);
    setHasDrawn(false);
  };

  return (
    <GameLayout title="刮刮樂">
      <div className="flex flex-col items-center gap-4">
        <input
          type="text"
          placeholder="抽獎者名稱"
          value={drawnBy}
          onChange={(e) => setDrawnBy(e.target.value)}
          className="w-full max-w-xs rounded-xl border border-amber-300 bg-white px-4 py-2 text-amber-900 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100"
        />
        {!scratched ? (
          <div
            className="relative touch-none overflow-hidden rounded-2xl border-4 border-amber-400 shadow-lg"
            style={{ width: 300, height: 160 }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            <canvas
              ref={(el) => {
                canvasRef.current = el;
                if (el && !scratched && !result) initCanvas(el);
              }}
              width={300}
              height={160}
              className="absolute inset-0 h-full w-full cursor-crosshair"
              style={{ width: 300, height: 160 }}
            />
            {settings.scratchImageUrl && (
              <div className="pointer-events-none absolute inset-0">
                <Image
                  src={settings.scratchImageUrl}
                  alt="刮刮樂底圖"
                  fill
                  className="object-cover opacity-0"
                  unoptimized
                />
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-40 w-[300px] flex-col items-center justify-center rounded-2xl border-4 border-amber-400 bg-amber-100 dark:bg-amber-900/50">
            <p className="text-lg font-bold text-amber-900 dark:text-amber-100">
              恭喜獲得：{result}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={handleStart}
          disabled={available.length === 0}
          className="rounded-xl bg-amber-500 px-6 py-2 font-bold text-white disabled:opacity-50"
        >
          {scratched ? "再玩一次" : "開始刮刮樂"}
        </button>
      </div>
    </GameLayout>
  );
}
