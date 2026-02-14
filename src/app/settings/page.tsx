"use client";

import { useState, useRef } from "react";
import { useGame } from "@/context/GameContext";
import type { PrizeItem, AppSettings, ExportData } from "@/types/game";

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function SettingsPage() {
  const {
    prizes,
    setPrizes,
    drawHistory,
    clearDrawHistory,
    settings,
    setSettings,
    saveToLocal,
    loadFromLocal,
    exportData,
    importData,
  } = useGame();
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [loadMsg, setLoadMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addPrize = () => {
    setPrizes((prev) => [
      ...prev,
      { id: generateId(), name: "新獎項", quantity: 10, probability: 10 },
    ]);
  };

  const updatePrize = (id: string, patch: Partial<PrizeItem>) => {
    setPrizes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const removePrize = (id: string) => {
    setPrizes((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSave = () => {
    saveToLocal();
    setSaveMsg("已儲存至瀏覽器");
    setTimeout(() => setSaveMsg(null), 2000);
  };

  const handleLoad = () => {
    const ok = loadFromLocal();
    setLoadMsg(ok ? "已載入設定" : "無已儲存資料");
    setTimeout(() => setLoadMsg(null), 2000);
  };

  const handleExport = () => {
    const data = exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `playground-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string) as ExportData;
        importData(data);
        setLoadMsg("已匯入設定");
        setTimeout(() => setLoadMsg(null), 2000);
      } catch {
        setLoadMsg("檔案格式錯誤");
        setTimeout(() => setLoadMsg(null), 2000);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const imageFields: { key: keyof AppSettings; label: string }[] = [
    { key: "rouletteImageUrl", label: "轉盤圖片" },
    { key: "scratchImageUrl", label: "刮刮樂圖片" },
    { key: "lotteryImageUrl", label: "抽籤圖片" },
    { key: "gachaImageUrl", label: "轉蛋圖片" },
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col gap-6 px-4 pb-24 pt-6">
      <h1 className="text-center text-xl font-bold text-amber-900 dark:text-amber-100">
        設定
      </h1>

      {/* 獎項設定 */}
      <section className="rounded-2xl border border-amber-200 bg-white/80 p-4 dark:border-amber-800 dark:bg-amber-950/50">
        <h2 className="mb-3 text-sm font-semibold text-amber-900 dark:text-amber-100">
          獎項設定
        </h2>
        <div className="space-y-3">
          {prizes.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-800 dark:bg-amber-900/30"
            >
              <input
                type="text"
                value={p.name}
                onChange={(e) => updatePrize(p.id, { name: e.target.value })}
                placeholder="獎項名稱"
                className="min-w-0 flex-1 rounded-lg border border-amber-300 bg-white px-2 py-1 text-sm dark:border-amber-700 dark:bg-amber-900 dark:text-amber-100"
              />
              <input
                type="number"
                min={0}
                value={p.quantity}
                onChange={(e) =>
                  updatePrize(p.id, { quantity: parseInt(e.target.value, 10) || 0 })
                }
                className="w-16 rounded-lg border border-amber-300 bg-white px-2 py-1 text-sm dark:border-amber-700 dark:bg-amber-900 dark:text-amber-100"
              />
              <span className="text-xs text-amber-700 dark:text-amber-300">個</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={p.probability}
                onChange={(e) =>
                  updatePrize(p.id, { probability: parseFloat(e.target.value) || 0 })
                }
                className="w-16 rounded-lg border border-amber-300 bg-white px-2 py-1 text-sm dark:border-amber-700 dark:bg-amber-900 dark:text-amber-100"
              />
              <span className="text-xs text-amber-700 dark:text-amber-300">權重</span>
              <button
                type="button"
                onClick={() => removePrize(p.id)}
                className="rounded-lg bg-red-200 px-2 py-1 text-xs text-red-800 dark:bg-red-900/50 dark:text-red-200"
              >
                刪除
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addPrize}
            className="w-full rounded-xl border-2 border-dashed border-amber-400 py-2 text-sm font-medium text-amber-700 dark:border-amber-600 dark:text-amber-300"
          >
            ＋ 新增獎項
          </button>
        </div>
      </section>

      {/* 設定儲存 / 載入 */}
      <section className="rounded-2xl border border-amber-200 bg-white/80 p-4 dark:border-amber-800 dark:bg-amber-950/50">
        <h2 className="mb-3 text-sm font-semibold text-amber-900 dark:text-amber-100">
          設定儲存與載入
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-medium text-white"
          >
            儲存至瀏覽器
          </button>
          <button
            type="button"
            onClick={handleLoad}
            className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white"
          >
            從瀏覽器載入
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="rounded-xl bg-amber-700 px-4 py-2 text-sm font-medium text-white"
          >
            匯出 JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-xl border border-amber-500 px-4 py-2 text-sm font-medium text-amber-700 dark:text-amber-300"
          >
            匯入 JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImport}
          />
        </div>
        {(saveMsg || loadMsg) && (
          <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">
            {saveMsg ?? loadMsg}
          </p>
        )}
      </section>

      {/* 遊戲圖片更換 */}
      <section className="rounded-2xl border border-amber-200 bg-white/80 p-4 dark:border-amber-800 dark:bg-amber-950/50">
        <h2 className="mb-3 text-sm font-semibold text-amber-900 dark:text-amber-100">
          遊戲圖片更換
        </h2>
        <p className="mb-3 text-xs text-amber-700 dark:text-amber-300">
          輸入圖片網址即可替換各遊戲的預設圖示（留空則使用預設）
        </p>
        <div className="space-y-3">
          {imageFields.map(({ key, label }) => (
            <div key={key}>
              <label className="mb-1 block text-xs text-amber-800 dark:text-amber-200">
                {label}
              </label>
              <input
                type="url"
                value={settings[key] ?? ""}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, [key]: e.target.value || undefined }))
                }
                placeholder="https://..."
                className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm dark:border-amber-700 dark:bg-amber-900 dark:text-amber-100"
              />
            </div>
          ))}
        </div>
      </section>

      {/* 清除抽獎記錄 */}
      {drawHistory.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-white/80 p-4 dark:border-amber-800 dark:bg-amber-950/50">
          <h2 className="mb-3 text-sm font-semibold text-amber-900 dark:text-amber-100">
            抽獎記錄
          </h2>
          <p className="mb-2 text-xs text-amber-700 dark:text-amber-300">
            目前共 {drawHistory.length} 筆記錄
          </p>
          <button
            type="button"
            onClick={clearDrawHistory}
            className="rounded-xl bg-red-200 px-4 py-2 text-sm text-red-800 dark:bg-red-900/50 dark:text-red-200"
          >
            清除抽獎記錄
          </button>
        </section>
      )}
    </div>
  );
}
