'use strict';

// Sweden Semesterlagen (1977:480) vacation pay & final payout calculation engine.
// All monetary calculations use integer öre (1 SEK = 100 öre) to guarantee zero rounding drift.
// All calendar day calculations use Date.UTC() to avoid Europe/Stockholm DST +/- 1 day skew.

const LAW_META = Object.freeze({
  region: 'SE',
  taxYear: '2025-2026',
  effectiveFrom: '2025-04-01',
  reviewDue: '2027-04-01',
  authority: 'Riksdagen / Arbetsmiljöverket (Semesterlagen 1977:480)',
  officialUrl: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/semesterlag-1977480_sfs-1977-480/'
});

const STATUTORY_DAYS = 25;
const SAMMA_SUPPLEMENT_BPS = 43;   // 0.43% per paid vacation day (§ 16 a)
const SAMMA_DAILY_SALARY_BPS = 460; // 4.60% daily salary value / unpaid deduction
const SAMMA_VARIABLE_BPS = 50;     // 0.50% of annual variable pay per paid day (§ 16 a)
const PROCENT_PER_DAY_BPS = 48;    // 0.48% per entitlement day -> 12.00% for 25 statutory days (§ 16 b)
const MS_PER_DAY = 86_400_000;
const MAX_SEK_ORE = 999_999_999_00;

const EARNING_YEARS = Object.freeze({
  '2025-2026': Object.freeze({ start: '2025-04-01', end: '2026-03-31', label: '2025-04-01 – 2026-03-31' }),
  '2026-2027': Object.freeze({ start: '2026-04-01', end: '2027-03-31', label: '2026-04-01 – 2027-03-31' })
});

function parseIsoDateUtc(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return ms;
}

function isLawReviewDue(now = new Date()) {
  const dueMs = parseIsoDateUtc(LAW_META.reviewDue);
  if (dueMs === null) return false;
  const cur = now instanceof Date ? now : new Date(now);
  const todayMs = Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth(), cur.getUTCDate());
  return todayMs > dueMs;
}

function parseSekOre(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(MAX_SEK_ORE, Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/(?:sek|kr|\s)/gi, '').trim();
  if (!cleaned) return 0;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;
  if (lastComma > lastDot) {
    normalized = cleaned.replaceAll('.', '').replace(',', '.');
  } else if (lastDot > lastComma) {
    normalized = cleaned.replaceAll(',', '');
  } else {
    normalized = cleaned.replace(',', '.');
  }
  const val = Number.parseFloat(normalized);
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(MAX_SEK_ORE, Math.round(val * 100));
}

function clampInt(raw, min, max, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function formatSek(ore, lang = 'sv', decimals = 2) {
  const rounded = Math.round(ore);
  const val = rounded / 100;
  const locale = lang === 'sv' ? 'sv-SE' : 'en-SE';
  try {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(val) + ' kr';
  } catch {
    return val.toFixed(decimals).replace('.', ',') + ' kr';
  }
}

function formatInputSek(ore) {
  if (!ore) return '';
  const exact = Math.round(ore);
  if (exact % 100 === 0) return String(exact / 100);
  return (exact / 100).toFixed(2).replace('.', ',');
}

function defaultState() {
  return {
    schemaVersion: 1,
    rule: 'samma', // 'samma' (0.43%) | 'procent' (12%)
    monthlySalaryOre: 3_800_000, // 38 000 kr
    annualGrossOre: 45_600_000,  // 456 000 kr
    earningYear: '2025-2026',
    empStart: '2025-04-01',
    empEnd: '2026-03-31',
    entitlementDays: STATUTORY_DAYS,
    unusedDays: 10,
    variablePayOre: 0,
    savedDays: 0,
    absenceDays: 0,
    advanceDebtOre: 0,
    advanceExempt: false,
    sheetLabel: ''
  };
}

function sampleState() {
  return {
    schemaVersion: 1,
    rule: 'samma',
    monthlySalaryOre: 45_000_00, // 45 000 kr
    annualGrossOre: 427_000_00,  // 427 000 kr (9 months + variable)
    earningYear: '2025-2026',
    empStart: '2025-07-01',
    empEnd: '2026-03-31',
    entitlementDays: 25,
    unusedDays: 8,
    variablePayOre: 22_000_00, // 22 000 kr variable commission/bonus
    savedDays: 3,
    absenceDays: 0,
    advanceDebtOre: 0,
    advanceExempt: false,
    sheetLabel: 'Stockholm · Exempelberäkning'
  };
}

function normalizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const earningYear = Object.hasOwn(EARNING_YEARS, raw.earningYear) ? raw.earningYear : base.earningYear;
  const yr = EARNING_YEARS[earningYear];
  const rule = raw.rule === 'procent' ? 'procent' : 'samma';
  const entitlementDays = clampInt(raw.entitlementDays, 25, 35, STATUTORY_DAYS);
  const empStart = parseIsoDateUtc(raw.empStart) !== null ? raw.empStart : yr.start;
  const empEnd = parseIsoDateUtc(raw.empEnd) !== null ? raw.empEnd : yr.end;
  const unusedDays = clampInt(raw.unusedDays, 0, entitlementDays, base.unusedDays);
  return {
    schemaVersion: 1,
    rule,
    monthlySalaryOre: clampInt(raw.monthlySalaryOre, 0, MAX_SEK_ORE, base.monthlySalaryOre),
    annualGrossOre: clampInt(raw.annualGrossOre, 0, MAX_SEK_ORE, base.annualGrossOre),
    earningYear,
    empStart,
    empEnd,
    entitlementDays,
    unusedDays,
    variablePayOre: clampInt(raw.variablePayOre, 0, MAX_SEK_ORE, 0),
    savedDays: clampInt(raw.savedDays, 0, 50, 0),
    absenceDays: clampInt(raw.absenceDays, 0, 366, 0),
    advanceDebtOre: clampInt(raw.advanceDebtOre, 0, MAX_SEK_ORE, 0),
    advanceExempt: Boolean(raw.advanceExempt),
    sheetLabel: String(raw.sheetLabel ?? '').slice(0, 80)
  };
}

