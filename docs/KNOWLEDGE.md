# se-semester-pay 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `se-semester-pay` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- （已記於 `HANDOFF.md`）`se-semester-pay` 尚未 enroll 進共用庫 `audit.mjs`，故兩項母版建議暫記於交接檔待總控轉呈。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓在瑞典工作或處理瑞典薪資的人，零註冊、零上傳、1 秒在手機或桌機算出 *Semesterlagen (1977:480)* 下的 25 天有薪／無薪年假分配、*Sammaregeln*（0.43% 日補貼）與 *Procentregeln*（12%），並直接得出離職 *Semesterersättning* 結算與 A4 明細。

### 🏛️ 不可動憲法原則
- 歸屬 **(A) 類硬法規地區限定 App**（`data-region="SE"`），所有金額一律以整數 *öre*（`1 SEK = 100 öre`）計算、日曆天數一律用純 UTC 日期運算避免夏令時間誤差。
- 必須導出 `LAW_META` 並於超過 `reviewDue` 時顯示低調黃色警示條，同時保持試算功能開放以利補算舊年度；換代不順延覆核日（`2027-01-15`，對齊 `docs/LAW-SPEC.md`）。
- Beta 期採 `[sv, en]` 雙語（`#language` 與 `#share` 置於「？」頂端、`#moreApps` 只放「？」底部）；摘 `Beta` 轉正前必補齊全 18 語系 UI。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前必先完成硬防線全綠 ⇄ 獨立唯讀評審團 2.1（≥ 90 分且零 P0/P1）閉環，再單線發布上架。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2027-01-01`｜單一計算引擎（`calculator-kit`）架構｜`calc.js` 已改為薄轉接層，所有法規算式與日期驗證唯一來源是 `tools/calculator-kit/descriptor.json` → `calc-descriptor.js` + `calc-kit.js`（零重複手寫公式），修改法規參數時一律改 `descriptor.json` 並重跑 `regional-calc.mjs --upgrade se-semester-pay`。
- `2027-01-01`｜瑞典逗號小數格式與嚴格解析｜`descriptor.json` 固定採 `decimal: ","`、`group: "."`、`allowSpaceGrouping: true`（接受 `38 000,50` 與 `38.000,50`，嚴格拒絕 `38000.50` 混用分隔符與 `38,123` 超額小數），避免千分位／小數點混淆導致 `100` 倍放大。
- `2026-12-27`｜*Sammaregeln* vs *Procentregeln* 跨模式比較基準｜在 `Procentregeln (12%)` 模式下由 `annualGross` 依在職比例反推等效月薪進行對稱比較，避免誤讀隱藏的舊月薪。
- `2026-12-27`｜無 *kollektivavtal* 日薪折算口徑｜瑞典實務普遍以月薪 `4.60%` 作為單日薪資／無薪假扣薪基準（搭配 `0.43%` 合計 `5.03%`），已於說明中註明。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2027-01-01`｜保留 `v1` 鍵雙向鏡射與非破壞性 `v1`→`v2` 遷移｜`loadState()` 唯讀解析 `se-semester-pay.state.v1` 寫入 `v2` 並讀回驗證，腐敗或未來版本 `v2` 原樣保留不覆寫；合法變更同步寫入 `v2` 與等價 `v1`，確保退回 `v001` 零資料遺失。
- `2027-01-01`｜無效草稿僅隱藏數值區與列印頁（保留 `Load example` / `Reset`）｜承接 `SE-SEMESTER-PAY-P2-001` 並升級為原生全欄位驗證；避免把整個 `#panelResult` 藏成空白而阻斷手機端一鍵恢復。
- `2026-12-27`｜`fatalRecoverBtn` 不呼叫 `location.reload()`｜清除異常儲存（含 `v1` 與 `v2`）後原地重設並重繪，相容 `offline.html` 單檔規範。

### 踩坑與解法（防重踩）
- `2027-01-01`｜DAG 檢查節點若未被 `outputs` 引用不會阻擋 `actionsAllowed`｜`empSpanCheck (date.days)` 必須透過 `empSpanDays` 接進 `outputs`，反向日期 `empEnd < empStart` 才會正確回傳 `actionsAllowed: false`。
- `2027-01-01`｜`numeric.mjs` 的 `allowSpaceGrouping: true` 不可同時設 `group: " "`｜須設 `group: "."` 才不會誤報 `mixed-group-separators`。
- `2027-01-01`｜`batch-regression.mjs` 的 `comparison` 探針只認 `Math.min`｜故 `descriptor.json` 改用 `ruleDeltaOre` + `bestRuleIsSamma` 表達雙規則優劣，避免假失敗。
- `2027-01-01`｜`stability-lint` `css-print-hidden-guard`（R202）｜將 `[hidden] { display: none !important; }` 改為全域並在 `@media print` 寫 `#printSheet:not(.pending-input) { display: block !important; }`，同時通過 0 warn 與不外洩警示／草稿。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-27`｜不將個人薪資或離職日期寫入分享 URL `#fragment`（R053／`privacy.share: "none"`）。

## 📥 第四層：近期討論收件區（待壓縮）

- `2027-01-01`｜完成 A 軌 `calculator-kit` v1.0 同位取代（`v002`），1,207 組三方對拍、雙向回退演練、4/4 突變、`verify.mjs` 21/21、`verify-calc-app.mjs`、`stability-lint` 0e/0w、`stability-smoke` 8/8 全綠。
