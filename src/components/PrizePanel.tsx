"use client";

import { useGame } from "@/context/GameContext";
import { getModeWeights, getPrizeWeight, getTotalWeight } from "@/lib/draw";

/** 獎項列表 + 最近抽獎者，供遊戲頁使用 */
export function PrizeItemsPanel() {
  const { prizes, drawMode } = useGame();
  const weightMap = getModeWeights(prizes, drawMode);
  const totalWeight = getTotalWeight(prizes, drawMode);

  return (
    <section className="sakura-card h-fit p-4">
      <h2 className="sakura-title mb-3 text-base font-semibold">
        抽獎項目
      </h2>
      {prizes.length === 0 ? (
        <p className="sakura-text text-base">
          尚無獎項，請到「設定」新增獎項。
        </p>
      ) : (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-left text-base text-[#9a2f67]">
            <thead>
              <tr className="border-b border-[#ffd2e8]">
                <th className="py-1 pr-2 font-medium">項目</th>
                {drawMode === "physical_draw" && (
                  <th className="py-1 pr-2 font-medium">數量</th>
                )}
                <th className="py-1 pr-2 font-medium">機率</th>
              </tr>
            </thead>
            <tbody>
              {prizes.map((p) => {
                const weight = getPrizeWeight(p, drawMode, weightMap);
                const pct =
                  totalWeight > 0
                    ? ((weight / totalWeight) * 100).toFixed(1)
                    : "0";
                return (
                  <tr
                    key={p.id}
                    className="border-b border-[#ffe3f1]"
                  >
                    <td className="py-1 pr-2">{p.name}</td>
                    {drawMode === "physical_draw" && (
                      <td className="py-1 pr-2">{p.quantity}</td>
                    )}
                    <td className="py-1">{pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function RecentWinnersPanel() {
  const { drawHistory } = useGame();

  return (
    <section className="sakura-card h-fit p-4">
      <h3 className="sakura-title mb-3 text-base font-semibold">
        最近中獎者
      </h3>
      {drawHistory.length > 0 ? (
        <ul
          className="scrollbar-transparent max-h-72 overflow-y-auto overflow-x-hidden text-sm text-[#9a2f67] overscroll-contain touch-pan-y"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {drawHistory.map((r) => (
            <li key={r.id} className="flex justify-between gap-2 border-b border-[#ffe3f1] py-1">
              <span>{r.drawnBy}</span>
              <span className="font-medium shrink-0">{r.prizeName}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sakura-text text-base">
          目前還沒有抽獎記錄
        </p>
      )}
    </section>
  );
}

export function PrizePanel() {
  return (
    <section className="sakura-card p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PrizeItemsPanel />
        <RecentWinnersPanel />
      </div>
    </section>
  );
}
