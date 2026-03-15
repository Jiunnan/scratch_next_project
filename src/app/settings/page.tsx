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
    setProbabilityConfirmed,
  } = useGame();
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [loadMsg, setLoadMsg] = useState<string | null>(null);
  const [batchPrizeInput, setBatchPrizeInput] = useState("");
  const [batchMsg, setBatchMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const totalProbability = prizes.reduce((sum, p) => sum + Math.max(0, p.probability), 0);
  const probabilityDiff = 100 - totalProbability;
  const probabilityBalanced = Math.abs(probabilityDiff) < 0.0001;
  const addPrize = () => {
    setPrizes((prev) => [
      ...prev,
      { id: generateId(), name: "新獎項", quantity: 1, probability: 10 },
    ]);
    setProbabilityConfirmed(false);
  };

  const updatePrize = (id: string, patch: Partial<PrizeItem>) => {
    setPrizes((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const removePrize = (id: string) => {
    setPrizes((prev) => prev.filter((p) => p.id !== id));
    setProbabilityConfirmed(false);
  };

  const handleBatchAddPrizes = () => {
    const names = batchPrizeInput
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) {
      setBatchMsg("請先輸入至少一個獎項名稱");
      setTimeout(() => setBatchMsg(null), 2000);
      return;
    }
    setPrizes((prev) => [
      ...prev,
      ...names.map((name) => ({
        id: generateId(),
        name,
        quantity: 1,
        probability: 10,
      })),
    ]);
    setProbabilityConfirmed(false);
    setBatchPrizeInput("");
    setBatchMsg(`已新增 ${names.length} 個獎項`);
    setTimeout(() => setBatchMsg(null), 2000);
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
        setProbabilityConfirmed(false);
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

  const handleConfirmProbability = () => {
    if (prizes.length === 0) {
      setProbabilityConfirmed(true);
      setSaveMsg("目前無獎項，已確認設定");
      setTimeout(() => setSaveMsg(null), 2000);
      return;
    }
    const total = prizes.reduce((sum, p) => sum + Math.max(0, p.probability), 0);
    if (Math.abs(total - 100) < 0.0001) {
      setProbabilityConfirmed(true);
      setSaveMsg("機率設定已確認");
      setTimeout(() => setSaveMsg(null), 2000);
      return;
    }

    const diff = 100 - total;
    const auto = window.confirm(
      `目前機率總和為 ${total.toFixed(2)}%，未達 100%。\n是否由系統將差額 ${diff.toFixed(
        2
      )}% 平均分配給獎項？\n\n按「確定」自動分配；按「取消」自行調整。`
    );
    if (!auto) {
      window.alert("請先自行把總機率調整為 100%，再按下確定機率設定。");
      return;
    }

    setPrizes((prev) => {
      if (prev.length === 0) return prev;
      const eachDelta = diff / prev.length;
      const next = prev.map((p) => ({
        ...p,
        probability: Math.max(0, Number((p.probability + eachDelta).toFixed(4))),
      }));
      const afterTotal = next.reduce((sum, p) => sum + p.probability, 0);
      const tail = 100 - afterTotal;
      const lastIndex = next.length - 1;
      next[lastIndex] = {
        ...next[lastIndex],
        probability: Math.max(
          0,
          Number((next[lastIndex].probability + tail).toFixed(4))
        ),
      };
      return next;
    });
    setProbabilityConfirmed(true);
    setSaveMsg("已自動分配差額並確認機率設定");
    setTimeout(() => setSaveMsg(null), 2400);
  };

  const handleEqualProbability = () => {
    if (prizes.length === 0) {
      setBatchMsg("目前無獎項可平均");
      setTimeout(() => setBatchMsg(null), 2000);
      return;
    }
    setPrizes((prev) => {
      const each = Number((100 / prev.length).toFixed(4));
      const next = prev.map((p) => ({ ...p, probability: each }));
      const after = next.reduce((sum, p) => sum + p.probability, 0);
      const tail = Number((100 - after).toFixed(4));
      const last = next.length - 1;
      next[last] = {
        ...next[last],
        probability: Number((next[last].probability + tail).toFixed(4)),
      };
      return next;
    });
    setProbabilityConfirmed(false);
    setBatchMsg("已將機率平均分配");
    setTimeout(() => setBatchMsg(null), 2000);
  };

  const imageFields: { key: keyof AppSettings; label: string }[] = [
    { key: "rouletteImageUrl", label: "轉盤圖片" },
    { key: "scratchImageUrl", label: "刮刮樂圖片" },
    { key: "lotteryImageUrl", label: "抽籤圖片" },
    { key: "gachaImageUrl", label: "轉蛋圖片" },
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col gap-6 px-4 pb-24 pt-6">
      <h1 className="sakura-title text-center text-xl font-bold">
        設定
      </h1>

      {/* 獎項設定 */}
      <section className="sakura-card p-4">
        <h2 className="sakura-title mb-3 text-sm font-semibold">
          獎項設定
        </h2>
        <div className="space-y-3">
          <div className="sakura-soft p-3">
            <label className="sakura-text mb-1 block text-xs">
              批次新增獎項（每行一個）
            </label>
            <textarea
              value={batchPrizeInput}
              onChange={(e) => setBatchPrizeInput(e.target.value)}
              placeholder={`獎項A\n獎項B\n獎項V`}
              rows={4}
              className="sakura-input w-full px-3 py-2 text-sm"
            />
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={handleBatchAddPrizes}
                className="sakura-btn px-3 py-1.5 text-xs font-medium text-white"
              >
                加入輸入的獎項
              </button>
              {batchMsg && (
                <span className="sakura-text text-xs">
                  {batchMsg}
                </span>
              )}
            </div>
          </div>
          <div className="sakura-soft flex flex-wrap items-center gap-3 p-2">
            <p className="sakura-text text-sm font-semibold">
              {probabilityBalanced
                ? "機率總和為 100%，可直接確認"
                : probabilityDiff > 0
                  ? `機率尚缺 ${probabilityDiff.toFixed(2)}%`
                  : `機率超出 ${Math.abs(probabilityDiff).toFixed(2)}%`}
            </p>
            <button
              type="button"
              onClick={handleEqualProbability}
              className="sakura-btn px-3 py-1.5 text-sm font-medium text-white"
            >
              機率平均
            </button>
          </div>

          <p className="sakura-text text-xs">
            「機率 %」欄位表示該獎項在遊戲（包含轉盤）中被抽中的機率。
          </p>

          <div className="sakura-soft p-3">
            <div className="sakura-text grid grid-cols-[minmax(0,1fr)_88px_88px_58px] items-center gap-2 border-b border-[#ffd6ea] pb-2 text-xs font-semibold">
              <span>獎項名稱</span>
              <span className="text-center">數量</span>
              <span className="text-center">機率</span>
              <span className="text-center">刪除</span>
            </div>
            <div className="mt-2 space-y-2">
              {prizes.map((p) => (
                <div
                  key={p.id}
                  className="grid grid-cols-[minmax(0,1fr)_88px_88px_58px] items-center gap-2"
                >
                  <input
                    type="text"
                    value={p.name}
                    onChange={(e) => updatePrize(p.id, { name: e.target.value })}
                    placeholder="獎項名稱"
                    className="sakura-input min-w-0 px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={p.quantity}
                    onChange={(e) =>
                      updatePrize(p.id, { quantity: parseInt(e.target.value, 10) || 0 })
                    }
                    className="sakura-input w-full px-2 py-1 text-center text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={p.probability}
                    onChange={(e) => {
                      updatePrize(p.id, { probability: parseFloat(e.target.value) || 0 });
                      setProbabilityConfirmed(false);
                    }}
                    className="sakura-input w-full px-2 py-1 text-center text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removePrize(p.id)}
                    className="rounded-lg bg-red-200 px-2 py-1 text-xs text-red-800 dark:bg-red-900/50 dark:text-red-200"
                  >
                    刪除
                  </button>
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={addPrize}
            className="w-full rounded-xl border-2 border-dashed border-[#ff9ecb] py-2 text-sm font-medium text-[#b34f82]"
          >
            ＋ 新增獎項
          </button>
          <button
            type="button"
            onClick={handleConfirmProbability}
            className="sakura-btn w-full py-2 text-sm font-semibold text-white"
          >
            確定機率設定
          </button>
        </div>
      </section>

      {/* 設定儲存 / 載入 */}
      <section className="sakura-card p-4">
        <h2 className="sakura-title mb-3 text-sm font-semibold">
          設定儲存與載入
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="sakura-btn px-4 py-2 text-sm font-medium text-white"
          >
            儲存至瀏覽器
          </button>
          <button
            type="button"
            onClick={handleLoad}
            className="sakura-btn px-4 py-2 text-sm font-medium text-white"
          >
            從瀏覽器載入
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="sakura-btn px-4 py-2 text-sm font-medium text-white"
          >
            匯出 JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-xl border border-[#ff9ecb] bg-white/70 px-4 py-2 text-sm font-medium text-[#b34f82]"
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
          <p className="sakura-text mt-2 text-sm">
            {saveMsg ?? loadMsg}
          </p>
        )}
      </section>

      {/* 刮刮樂：刮除面積 */}
      <section className="sakura-card p-4">
        <h2 className="sakura-title mb-3 text-sm font-semibold">
          刮刮樂
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="sakura-text block text-xs" htmlFor="scratch-area-slider">
              刮除面積（%）
            </label>
            <span className="sakura-text min-w-[2.5rem] text-right text-sm font-medium">
              {settings.scratchAreaPercent ?? 80} %
            </span>
          </div>
          <p className="sakura-text text-xs opacity-90">
            每次刮除的筆刷大小，50–150%。預設 80% 表示較小筆刷（約縮小 20%）。
          </p>
          <input
            id="scratch-area-slider"
            type="range"
            min={50}
            max={150}
            step={5}
            value={settings.scratchAreaPercent ?? 80}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!Number.isNaN(v)) {
                setSettings((s) => ({ ...s, scratchAreaPercent: Math.min(150, Math.max(50, v)) }));
              }
            }}
            className="scratch-area-slider"
          />
        </div>
      </section>

      {/* 遊戲圖片更換 */}
      <section className="sakura-card p-4">
        <h2 className="sakura-title mb-3 text-sm font-semibold">
          遊戲圖片更換（未完成）
        </h2>
        <p className="sakura-text mb-3 text-xs">
          輸入圖片網址即可替換各遊戲的預設圖示（留空則使用預設）
        </p>
        <div className="space-y-3">
          {imageFields.map(({ key, label }) => (
            <div key={key}>
              <label className="sakura-text mb-1 block text-xs">
                {label}
              </label>
              <input
                type="url"
                value={settings[key] ?? ""}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, [key]: e.target.value || undefined }))
                }
                placeholder="https://..."
                className="sakura-input w-full px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </section>

      {/* 清除抽獎記錄 */}
      {drawHistory.length > 0 && (
        <section className="sakura-card p-4">
          <h2 className="sakura-title mb-3 text-sm font-semibold">
            抽獎記錄
          </h2>
          <p className="sakura-text mb-2 text-xs">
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
