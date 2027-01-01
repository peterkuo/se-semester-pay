# se-semester-pay 接手紀錄

## 專案基本資料

- **產品名稱**：`SE Semesterersättning`（中文：瑞典年假與 12% 假期薪資）
- **地區分類**：**(A) 類硬法規地區限定 App**，`data-region="SE"`（Sweden · *Semesterlagen 1977:480*）
- **目前版本**：`v002 · Beta`（`version.js`: `'v002'`，A 軌 `calculator-kit` 同位取代完成）
- **介面語系**：Beta 期雙語 `['sv', 'en']`（`sv*` 用瑞典語，其他語系回退 `en`；轉正前必補齊全 18 語系 UI 與 `PERSONA-QA`）
- **發布狀態**：`v002` 待執行 `git commit & push` 與 `publish-app.mjs se-semester-pay --sync --queue`

## 法規基準（`LAW_META` / R0）

- **LAW-SPEC**：[docs/LAW-SPEC.md](LAW-SPEC.md) — `R0-VERIFIED`（`check-law-spec.mjs se-semester-pay --require-r0-verified` 通過）
- `region`: `'SE'`
- `taxYear`: `'2025-2026'`
- `effectiveFrom`: `'2025-04-01'` / `effectiveTo`: `'2027-03-31'`
- `reviewDue`: `'2027-01-15'`（不因換代順延，對齊 `LAW-SPEC.md`；逾期顯示低調黃條 `#lawReviewBanner` 且保持開放試算）
- `ruleSets`: `se-semesterlagen-2025-2027`（`[2025-04-01, 2027-04-01)`）
- `authority`: `'Riksdagen / Arbetsmiljöverket (Semesterlagen 1977:480)'`

## A 軌同位取代 Parity Matrix（零功能閹割）

| ID | 既有功能 / 賣點 | 處置 | 驗證方式 |
|---|---|---|---|
| SE-01 | `Sammaregeln (§ 16 a)`：`0.43%` 日補貼 + `4.60%` 日薪／無薪扣薪 + `0.50%` 變動獎金日補貼（整數 *öre*） | `preserved` | 1,207 組三方對拍 + Oracle Case 3, 4 |
| SE-02 | `Procentregeln (§ 16 b)`：`12%`（25 天起每多 1 天 +0.48%）零尾差 | `preserved` | 1,207 組三方對拍 + Oracle Case 1, 2 |
| SE-03 | `Date.UTC` 賺取年重疊天數與無條件進位 `ceil`（`2025-2026` / `2026-2027`、缺勤、區間外 0 天） | `preserved` | 1,207 組三方對拍 + Oracle Case 5 + 邊界 |
| SE-04 | 對稱等效月薪／等效年薪比較（`ruleDeltaOre` 不讀隱藏舊月薪） | `preserved` | 1,207 組三方對拍 + `verify.mjs` |
| SE-05 | 離職結算 `Semesterersättning (§§ 28–30)`（5 年預支假抵扣與豁免守恆） | `preserved` | 1,207 組三方對拍 + Oracle 6 |
| SE-06 | `LAW_META` 與 `reviewDue` 黃條（`2027-01-15`，不順延） | `improved` | `verify.mjs` + `checkLawReviewDue` |
| SE-07 | 承接 `v002` `SE-SEMESTER-PAY-P2-001`：全欄位欄旁即時驗證（含 `unusedDays > paidDays` 提示 `⚠ 0 ≤ x ≤ <paidDays>`、`aria-invalid`、撤回過期數值與鎖定列印／複製，但保留 `#sampleBtn` / `#resetBtn` 可恢復） | `improved` | `descriptor` `round.clamp` + 瀏覽器實測 + `verify.mjs` |
| SE-08 | 瑞典金額嚴格解析（`decimal: ","`, `group: "."`, `allowSpaceGrouping: true`）杜絕 `100` 倍放大 | `improved` | R230 `amountInput` + `verify.mjs` |
| SE-09 | A4 列印明細 `#printSheet`（全域 `[hidden]` + `.pending-input` 雙防護不外洩警示或草稿） | `improved` | `stability-lint --strict` (0e/0w) + `stability-smoke` |
| SE-10 | `se-semester-pay.state.v1` ↔ `se-semester-pay.state.v2` 雙向無損遷移與腐敗／未來版本保護（保留 `se-semester-pay.language`） | `preserved` | `migration-test.mjs` 雙向回退演練 + 瀏覽器實測 |
| SE-11 | 離線單檔 `offline.html`、SW 預快取、`history.mjs` 隔離、`#moreApps` / `#share` | `preserved` | `verify.mjs` (21/21) + `stability-smoke` (8/8) |
| SE-12 | `empEnd < empStart` 反向日期嚴格拒絕（`empSpanDays` 接線 `outputs`，`actionsAllowed: false`） | `improved` | R230 + 瀏覽器實測 + `verify.mjs` |

