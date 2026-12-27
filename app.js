'use strict';

(() => {
  const el = id => document.getElementById(id);
  const STORAGE_KEY = 'se-semester-pay.state.v1';
  const LANG_KEY = 'se-semester-pay.language';

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  let toastTimer = 0;
  let dirty = false;
  let undoSnapshot = null;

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

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch {
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
      return defaultState();
    }
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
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
    el('monthlySalary').value = formatInputSek(state.monthlySalaryOre);
    el('annualGross').value = formatInputSek(state.annualGrossOre);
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
    render();
  }

  function setTab(which) {
    const calcActive = which === 'calc';
    el('tabCalc').setAttribute('aria-selected', String(calcActive));
    el('tabResult').setAttribute('aria-selected', String(!calcActive));
    el('panelCalc').classList.toggle('is-active', calcActive);
    el('panelResult').classList.toggle('is-active', !calcActive);
    el('mobileLiveBar').hidden = !calcActive;
  }

  function commitChange(mutator) {
    dirty = true;
    mutator();
    state = normalizeState(state);
    saveState(state);
    render();
  }

  function applyQuarterPreset(fraction) {
    const yr = EARNING_YEARS[state.earningYear] || EARNING_YEARS['2025-2026'];
    const endMs = parseIsoDateUtc(yr.end);
    const startMs = parseIsoDateUtc(yr.start);
    const totalMs = endMs - startMs;
    const spanMs = Math.round(totalMs * fraction);
    const newStart = new Date(endMs - spanMs);
    const iso = newStart.toISOString().slice(0, 10);
    commitChange(() => {
      state.empStart = fraction >= 1 ? yr.start : iso;
      state.empEnd = yr.end;
      const days = calcEarningDays(state);
      state.unusedDays = Math.min(state.unusedDays, days.paidDays);
    });
    syncInputsFromState();
  }

  // Bind controls
  el('tabCalc').onclick = () => setTab('calc');
  el('tabResult').onclick = () => setTab('result');
  el('mobJumpResult').onclick = () => setTab('result');

  el('ruleSamma').onclick = () => commitChange(() => { state.rule = 'samma'; });
  el('ruleProcent').onclick = () => commitChange(() => { state.rule = 'procent'; });

  el('monthlySalary').addEventListener('input', e => {
    commitChange(() => { state.monthlySalaryOre = parseSekOre(e.target.value); });
  });
  el('annualGross').addEventListener('input', e => {
    commitChange(() => { state.annualGrossOre = parseSekOre(e.target.value); });
  });
  el('earningYear').addEventListener('change', e => {
    const yr = EARNING_YEARS[e.target.value] || EARNING_YEARS['2025-2026'];
    commitChange(() => {
      state.earningYear = e.target.value;
      state.empStart = yr.start;
      state.empEnd = yr.end;
    });
    syncInputsFromState();
  });
  el('empStart').addEventListener('change', e => {
    commitChange(() => { state.empStart = e.target.value; });
  });
  el('empEnd').addEventListener('change', e => {
    commitChange(() => { state.empEnd = e.target.value; });
  });

  el('presetFull').onclick = () => applyQuarterPreset(1);
  el('presetHalf').onclick = () => applyQuarterPreset(0.5);
  el('presetQuarter').onclick = () => applyQuarterPreset(0.25);

  el('unusedDown').onclick = () => {
    commitChange(() => { state.unusedDays = Math.max(0, state.unusedDays - 1); });
    el('unusedDays').value = String(state.unusedDays);
  };
  el('unusedUp').onclick = () => {
    const maxPaid = calcEarningDays(state).paidDays;
    commitChange(() => { state.unusedDays = Math.min(maxPaid, state.unusedDays + 1); });
    el('unusedDays').value = String(state.unusedDays);
  };
  el('unusedDays').addEventListener('input', e => {
    const v = Number.parseInt(e.target.value, 10);
    commitChange(() => { state.unusedDays = Number.isFinite(v) ? Math.max(0, v) : 0; });
  });

  el('entitlementDays').addEventListener('input', e => {
    const v = Number.parseInt(e.target.value, 10);
    commitChange(() => { if (Number.isFinite(v)) state.entitlementDays = v; });
  });
  el('savedDays').addEventListener('input', e => {
    const v = Number.parseInt(e.target.value, 10);
    commitChange(() => { state.savedDays = Number.isFinite(v) ? Math.max(0, v) : 0; });
  });
  el('variablePay').addEventListener('input', e => {
    commitChange(() => { state.variablePayOre = parseSekOre(e.target.value); });
  });
  el('absenceDays').addEventListener('input', e => {
    const v = Number.parseInt(e.target.value, 10);
    commitChange(() => { state.absenceDays = Number.isFinite(v) ? Math.max(0, v) : 0; });
  });
  el('advanceDebt').addEventListener('input', e => {
    commitChange(() => { state.advanceDebtOre = parseSekOre(e.target.value); });
  });
  el('advanceExempt').addEventListener('change', e => {
    commitChange(() => { state.advanceExempt = Boolean(e.target.checked); });
  });
  el('sheetLabel').addEventListener('input', e => {
    commitChange(() => { state.sheetLabel = e.target.value; });
  });

  el('printBtn').onclick = () => {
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
    render();
    showToast(t.sampleToast, {
      undoLabel: t.undo,
      onUndo: () => {
        dirty = prevDirty;
        state = normalizeState(prev);
        saveState(state);
        syncInputsFromState();
        render();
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
    render();
    showToast(t.resetToast, {
      undoLabel: t.undo,
      onUndo: () => {
        if (!undoSnapshot) return;
        dirty = prevDirty;
        state = normalizeState(undoSnapshot);
        saveState(state);
        syncInputsFromState();
        render();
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
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    dirty = false;
    state = defaultState();
    saveState(state);
    syncInputsFromState();
    translate();
    el('fatalBanner').hidden = true;
  };

  window.isSafeToReload = () => !dirty;

  try {
    syncInputsFromState();
    translate();
  } catch {
    el('fatalBanner').hidden = false;
  }
})();
