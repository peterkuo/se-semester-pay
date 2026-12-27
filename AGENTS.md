# se-semester-pay 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫（`../webapp-kit/NEW-APP-PLAYBOOK.md`、`../webapp-kit/docs/KNOWLEDGE-CALC-FINANCE.md`、`../webapp-kit/docs/TASTE.md`），無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先，溝通使用繁體中文（台灣）。

## 地區分類與語系規範

- **分類依據**：**(A) 類硬法規地區限定 App**（`data-region="SE"`，Sweden）。綁定瑞典《年假法》（*Semesterlagen*, SFS 1977:480）25 天法定年假、*Sammaregeln*（月薪 0.43%/日＋4.6% 日薪）與 *Procentregeln*（12%），以及離職 *Semesterersättning* 結算與 5 年預支假抵扣規則。
- **Beta 期雙語**：現行 `v001 · Beta` 採雙語 `['sv', 'en']`（瀏覽器首選 `sv*` 用瑞典語，其他語系一律回退 `en`）；`#language` 與 `#share` 依 R127/R053 收進「？」彈窗頂端，`#moreApps` 只放「？」彈窗底部；摘 `Beta` 轉正式版前必補齊全 18 語系 UI 與實機驗證。
- **法規常數與精度**：`calc.js` 必須持續導出 `LAW_META` 並檢查 `reviewDue`（跨過後顯示低調黃條但保持開放試算）；金額一律使用整數 *öre*（`1 SEK = 100 öre`），日期運算一律使用 `Date.UTC()`。

## 開發與驗收指令

```powershell
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
```

- 修改 `index.html`、`calc.js`、`app.js`、`locales.js` 或 `style.css` 後，必執行 `node tools/prepare-preview.mjs` 同步 `offline.html` 並跑齊上述 4 道檢查。
- 已獲「國家特化 App 發想員（第三期）」預授權進行本機提交；首次 GH 建倉、推送、Pages 啟用與投遞 `directory-queue` 統一由常駐「GH 發布員」單線執行（R181）。
