"use client";

import { useCallback, useEffect, useRef } from "react";

const CANVAS_SIZE = 540;

function degToRad(deg: number) {
  return ((deg - 90) * Math.PI) / 180;
}

function getCenterDeg(cumDeg: number[], index: number) {
  return (cumDeg[index] + cumDeg[index + 1]) / 2;
}

function getSegmentColor(index: number, total: number) {
  if (total <= 0) return "#d1d5db";

  // 使用 golden-angle 產生分散色相，並避開背景接近的綠色區間。
  const goldenAngle = 137.508;
  let hue = (index * goldenAngle + 12) % 360;
  if (hue >= 90 && hue <= 165) {
    hue = (hue + 95) % 360;
  }
  const saturation = 72;
  const lightness = 63;
  return `hsl(${hue.toFixed(2)}, ${saturation}%, ${lightness}%)`;
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  segments: { id: string; name: string }[],
  cumDeg: number[]
) {
  const size = CANVAS_SIZE;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 4;

  ctx.clearRect(0, 0, size, size);

  if (segments.length === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#e5e5e5";
    ctx.fill();
    return;
  }

  for (let i = 0; i < segments.length; i++) {
    const startDeg = cumDeg[i];
    const endDeg = cumDeg[i + 1];
    const startRad = degToRad(startDeg);
    const endRad = degToRad(endDeg);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startRad, endRad);
    ctx.closePath();
    ctx.fillStyle = getSegmentColor(i, segments.length);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.stroke();

  for (let i = 0; i < segments.length; i++) {
    const centerAngle = getCenterDeg(cumDeg, i);
    const segmentSpan = cumDeg[i + 1] - cumDeg[i];
    // 統一由中心往外，且文字終點貼近外圈
    const outerAnchor = radius * 0.90;
    const maxTextLen = radius * 0.56;
    const arcWidth = 2 * Math.PI * (radius * 0.65) * (segmentSpan / 360);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(degToRad(centerAngle));

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    let fontSize = Math.min(22, arcWidth * 0.38, maxTextLen * 0.55);
    fontSize = Math.max(11, fontSize);
    ctx.font = `600 ${fontSize}px Arial, Helvetica, sans-serif`;

    let label = segments[i].name;
    while (fontSize > 10 && ctx.measureText(label).width > maxTextLen) {
      fontSize -= 1;
      ctx.font = `600 ${fontSize}px Arial, Helvetica, sans-serif`;
    }
    if (ctx.measureText(label).width > maxTextLen) {
      while (label.length > 1 && ctx.measureText(`${label}…`).width > maxTextLen) {
        label = label.slice(0, -1);
      }
      label = `${label}…`;
    }

    ctx.fillText(label, outerAnchor - 6, 0);

    ctx.restore();
  }
}

interface RouletteWheelProps {
  segments: { id: string; name: string }[];
  cumDeg: number[];
  rotation: number;
  spinning: boolean;
  disabled?: boolean;
  onSpin: () => void;
}

export function RouletteWheel({
  segments,
  cumDeg,
  rotation,
  spinning,
  disabled = false,
  onSpin,
}: RouletteWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawWheel(ctx, segments, cumDeg);
  }, [segments, cumDeg]);

  useEffect(() => {
    paint();
  }, [paint]);

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[min(540px,90vw)]"
      style={{ minWidth: 220, minHeight: 220 }}
    >
      <div
        className="pointer-events-none absolute right-0 top-1/2 z-10 -translate-y-1/2 translate-x-1/2"
        aria-hidden
      >
        <div className="h-0 w-0 border-y-[min(3vw,14px)] border-r-[min(5vw,24px)] border-y-transparent border-r-red-500" />
      </div>

      <div className="relative h-full w-full">
        <button
          type="button"
          onClick={onSpin}
          disabled={disabled || spinning}
          className="relative h-full w-full overflow-hidden rounded-full disabled:cursor-not-allowed disabled:opacity-70"
          aria-label="旋轉轉盤"
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="h-full w-full"
            style={{
              transform: `rotate(${rotation}deg)`,
            }}
          />
        </button>

        <button
          type="button"
          onClick={onSpin}
          disabled={disabled || spinning}
          className="pointer-events-auto absolute left-1/2 top-1/2 z-20 flex h-[28%] w-[28%] min-h-[56px] min-w-[56px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white/90 bg-black/55 text-center text-white shadow-lg transition hover:bg-black/65 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="按一下以旋轉"
        >
          <span className="px-2 text-[clamp(0.65rem,2.2vmin,0.95rem)] font-semibold leading-tight">
            {spinning ? "旋轉中…" : "按一下以旋轉"}
          </span>
        </button>
      </div>
    </div>
  );
}
