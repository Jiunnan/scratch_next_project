import type { DrawMode, PrizeItem } from "@/types/game";

export function getModeWeights(prizes: PrizeItem[], mode: DrawMode) {
  const map = new Map<string, number>();
  if (mode === "pure_draw") {
    prizes.forEach((p) => map.set(p.id, Math.max(0, p.probability)));
    return map;
  }
  // physical_draw: 依機率抽，且數量為 0 的獎項把機率平均分配給可抽獎項
  const active = prizes.filter((p) => p.quantity > 0);
  const inactiveProbability = prizes
    .filter((p) => p.quantity <= 0)
    .reduce((sum, p) => sum + Math.max(0, p.probability), 0);
  const bonus = active.length > 0 ? inactiveProbability / active.length : 0;
  prizes.forEach((p) => {
    if (p.quantity > 0) map.set(p.id, Math.max(0, p.probability) + bonus);
    else map.set(p.id, 0);
  });
  return map;
}

export function getPrizeWeight(
  prize: PrizeItem,
  mode: DrawMode,
  weightMap?: Map<string, number>
) {
  if (weightMap) return weightMap.get(prize.id) ?? 0;
  if (mode === "pure_draw") return Math.max(0, prize.probability);
  return prize.quantity > 0 ? Math.max(0, prize.probability) : 0;
}

export function getAvailablePrizes(prizes: PrizeItem[], mode: DrawMode) {
  if (mode === "pure_draw") return prizes.filter((p) => p.probability > 0);
  const weights = getModeWeights(prizes, mode);
  return prizes.filter((p) => p.quantity > 0 && (weights.get(p.id) ?? 0) > 0);
}

export function getTotalWeight(prizes: PrizeItem[], mode: DrawMode) {
  const weights = getModeWeights(prizes, mode);
  return prizes.reduce((sum, p) => sum + (weights.get(p.id) ?? 0), 0);
}

export function pickPrizeByMode(prizes: PrizeItem[], mode: DrawMode): PrizeItem | null {
  if (prizes.length === 0) return null;
  const weights = getModeWeights(prizes, mode);
  const total = prizes.reduce((sum, p) => sum + (weights.get(p.id) ?? 0), 0);
  if (total <= 0) return null;
  let r = Math.random() * total;
  for (const p of prizes) {
    const w = weights.get(p.id) ?? 0;
    if (r < w) return p;
    r -= w;
  }
  return prizes[prizes.length - 1];
}

export function getSegmentAngles(
  prizes: PrizeItem[],
  mode: DrawMode,
  sourcePrizes?: PrizeItem[]
) {
  const base = sourcePrizes ?? prizes;
  const weights = getModeWeights(base, mode);
  const total = prizes.reduce((sum, p) => sum + (weights.get(p.id) ?? 0), 0);
  if (total <= 0) {
    const equal = 360 / Math.max(1, prizes.length);
    return {
      cumDeg: prizes.map((_, i) => i * equal),
      centerDeg: prizes.map((_, i) => (i + 0.5) * equal),
    };
  }
  const cumDeg: number[] = [0];
  const centerDeg: number[] = [];
  for (let i = 0; i < prizes.length; i++) {
    const angle = (360 * (weights.get(prizes[i].id) ?? 0)) / total;
    cumDeg.push(cumDeg[cumDeg.length - 1] + angle);
    centerDeg.push((cumDeg[i] + cumDeg[i + 1]) / 2);
  }
  return { cumDeg, centerDeg };
}

