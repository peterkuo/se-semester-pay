'use strict';

(() => {
  const el = id => document.getElementById(id);
  const LEGACY_STORAGE_KEY = STORAGE_KEYS.legacyV1;
  const V2_STORAGE_KEY = STORAGE_KEYS.stateV2;
  const LANG_KEY = STORAGE_KEYS.lang;

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  let toastTimer = 0;
  let dirty = false;
  let undoSnapshot = null;

  // Draft validation state (supersedes legacy patch; covers every numeric/date input + unusedDays <= paidDays).
  const fieldErrors = new Map();
  let hasInvalidDraft = false;

  const MONEY_FIELDS = [
    ['monthlySalary', 'monthlySalaryOre'],
    ['annualGross', 'annualGrossOre'],
    ['variablePay', 'variablePayOre'],
    ['advanceDebt', 'advanceDebtOre']
  ];
  const INT_FIELDS = [
    ['entitlementDays', 'entitlementDays', 25, 35],
    ['unusedDays', 'unusedDays', 0, 35],
    ['savedDays', 'savedDays', 0, 50],
    ['absenceDays', 'absenceDays', 0, 366]
  ];

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function showToast(message, { undoLabel, onUndo, durationMs = 2200 } = {}) {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.replaceChildren();
    const span = document.createElement('span');
    span.textContent = String(message ?? '');
    toast.append(span);
    if (undoLabel && typeof onUndo === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-undo';
      btn.textContent = undoLabel;
      btn.onclick = () => {
        clearTimeout(toastTimer);
        hideToast();
        onUndo();
      };
      toast.append(btn);
      durationMs = 4500;
    }
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  function hideToast() {
    if (!toast) return;
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  // Non-destructive v1 -> v2 load & migration (keeps legacy v1 key read-only on migration and preserves corrupt v2).
  function loadState() {
    try {
      const rawV2 = localStorage.getItem(V2_STORAGE_KEY);
      if (rawV2 !== null) {
        try {
          const parsedV2 = JSON.parse(rawV2);
          if (isValidStateV2(parsedV2)) {
            return normalizeState(parsedV2.data);
          }
        } catch {}
        return defaultState();
      }
      const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!rawV1) return defaultState();
      const parsedV1 = JSON.parse(rawV1);
      const migrated = migrateV1ToV2(parsedV1);
      if (isValidStateV2(migrated)) {
        const serialized = JSON.stringify(migrated);
        try {
          localStorage.setItem(V2_STORAGE_KEY, serialized);
          const verifyBack = localStorage.getItem(V2_STORAGE_KEY);
          if (verifyBack === serialized) {
            return normalizeState(migrated.data);
          }
        } catch {}
        return normalizeState(migrated.data);
      }
      return normalizeState(parsedV1);
    } catch {
      return defaultState();
    }
  }

  // Persist both v2 and lossless v1 mirror so rollback to v001 loses zero edits.
  function saveState(st) {
    try {
      const v2 = migrateV1ToV2(st);
      if (isValidStateV2(v2)) {
        localStorage.setItem(V2_STORAGE_KEY, JSON.stringify(v2));
        const proj = projectV2ToV1(v2);
        if (proj.lossless && proj.v1State) {
          localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(proj.v1State));
        }
      }
    } catch {}
  }

  let state = loadState();
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    language.add(new Option(text.name, code));
  }

  function syncInputsFromState() {
    el('monthlySalary').value = formatInputSek(state.monthlySalaryOre) || '0';
    el('annualGross').value = formatInputSek(state.annualGrossOre) || '0';
    el('earningYear').value = state.earningYear;
    el('empStart').value = state.empStart;
    el('empEnd').value = state.empEnd;
    el('unusedDays').value = String(state.unusedDays);
    el('entitlementDays').value = String(state.entitlementDays);
    el('savedDays').value = String(state.savedDays);
    el('variablePay').value = formatInputSek(state.variablePayOre) || '0';
    el('absenceDays').value = String(state.absenceDays);
    el('advanceDebt').value = formatInputSek(state.advanceDebtOre) || '0';
    el('advanceExempt').checked = Boolean(state.advanceExempt);
    el('sheetLabel').value = state.sheetLabel || '';
  }

  function errorAnchor(input) {
    const wrap = input.closest('.input-wrap, .stepper');
    return wrap || input;
  }

  function renderFieldErrors() {
    const invalid = fieldErrors.size > 0;
    hasInvalidDraft = invalid;
    el('mobileLiveBar').classList.toggle('pending-input', invalid);
    el('panelResult').classList.toggle('pending-input', invalid);
    el('printSheet').classList.toggle('pending-input', invalid);
    el('pendingNotice').hidden = !invalid;
    el('printBtn').disabled = invalid;
    el('copyBtn').disabled = invalid;

    const allIds = [
      ...MONEY_FIELDS.map(([id]) => id),
      ...INT_FIELDS.map(([id]) => id),
      'empStart',
      'empEnd'
    ];
    for (const id of allIds) {
      const input = el(id);
      if (!input) continue;
      const errId = id + 'DraftError';
      const msg = fieldErrors.get(id);
      if (!msg) {
        el(errId)?.remove();
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-errormessage');
        continue;
      }
      let note = el(errId);
      if (!note) {
        note = document.createElement('small');
        note.id = errId;
        note.className = 'field-error';
        note.setAttribute('role', 'alert');
        errorAnchor(input).insertAdjacentElement('afterend', note);
      }
      note.textContent = msg;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-errormessage', errId);
    }
  }

  function validateCurrentInputsAndCommit({ persist = true } = {}) {
    const t = messages[currentLang()];
    fieldErrors.clear();

    const isSamma = state.rule === 'samma';
    const nextState = { ...state };

    for (const [id, key] of MONEY_FIELDS) {
      const raw = el(id).value;
      const isOptionalActive = (id === 'monthlySalary' && !isSamma) || (id === 'annualGross' && isSamma);
      if (isOptionalActive) continue;
      const parsed = parseSekInputStrict(raw);
      if (parsed.status !== 'ok') {
        fieldErrors.set(id, t.errMoneyFormat);
      } else {
        nextState[key] = parsed.ore;
      }
    }

    for (const [id, key, min, max] of INT_FIELDS) {
      const raw = el(id).value;
      const parsed = parseStrictInt(raw, min, max);
      if (parsed.status !== 'ok') {
        if (id === 'unusedDays') {
          const previewDays = calcEarningDays({
            earningYear: el('earningYear').value,
            empStart: el('empStart').value,
            empEnd: el('empEnd').value,
            entitlementDays: nextState.entitlementDays,
            absenceDays: nextState.absenceDays
          });
          fieldErrors.set(id, t.errUnusedRange.replace('{max}', String(previewDays.paidDays)));
        } else {
          fieldErrors.set(id, t.errIntRange.replace('{min}', String(min)).replace('{max}', String(max)));
        }
      } else {
        nextState[key] = parsed.value;
      }
    }

    const startVal = el('empStart').value;
    const endVal = el('empEnd').value;
    nextState.earningYear = el('earningYear').value;
    nextState.empStart = startVal;
    nextState.empEnd = endVal;
    nextState.advanceExempt = Boolean(el('advanceExempt').checked);
    nextState.sheetLabel = el('sheetLabel').value.slice(0, 80);

    const startMs = parseIsoDateUtc(startVal);
    const endMs = parseIsoDateUtc(endVal);
    if (startMs === null) fieldErrors.set('empStart', t.errDateInvalid);
    if (endMs === null) fieldErrors.set('empEnd', t.errDateInvalid);
    if (startMs !== null && endMs !== null && endMs < startMs) {
      fieldErrors.set('empEnd', t.daysInvalid);
    }

    if (fieldErrors.size === 0) {
      const engineRes = evaluateStrictDraft({
        rule: nextState.rule,
        monthlySalary: formatInputSek(nextState.monthlySalaryOre) || '0',
        annualGross: formatInputSek(nextState.annualGrossOre) || '0',
        earningYear: nextState.earningYear,
        empStart: nextState.empStart,
        empEnd: nextState.empEnd,
        entitlementDays: String(nextState.entitlementDays),
        unusedDays: String(nextState.unusedDays),
        variablePay: formatInputSek(nextState.variablePayOre) || '0',
        savedDays: String(nextState.savedDays),
        absenceDays: String(nextState.absenceDays),
        advanceDebt: formatInputSek(nextState.advanceDebtOre) || '0',
        advanceExempt: nextState.advanceExempt
      });

      if (!engineRes.actionsAllowed) {
        const ef = engineRes.errorField || 'unusedDays';
        if (ef === 'unusedDays') {
          const daysInfo = calcEarningDays(nextState);
          fieldErrors.set('unusedDays', t.errUnusedRange.replace('{max}', String(daysInfo.paidDays)));
        } else if (ef === 'empEnd' || ef === 'empStart') {
          fieldErrors.set(ef, t.daysInvalid);
        } else {
          fieldErrors.set(ef, t.pendingNotice);
        }
      }
    }

    if (fieldErrors.size === 0) {
      state = normalizeState(nextState);
      if (persist) {
        dirty = true;
        saveState(state);
      }
    }

    render();
    renderFieldErrors();
  }

  function render() {
    const lang = currentLang();
    const t = messages[lang];
    const res = calculateSemesterPay(state);
    state = res.state;

    const isSamma = state.rule === 'samma';
    el('ruleSamma').classList.toggle('is-selected', isSamma);
    el('ruleSamma').setAttribute('aria-pressed', String(isSamma));
    el('ruleProcent').classList.toggle('is-selected', !isSamma);
    el('ruleProcent').setAttribute('aria-pressed', String(!isSamma));

    el('sammaFieldGroup').hidden = !isSamma;
    el('procentFieldGroup').hidden = isSamma;

    // Review date check (R130): show low-key yellow banner if past reviewDue, keep open.
    el('lawReviewBanner').hidden = !isLawReviewDue();

    el('rulePill').textContent = isSamma ? t.pillSamma : t.pillProcent;
    el('heroPrimaryTitle').textContent = isSamma ? t.heroTitleSamma : t.heroTitleProcent;
    el('heroPrimaryValue').textContent = formatSek(res.activePrimaryOre, lang);
    el('heroPayoutValue').textContent = formatSek(res.netPayoutOre, lang);

    el('mobPrimary').textContent = formatSek(res.activePrimaryOre, lang, 0);
    el('mobPayout').textContent = formatSek(res.netPayoutOre, lang, 0);

    el('daysBadge').textContent = t.daysBadge
      .replace('{paid}', String(res.days.paidDays))
      .replace('{unpaid}', String(res.days.unpaidDays))
      .replace('{total}', String(res.days.entitlementDays));

    const deductionStr = res.advanceDeductedOre > 0
      ? t.payoutDeduction.replace('{amount}', formatSek(res.advanceDeductedOre, lang))
      : '';
    el('payoutNote').textContent = t.payoutNote
      .replace('{days}', String(res.totalUnusedDays))
      .replace('{deduction}', deductionStr);

    el('dateWarn').hidden = !res.days.invalidRange;
    if (res.days.invalidRange) el('dateWarn').textContent = t.daysInvalid;

    el('bdSuppLabel').textContent = isSamma ? t.bdSuppLabel : t.bdDailyProcentLabel;
    el('bdSuppVal').textContent = isSamma
      ? formatSek(res.samma.supplementPerDayOre, lang)
      : formatSek(res.procent.perDayOre, lang);

    el('bdDailyLabel').textContent = isSamma ? t.bdDailyTotalLabel : t.heroTitleProcent;
    el('bdDailyVal').textContent = isSamma
      ? formatSek(res.samma.dailyTotalOre, lang)
      : formatSek(res.procent.totalPayOre, lang);

    const rateText = String(res.procentRatePct).replace('.', lang === 'sv' ? ',' : '.');
    el('bdUnpaidLabel').textContent = isSamma
      ? t.bdUnpaidLabel
      : t.bdBasisLabel.replace('{rate}', rateText);
    el('bdUnpaidVal').textContent = isSamma
      ? (res.samma.unpaidDeductionPerDayOre > 0
          ? '−' + formatSek(res.samma.unpaidDeductionPerDayOre, lang)
          : formatSek(0, lang))
      : formatSek(res.procent.basisOre, lang);

    const otherName = isSamma
      ? t.otherProcent.replace('{rate}', rateText)
      : t.otherSamma;
    el('bdCompareLabel').textContent = t.bdCompareLabel.replace('{other}', otherName);
    if (res.ruleDeltaOre > 0) {
      el('bdCompareVal').textContent = t.compareHigher
        .replace('{amount}', formatSek(res.ruleDeltaOre, lang))
        .replace('{other}', otherName);
    } else if (res.ruleDeltaOre < 0) {
      el('bdCompareVal').textContent = t.compareLower
        .replace('{amount}', formatSek(Math.abs(res.ruleDeltaOre), lang))
        .replace('{other}', otherName);
    } else {
      el('bdCompareVal').textContent = t.compareEqual.replace('{other}', otherName);
    }

    // Print A4 sheet fields
    el('printLabelLine').textContent = state.sheetLabel || '';
    el('printDateLine').textContent = new Date().toISOString().slice(0, 10);
    el('pRule').textContent = isSamma ? t.pillSamma : t.pillProcent;
    el('pPeriod').textContent = `${state.empStart} – ${state.empEnd} (${res.days.qualifyingDays}/${res.days.yearTotalDays} d)`;
    el('pWageLabel').textContent = isSamma ? t.monthlySalaryLabel : t.annualGrossLabel;
    el('pWageVal').textContent = formatSek(isSamma ? state.monthlySalaryOre : state.annualGrossOre, lang);
    el('pVarVal').textContent = formatSek(state.variablePayOre, lang);
    el('pPaidDays').textContent = String(res.days.paidDays);
    el('pUnpaidDays').textContent = String(res.days.unpaidDays);
    el('pUnusedTotal').textContent = `${res.effectiveUnusedCurrent} + ${state.savedDays} = ${res.totalUnusedDays}`;
    el('pSuppDay').textContent = formatSek(isSamma ? res.samma.supplementPerDayOre : res.procent.perDayOre, lang);
    el('pDailyVal').textContent = formatSek(res.activeDailyOre, lang);
    el('pPrimary').textContent = formatSek(res.activePrimaryOre, lang);
    el('pGrossPayout').textContent = formatSek(res.grossPayoutOre, lang);
    el('pAdvance').textContent = res.advanceDeductedOre > 0 ? '−' + formatSek(res.advanceDeductedOre, lang) : formatSek(0, lang);
    el('pNetPayout').textContent = formatSek(res.netPayoutOre, lang);
  }

  function translate() {
    const code = currentLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key]) node.textContent = t[key];
    }
    const moreApps = el('moreApps');
    if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'se-semester-pay', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    validateCurrentInputsAndCommit({ persist: false });
  }

  function setTab(which) {
    const calcActive = which === 'calc';
    el('tabCalc').setAttribute('aria-selected', String(calcActive));
    el('tabResult').setAttribute('aria-selected', String(!calcActive));
    el('panelCalc').classList.toggle('is-active', calcActive);
    el('panelResult').classList.toggle('is-active', !calcActive);
    el('mobileLiveBar').hidden = !calcActive;
  }

  function applyQuarterPreset(fraction) {
    const yr = EARNING_YEARS[state.earningYear] || EARNING_YEARS['2025-2026'];
    const endMs = parseIsoDateUtc(yr.end);
    const startMs = parseIsoDateUtc(yr.start);
    const totalMs = endMs - startMs;
    const spanMs = Math.round(totalMs * fraction);
    const newStart = new Date(endMs - spanMs);
    const iso = newStart.toISOString().slice(0, 10);
    state.empStart = fraction >= 1 ? yr.start : iso;
    state.empEnd = yr.end;
    const days = calcEarningDays(state);
    state.unusedDays = Math.min(state.unusedDays, days.paidDays);
    dirty = true;
    state = normalizeState(state);
    saveState(state);
    syncInputsFromState();
    validateCurrentInputsAndCommit({ persist: false });
  }

  // Bind controls
  el('tabCalc').onclick = () => setTab('calc');
  el('tabResult').onclick = () => setTab('result');
  el('mobJumpResult').onclick = () => setTab('result');

  el('ruleSamma').onclick = () => {
    dirty = true;
    state.rule = 'samma';
    syncInputsFromState();
    validateCurrentInputsAndCommit({ persist: true });
  };
  el('ruleProcent').onclick = () => {
    dirty = true;
    state.rule = 'procent';
    syncInputsFromState();
    validateCurrentInputsAndCommit({ persist: true });
  };

  for (const [id] of MONEY_FIELDS) {
    el(id).addEventListener('input', () => validateCurrentInputsAndCommit({ persist: true }));
  }
  for (const [id] of INT_FIELDS) {
    el(id).addEventListener('input', () => validateCurrentInputsAndCommit({ persist: true }));
  }

  el('earningYear').addEventListener('change', e => {
    const yr = EARNING_YEARS[e.target.value] || EARNING_YEARS['2025-2026'];
    state.earningYear = e.target.value;
    state.empStart = yr.start;
    state.empEnd = yr.end;
    const days = calcEarningDays(state);
    state.unusedDays = Math.min(state.unusedDays, days.paidDays);
    dirty = true;
    syncInputsFromState();
    validateCurrentInputsAndCommit({ persist: true });
  });
  el('empStart').addEventListener('change', () => validateCurrentInputsAndCommit({ persist: true }));
  el('empEnd').addEventListener('change', () => validateCurrentInputsAndCommit({ persist: true }));

  el('presetFull').onclick = () => applyQuarterPreset(1);
  el('presetHalf').onclick = () => applyQuarterPreset(0.5);
  el('presetQuarter').onclick = () => applyQuarterPreset(0.25);

  el('unusedDown').onclick = () => {
    const maxPaid = calcEarningDays(state).paidDays;
    const next = Math.max(0, Math.min(maxPaid, state.unusedDays) - 1);
    state.unusedDays = next;
    el('unusedDays').value = String(next);
    dirty = true;
    validateCurrentInputsAndCommit({ persist: true });
  };
  el('unusedUp').onclick = () => {
    const maxPaid = calcEarningDays(state).paidDays;
    const next = Math.min(maxPaid, Math.max(0, state.unusedDays) + 1);
    state.unusedDays = next;
    el('unusedDays').value = String(next);
    dirty = true;
    validateCurrentInputsAndCommit({ persist: true });
  };

  el('advanceExempt').addEventListener('change', () => validateCurrentInputsAndCommit({ persist: true }));
  el('sheetLabel').addEventListener('input', () => validateCurrentInputsAndCommit({ persist: true }));

  el('printBtn').onclick = () => {
    if (hasInvalidDraft) return;
    render();
    if (typeof window.print === 'function') window.print();
  };

  async function copyText(text, successMsg, failMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return true;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? successMsg : failMsg);
      return ok;
    } catch {
      showToast(failMsg);
      return false;
    }
  }

  el('copyBtn').onclick = () => {
    if (hasInvalidDraft) return;
    const lang = currentLang();
    const t = messages[lang];
    const res = calculateSemesterPay(state);
    const isSamma = state.rule === 'samma';
    const lines = [
      `${t.appTitle} (${LAW_META.region})`,
      `${t.printRule}: ${isSamma ? t.pillSamma : t.pillProcent}`,
      `${t.printPeriod}: ${state.empStart} – ${state.empEnd}`,
      `${t.printPaidDays}: ${res.days.paidDays} / ${res.days.entitlementDays}`,
      `${isSamma ? t.heroTitleSamma : t.heroTitleProcent}: ${formatSek(res.activePrimaryOre, lang)}`,
      `${t.heroPayoutTitle}: ${formatSek(res.netPayoutOre, lang)} (${res.totalUnusedDays} d)`,
      t.disclaimer
    ];
    copyText(lines.join('\n'), t.copiedToast, t.shareFailed);
  };

  el('sampleBtn').onclick = () => {
    const prev = { ...state };
    const prevDirty = dirty;
    const t = messages[currentLang()];
    dirty = true;
    state = sampleState();
    saveState(state);
    syncInputsFromState();
    validateCurrentInputsAndCommit({ persist: false });
    showToast(t.sampleToast, {
      undoLabel: t.undo,
      onUndo: () => {
        dirty = prevDirty;
        state = normalizeState(prev);
        saveState(state);
        syncInputsFromState();
        validateCurrentInputsAndCommit({ persist: false });
        showToast(t.restoredToast);
      }
    });
  };

  el('resetBtn').onclick = () => {
    undoSnapshot = { ...state };
    const prevDirty = dirty;
    const t = messages[currentLang()];
    dirty = false;
    state = defaultState();
    saveState(state);
    syncInputsFromState();
    validateCurrentInputsAndCommit({ persist: false });
    showToast(t.resetToast, {
      undoLabel: t.undo,
      onUndo: () => {
        if (!undoSnapshot) return;
        dirty = prevDirty;
        state = normalizeState(undoSnapshot);
        saveState(state);
        syncInputsFromState();
        validateCurrentInputsAndCommit({ persist: false });
        showToast(t.restoredToast);
      }
    });
  };

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };

  window.addEventListener('languagechange', () => { if (!choice) translate(); });
  el('help').onclick = () => dialog.showModal();

  const shareBtn = el('share');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const t = messages[currentLang()];
      const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
      const summary = url ? `${t.shareSummary}\n${url}` : t.shareSummary;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(url ? { title: t.appTitle, text: t.shareSummary, url } : { title: t.appTitle, text: t.shareSummary });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      copyText(summary, t.shareCopied, t.shareFailed);
    };
  }

  el('fatalRecoverBtn').onclick = () => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      localStorage.removeItem(V2_STORAGE_KEY);
    } catch {}
    dirty = false;
    state = defaultState();
    saveState(state);
    syncInputsFromState();
    translate();
    el('fatalBanner').hidden = true;
  };

  window.isSafeToReload = () => !dirty && !hasInvalidDraft;

  try {
    syncInputsFromState();
    translate();
  } catch {
    el('fatalBanner').hidden = false;
  }
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
