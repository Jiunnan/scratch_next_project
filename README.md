# 抽獎遊樂場（Next.js）

以 Next.js 打造的多遊戲抽獎網站，包含：

- 轉盤
- 刮刮樂
- 抽籤
- 轉蛋（未完成）
- 設定頁

## 主要功能

- **底部 TabBar 導航**
  - `轉盤` / `刮刮樂` / `抽籤` / `轉蛋（未完成）` / `設定`
- **抽獎模式切換（每個遊戲頁共用）**
  - `機率模式`：依機率抽獎，不扣數量
  - `數量+機率模式`：依數量×機率抽獎，會扣數量
- **遊戲頁資訊面板**
  - 顯示抽獎項目、機率、最近抽獎者
  - 在 `數量+機率模式` 才顯示數量欄
- **設定頁**
  - 單筆新增/編輯/刪除獎項
  - 批次輸入新增獎項（每行一個）
  - 即時顯示各獎項中獎機率
  - 設定儲存/載入（localStorage）
  - 匯出/匯入 JSON
  - 遊戲圖片更換（未完成）

## 專案結構

```txt
src/
  app/
    roulette/    # 轉盤
    scratch/     # 刮刮樂
    lottery/     # 抽籤
    gacha/       # 轉蛋
    settings/    # 設定
  components/
    GameLayout.tsx
    PrizePanel.tsx
    TabBar.tsx
  context/
    GameContext.tsx
  lib/
    draw.ts      # 抽獎模式/機率/扇形角度共用計算
  types/
    game.ts
```

## 開發

```bash
npm install
npm run dev
```

啟動後開啟 `http://localhost:3000`，首頁會導向 `轉盤`。

## 品質檢查

```bash
npm run lint
```

## 建置

```bash
npm run build
npm run start
```

## 技術棧

- Next.js 16（App Router）
- React 19
- TypeScript
- Tailwind CSS
- React Context（全域狀態）

v
1.刮刮樂的刮除面積判定縮小一點
我覺得中獎資訊刮出來就可以開獎了

v
2.設定的獎項機率
說明可以更清楚一點
為該獎項的「總」機率

v
3.新增一個欄位
即時顯示當下已分配的機率數字
而不是按確認才告訴我還有多少沒分配

v
4.新增一個按鍵
「一鍵均攤機率」
讓每一「個」獎項的機率都相等


5.讓獎項也可以個別新增圖片

v
6.刮刮樂的刮除體驗改善
我在刮的時候
鼠標移出框框再回來就斷了
要放開重按

然後美化一下