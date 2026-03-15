"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Image from "next/image";
import { useGame } from "@/context/GameContext";
import { GameLayout } from "@/components/GameLayout";
import { getAvailablePrizes } from "@/lib/draw";

const SCRATCH_R_BASE = 28;
const CENTER_BOX_RATIO = 0.4; // 中央判定框佔整體 40%
const CENTER_CLEAR_THRESHOLD = 0.45; // 中央區塊清除 45% 即判定中獎

export default function ScratchPage() {
  const { prizes, settings, previewDrawOne, finalizeDraw, drawMode } = useGame();
  // 刮除面積：預設 80%（縮小 20%），由設定頁可調 50–150%
  const scratchAreaPercent = Math.min(150, Math.max(50, settings.scratchAreaPercent ?? 80));
  const scratchR = Math.max(8, Math.round((SCRATCH_R_BASE * scratchAreaPercent) / 100));
  const [drawnBy, setDrawnBy] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [scratched, setScratched] = useState(false);
  const [pendingPrize, setPendingPrize] = useState<string | null>(null);
  const [pendingPrizeId, setPendingPrizeId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const scratchFinishedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const available = getAvailablePrizes(prizes, drawMode);

  const drawCircle = useCallback((ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, scratchR, 0, Math.PI * 2);
    ctx.fill();
  }, [scratchR]);

  const initScratchLayer = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas || !containerRef.current) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = containerRef.current.getBoundingClientRect();
    const size = Math.min(rect.width, rect.height);
    const dpr = window.devicePixelRatio || 1;
    const pixelSize = Math.round(size * dpr);
    canvas.width = pixelSize;
    canvas.height = pixelSize;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "rgba(120,120,120,0.92)";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#999";
    ctx.font = `${Math.max(12, size / 20)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("刮開查看結果", size / 2, size / 2);
  }, []);

  useEffect(() => {
    if (!pendingPrize || scratched) return;
    const id = requestAnimationFrame(() => {
      if (canvasRef.current) initScratchLayer(canvasRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [pendingPrize, scratched, initScratchLayer]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (scratched || !canvasRef.current || !pendingPrize) return;
    // 只接受滑鼠左鍵（觸控筆/手指不受此限制）
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const x = (e.clientX - rect.left) * scale;
    const y = (e.clientY - rect.top) * scale;
    isDrawing.current = true;
    canvas.setPointerCapture?.(e.pointerId);
    drawCircle(ctx, x, y);
    checkAndRevealResult(ctx, canvas);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDrawing.current || !canvasRef.current) return;
    // 避免未按住滑鼠左鍵就被判定為刮（修正你提到的 bug）
    if (e.pointerType === "mouse" && (e.buttons & 1) !== 1) {
      isDrawing.current = false;
      return;
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const x = (e.clientX - rect.left) * scale;
    const y = (e.clientY - rect.top) * scale;
    drawCircle(ctx, x, y);
    checkAndRevealResult(ctx, canvas);
  };

  const checkAndRevealResult = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    if (scratchFinishedRef.current || !pendingPrize) return;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const centerW = Math.floor(canvas.width * CENTER_BOX_RATIO);
    const centerH = Math.floor(canvas.height * CENTER_BOX_RATIO);
    const startX = Math.floor((canvas.width - centerW) / 2);
    const startY = Math.floor((canvas.height - centerH) / 2);

    let transparentCount = 0;
    const totalCount = centerW * centerH;
    for (let y = startY; y < startY + centerH; y++) {
      for (let x = startX; x < startX + centerW; x++) {
        const alphaIndex = (y * canvas.width + x) * 4 + 3;
        if (imageData.data[alphaIndex] < 200) transparentCount++;
      }
    }
    const centerClearRatio = transparentCount / Math.max(1, totalCount);

    if (centerClearRatio >= CENTER_CLEAR_THRESHOLD) {
      // 一達門檻就直接清除整層刮刮區，立即顯示結果
      scratchFinishedRef.current = true;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setScratched(true);
      setResult(pendingPrize);
      const name = drawnBy.trim() || "匿名";
      if (pendingPrizeId) finalizeDraw(pendingPrizeId, name);
    }
  };

  const handlePointerUp = () => {
    if (!canvasRef.current) return;
    if (!isDrawing.current) return;
    isDrawing.current = false;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    checkAndRevealResult(ctx, canvas);
  };

  const handleStart = () => {
    if (available.length === 0) return;
    const picked = previewDrawOne();
    if (!picked) return;
    setPendingPrizeId(picked.id);
    setPendingPrize(picked.name);
    setResult(null);
    setScratched(false);
    scratchFinishedRef.current = false;
  };

  return (
    <GameLayout title="刮刮樂">
      <div className="flex flex-col items-center gap-4">
        <input
          type="text"
          placeholder="抽獎者名稱"
          value={drawnBy}
          onChange={(e) => setDrawnBy(e.target.value)}
          className="sakura-input w-full max-w-xs px-4 py-2"
        />
        {!pendingPrize && !scratched ? (
          <div
            className="sakura-soft flex flex-col items-center justify-center border-2"
            style={{
              width: "50vmin",
              height: "50vmin",
              minWidth: 200,
              minHeight: 200,
            }}
          >
            <p className="sakura-text text-center">
              點擊下方「開始刮刮樂」開始
            </p>
          </div>
        ) : !scratched ? (
          <div
            ref={containerRef}
            className="relative touch-none overflow-hidden rounded-2xl border-2 border-[#ff9ecb]"
            style={{
              width: "50vmin",
              height: "50vmin",
              minWidth: 200,
              minHeight: 200,
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            {/* 底層：獎項從一開始就在中間，只是被刮層蓋住 */}
            <div
              className="absolute inset-0 flex items-center justify-center rounded-2xl bg-[#fff0f8]"
              aria-hidden
            >
              <p
                className="sakura-title text-center font-bold"
                style={{
                  fontSize: "clamp(1.125rem, 4.5vmin, 2rem)",
                  padding: "0.5rem",
                }}
              >
                {pendingPrize}
              </p>
            </div>
            {/* 上層：刮刮區域，刮掉後露出底層獎項 */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 h-full w-full cursor-crosshair"
              style={{ width: "100%", height: "100%" }}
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
          <div
            className="sakura-soft flex flex-col items-center justify-center border-2"
            style={{
              width: "50vmin",
              height: "50vmin",
              minWidth: 200,
              minHeight: 200,
            }}
          >
            <p className="sakura-title text-center text-lg font-bold">
              恭喜獲得：{result}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={handleStart}
          disabled={available.length === 0}
          className="sakura-btn rounded-xl px-6 py-2 font-bold text-white disabled:opacity-50"
        >
          {scratched ? "再玩一次" : "開始刮刮樂"}
        </button>
      </div>
    </GameLayout>
  );
}
