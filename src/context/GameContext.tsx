"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { AppSettings, DrawRecord, ExportData, PrizeItem } from "@/types/game";

interface GameContextValue {
  prizes: PrizeItem[];
  setPrizes: (p: PrizeItem[] | ((prev: PrizeItem[]) => PrizeItem[])) => void;
  drawHistory: DrawRecord[];
  addDrawRecord: (record: Omit<DrawRecord, "id">) => void;
  clearDrawHistory: () => void;
  settings: AppSettings;
  setSettings: (s: AppSettings | ((prev: AppSettings) => AppSettings)) => void;
  saveToLocal: () => void;
  loadFromLocal: () => boolean;
  exportData: () => ExportData;
  importData: (data: ExportData) => void;
  /** 依機率抽一個獎項，回傳抽中的 PrizeItem，並會自動 addDrawRecord */
  drawOne: (drawnBy: string) => PrizeItem | null;
}

const GameContext = createContext<GameContextValue | null>(null);

const STORAGE_KEY = "playground-game-data";

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** 依機率抽一個獎項（機率為權重，依比例隨機） */
function pickByProbability(prizes: PrizeItem[]): PrizeItem | null {
  if (prizes.length === 0) return null;
  const total = prizes.reduce((sum, p) => sum + p.quantity * Math.max(0, p.probability), 0);
  if (total <= 0) return null;
  let r = Math.random() * total;
  for (const p of prizes) {
    const w = p.quantity * Math.max(0, p.probability);
    if (r < w) return p;
    r -= w;
  }
  return prizes[prizes.length - 1];
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [prizes, setPrizes] = useState<PrizeItem[]>([]);
  const [drawHistory, setDrawHistory] = useState<DrawRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>({});

  const addDrawRecord = useCallback((record: Omit<DrawRecord, "id">) => {
    setDrawHistory((prev) => [
      { ...record, id: generateId() },
      ...prev.slice(0, 199),
    ]);
  }, []);

  const clearDrawHistory = useCallback(() => setDrawHistory([]), []);

  const drawOne = useCallback(
    (drawnBy: string): PrizeItem | null => {
      const available = prizes.filter((p) => p.quantity > 0);
      const picked = pickByProbability(available);
      if (!picked) return null;
      addDrawRecord({
        prizeId: picked.id,
        prizeName: picked.name,
        drawnAt: new Date().toISOString(),
        drawnBy,
      });
      setPrizes((prev) =>
        prev.map((p) =>
          p.id === picked.id ? { ...p, quantity: Math.max(0, p.quantity - 1) } : p
        )
      );
      return { ...picked, quantity: picked.quantity - 1 };
    },
    [prizes, addDrawRecord]
  );

  const saveToLocal = useCallback(() => {
    const data: ExportData = {
      prizes,
      settings,
      exportedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [prizes, settings]);

  const loadFromLocal = useCallback((): boolean => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as ExportData;
      if (data.prizes?.length !== undefined) setPrizes(data.prizes);
      if (data.settings) setSettings(data.settings);
      return true;
    } catch {
      return false;
    }
  }, []);

  const exportData = useCallback(
    (): ExportData => ({
      prizes,
      settings,
      exportedAt: new Date().toISOString(),
    }),
    [prizes, settings]
  );

  const importData = useCallback((data: ExportData) => {
    if (data.prizes?.length !== undefined) setPrizes(data.prizes);
    if (data.settings) setSettings(data.settings);
  }, []);

  const value = useMemo<GameContextValue>(
    () => ({
      prizes,
      setPrizes,
      drawHistory,
      addDrawRecord,
      clearDrawHistory,
      settings,
      setSettings,
      saveToLocal,
      loadFromLocal,
      exportData,
      importData,
      drawOne,
    }),
    [
      prizes,
      drawHistory,
      addDrawRecord,
      clearDrawHistory,
      settings,
      saveToLocal,
      loadFromLocal,
      exportData,
      importData,
      drawOne,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}
