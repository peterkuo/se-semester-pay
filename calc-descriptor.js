'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "se-semester-pay",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "SE",
    "jurisdiction": "SE",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-04-01",
    "effectiveTo": "2027-03-31",
    "reviewDue": "2027-01-15",
    "authority": "Riksdagen / Arbetsmiljöverket (Semesterlagen 1977:480)",
    "officialUrl": "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/semesterlag-1977480_sfs-1977-480/",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Stockholm",
    "sources": [
      "Semesterlagen (1977:480) §§ 4, 16a, 16b, 28, 29a, 30",
      "Arbetsmiljöverket / Verksamt.se — Semester och semesterlön"
    ],
    "exclusions": [
      "Preliminary tax withholding and collective-agreement uplifts (such as 0.8% supplement) are excluded"
    ],
    "assumptions": [
      "Exact integer öre (1 SEK = 100 öre) with HALF_UP rounding; pure UTC calendar day counts; 4.60% standard daily salary value under Sammaregeln"
    ]
  },
  "ruleSets": [
    {
      "id": "se-semesterlagen-2025-2027",
      "from": "2025-04-01",
      "toExclusive": "2027-04-01",
      "paramsRef": "se2026"
    }
  ],
  "format": {
    "currency": "SEK",
    "moneyDigits": 2,
    "decimal": ",",
    "group": ".",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "rule",
      "type": "enum",
      "options": [
        "samma",
        "procent"
      ],
      "default": "samma",
      "privacy": "public",
      "required": true
    },
    {
      "id": "monthlySalary",
      "type": "money",
      "min": "0",
      "max": "99999999900",
      "default": "38000",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualGross",
      "type": "money",
      "min": "0",
      "max": "99999999900",
      "default": "456000",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "earningYear",
      "type": "enum",
      "options": [
        "2025-2026",
        "2026-2027"
      ],
      "default": "2025-2026",
      "privacy": "public",
      "required": true
    },
    {
      "id": "empStart",
      "type": "date",
      "default": "2025-04-01",
      "privacy": "private",
      "required": true
    },
    {
      "id": "empEnd",
      "type": "date",
      "default": "2026-03-31",
      "privacy": "private",
      "required": true
    },
    {
      "id": "entitlementDays",
      "type": "integer",
      "min": "25",
      "max": "35",
      "default": "25",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "unusedDays",
      "type": "integer",
      "min": "0",
      "max": "35",
      "default": "10",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "variablePay",
      "type": "money",
      "min": "0",
      "max": "99999999900",
      "default": "0",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "savedDays",
      "type": "integer",
      "min": "0",
      "max": "50",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "absenceDays",
      "type": "integer",
      "min": "0",
      "max": "366",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "advanceDebt",
      "type": "money",
      "min": "0",
      "max": "99999999900",
      "default": "0",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "advanceExempt",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "se2026": {
      "statutoryDays": "25",
      "sammaSupplementBps": "43",
      "sammaDailySalaryBps": "460",
      "sammaVariableBps": "50",
      "procentPerDayBps": "48",
      "bpsDenom": "10000",
      "monthsPerYear": "12",
      "anchorDate": "1900-01-01",
      "yr2025Start": "2025-04-01",
      "yr2025End": "2026-03-31",
      "yr2026Start": "2026-04-01",
      "yr2026End": "2027-03-31"
    }
  },
  "nodes": [
    {
      "id": "isSamma",
      "op": "logic.eq",
      "args": [
        "$in.rule",
        {
          "literal": "samma"
        }
      ]
    },
    {
      "id": "isYr2026",
      "op": "logic.eq",
      "args": [
        "$in.earningYear",
        {
          "literal": "2026-2027"
        }
      ]
    },
    {
      "id": "yrStart",
      "op": "logic.if",
      "args": [
        "$n.isYr2026",
        "$p.yr2026Start",
        "$p.yr2025Start"
      ]
    },
    {
      "id": "yrEnd",
      "op": "logic.if",
      "args": [
        "$n.isYr2026",
        "$p.yr2026End",
        "$p.yr2025End"
      ]
    },
    {
      "id": "yrSpan",
      "op": "date.days",
      "args": [
        "$n.yrStart",
        "$n.yrEnd"
      ],
      "includeStart": true,
      "includeEnd": true
    },
    {
      "id": "empSpanCheck",
      "op": "date.days",
      "args": [
        "$in.empStart",
        "$in.empEnd"
      ],
      "includeStart": true,
      "includeEnd": true,
      "errorField": "empEnd"
    },
    {
      "id": "yrStartOff",
      "op": "date.days",
      "args": [
        "$p.anchorDate",
        "$n.yrStart"
      ],
      "includeStart": true,
      "includeEnd": true
    },
    {
      "id": "yrEndOff",
      "op": "date.days",
      "args": [
        "$p.anchorDate",
        "$n.yrEnd"
      ],
      "includeStart": true,
      "includeEnd": true
    },
    {
      "id": "empStartOff",
      "op": "date.days",
      "args": [
        "$p.anchorDate",
        "$in.empStart"
      ],
      "includeStart": true,
      "includeEnd": true
    },
    {
      "id": "empEndOff",
      "op": "date.days",
      "args": [
        "$p.anchorDate",
        "$in.empEnd"
      ],
      "includeStart": true,
      "includeEnd": true
    },
    {
      "id": "overlapStartOff",
      "op": "math.max",
      "args": [
        "$n.yrStartOff.calendarDays",
        "$n.empStartOff.calendarDays"
      ]
    },
    {
      "id": "overlapEndOff",
      "op": "math.min",
      "args": [
        "$n.yrEndOff.calendarDays",
        "$n.empEndOff.calendarDays"
      ]
    },
    {
      "id": "overlapDiff",
      "op": "math.sub",
      "args": [
        "$n.overlapEndOff",
        "$n.overlapStartOff"
      ]
    },
    {
      "id": "overlapInclusive",
      "op": "math.add",
      "args": [
        "$n.overlapDiff",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "rawEmployedDays",
      "op": "math.max",
      "args": [
        "$n.overlapInclusive",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rawQualifyingDays",
      "op": "math.sub",
      "args": [
        "$n.rawEmployedDays",
        "$in.absenceDays"
      ]
    },
    {
      "id": "qualifyingDays",
      "op": "math.max",
      "args": [
        "$n.rawQualifyingDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hasQualifying",
      "op": "logic.gt",
      "args": [
        "$n.qualifyingDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "accrualNum",
      "op": "math.mul",
      "args": [
        "$n.qualifyingDays",
        "$in.entitlementDays"
      ]
    },
    {
      "id": "accruedCeil",
      "op": "math.divRound",
      "args": [
        "$n.accrualNum",
        "$n.yrSpan.calendarDays"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "paidDaysRaw",
      "op": "logic.if",
      "args": [
        "$n.hasQualifying",
        "$n.accruedCeil",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "paidDays",
      "op": "math.min",
      "args": [
        "$in.entitlementDays",
        "$n.paidDaysRaw"
      ]
    },
    {
      "id": "unpaidDays",
      "op": "math.sub",
      "args": [
        "$in.entitlementDays",
        "$n.paidDays"
      ]
    },
    {
      "id": "checkedUnusedDays",
      "op": "round.clamp",
      "args": [
        "$in.unusedDays"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$n.paidDays",
      "errorField": "unusedDays"
    },
    {
      "id": "totalUnusedDays",
      "op": "math.add",
      "args": [
        "$n.checkedUnusedDays",
        "$in.savedDays"
      ]
    },
    {
      "id": "safeQualDays",
      "op": "logic.if",
      "args": [
        "$n.hasQualifying",
        "$n.qualifyingDays",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "eqMonthNum",
      "op": "math.mul",
      "args": [
        "$in.annualGross",
        "$n.yrSpan.calendarDays"
      ]
    },
    {
      "id": "eqMonthDen",
      "op": "math.mul",
      "args": [
        "$p.monthsPerYear",
        "$n.safeQualDays"
      ]
    },
    {
      "id": "procentEqMonthlyRaw",
      "op": "math.divRound",
      "args": [
        "$n.eqMonthNum",
        "$n.eqMonthDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "procentEqMonthly",
      "op": "logic.if",
      "args": [
        "$n.hasQualifying",
        "$n.procentEqMonthlyRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "effectiveMonthlyOre",
      "op": "logic.if",
      "args": [
        "$n.isSamma",
        "$in.monthlySalary",
        "$n.procentEqMonthly"
      ]
    },
    {
      "id": "sammaSupplementPerDayOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveMonthlyOre",
        "$p.sammaSupplementBps",
        "$p.bpsDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sammaDailySalaryOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveMonthlyOre",
        "$p.sammaDailySalaryBps",
        "$p.bpsDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sammaVariablePerDayOre",
      "op": "math.mulDivRound",
      "args": [
        "$in.variablePay",
        "$p.sammaVariableBps",
        "$p.bpsDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sammaSuppPlusVar",
      "op": "math.add",
      "args": [
        "$n.sammaSupplementPerDayOre",
        "$n.sammaVariablePerDayOre"
      ]
    },
    {
      "id": "sammaDailyTotalOre",
      "op": "math.add",
      "args": [
        "$n.sammaDailySalaryOre",
        "$n.sammaSuppPlusVar"
      ]
    },
    {
      "id": "sammaSupplementTotalOre",
      "op": "math.mul",
      "args": [
        "$n.sammaSuppPlusVar",
        "$n.paidDays"
      ]
    },
    {
      "id": "sammaFullVacationPayOre",
      "op": "math.mul",
      "args": [
        "$n.sammaDailyTotalOre",
        "$n.paidDays"
      ]
    },
    {
      "id": "sammaUnpaidTotalDeductionOre",
      "op": "math.mul",
      "args": [
        "$n.sammaDailySalaryOre",
        "$n.unpaidDays"
      ]
    },
    {
      "id": "sammaGrossPayoutOre",
      "op": "math.mul",
      "args": [
        "$n.sammaDailyTotalOre",
        "$n.totalUnusedDays"
      ]
    },
    {
      "id": "procentRateBps",
      "op": "math.mul",
      "args": [
        "$in.entitlementDays",
        "$p.procentPerDayBps"
      ]
    },
    {
      "id": "sammaAnnualBaseNum",
      "op": "math.mul",
      "args": [
        "$in.monthlySalary",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "sammaAnnualBaseScaled",
      "op": "math.mul",
      "args": [
        "$n.sammaAnnualBaseNum",
        "$n.qualifyingDays"
      ]
    },
    {
      "id": "sammaAnnualBaseOre",
      "op": "math.divRound",
      "args": [
        "$n.sammaAnnualBaseScaled",
        "$n.yrSpan.calendarDays"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sammaProcentBasisOre",
      "op": "math.add",
      "args": [
        "$n.sammaAnnualBaseOre",
        "$in.variablePay"
      ]
    },
    {
      "id": "directProcentBasisOre",
      "op": "math.add",
      "args": [
        "$in.annualGross",
        "$in.variablePay"
      ]
    },
    {
      "id": "procentBasisOre",
      "op": "logic.if",
      "args": [
        "$n.isSamma",
        "$n.sammaProcentBasisOre",
        "$n.directProcentBasisOre"
      ]
    },
    {
      "id": "procentTotalPayOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.procentBasisOre",
        "$n.procentRateBps",
        "$p.bpsDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hasPaidDays",
      "op": "logic.gt",
      "args": [
        "$n.paidDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "safePaidDays",
      "op": "logic.if",
      "args": [
        "$n.hasPaidDays",
        "$n.paidDays",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "procentPerDayRaw",
      "op": "math.divRound",
      "args": [
        "$n.procentTotalPayOre",
        "$n.safePaidDays"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "procentPerDayOre",
      "op": "logic.if",
      "args": [
        "$n.hasPaidDays",
        "$n.procentPerDayRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isFullUnused",
      "op": "logic.eq",
      "args": [
        "$n.checkedUnusedDays",
        "$n.paidDays"
      ]
    },
    {
      "id": "procentPartialUnusedRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.procentTotalPayOre",
        "$n.checkedUnusedDays",
        "$n.safePaidDays"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "procentUnusedIfPartial",
      "op": "logic.if",
      "args": [
        "$n.isFullUnused",
        "$n.procentTotalPayOre",
        "$n.procentPartialUnusedRaw"
      ]
    },
    {
      "id": "procentCurrentUnusedOre",
      "op": "logic.if",
      "args": [
        "$n.hasPaidDays",
        "$n.procentUnusedIfPartial",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "procentSavedOre",
      "op": "math.mul",
      "args": [
        "$in.savedDays",
        "$n.procentPerDayOre"
      ]
    },
    {
      "id": "procentGrossPayoutOre",
      "op": "math.add",
      "args": [
        "$n.procentCurrentUnusedOre",
        "$n.procentSavedOre"
      ]
    },
    {
      "id": "grossPayoutOre",
      "op": "logic.if",
      "args": [
        "$n.isSamma",
        "$n.sammaGrossPayoutOre",
        "$n.procentGrossPayoutOre"
      ]
    },
    {
      "id": "advanceCapOre",
      "op": "math.min",
      "args": [
        "$n.grossPayoutOre",
        "$in.advanceDebt"
      ]
    },
    {
      "id": "advanceDeductedOre",
      "op": "logic.if",
      "args": [
        "$in.advanceExempt",
        {
          "int": "0"
        },
        "$n.advanceCapOre"
      ]
    },
    {
      "id": "netPayoutOre",
      "op": "math.sub",
      "args": [
        "$n.grossPayoutOre",
        "$n.advanceDeductedOre"
      ]
    },
    {
      "id": "activePrimaryOre",
      "op": "logic.if",
      "args": [
        "$n.isSamma",
        "$n.sammaSupplementTotalOre",
        "$n.procentTotalPayOre"
      ]
    },
    {
      "id": "activeDailyOre",
      "op": "logic.if",
      "args": [
        "$n.isSamma",
        "$n.sammaDailyTotalOre",
        "$n.procentPerDayOre"
      ]
    },
    {
      "id": "activeTotalValueOre",
      "op": "logic.if",
      "args": [
        "$n.isSamma",
        "$n.sammaFullVacationPayOre",
        "$n.procentTotalPayOre"
      ]
    },
    {
      "id": "sammaMinusProcent",
      "op": "math.sub",
      "args": [
        "$n.sammaFullVacationPayOre",
        "$n.procentTotalPayOre"
      ]
    },
    {
      "id": "procentMinusSamma",
      "op": "math.sub",
      "args": [
        "$n.procentTotalPayOre",
        "$n.sammaFullVacationPayOre"
      ]
    },
    {
      "id": "ruleDeltaOre",
      "op": "logic.if",
      "args": [
        "$n.isSamma",
        "$n.sammaMinusProcent",
        "$n.procentMinusSamma"
      ]
    },
    {
      "id": "bestRuleIsSamma",
      "op": "logic.gte",
      "args": [
        "$n.sammaFullVacationPayOre",
        "$n.procentTotalPayOre"
      ]
    }
  ],
  "outputs": [
    {
      "id": "yearTotalDays",
      "ref": "$n.yrSpan.calendarDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "empSpanDays",
      "ref": "$n.empSpanCheck.calendarDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "rawEmployedDays",
      "ref": "$n.rawEmployedDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "qualifyingDays",
      "ref": "$n.qualifyingDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "paidDays",
      "ref": "$n.paidDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "unpaidDays",
      "ref": "$n.unpaidDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "effectiveUnusedCurrent",
      "ref": "$n.checkedUnusedDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "totalUnusedDays",
      "ref": "$n.totalUnusedDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "effectiveMonthlyOre",
      "ref": "$n.effectiveMonthlyOre",
      "type": "money"
    },
    {
      "id": "sammaSupplementPerDayOre",
      "ref": "$n.sammaSupplementPerDayOre",
      "type": "money"
    },
    {
      "id": "sammaDailySalaryOre",
      "ref": "$n.sammaDailySalaryOre",
      "type": "money"
    },
    {
      "id": "sammaVariablePerDayOre",
      "ref": "$n.sammaVariablePerDayOre",
      "type": "money"
    },
    {
      "id": "sammaDailyTotalOre",
      "ref": "$n.sammaDailyTotalOre",
      "type": "money"
    },
    {
      "id": "sammaSupplementTotalOre",
      "ref": "$n.sammaSupplementTotalOre",
      "type": "money"
    },
    {
      "id": "sammaFullVacationPayOre",
      "ref": "$n.sammaFullVacationPayOre",
      "type": "money"
    },
    {
      "id": "sammaUnpaidTotalDeductionOre",
      "ref": "$n.sammaUnpaidTotalDeductionOre",
      "type": "money"
    },
    {
      "id": "sammaGrossPayoutOre",
      "ref": "$n.sammaGrossPayoutOre",
      "type": "money"
    },
    {
      "id": "procentRateBps",
      "ref": "$n.procentRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "procentBasisOre",
      "ref": "$n.procentBasisOre",
      "type": "money"
    },
    {
      "id": "procentTotalPayOre",
      "ref": "$n.procentTotalPayOre",
      "type": "money"
    },
    {
      "id": "procentPerDayOre",
      "ref": "$n.procentPerDayOre",
      "type": "money"
    },
    {
      "id": "procentGrossPayoutOre",
      "ref": "$n.procentGrossPayoutOre",
      "type": "money"
    },
    {
      "id": "activePrimaryOre",
      "ref": "$n.activePrimaryOre",
      "type": "money"
    },
    {
      "id": "activeDailyOre",
      "ref": "$n.activeDailyOre",
      "type": "money"
    },
    {
      "id": "activeTotalValueOre",
      "ref": "$n.activeTotalValueOre",
      "type": "money"
    },
    {
      "id": "grossPayoutOre",
      "ref": "$n.grossPayoutOre",
      "type": "money"
    },
    {
      "id": "advanceDeductedOre",
      "ref": "$n.advanceDeductedOre",
      "type": "money"
    },
    {
      "id": "netPayoutOre",
      "ref": "$n.netPayoutOre",
      "type": "money"
    },
    {
      "id": "ruleDeltaOre",
      "ref": "$n.ruleDeltaOre",
      "type": "money"
    },
    {
      "id": "bestRuleIsSamma",
      "ref": "$n.bestRuleIsSamma",
      "type": "boolean"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "activePrimaryOre",
          "netPayoutOre"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "calc",
      "result"
    ]
  },
  "privacy": {
    "storage": "local",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "SE-PROCENT-400K-25D",
      "SE-PROCENT-HOURLY-250K",
      "SE-SAMMA-40K-25D",
      "SE-SAMMA-50K-20D",
      "SE-ACCRUAL-180D-CEIL-13D",
      "SE-ADVANCE-OFFSET-EXEMPT"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