function calcEarningDays({ earningYear, empStart, empEnd, entitlementDays = STATUTORY_DAYS, absenceDays = 0 }) {
  const yr = EARNING_YEARS[earningYear] || EARNING_YEARS['2025-2026'];
  const yrStartMs = parseIsoDateUtc(yr.start);
  const yrEndMs = parseIsoDateUtc(yr.end);
  const yearTotalDays = Math.round((yrEndMs - yrStartMs) / MS_PER_DAY) + 1;

  const sMs = parseIsoDateUtc(empStart);
  const eMs = parseIsoDateUtc(empEnd);
  if (sMs === null || eMs === null || eMs < sMs) {
    return {
      yearTotalDays,
      rawEmployedDays: 0,
      qualifyingDays: 0,
      paidDays: 0,
      unpaidDays: entitlementDays,
      entitlementDays,
      invalidRange: true
    };
  }

  const overlapStart = Math.max(yrStartMs, sMs);
  const overlapEnd = Math.min(yrEndMs, eMs);
  const rawEmployedDays = overlapEnd >= overlapStart
    ? Math.round((overlapEnd - overlapStart) / MS_PER_DAY) + 1
    : 0;
  const qualifyingDays = Math.max(0, rawEmployedDays - clampInt(absenceDays, 0, 366, 0));
  const paidDays = qualifyingDays === 0
    ? 0
    : Math.min(entitlementDays, Math.ceil((qualifyingDays * entitlementDays) / yearTotalDays));
  const unpaidDays = Math.max(0, entitlementDays - paidDays);

  return {
    yearTotalDays,
    rawEmployedDays,
    qualifyingDays,
    paidDays,
    unpaidDays,
    entitlementDays,
    invalidRange: false
  };
}

