"use client";

import { useGame } from "@/context/GameContext";

/** 獎項列表 + 最近抽獎者，供遊戲頁使用 */
export function PrizePanel() {
  const { prizes, drawHistory } = useGame();
  const totalWeight = prizes.reduce(
    (sum, p) => sum + p.quantity * Math.max(0, p.probability),
    0
  );

  return (
    <section className="rounded-2xl border border-amber-200 bg-white/80 p-4 shadow-sm dark:border-amber-800 dark:bg-amber-950/50">
      <h2 className="mb-3 text-sm font-semibold text-amber-900 dark:text-amber-100">
        抽獎項目
      </h2>
      <div className="space-y-2">
        {prizes.length === 0 ? (
          <p className="text-sm text-amber-700 dark:text-amber-300">
            尚無獎項，請到「設定」新增獎項。
          </p>
        ) : (
          <div className="max-h-40 overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-amber-200 dark:border-amber-800">
                  <th className="py-1 pr-2 font-medium">項目</th>
                  <th className="py-1 pr-2 font-medium">數量</th>
                  <th className="py-1 pr-2 font-medium">機率</th>
                </tr>
              </thead>
              <tbody>
                {prizes.map((p) => {
                  const weight = p.quantity * Math.max(0, p.probability);
                  const pct =
                    totalWeight > 0
                      ? ((weight / totalWeight) * 100).toFixed(1)
                      : "0";
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-amber-100 dark:border-amber-900/50"
                    >
                      <td className="py-1 pr-2">{p.name}</td>
                      <td className="py-1 pr-2">{p.quantity}</td>
                      <td className="py-1">{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {drawHistory.length > 0 && (
        <>
          <h3 className="mt-4 mb-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
            最近抽獎者
          </h3>
          <ul className="max-h-24 overflow-y-auto text-xs text-amber-700 dark:text-amber-300">
            {drawHistory.slice(0, 10).map((r) => (
              <li key={r.id} className="flex justify-between gap-2 py-0.5">
                <span>{r.drawnBy}</span>
                <span className="font-medium">{r.prizeName}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
