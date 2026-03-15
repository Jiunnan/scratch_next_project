"use client";

import { useEffect, useRef, useState } from "react";
import { useGame } from "@/context/GameContext";
import { GameLayout } from "@/components/GameLayout";
import { getAvailablePrizes, getSegmentAngles } from "@/lib/draw";

const FIXED_SPIN_MS = 6000;
const FINAL_SLOW_MS = 1800;
const FAST_SPEED_DEG_PER_MS = 2.4;

function normalizeDeg(deg: number) {
  return ((deg % 360) + 360) % 360;
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function getSegmentIndexByLocalAngle(localDeg: number, cumDeg: number[]) {
  if (cumDeg.length < 2) return -1;
  for (let i = 0; i < cumDeg.length - 1; i++) {
    if (localDeg >= cumDeg[i] && localDeg < cumDeg[i + 1]) return i;
  }
  return cumDeg.length - 2;
}

export default function RoulettePage() {
  const { prizes, previewDrawOne, finalizeDraw, drawMode } = useGame();
  const [drawnBy, setDrawnBy] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [showWinModal, setShowWinModal] = useState(false);
  const [lockedSegments, setLockedSegments] = useState<typeof prizes | null>(null);
  const [lockedSourcePrizes, setLockedSourcePrizes] = useState<typeof prizes | null>(null);

  const rafRef = useRef<number | null>(null);
  const spinCumRef = useRef<number[]>([]);
  const lastPointerSegmentRef = useRef(-1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const winModalTimerRef = useRef<number | null>(null);

  const available =
    getAvailablePrizes(prizes, drawMode);
  const wheelSegments = lockedSegments ?? available;
  const wheelSourcePrizes = lockedSourcePrizes ?? prizes;
  const { cumDeg: wheelCum, centerDeg: wheelCenters } = getSegmentAngles(
    wheelSegments,
    drawMode,
    wheelSourcePrizes
  );

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (winModalTimerRef.current) {
        window.clearTimeout(winModalTimerRef.current);
        winModalTimerRef.current = null;
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, []);

  const playTickSound = () => {
    try {
      const Ctx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") void ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.02);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    } catch {
      // ignore audio errors
    }
  };

  const playWinSound = () => {
    try {
      const Ctx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") void ctx.resume();

      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6

      notes.forEach((freq, i) => {
        const start = now + i * 0.08;
        const dur = i === notes.length - 1 ? 0.24 : 0.12;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.08, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur);
      });
    } catch {
      // ignore audio errors
    }
  };

  const handleTickByRotation = (currentRotation: number) => {
    if (spinCumRef.current.length < 2) return;
    // 指針在頂部(global 0°) -> 換算成轉盤本地角度
    const localAtPointer = normalizeDeg(-currentRotation);
    const seg = getSegmentIndexByLocalAngle(localAtPointer, spinCumRef.current);
    if (seg >= 0 && seg !== lastPointerSegmentRef.current) {
      lastPointerSegmentRef.current = seg;
      playTickSound();
    }
  };

  const handleSpin = () => {
    if (spinning || available.length === 0) return;

    const name = drawnBy.trim() || "匿名";
    const sourceBefore = prizes;
    const availableBefore = getAvailablePrizes(prizes, drawMode);
    setLockedSegments(availableBefore);
    setLockedSourcePrizes(sourceBefore);

    const picked = previewDrawOne();
    if (!picked) return;

    const idx = availableBefore.findIndex((p) => p.id === picked.id);
    if (idx < 0) return;

    const { centerDeg: beforeCenters, cumDeg: beforeCum } = getSegmentAngles(
      availableBefore,
      drawMode,
      sourceBefore
    );
    const winningCenter = beforeCenters[idx];
    const winningStopNorm = normalizeDeg(360 - winningCenter); // 頂部指針 0deg
    spinCumRef.current = beforeCum;

    setSpinning(true);
    setResult(null);

    const startRotation = rotation;
    let fixedSpinStart: number | null = null;
    let finalStart: number | null = null;
    lastPointerSegmentRef.current = -1;

    const runFixedSpin = (now: number) => {
      if (fixedSpinStart === null) fixedSpinStart = now;
      const elapsed = now - fixedSpinStart;
      if (elapsed < FIXED_SPIN_MS) {
        const current = startRotation + elapsed * FAST_SPEED_DEG_PER_MS;
        setRotation(current);
        handleTickByRotation(current);
        rafRef.current = requestAnimationFrame(runFixedSpin);
        return;
      }

      const afterFixed = startRotation + FIXED_SPIN_MS * FAST_SPEED_DEG_PER_MS;
      const currentNorm = normalizeDeg(afterFixed);
      // 固定順時針（往右）方向，至少再轉一圈再慢慢停到中獎格
      const cwDelta = normalizeDeg(winningStopNorm - currentNorm) + 360;

      const runFinalSlow = (ts: number) => {
        if (finalStart === null) finalStart = ts;
        const t = Math.min(1, (ts - finalStart) / FINAL_SLOW_MS);
        const eased = easeOutCubic(t);
        const current = afterFixed + cwDelta * eased;
        setRotation(current);
        handleTickByRotation(current);
        if (t < 1) {
          rafRef.current = requestAnimationFrame(runFinalSlow);
          return;
        }
        setResult(picked.name);
        setShowWinModal(true);
        finalizeDraw(picked.id, name);
        if (winModalTimerRef.current) window.clearTimeout(winModalTimerRef.current);
        winModalTimerRef.current = window.setTimeout(() => {
          setShowWinModal(false);
        }, 3000);
        playWinSound();
        setSpinning(false);
      };

      rafRef.current = requestAnimationFrame(runFinalSlow);
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(runFixedSpin);
  };

  return (
    <GameLayout title="轉盤">
      <div className="flex flex-col items-center gap-5">
        <div
          className="relative flex shrink-0 flex-col items-center"
          style={{ width: "50vmin", height: "50vmin", minWidth: 220, minHeight: 220 }}
        >
          <div
            className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-0.5"
            aria-hidden
          >
            <div className="h-0 w-0 border-l-[min(3vw,18px)] border-r-[min(3vw,18px)] border-t-[min(5vw,32px)] border-l-transparent border-r-transparent border-t-red-500" />
          </div>

          <div
            className="relative flex flex-1 items-center justify-center"
            style={{ width: "100%", height: "100%" }}
          >
            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning || available.length === 0}
              className="absolute inset-0 overflow-hidden rounded-full border-4 border-gray-300 bg-white transition hover:border-gray-400 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <div
                className="absolute inset-0 rounded-full"
                style={{ transform: `rotate(${rotation}deg)` }}
              >
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: wheelSegments.length
                      ? `conic-gradient(${wheelSegments
                          .map(
                            (p, i) =>
                              `hsl(${(i * 360) / Math.max(1, wheelSegments.length)}, 75%, 60%) ${wheelCum[i]}deg ${wheelCum[i + 1]}deg`
                          )
                          .join(", ")})`
                      : "linear-gradient(to right, #ddd, #eee)",
                  }}
                />
                {wheelSegments.map((p, i) => {
                  const angle = wheelCenters[i];
                  const segmentCount = Math.max(1, wheelSegments.length);
                  const arcWidthVmin = (22 * 2 * Math.PI) / segmentCount * 0.85;
                  const charCount = Math.max(1, p.name.length);
                  const countScale = 10 / segmentCount;
                  const lengthScale = 5 / charCount;
                  const fontSizeVmin = 2.2 * countScale * lengthScale;
                  const fontSize = `clamp(0.45rem, ${fontSizeVmin}vmin, 1.05rem)`;
                  return (
                    <div
                      key={p.id}
                      className="absolute left-1/2 top-1/2 origin-center text-white"
                      style={{
                        transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-22vmin)`,
                        width: `${arcWidthVmin}vmin`,
                        maxWidth: `${arcWidthVmin}vmin`,
                        fontSize,
                        fontWeight: 600,
                        textAlign: "center",
                        lineHeight: 1.2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <span
                        style={{
                          display: "block",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          width: "100%",
                        }}
                      >
                        {p.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </button>
          </div>
        </div>

        <p className="sakura-text text-center text-sm">
          {spinning ? "固定高速旋轉中，準備減速…" : "按一下轉盤或下方按鈕以旋轉"}
        </p>

        <div className="w-full max-w-xs space-y-3">
          <input
            type="text"
            placeholder="抽獎者名稱"
            value={drawnBy}
            onChange={(e) => setDrawnBy(e.target.value)}
            className="sakura-input w-full px-4 py-2"
          />
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning || available.length === 0}
            className="sakura-btn w-full px-4 py-3 font-bold text-white transition disabled:opacity-50"
          >
            {spinning ? "轉動中…" : "開始轉動"}
          </button>
        </div>

        {result && (
          <div className="sakura-soft w-full max-w-xs px-4 py-3 text-center">
            <p className="sakura-title text-lg font-bold">
              恭喜獲得：{result}
            </p>
          </div>
        )}
      </div>

      {showWinModal && result && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-transparent px-4">
          <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-[#ff8fc2] px-6 py-6 text-center">
            <div className="absolute left-0 right-0 top-0 h-2 bg-[#ffb9db]" />
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-[#ffb9db]" />
            <div className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(0deg,#ffeaf4_0px,#ffeaf4_16px,#ffd9ea_16px,#ffd9ea_19px)]" />
            <p className="mb-2 text-sm text-[#b34f82]">中獎通知</p>
            <p className="text-2xl font-extrabold text-[#9a2f67]">
              恭喜獲得：{result}
            </p>
          </div>
        </div>
      )}
    </GameLayout>
  );
}
