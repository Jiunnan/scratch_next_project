"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  pickPrizeByMode,
} from "@/lib/draw";
import type {
  AppSettings,
  DrawMode,
  DrawRecord,
  ExportData,
  PrizeItem,
} from "@/types/game";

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
  drawMode: DrawMode;
  setDrawMode: (mode: DrawMode) => void;
  probabilityConfirmed: boolean;
  setProbabilityConfirmed: (value: boolean) => void;
  /** 預抽獎（不扣數量、不寫抽獎者紀錄） */
  previewDrawOne: () => PrizeItem | null;
  /** 抽獎結算（才扣數量並寫入最近抽獎者） */
  finalizeDraw: (prizeId: string, drawnBy: string) => PrizeItem | null;
}

const GameContext = createContext<GameContextValue | null>(null);

const STORAGE_KEY = "playground-game-data";

function normalizeLegacyDrawMode(mode: string | undefined): DrawMode {
  if (mode === "pure_draw" || mode === "physical_draw") return mode;
  // 舊版模式相容：一律轉成新版兩種模式
  if (mode === "probability") return "pure_draw";
  if (mode === "quantity_probability" || mode === "probability_with_quantity") {
    return "physical_draw";
  }
  return "physical_draw";
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [prizes, setPrizes] = useState<PrizeItem[]>([]);
  const [drawHistory, setDrawHistory] = useState<DrawRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>({});
  const [drawMode, setDrawMode] = useState<DrawMode>("physical_draw");
  const [probabilityConfirmed, setProbabilityConfirmed] = useState(true);

  const addDrawRecord = useCallback((record: Omit<DrawRecord, "id">) => {
    setDrawHistory((prev) => [
      { ...record, id: generateId() },
      ...prev.slice(0, 199),
    ]);
  }, []);

  const clearDrawHistory = useCallback(() => setDrawHistory([]), []);

  const previewDrawOne = useCallback((): PrizeItem | null => {
    return pickPrizeByMode(prizes, drawMode);
  }, [prizes, drawMode]);

  const finalizeDraw = useCallback(
    (prizeId: string, drawnBy: string): PrizeItem | null => {
      const picked = prizes.find((p) => p.id === prizeId);
      if (!picked) return null;
      addDrawRecord({
        prizeId: picked.id,
        prizeName: picked.name,
        drawnAt: new Date().toISOString(),
        drawnBy,
      });
      if (drawMode === "physical_draw") {
        setPrizes((prev) =>
          prev.map((p) =>
            p.id === picked.id ? { ...p, quantity: Math.max(0, p.quantity - 1) } : p
          )
        );
        return { ...picked, quantity: Math.max(0, picked.quantity - 1) };
      }
      return picked;
    },
    [prizes, drawMode, addDrawRecord]
  );

  const saveToLocal = useCallback(() => {
    const data: ExportData = {
      prizes,
      settings,
      drawMode,
      probabilityConfirmed,
      exportedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [prizes, settings, drawMode, probabilityConfirmed]);

  const loadFromLocal = useCallback((): boolean => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as ExportData;
      if (data.prizes?.length !== undefined) setPrizes(data.prizes);
      if (data.settings) setSettings(data.settings);
      if (data.drawMode) setDrawMode(normalizeLegacyDrawMode(data.drawMode));
      if (typeof data.probabilityConfirmed === "boolean") {
        setProbabilityConfirmed(data.probabilityConfirmed);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const exportData = useCallback(
    (): ExportData => ({
      prizes,
      settings,
      drawMode,
      probabilityConfirmed,
      exportedAt: new Date().toISOString(),
    }),
    [prizes, settings, drawMode, probabilityConfirmed]
  );

  const importData = useCallback((data: ExportData) => {
    if (data.prizes?.length !== undefined) setPrizes(data.prizes);
    if (data.settings) setSettings(data.settings);
    if (data.drawMode) setDrawMode(normalizeLegacyDrawMode(data.drawMode));
    if (typeof data.probabilityConfirmed === "boolean") {
      setProbabilityConfirmed(data.probabilityConfirmed);
    }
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
      drawMode,
      setDrawMode,
      probabilityConfirmed,
      setProbabilityConfirmed,
      previewDrawOne,
      finalizeDraw,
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
      drawMode,
      probabilityConfirmed,
      previewDrawOne,
      finalizeDraw,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}
