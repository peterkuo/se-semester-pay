# LAW-SPEC: Sweden 2026 Holiday Pay (Semesterlagen — 25 Days, 12% Procentregeln & 0.43% Semestertillägg) (`se-semester-pay`)

## 1. Metadata & Effective Window
- **App Slug**: `se-semester-pay`
- **Jurisdiction**: Sweden (SE — Sveriges Riksdag / Semesterlagen)
- **Statute / Scheme**: Semesterlagen (1977:480) — 25 Statutory Vacation Days/Year, 12% Procentregeln (Hourly / Variable / Final Payout), & Sammalöneregeln (Monthly Salary + 0.43% Statutory Semestertillägg per Paid Vacation Day)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: SEK (kr); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Sveriges Riksdag | Semesterlagen (1977:480) §§ 4, 16a, 16b, 28 (25 semesterdagar, 12 % procentregeln, 0,43 % semestertillägg sammalöneregeln) | https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/semesterlag-1977480_sfs-1977-480/ |
| S2 | Arbetsmiljöverket / Verksamt.se | Semester och semesterlön (Intjänandeår 1 april – 31 mars, 25 dagar, 12 % semesterersättning) | https://www.verksamt.se/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `method` | enum | `procent_12` \| `sammalone` | `procent_12` | `procent_12` (12% of eligible earnings) vs `sammalone` (monthly salary + `0.43%` per day). |
| `eligibleGrossEarningsSek` | number | `>= 0` | `400000` | Gross vacation-qualifying earnings during qualifying year (for `procent_12`). |
| `monthlySalarySek` | number | `>= 0` | `40000` | Fixed monthly salary (for `sammalone`). |
| `paidVacationDays` | integer | `0..35` | `25` | Statutory minimum = `25` days/year (`ceil(daysEmployed / 365 × 25)`). |

### 3.2 Core Statutory Constants (Semesterlagen, S1, S2)
1. **Statutory Annual Vacation**: **`25 days`** (5 weeks; qualifying year 1 April – 31 March).
2. **Procentregeln (`§ 16b`)**: **`12%`** (`0.12`) of qualifying gross earnings (used for hourly/variable pay and statutory *semesterersättning* upon termination).
3. **Sammalöneregeln (`§ 16a`)**: Regular salary + statutory **`0.43%`** (`0.0043`) of monthly salary per paid vacation day (many collective agreements use `0.8%`; statutory floor is `0.43%`; daily vacation pay = `4.6% + 0.43% = 5.03%` of monthly salary).

### 3.3 Exact Calculation Algorithm
```text
if method == 'procent_12':
  totalHolidayPaySek = round2(eligibleGrossEarningsSek * 0.12)
  perDaySek = (paidVacationDays > 0) ? round2(totalHolidayPaySek / paidVacationDays) : 0
else:
  supplementPerDaySek = round2(monthlySalarySek * 0.0043)
  totalSupplementSek = round2(supplementPerDaySek * paidVacationDays)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Procentregeln 12% on SEK 400,000 earnings, 25 days -> SEK 48,000 total, SEK 1,920/day)**: `method=procent_12, eligibleGrossEarningsSek=400000, paidVacationDays=25, totalHolidayPaySek=48000, perDaySek=1920` (S1).
2. **Case 2 (Hourly worker SEK 250,000 -> 12% semesterersättning = SEK 30,000)**: `method=procent_12, eligibleGrossEarningsSek=250000, totalHolidayPaySek=30000` (S1, S2).
3. **Case 3 (Sammalöneregeln SEK 40,000/mo, 25 days -> 0.43% = SEK 172/day × 25 = SEK 4,300 statutory supplement)**: `method=sammalone, monthlySalarySek=40000, paidVacationDays=25, supplementPerDaySek=172, totalSupplementSek=4300` (S1).
4. **Case 4 (Sammalöneregeln SEK 50,000/mo, 20 days -> 0.43% = SEK 215/day × 20 = SEK 4,300 supplement)**: `method=sammalone, monthlySalarySek=50000, paidVacationDays=20, supplementPerDaySek=215, totalSupplementSek=4300` (S1).
5. **Case 5 (Pro-rata accrual for 180/365 days employed -> ceil(180/365 × 25) = 13 paid days)**: `daysEmployed=180, accruedPaidDays=13` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Sweden Semesterlagen (25 days, 12% procentregeln, 0.43% statutory semestertillägg, ceiling pro-rata accrual) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B14 SE | `verified-enacted-in-force` | MATCH (LOW): calc.js calculateSemesterPay and calcEarningDays match Semesterlagen (25 days, 12%, 0.43%, ceiling accrual) and all 5 spot checks. | S1, S2 |
