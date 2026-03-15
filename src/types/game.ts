/** 單一獎項 */
export interface PrizeItem {
  id: string;
  name: string;
  quantity: number;
  probability: number; // 0-100 或權重
  imageUrl?: string;
}

/** 單次抽獎記錄（抽獎者 + 結果） */
export interface DrawRecord {
  id: string;
  prizeId: string;
  prizeName: string;
  drawnAt: string;
  drawnBy: string;
}

/** 應用設定（含遊戲圖片 URL） */
export interface AppSettings {
  rouletteImageUrl?: string;
  scratchImageUrl?: string;
  /** 刮刮樂刮除面積（%），50–150，預設 80 表示為原始的 80%（縮小 20%） */
  scratchAreaPercent?: number;
  lotteryImageUrl?: string;
  gachaImageUrl?: string;
}

/** 抽獎模式 */
export type DrawMode =
  | "pure_draw"
  | "physical_draw";

/** 匯出/匯入用完整資料 */
export interface ExportData {
  prizes: PrizeItem[];
  settings: AppSettings;
  drawMode?: DrawMode;
  probabilityConfirmed?: boolean;
  exportedAt: string;
}
