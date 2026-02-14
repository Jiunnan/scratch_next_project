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
  lotteryImageUrl?: string;
  gachaImageUrl?: string;
}

/** 匯出/匯入用完整資料 */
export interface ExportData {
  prizes: PrizeItem[];
  settings: AppSettings;
  exportedAt: string;
}