## 本輪驗收與評審團 2.1 紀錄（v002）

- **評審團 2.1 自評分數**：**94 / 100（零 P0 / 零 P1，含 R203 最短路徑）**
  - 桌機 `1280×800`：`shRatio = 1.00`，`headerH = 44px`，`sw = 1280`，雙欄一屏完整呈現；無效 `unusedDays` 時欄旁紅框提示、溫和黃框撤回結果且仍保留 `Load example` / `Reset` 可恢復。
  - 手機 `390×844`：`headerH = 47px`（≤ 56px），`Underlag` `shRatio = 1.00`，`Resultat` `shRatio = 1.19`（≤ 1.6），無重複 `#mobileLiveBar`，無水平溢位。
  - **微小 P2 觀察（不阻擋）**：桌機 `pending-input` 狀態下 disabled 按鈕白字灰綠對比度偏柔和；手機 `Results` 分頁第二排 `Load example` / `Reset` 輕微捲動即可見。
- **自動化硬防線全綠**：
  - `node tools/prepare-preview.mjs`：`Preview v002`（`offline.html` 同步）
  - `node --test tools/verify.mjs`：**21/21 pass, 0 fail, 0 skipped**
  - `node ../webapp-kit/tools/verify-calc-app.mjs se-semester-pay --require-law-spec --smoke`：**`ok: true`**, `oracleCount: 7`, `r230Checks: 5`
  - `stability-lint.mjs se-semester-pay --strict`：**0 error(s), 0 warn(s), 6 info**（已修復原 `css-print-hidden-guard` 警告）
  - `stability-smoke.mjs se-semester-pay`：**8/8 gates pass**
- **三方對拍、回退演練與突變測試**：
  - 三方對拍（舊引擎 × `calculator-kit` × 獨立 Oracle）：**1,207 組**全數通過（`matched: 1207`, `oracleVerifiedCount: 7`, `dualEngineMatchedCount: 1207`, `invariantCheckedCount: 3621`, `regressions: 0`, `bothWrong: 0`, `unresolved: 0`, `invariantFailures: 0`）。
  - 雙向無損回退演練（`v1`→`v2`→`v2` 修改→回退 `v1`→`v1` 修改→再升 `v2`）：`passed: true`；腐敗 `v2` 回傳 `corrupt-v2-preserved`；未來 schema `v99` 回傳 `unsupported-future-schema-preserved`。
  - 突變測試：4/4 瑞典核心突變（`ceil` vs `round`、`0.43%` vs `0.80%`、`12%` vs `10%`、忽略 `unusedDays` 上限）全數變紅攔截。
- **待實機項目**：正式站上線後補 iPhone Safari / iPad / Android Chrome 主畫面安裝、列印與斷網實測。

## 回報共用庫待立項改善（未修改 `webapp-kit`；`se-semester-pay` 尚未 enroll 於 `audit.mjs` 故無法以本案名義呼叫 `submit`）

1. `tools/batch-regression.mjs` 的 `checkScenario('comparison')` 寫死 `Math.min(...totals)`，不支援 `compare.benefit` (`maxBenefit`)。
2. `tools/calculator-kit/runtime/numeric.mjs` 的 `parseStrictInputNumber` 在 `allowSpaceGrouping: true` 且 `group: " "` 時誤報 `mixed-group-separators`；以及 `validateDescriptor` 建議對未被 `outputs` 引用的具 `errorField` 檢查節點提示警告。

## 公開清單 18 語系一句話自然簡介草稿（R040）

- 沿用 `v001`（見 Git 歷史 `6b26923`），產品名稱 `SE Semesterersättning` 與 18 語 `tools/directory-names.json` 未變動。

## GitHub 發布紀錄

- `v001`：2026-12-27 發布至 https://peterkuo.github.io/se-semester-pay/ （Public，分支 `main`）
- `v002`：完成 A 軌 `calculator-kit` 同位取代與全套硬防線，提交推送並透過 `publish-app.mjs se-semester-pay --sync --queue` 投遞 `directory-queue`。
