# se-semester-pay 接手紀錄

## 專案基本資料

- **產品名稱**：`SE Semesterersättning`（中文：瑞典年假與 12% 假期薪資）
- **地區分類**：**(A) 類硬法規地區限定 App**，`data-region="SE"`（Sweden · *Semesterlagen 1977:480*）
- **目前版本**：`v001 · Beta`（`version.js`: `'v001'`）
- **介面語系**：Beta 期雙語 `['sv', 'en']`（`sv*` 用瑞典語，其他語系依 `languages.md` 回退 `en`；轉正前必補齊全 18 語系 UI 與 `PERSONA-QA`）
- **發布狀態**：**已完成本機 `main` 初始建置與乾淨提交；待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**

## 法規基準（`LAW_META`）

- `region`: `'SE'`
- `taxYear`: `'2025-2026'`
- `effectiveFrom`: `'2025-04-01'`
- `reviewDue`: `'2027-04-01'`（系統日期超過時顯示低調黃色警示條 `#lawReviewBanner`，維持開放試算）
- `authority`: `'Riksdagen / Arbetsmiljöverket (Semesterlagen 1977:480)'`

## 本輪驗收與評審團 2.1 紀錄

- **評審團 2.1 最終分數**：**93 / 100（零 P0 / 零 P1，達標放行）**
  - 第 1 輪（87/100）：指出 2 項 P1（`Procentregeln` 下隱藏的預設月薪參與比較基準、手機 `Resultat` 分頁未隱藏 `#mobileLiveBar` 擠出 `.action-bar`）與 P2 文案／上限微瑕。
  - 第 2 輪（93/100）：完成對稱等效月薪推算、隱藏 `#mobileLiveBar`、移除重複負號、鎖定 `#unusedUp` 上限至 `paidDays` 與收斂手機 `<header>` 至 `47px`；最後再微調 `.toast-undo` 44px 熱區與 Undo `dirty` 旗標同步並重跑全套硬防線。
- **自動化硬防線**：
  - `node tools/prepare-preview.mjs`：`Preview v001`（`offline.html` 同步）
  - `node --test tools/verify.mjs`：**20/20 pass, 0 fail, 0 skipped**（含 `LAW_META`、`Date.UTC`、整數 *öre* 零尾差、18 語 `directory-names.json`）
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`：**0 error(s), 0 warn(s)**
  - `node ../webapp-kit/tools/stability-smoke.mjs .`：**8/8 gates pass**
- **實機／模擬版面指標**：
  - 桌機 `1280×800`：`shRatio = 1.00`，`headerH = 44px`，左右雙欄一屏收盡無水平溢位。
  - 手機 `390×844`：`headerH = 47px`（≤ 56px），`Underlag` 分頁 `shRatio = 1.00`，`Resultat` 分頁 `shRatio = 1.19`（≤ 1.6）。
  - **待實機項目**：正式站上線後須補 iPhone Safari / iPad / Android Chrome 主畫面安裝、列印與斷網實測。

## 公開清單 18 語系一句話自然簡介草稿（R040）

- `en`: Calculate Sweden's 25 statutory vacation days, 0.43% Sammaregeln supplement, 12% Procentregeln pay, and termination payout offline (Sweden).
- `zh-TW`: 離線試算瑞典 25 天法定年假、0.43% 日補貼、12% 假期薪資與離職未休假結算金額（適用瑞典）。
- `zh-CN`: 离线试算瑞典 25 天法定年假、0.43% 日补贴、12% 假期工资及离职未休假结算金额（适用瑞典）。
- `ja`: スウェーデンの法定有給25日、0.43%加算（Sammaregeln）、12%休暇手当（Procentregeln）と退職精算をオフラインで試算（スウェーデン）。
- `ko`: 스웨덴 법정 연차 25일, 0.43% 가산금, 12% 휴가수당 및 퇴직 정산금을 오프라인으로 계산합니다(스웨덴).
- `es`: Calcula en Suecia los 25 días legales de vacaciones, el 0,43 % de Sammaregeln, el 12 % de Procentregeln y el finiquito offline.
- `pt`: Calcule offline na Suécia os 25 dias legais de férias, o adicional de 0,43%, os 12% de férias e a rescisão.
- `fr`: Calculez hors ligne en Suède vos 25 jours de congés légaux, le supplément de 0,43 %, la règle des 12 % et le solde de tout compte.
- `de`: Berechne offline in Schweden 25 gesetzliche Urlaubstage, 0,43 % Zuschlag, 12 % Urlaubsgeld und Urlaubsabgeltung.
- `it`: Calcola offline in Svezia i 25 giorni di ferie legali, l'indennità dello 0,43%, il 12% e la liquidazione finale.
- `ru`: Офлайн-расчёт 25 отпускных дней в Швеции, надбавки 0,43%, правила 12% и расчёта при увольнении.
- `tr`: İsveç'te 25 yasal izin günü, %0,43 ek ödeme, %12 tatil ücreti ve işten çıkış tazminatını çevrimdışı hesaplayın.
- `ar`: احسب دون اتصال 25 يوم إجازة قانونية في السويد وبدل 0.43% وقاعدة 12% ومستحقات نهاية الخدمة.
- `hi`: स्वीडन के 25 वैधानिक अवकाश दिवस, 0.43% भत्ता, 12% नियम और अंतिम भुगतान की ऑफ़लाइन गणना करें।
- `bn`: সুইডেনের ২৫ দিনের আইনি ছুটি, ০.৪৩% ভাতা, ১২% ছুটির বেতন ও চূড়ান্ত পাওনা অফলাইনে হিসাব করুন।
- `id`: Hitung offline 25 hari cuti legal Swedia, tunjangan 0,43%, aturan 12%, dan pesangon cuti saat berhenti bekerja.
- `vi`: Tính ngoại tuyến 25 ngày phép năm Thụy Điển, phụ cấp 0,43%, quy tắc 12% và tiền phép khi nghỉ việc.
- `th`: คำนวณวันลาพักร้อน 25 วันของสวีเดน เบี้ยเพิ่ม 0.43% กฎ 12% และเงินชดเชยวันลาคงเหลือแบบออฟไลน์

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T15:33:50.193Z
- **GitHub 儲存庫**：https://github.com/peterkuo/se-semester-pay（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/se-semester-pay/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs se-semester-pay --sync --queue` 投遞至 `webApps` 待合批收錄。
