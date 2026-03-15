"use client";

import { useEffect, useRef, useState } from "react";
import { useGame } from "@/context/GameContext";
import { GameLayout } from "@/components/GameLayout";
import { getAvailablePrizes } from "@/lib/draw";

const FAST_SPIN_MS = 2200;
const SLOW_SPIN_MS = 900;
const OPEN_DURATION_MS = FAST_SPIN_MS + SLOW_SPIN_MS;
const FAST_SPEED_DEG_PER_MS = 2.2;
const SLOW_DELTA_DEG = 540; // 慢速段再轉 1.5 圈
const DROP_AFTER_STOP_MS = 100;
const DROP_ANIM_MS = 1000;
const BALL_COUNT = 10;
const SAKURA_COLORS = [
  "#ff6fa5",
  "#ff8cc3",
  "#ffb6d9",
  "#ffc7e3",
  "#ffa1cb",
];

export default function GachaPage() {
  const { prizes, previewDrawOne, finalizeDraw, drawMode } = useGame();
  const [drawnBy, setDrawnBy] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [ballOut, setBallOut] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [spinDeg, setSpinDeg] = useState(0);
  const rafRef = useRef<number | null>(null);
  const dropTimerRef = useRef<number | null>(null);
  const showModalTimerRef = useRef<number | null>(null);
  const closeModalTimerRef = useRef<number | null>(null);

  const available = getAvailablePrizes(prizes, drawMode);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (dropTimerRef.current) {
        window.clearTimeout(dropTimerRef.current);
        dropTimerRef.current = null;
      }
      if (showModalTimerRef.current) {
        window.clearTimeout(showModalTimerRef.current);
        showModalTimerRef.current = null;
      }
      if (closeModalTimerRef.current) {
        window.clearTimeout(closeModalTimerRef.current);
        closeModalTimerRef.current = null;
      }
    };
  }, []);

  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

  const handleOpen = () => {
    if (available.length === 0 || opening) return;
    setOpening(true);
    setResult(null);
    setBallOut(false);
    setShowResultModal(false);
    const name = drawnBy.trim() || "匿名";
    const picked = previewDrawOne();
    if (!picked) {
      setOpening(false);
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (dropTimerRef.current) {
      window.clearTimeout(dropTimerRef.current);
      dropTimerRef.current = null;
    }
    if (showModalTimerRef.current) {
      window.clearTimeout(showModalTimerRef.current);
      showModalTimerRef.current = null;
    }

    const startDeg = spinDeg;
    let startTs: number | null = null;
    const runSpin = (ts: number) => {
      if (startTs === null) startTs = ts;
      const elapsed = ts - startTs;

      if (elapsed < FAST_SPIN_MS) {
        const current = startDeg + elapsed * FAST_SPEED_DEG_PER_MS;
        setSpinDeg(current);
        rafRef.current = requestAnimationFrame(runSpin);
        return;
      }

      const slowElapsed = elapsed - FAST_SPIN_MS;
      if (slowElapsed < SLOW_SPIN_MS) {
        const current =
          startDeg +
          FAST_SPIN_MS * FAST_SPEED_DEG_PER_MS +
          SLOW_DELTA_DEG * easeOutCubic(slowElapsed / SLOW_SPIN_MS);
        setSpinDeg(current);
        rafRef.current = requestAnimationFrame(runSpin);
        return;
      }

      const finalDeg = startDeg + FAST_SPIN_MS * FAST_SPEED_DEG_PER_MS + SLOW_DELTA_DEG;
      setSpinDeg(finalDeg);
      setOpening(false);
      dropTimerRef.current = window.setTimeout(() => {
        setBallOut(true);
        setResult(picked.name);
        finalizeDraw(picked.id, name);
        // 掉蛋動畫完成後再顯示彈窗
        showModalTimerRef.current = window.setTimeout(() => {
          setShowResultModal(true);
          if (closeModalTimerRef.current) window.clearTimeout(closeModalTimerRef.current);
          closeModalTimerRef.current = window.setTimeout(() => {
            setShowResultModal(false);
          }, 3000);
        }, DROP_ANIM_MS);
      }, DROP_AFTER_STOP_MS);
    };

    rafRef.current = requestAnimationFrame(runSpin);
  };

  return (
    <GameLayout title="轉蛋">
      <div className="sakuraPage">
        <div className="panel">
          <div className="machine">
            <div className="topZone">
              <div className="dome" />
              <div
                className="ballGroup"
                style={{ transform: `rotate(${spinDeg}deg)` }}
              >
                {Array.from({ length: BALL_COUNT }).map((_, i) => (
                  <div
                    key={i}
                    className="ball"
                    style={
                      {
                        "--i": i,
                        "--c": SAKURA_COLORS[i % SAKURA_COLORS.length],
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            </div>

            <div className="midZone">
              <button
                type="button"
                className={`knob ${opening ? "pressed" : ""}`}
                onClick={handleOpen}
                disabled={opening || available.length === 0}
              >
                {opening ? "轉動中" : "GO"}
              </button>
            </div>

            <div className="bottomZone">
              <div className="exitBox">
                <div className={`dropBall ${ballOut ? "drop" : ""}`} />
              </div>
              <div className="result">
                <div className="label">結果</div>
                <div className="value">{result ?? "--"}</div>
              </div>
            </div>
          </div>

          <div className="controlRow">
            <input
              type="text"
              placeholder="抽獎者名稱"
              value={drawnBy}
              onChange={(e) => setDrawnBy(e.target.value)}
              className="nameInput"
            />
            <button
              type="button"
              onClick={handleOpen}
              disabled={opening || available.length === 0}
              className="drawBtn"
            >
              {opening ? "轉蛋開啟中…" : "扭一顆轉蛋"}
            </button>
          </div>
        </div>
      </div>
      {showResultModal && result && (
        <div className="modalMask">
          <div className="sakuraResultModal">
            <div className="modalEdge top" />
            <div className="modalEdge bottom" />
            <p className="modalTitle">抽籤結果</p>
            <p className="modalValue">{result}</p>
          </div>
        </div>
      )}
      <style jsx>{`
        .sakuraPage {
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 12px;
          background: linear-gradient(180deg, #ffeaf4 0%, #ffd8ec 40%, #fff3f8 100%);
          border-radius: 24px;
          position: relative;
          overflow: hidden;
        }
        .sakuraPage::before {
          content: "";
          position: absolute;
          width: 200%;
          height: 200%;
          background-image:
            radial-gradient(circle at 20% 30%, #ffb6d9 3px, transparent 4px),
            radial-gradient(circle at 60% 70%, #ffc7e3 4px, transparent 5px),
            radial-gradient(circle at 80% 40%, #ffb6d9 3px, transparent 4px);
          animation: petals 20s linear infinite;
          opacity: 0.45;
          pointer-events: none;
        }
        .panel {
          width: min(540px, 100%);
          display: flex;
          flex-direction: column;
          gap: 16px;
          position: relative;
          z-index: 1;
        }
        .machine {
          border-radius: 28px;
          padding: 20px;
          background: rgba(255, 255, 255, 0.72);
          backdrop-filter: blur(10px);
          border: 2px solid #ffc5e0;
        }
        .topZone {
          position: relative;
          height: 320px;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .dome {
          position: absolute;
          width: 320px;
          height: 320px;
          border-radius: 50%;
          border: 6px solid #ff9ecb;
          background: radial-gradient(
            circle at 30% 30%,
            rgba(255, 255, 255, 0.85),
            rgba(255, 182, 217, 0.35)
          );
        }
        .ballGroup {
          position: absolute;
          width: 280px;
          height: 280px;
          border-radius: 50%;
        }
        .ball {
          position: absolute;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: radial-gradient(circle at 30% 30%, #fff, var(--c));
          top: 50%;
          left: 50%;
          transform: rotate(calc(var(--i) * 36deg)) translate(120px) rotate(calc(var(--i) * -36deg));
        }
        .midZone {
          height: 100px;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .knob {
          width: 96px;
          height: 96px;
          border-radius: 50%;
          border: 0;
          font-weight: 800;
          letter-spacing: 1px;
          cursor: pointer;
          background: radial-gradient(circle at 30% 30%, #fff9d6, #f7c948);
          transition: transform 180ms ease;
          color: #744d00;
        }
        .knob:hover {
          transform: scale(1.05);
        }
        .knob.pressed {
          transform: scale(0.86);
        }
        .knob:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .bottomZone {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding-top: 6px;
        }
        .exitBox {
          position: relative;
          width: 220px;
          height: 110px;
          border-radius: 18px;
          border: 3px solid #ff9ecb;
          background: rgba(255, 240, 248, 0.65);
          overflow: hidden;
        }
        .dropBall {
          position: absolute;
          left: 50%;
          top: -60px;
          transform: translateX(-50%);
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: radial-gradient(circle at 30% 30%, #fff, #ff6fa5);
          opacity: 0;
        }
        .dropBall.drop {
          animation: drop 1s ease-out forwards;
          opacity: 1;
        }
        .result .label {
          font-size: 14px;
          opacity: 0.75;
          color: #7a5a1f;
        }
        .result .value {
          font-size: 28px;
          font-weight: 800;
          color: #5d4312;
          min-width: 80px;
          text-align: center;
        }
        .controlRow {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .nameInput {
          width: 100%;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid #ffc5e0;
          background: rgba(255, 255, 255, 0.75);
          color: #5d4312;
          font-size: 16px;
        }
        .drawBtn {
          width: 100%;
          border: 0;
          border-radius: 12px;
          padding: 10px 12px;
          font-size: 16px;
          font-weight: 700;
          color: white;
          background: linear-gradient(180deg, #ff85bb, #ff5ea4);
        }
        .drawBtn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .modalMask {
          position: fixed;
          inset: 0;
          z-index: 110;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          background: transparent;
        }
        .sakuraResultModal {
          position: relative;
          width: min(380px, 100%);
          overflow: hidden;
          border-radius: 14px;
          border: 2px solid #ff8fc2;
          padding: 24px 20px;
          text-align: center;
          background: repeating-linear-gradient(
            0deg,
            #ffeaf4 0px,
            #ffeaf4 16px,
            #ffd9ea 16px,
            #ffd9ea 19px
          );
        }
        .modalEdge {
          position: absolute;
          left: 0;
          right: 0;
          height: 8px;
          background: #ffb9db;
        }
        .modalEdge.top {
          top: 0;
        }
        .modalEdge.bottom {
          bottom: 0;
        }
        .modalTitle {
          margin-bottom: 8px;
          font-size: 14px;
          color: #b34f82;
        }
        .modalValue {
          font-size: 40px;
          font-weight: 800;
          letter-spacing: 2px;
          color: #9a2f67;
        }
        @keyframes drop {
          0% {
            top: -60px;
          }
          70% {
            top: 48px;
            transform: translateX(-50%) scale(1.08);
          }
          100% {
            top: 36px;
            transform: translateX(-50%) scale(1);
          }
        }
        @keyframes petals {
          from {
            transform: translateY(-10%);
          }
          to {
            transform: translateY(10%);
          }
        }
      `}</style>
    </GameLayout>
  );
}