function calculateSemesterPay(inputState) {
  const state = normalizeState(inputState);
  const days = calcEarningDays(state);
  const paidDays = days.paidDays;
  const unpaidDays = days.unpaidDays;
  const entitlementDays = state.entitlementDays;
  const effectiveUnusedCurrent = Math.min(state.unusedDays, paidDays);
  const totalUnusedDays = effectiveUnusedCurrent + state.savedDays;

  const isSamma = state.rule === 'samma';
  const effectiveMonthlyOre = isSamma
    ? state.monthlySalaryOre
    : (days.qualifyingDays > 0
        ? Math.round((state.annualGrossOre * days.yearTotalDays) / (12 * days.qualifyingDays))
        : 0);

  // --- Rule A: Sammaregeln (§ 16 a) ---
  const sammaSupplementPerDayOre = Math.round((effectiveMonthlyOre * SAMMA_SUPPLEMENT_BPS) / 10000);
  const sammaDailySalaryOre = Math.round((effectiveMonthlyOre * SAMMA_DAILY_SALARY_BPS) / 10000);
  const sammaVariablePerDayOre = Math.round((state.variablePayOre * SAMMA_VARIABLE_BPS) / 10000);
  const sammaDailyTotalOre = sammaDailySalaryOre + sammaSupplementPerDayOre + sammaVariablePerDayOre;

  const sammaSupplementTotalOre = (sammaSupplementPerDayOre + sammaVariablePerDayOre) * paidDays;
  const sammaFullVacationPayOre = sammaDailyTotalOre * paidDays;
  const sammaUnpaidDeductionPerDayOre = sammaDailySalaryOre;
  const sammaUnpaidTotalDeductionOre = sammaUnpaidDeductionPerDayOre * unpaidDays;
  const sammaGrossPayoutOre = sammaDailyTotalOre * totalUnusedDays;

  // --- Rule B: Procentregeln (§ 16 b) ---
  const procentRateBps = entitlementDays * PROCENT_PER_DAY_BPS; // 25 * 48 = 1200 bps = 12.00%
  const procentBasisOre = !isSamma
    ? state.annualGrossOre + state.variablePayOre
    : Math.round((state.monthlySalaryOre * 12 * days.qualifyingDays) / days.yearTotalDays) + state.variablePayOre;
  const procentTotalPayOre = Math.round((procentBasisOre * procentRateBps) / 10000);
  const procentPerDayOre = paidDays > 0 ? Math.round(procentTotalPayOre / paidDays) : 0;

  let procentCurrentUnusedOre = 0;
  if (paidDays > 0 && effectiveUnusedCurrent > 0) {
    procentCurrentUnusedOre = effectiveUnusedCurrent === paidDays
      ? procentTotalPayOre
      : Math.round((procentTotalPayOre * effectiveUnusedCurrent) / paidDays);
  }
  const procentSavedOre = state.savedDays * procentPerDayOre;
  const procentGrossPayoutOre = procentCurrentUnusedOre + procentSavedOre;

  // --- Active selection & advance debt deduction (§ 29 a) ---
  const grossPayoutOre = isSamma ? sammaGrossPayoutOre : procentGrossPayoutOre;
  const advanceDeductedOre = state.advanceExempt ? 0 : Math.min(grossPayoutOre, state.advanceDebtOre);
  const netPayoutOre = grossPayoutOre - advanceDeductedOre;

  const activePrimaryOre = isSamma ? sammaSupplementTotalOre : procentTotalPayOre;
  const activeDailyOre = isSamma ? sammaDailyTotalOre : procentPerDayOre;
  const activeTotalValueOre = isSamma ? sammaFullVacationPayOre : procentTotalPayOre;

  const ruleDeltaOre = isSamma
    ? sammaFullVacationPayOre - procentTotalPayOre
    : procentTotalPayOre - sammaFullVacationPayOre;

  return {
    state,
    days,
    effectiveUnusedCurrent,
    totalUnusedDays,
    procentRatePct: procentRateBps / 100,
    samma: {
      supplementPerDayOre: sammaSupplementPerDayOre,
      dailySalaryOre: sammaDailySalaryOre,
      variablePerDayOre: sammaVariablePerDayOre,
      dailyTotalOre: sammaDailyTotalOre,
      supplementTotalOre: sammaSupplementTotalOre,
      fullVacationPayOre: sammaFullVacationPayOre,
      unpaidDeductionPerDayOre: sammaUnpaidDeductionPerDayOre,
      unpaidTotalDeductionOre: sammaUnpaidTotalDeductionOre,
      grossPayoutOre: sammaGrossPayoutOre
    },
    procent: {
      rateBps: procentRateBps,
      basisOre: procentBasisOre,
      totalPayOre: procentTotalPayOre,
      perDayOre: procentPerDayOre,
      grossPayoutOre: procentGrossPayoutOre
    },
    activePrimaryOre,
    activeDailyOre,
    activeTotalValueOre,
    grossPayoutOre,
    advanceDeductedOre,
    netPayoutOre,
    ruleDeltaOre
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    STATUTORY_DAYS,
    SAMMA_SUPPLEMENT_BPS,
    SAMMA_DAILY_SALARY_BPS,
    SAMMA_VARIABLE_BPS,
    PROCENT_PER_DAY_BPS,
    EARNING_YEARS,
    parseIsoDateUtc,
    isLawReviewDue,
    parseSekOre,
    formatSek,
    formatInputSek,
    defaultState,
    sampleState,
    normalizeState,
    calcEarningDays,
    calculateSemesterPay
  };
}
