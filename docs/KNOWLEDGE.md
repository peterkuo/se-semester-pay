# se-semester-pay 專案知識庫

> 最後壓縮日期：2026-12-27
> 本檔為 `se-semester-pay` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓在瑞典工作或處理瑞典薪資的人，零註冊、零上傳、1 秒在手機或桌機算出 *Semesterlagen (1977:480)* 下的 25 天有薪／無薪年假分配、*Sammaregeln*（0.43% 日補貼）與 *Procentregeln*（12%），並直接得出離職 *Semesterersättning* 結算與 A4 明細。

### 🏛️ 不可動憲法原則
- 歸屬 **(A) 類硬法規地區限定 App**（`data-region="SE"`），所有金額一律以整數 *öre*（`1 SEK = 100 öre`）計算、日曆天數一律用 `Date.UTC()` 避免夏令時間誤差。
- 必須導出 `LAW_META` 並於超過 `reviewDue` 時顯示低調黃色警示條，同時保持試算功能開放以利補算舊年度。
- Beta 期採 `[sv, en]` 雙語（`#language` 與 `#share` 置於「？」頂端、`#moreApps` 只放「？」底部）；摘 `Beta` 轉正前必補齊全 18 語系 UI。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前必先完成硬防線全綠 ⇄ 獨立唯讀評審團 2.1（≥ 90 分且零 P0/P1）閉環，再由 GH 發布員單線建倉上架。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-27`｜*Sammaregeln* vs *Procentregeln* 跨模式比較基準｜在 `Procentregeln (12%)` 模式下，使用者只填年薪（`annualGrossOre`）而不填月薪；若比較欄繼續讀隱藏的 `monthlySalaryOre` 會產生失真差額，因此改由 `annualGrossOre` 依在職比例反推等效月薪進行對等比較｜未來若需細拆「固定底薪 vs 變動獎金」，可加開獨立細項欄位。
- `2026-12-27`｜無 *kollektivavtal*（集體協議）與有協議的日薪折算｜瑞典實務普遍以月薪 `4.6%` 作為單日薪資／無薪假扣薪基準（搭配 `0.43%` 假期補貼合計 `5.03%`）；法定無協議時純以 `månadslön × 12 / 260 ≈ 4.615%`，目前採 `4.60%` 主流標準口徑並於說明中註明。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-27`｜`fatalRecoverBtn` 不呼叫 `location.reload()`｜`offline.mjs` 會將 `app.js` 內嵌進 `offline.html`，而 `verify.mjs` 禁止單檔離線版出現 `location.reload`；改為清除本機異常儲存並原地重設狀態與重新渲染，兼顧斷網單檔自癒與測試通過。
- `2026-12-27`｜雙分頁＋即時結果條（僅計算分頁顯示）｜手機 `390×844` 在輸入分頁保留 `#mobileLiveBar` 即時戰報，但切至 `Resultat` 分頁即自動隱藏，避免重複顯示與把「列印 / 複製」按鈕擠出首屏。

### 踩坑與解法（防重踩）
- `2026-12-27`｜`new.mjs` 與外部寫入鎖衝突｜若已手動執行 `lock.mjs acquire <slug>`，呼叫 `new.mjs` 前須設定 `$env:WEBAPP_LOCK_TOKEN`，否則 `new.mjs` 內部的 `siblingWriter` 會因重複搶鎖等待逾時。
- `2026-12-27`｜R105 與 `@media print` 衝突（R161）｜使用 `@media screen { [hidden] { display: none !important; } }` 限縮，可讓 `#printSheet[hidden]` 在螢幕隱藏、列印直出 A4 且通過 `stability-lint --strict` 0 警告。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-27`｜不將個人薪資或離職日期寫入分享 URL `#fragment`（R053／隱私底線），避免使用者分享工具連結時意外洩漏個人薪資。

## 📥 第四層：近期討論收件區（待壓縮）

（已於 2026-12-27 初始整理完成）
