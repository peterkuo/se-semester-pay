'use strict';

// Single-engine Sweden Semesterlagen (1977:480) calculation adapter.
// All statutory calculations, integer öre math, and UTC date validation delegate
// directly to CalculatorKit.createCalculatorEngine(CalculatorDescriptor).
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    for (const [key, val] of Object.entries(api)) {
      root[key] = val;
    }
    root.seSemesterPayCalc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, (root) => {
  const CK = (typeof module === 'object' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module === 'object' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('se-semester-pay: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);
  const P = DESC.params.se2026;

  const LAW_META = Object.freeze({
    region: DESC.LAW_META.region,
    taxYear: DESC.LAW_META.taxYear,
    effectiveFrom: DESC.LAW_META.effectiveFrom,
    effectiveTo: DESC.LAW_META.effectiveTo,
    reviewDue: DESC.LAW_META.reviewDue,
    authority: DESC.LAW_META.authority,
    officialUrl: DESC.LAW_META.officialUrl,
    timeZone: DESC.LAW_META.timeZone
  });

  const STORAGE_KEYS = Object.freeze({
    legacyV1: 'se-semester-pay.state.v1',
    stateV2: 'se-semester-pay.state.v2',
    lang: 'se-semester-pay.language'
  });

  const STATUTORY_DAYS = Number(P.statutoryDays);
  const SAMMA_SUPPLEMENT_BPS = Number(P.sammaSupplementBps);
  const SAMMA_DAILY_SALARY_BPS = Number(P.sammaDailySalaryBps);
  const SAMMA_VARIABLE_BPS = Number(P.sammaVariableBps);
  const PROCENT_PER_DAY_BPS = Number(P.procentPerDayBps);
  const MAX_SEK_ORE = 999_999_999_00;

  const EARNING_YEARS = Object.freeze({
    '2025-2026': Object.freeze({ start: P.yr2025Start, end: P.yr2025End, label: `${P.yr2025Start} – ${P.yr2025End}`, evalDate: '2025-06-01' }),
    '2026-2027': Object.freeze({ start: P.yr2026Start, end: P.yr2026End, label: `${P.yr2026Start} – ${P.yr2026End}`, evalDate: '2026-06-01' })
  });

  function parseIsoDateUtc(iso) {
    const p = CK.parseStrictIsoDate(iso);
    if (p.status !== 'ok') return null;
    return p.value.dayIndex * 86_400_000;
  }

  function isLawReviewDue(now = new Date()) {
    return CK.checkLawReviewDue(DESC.LAW_META, now instanceof Date ? now : new Date(now)).due;
  }

  function parseSekInputStrict(raw) {
    if (raw === undefined || raw === null) {
      return { status: 'missing', ore: null, reason: 'empty' };
    }
    const str = String(raw).replace(/(?:sek|kr)/gi, '').trim();
    const res = CK.parseStrictInputNumber(str, {
      digits: DESC.format.moneyDigits,
      decimal: DESC.format.decimal,
      group: DESC.format.group,
      allowGrouping: true,
      allowSpaceGrouping: true,
      signed: false,
      min: 0n,
      max: BigInt(MAX_SEK_ORE)
    });
    if (res.status !== 'ok') return { status: res.status, ore: null, reason: res.reason };
    return { status: 'ok', ore: CK.toSafeIntegerOrThrow(res.value), reason: null };
  }

  function parseSekOre(raw) {
    if (typeof raw === 'number') {
      if (!Number.isFinite(raw) || raw < 0) return 0;
      const minor = CK.roundMajorNumberToMinorBigInt(raw, 2, 'HALF_UP');
      const clamped = minor > BigInt(MAX_SEK_ORE) ? BigInt(MAX_SEK_ORE) : minor;
      return CK.toSafeIntegerOrThrow(clamped);
    }
    const parsed = parseSekInputStrict(raw);
    return parsed.status === 'ok' ? parsed.ore : 0;
  }

  function parseStrictInt(raw, min, max) {
    const res = CK.parseStrictInputNumber(raw === undefined || raw === null ? '' : String(raw), {
      digits: 0,
      decimal: DESC.format.decimal,
      group: DESC.format.group,
      allowGrouping: false,
      signed: false,
      min: BigInt(min),
      max: BigInt(max)
    });
    if (res.status !== 'ok') return { status: res.status, value: null, reason: res.reason };
    return { status: 'ok', value: CK.toSafeIntegerOrThrow(res.value), reason: null };
  }

  function clampInt(raw, min, max, fallback) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function formatSek(ore, lang = 'sv', decimals = 2) {
    const rounded = Math.round(Number(ore) || 0);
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
    return CK.formatMinorToDecimalString(BigInt(exact), 2, ',');
  }

  function toMoneyString(ore) {
    const exact = Math.round(Number(ore) || 0);
    if (exact % 100 === 0) return String(exact / 100);
    return CK.formatMinorToDecimalString(BigInt(exact), 2, ',');
  }

  function defaultState() {
    return {
      schemaVersion: 1,
      rule: 'samma',
      monthlySalaryOre: 3_800_000,
      annualGrossOre: 45_600_000,
      earningYear: '2025-2026',
      empStart: P.yr2025Start,
      empEnd: P.yr2025End,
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
      monthlySalaryOre: 4_500_000,
      annualGrossOre: 42_700_000,
      earningYear: '2025-2026',
      empStart: '2025-07-01',
      empEnd: '2026-03-31',
      entitlementDays: 25,
      unusedDays: 8,
      variablePayOre: 2_200_000,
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

  function toEngineInput(state, override = {}) {
    return {
      rule: state.rule,
      monthlySalary: toMoneyString(state.monthlySalaryOre),
      annualGross: toMoneyString(state.annualGrossOre),
      earningYear: state.earningYear,
      empStart: state.empStart,
      empEnd: state.empEnd,
      entitlementDays: String(state.entitlementDays),
      unusedDays: String(state.unusedDays),
      variablePay: toMoneyString(state.variablePayOre),
      savedDays: String(state.savedDays),
      absenceDays: String(state.absenceDays),
      advanceDebt: toMoneyString(state.advanceDebtOre),
      advanceExempt: Boolean(state.advanceExempt),
      ...override
    };
  }

  function evalDateForYear(earningYear) {
    return (EARNING_YEARS[earningYear] || EARNING_YEARS['2025-2026']).evalDate;
  }

  function num(val) {
    return typeof val === 'bigint' ? CK.toSafeIntegerOrThrow(val) : Number(val);
  }

  function calcEarningDays({ earningYear, empStart, empEnd, entitlementDays = STATUTORY_DAYS, absenceDays = 0 }) {
    const safeYear = Object.hasOwn(EARNING_YEARS, earningYear) ? earningYear : '2025-2026';
    const safeEnt = clampInt(entitlementDays, 25, 35, STATUTORY_DAYS);
    const safeAbs = clampInt(absenceDays, 0, 366, 0);
    const probe = engine.evaluate({
      rule: 'samma',
      monthlySalary: '0',
      annualGross: '0',
      earningYear: safeYear,
      empStart: String(empStart ?? ''),
      empEnd: String(empEnd ?? ''),
      entitlementDays: String(safeEnt),
      unusedDays: '0',
      variablePay: '0',
      savedDays: '0',
      absenceDays: String(safeAbs),
      advanceDebt: '0',
      advanceExempt: false
    }, { evaluationDate: evalDateForYear(safeYear) });

    if (!probe.actionsAllowed) {
      return {
        yearTotalDays: 365,
        rawEmployedDays: 0,
        qualifyingDays: 0,
        paidDays: 0,
        unpaidDays: safeEnt,
        entitlementDays: safeEnt,
        invalidRange: true
      };
    }
    const out = probe.snapshot.outputs;
    return {
      yearTotalDays: num(out.yearTotalDays),
      rawEmployedDays: num(out.rawEmployedDays),
      qualifyingDays: num(out.qualifyingDays),
      paidDays: num(out.paidDays),
      unpaidDays: num(out.unpaidDays),
      entitlementDays: safeEnt,
      invalidRange: false
    };
  }

  function calculateSemesterPay(inputState) {
    const state = normalizeState(inputState);
    const days = calcEarningDays(state);
    const evalDate = evalDateForYear(state.earningYear);
    const effectiveUnusedInput = Math.min(state.unusedDays, days.paidDays);
    const res = engine.evaluate(
      toEngineInput(state, { unusedDays: String(effectiveUnusedInput) }),
      { evaluationDate: evalDate }
    );

    if (!res.actionsAllowed) {
      return {
        ok: false,
        errorField: res.errorField,
        reason: res.reason,
        state,
        days,
        effectiveUnusedCurrent: 0,
        totalUnusedDays: state.savedDays,
        procentRatePct: (state.entitlementDays * PROCENT_PER_DAY_BPS) / 100,
        samma: {
          supplementPerDayOre: 0,
          dailySalaryOre: 0,
          variablePerDayOre: 0,
          dailyTotalOre: 0,
          supplementTotalOre: 0,
          fullVacationPayOre: 0,
          unpaidDeductionPerDayOre: 0,
          unpaidTotalDeductionOre: 0,
          grossPayoutOre: 0
        },
        procent: {
          rateBps: state.entitlementDays * PROCENT_PER_DAY_BPS,
          basisOre: 0,
          totalPayOre: 0,
          perDayOre: 0,
          grossPayoutOre: 0
        },
        activePrimaryOre: 0,
        activeDailyOre: 0,
        activeTotalValueOre: 0,
        grossPayoutOre: 0,
        advanceDeductedOre: 0,
        netPayoutOre: 0,
        ruleDeltaOre: 0
      };
    }

    const out = res.snapshot.outputs;
    const sammaDailySalaryOre = num(out.sammaDailySalaryOre);
    const procentRateBps = num(out.procentRateBps);

    return {
      ok: true,
      state,
      days,
      effectiveUnusedCurrent: num(out.effectiveUnusedCurrent),
      totalUnusedDays: num(out.totalUnusedDays),
      procentRatePct: procentRateBps / 100,
      samma: {
        supplementPerDayOre: num(out.sammaSupplementPerDayOre),
        dailySalaryOre: sammaDailySalaryOre,
        variablePerDayOre: num(out.sammaVariablePerDayOre),
        dailyTotalOre: num(out.sammaDailyTotalOre),
        supplementTotalOre: num(out.sammaSupplementTotalOre),
        fullVacationPayOre: num(out.sammaFullVacationPayOre),
        unpaidDeductionPerDayOre: sammaDailySalaryOre,
        unpaidTotalDeductionOre: num(out.sammaUnpaidTotalDeductionOre),
        grossPayoutOre: num(out.sammaGrossPayoutOre)
      },
      procent: {
        rateBps: procentRateBps,
        basisOre: num(out.procentBasisOre),
        totalPayOre: num(out.procentTotalPayOre),
        perDayOre: num(out.procentPerDayOre),
        grossPayoutOre: num(out.procentGrossPayoutOre)
      },
      activePrimaryOre: num(out.activePrimaryOre),
      activeDailyOre: num(out.activeDailyOre),
      activeTotalValueOre: num(out.activeTotalValueOre),
      grossPayoutOre: num(out.grossPayoutOre),
      advanceDeductedOre: num(out.advanceDeductedOre),
      netPayoutOre: num(out.netPayoutOre),
      ruleDeltaOre: num(out.ruleDeltaOre),
      bestRuleIsSamma: Boolean(out.bestRuleIsSamma),
      unusedExceededPaid: state.unusedDays > days.paidDays
    };
  }

  function evaluateStrictDraft(rawDraft) {
    const evalDate = evalDateForYear(rawDraft.earningYear);
    return engine.evaluate(rawDraft, { evaluationDate: evalDate });
  }

  function isValidStateV2(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    if (raw.schemaVersion !== 2) return false;
    if (!raw.data || typeof raw.data !== 'object' || Array.isArray(raw.data)) return false;
    const d = raw.data;
    if (d.rule !== 'samma' && d.rule !== 'procent') return false;
    if (!Object.hasOwn(EARNING_YEARS, d.earningYear)) return false;
    if (parseIsoDateUtc(d.empStart) === null || parseIsoDateUtc(d.empEnd) === null) return false;
    const intChecks = [
      ['monthlySalaryOre', 0, MAX_SEK_ORE],
      ['annualGrossOre', 0, MAX_SEK_ORE],
      ['entitlementDays', 25, 35],
      ['unusedDays', 0, 35],
      ['variablePayOre', 0, MAX_SEK_ORE],
      ['savedDays', 0, 50],
      ['absenceDays', 0, 366],
      ['advanceDebtOre', 0, MAX_SEK_ORE]
    ];
    for (const [k, min, max] of intChecks) {
      if (!Number.isSafeInteger(d[k]) || d[k] < min || d[k] > max) return false;
    }
    if (typeof d.advanceExempt !== 'boolean') return false;
    if (typeof d.sheetLabel !== 'string' || d.sheetLabel.length > 80) return false;
    return true;
  }

  function migrateV1ToV2(v1Raw) {
    const normalized = normalizeState(v1Raw);
    return {
      schemaVersion: 2,
      engineVersion: CK.ENGINE_VERSION,
      ruleSetId: DESC.ruleSets[0].id,
      data: {
        rule: normalized.rule,
        monthlySalaryOre: normalized.monthlySalaryOre,
        annualGrossOre: normalized.annualGrossOre,
        earningYear: normalized.earningYear,
        empStart: normalized.empStart,
        empEnd: normalized.empEnd,
        entitlementDays: normalized.entitlementDays,
        unusedDays: normalized.unusedDays,
        variablePayOre: normalized.variablePayOre,
        savedDays: normalized.savedDays,
        absenceDays: normalized.absenceDays,
        advanceDebtOre: normalized.advanceDebtOre,
        advanceExempt: normalized.advanceExempt,
        sheetLabel: normalized.sheetLabel
      }
    };
  }

  function projectV2ToV1(v2Raw) {
    if (!isValidStateV2(v2Raw)) return { lossless: false, v1State: null };
    return {
      lossless: true,
      v1State: {
        schemaVersion: 1,
        ...v2Raw.data
      }
    };
  }

  return Object.freeze({
    LAW_META,
    STORAGE_KEYS,
    STATUTORY_DAYS,
    SAMMA_SUPPLEMENT_BPS,
    SAMMA_DAILY_SALARY_BPS,
    SAMMA_VARIABLE_BPS,
    PROCENT_PER_DAY_BPS,
    MAX_SEK_ORE,
    EARNING_YEARS,
    engine,
    parseIsoDateUtc,
    isLawReviewDue,
    parseSekInputStrict,
    parseSekOre,
    parseStrictInt,
    formatSek,
    formatInputSek,
    defaultState,
    sampleState,
    normalizeState,
    calcEarningDays,
    calculateSemesterPay,
    evaluateStrictDraft,
    isValidStateV2,
    migrateV1ToV2,
    projectV2ToV1
  });
});
