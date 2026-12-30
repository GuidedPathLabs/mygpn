/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-admission.js
 * Role: Native Offline Admission Form Controller (admission.html)
 *   - Dynamic Admin-controlled config (public.admissions.config) + fallback
 *     public.fees.matrix loader
 *   - Standard (20-25 students) vs. Premium (max 12 students) batch tier
 *     selector with live feature summary & Live Monthly Fee Transparency box
 *   - Live Admin-Editable Center Office Hours (EN + HI) rendered into the
 *     bottom Office Hours card and synced on gpn:officehours / gpn:langchange
 *   - Privacy-safe family & existing ONLINE student recognition
 *     (public.admissions.checkFamily with phone + email) letting applicants
 *     flag Upgrade Existing Online Student -> BOTH vs. Sibling Admission
 *   - Locked Nursery–Class 12 dropdown, validation, submit (persisting
 *     batchTier & quotedMonthlyFee), confirmation summary & sibling loop
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS + pages/page-admission-docs.js
 * Rules: Zero injected stylesheets, zero inline styling, 4 honest button
 *        variants only, strictly < 38 KB.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  const DOCS = global.GPN_ADM_DOCS;
  if (!GPN || !GPN.ui || !DOCS) return;

  const {
    esc, isValidPhone10, cleanPhone10, classOptionsHtml,
    formatINR, todayISTStr, toast, r2Icon, sweepBrokenImages
  } = GPN.ui;

  const $ = (id) => document.getElementById(id);

  const qs = new URLSearchParams(global.location.search || '');
  const isEmbed = qs.get('embed') === '1';
  if (isEmbed) document.body.classList.add('is-embed');

  if (!isEmbed) {
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'admission' });
    GPN.initFooter('gpnFooter');
  }
  if (typeof GPN.registerSW === 'function') GPN.registerSW();

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isHi = () => Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');

  /* ==========================================================================
   * 01. DYNAMIC CONFIG, LIVE OFFICE HOURS & SESSION FEE MATRIX
   * ========================================================================== */
  let activeCfg = {
    isOpen: true,
    sessionLabel: '',
    title: 'GPN Offline Admission Form',
    subtitleEn: 'Sector 62, Noida (Nursery–Class 12) · Fill in English or हिंदी',
    subtitleHi: '',
    closedMessage: 'Online admission submissions are currently paused. Please visit our Sector 62, Noida center or enquire via WhatsApp.',
    coursesUrl: './digital/#courses',
    feesUrl: './digital/#fees',
    catalogueUrl: DOCS.DEFAULT_CATALOGUE_URL
  };

  let feeMatrixRows = [];
  let feeMatrixLoaded = false;
  let activeQuotedFee = null;

  document.addEventListener('click', (e) => {
    const link = e.target && e.target.closest ? e.target.closest('[data-gpn-preview]') : null;
    if (!link) return;
    const ch = link.getAttribute('data-gpn-preview');
    if (!ch) return;
    e.preventDefault();
    DOCS.openDigitalPreviewModal(ch, activeCfg.catalogueUrl);
  });

  const formEl = $('gpnAdmissionForm');
  const closedCard = $('admClosedCard');
  const errBox = $('admErrBox');
  const successCard = $('admSuccessCard');
  const submitBtn = $('btnAdmSubmit');
  if (!formEl) return;

  function renderOfficeHoursStrip() {
    const row = $('admHoursRow');
    if (!row) return;
    const raw = (typeof GPN.ui.getOfficeHours === 'function')
      ? GPN.ui.getOfficeHours(isHi() ? 'hi' : 'en')
      : (isHi() ? GPN.OFFICE_HOURS_HI : GPN.OFFICE_HOURS);
    const parts = (typeof GPN.ui.formatOfficeHoursParts === 'function')
      ? GPN.ui.formatOfficeHoursParts(raw)
      : String(raw || '').split(/\s*\|\s*|\r?\n/).map((x) => x.trim()).filter(Boolean);

    if (!parts.length) return;
    row.innerHTML = parts.map((p) => {
      const idx = p.indexOf(':');
      if (idx > 0) {
        return '<span class="adm-time-badge"><b>' + esc(p.slice(0, idx + 1)) + '</b> ' + esc(p.slice(idx + 1).trim()) + '</span>';
      }
      return '<span class="adm-time-badge">' + esc(p) + '</span>';
    }).join('');
  }

  function normalizeMatrixRow(r) {
    if (!r || typeof r !== 'object') return null;
    const publishedRaw = r.is_published ?? r.isPublished ?? r.published;
    if (publishedRaw === false || String(publishedRaw).toLowerCase() === 'false') return null;
    const cls = String(r.class_name || r.className || r.Class || '').trim();
    const brd = String(r.board || r.Board || '').trim();
    const tier = String(r.batch_tier || r.batchTier || r.tier || 'STANDARD').trim().toUpperCase();
    const fee = Number(r.monthly_fee ?? r.monthlyFee ?? r.fee ?? 0);
    if (!cls || !Number.isFinite(fee) || fee <= 0) return null;
    return {
      sessionLabel: String(r.session_label || r.sessionLabel || '').trim(),
      board: brd || 'ALL',
      className: cls,
      batchTier: tier === 'PREMIUM' ? 'PREMIUM' : 'STANDARD',
      monthlyFee: Math.round(fee)
    };
  }

  function setFeeMatrix(rawList) {
    const src = Array.isArray(rawList)
      ? rawList
      : (rawList && Array.isArray(rawList.rows) ? rawList.rows
        : (rawList && Array.isArray(rawList.items) ? rawList.items
          : (rawList && Array.isArray(rawList.matrix) ? rawList.matrix : [])));
    feeMatrixRows = src.map(normalizeMatrixRow).filter(Boolean);
    feeMatrixLoaded = true;
    updateFeeTransparencyBox();
  }

  function normKey(v) {
    return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function lookupMatrixFee(className, board, batchTier) {
    const cKey = normKey(className);
    const bKey = normKey(board);
    const tKey = String(batchTier || 'STANDARD').trim().toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'STANDARD';
    if (!cKey || !feeMatrixRows.length) return null;

    /* 1. Exact Class + Board + Tier match */
    let hit = feeMatrixRows.find((r) => (
      normKey(r.className) === cKey &&
      normKey(r.board) === bKey &&
      r.batchTier === tKey
    ));
    if (hit) return hit;

    /* 2. Class + ALL-boards + Tier match */
    hit = feeMatrixRows.find((r) => (
      normKey(r.className) === cKey &&
      ['all', 'any', '*'].includes(normKey(r.board)) &&
      r.batchTier === tKey
    ));
    if (hit) return hit;

    /* 3. Class + CBSE fallback for same tier when board-specific fee is not differentiated */
    hit = feeMatrixRows.find((r) => (
      normKey(r.className) === cKey &&
      normKey(r.board) === 'cbse' &&
      r.batchTier === tKey
    ));
    return hit || null;
  }

  function getCheckedVal(name) {
    const r = formEl.querySelector('input[name="' + name + '"]:checked');
    return r ? r.value : '';
  }

  function formatTierLabel(tier) {
    return String(tier || '').toUpperCase() === 'PREMIUM'
      ? 'Premium Batch (Max 12)'
      : 'Standard Batch (20–25)';
  }

  function updateTierSummary() {
    const summaryEl = $('admTierSummary');
    if (!summaryEl) return;
    const tier = String(getCheckedVal('batchTier') || 'STANDARD').toUpperCase();
    if (tier === 'PREMIUM') {
      summaryEl.innerHTML =
        '<strong>Premium Batch (Max 12 students):</strong> Smaller focused batch for closer individual attention, more regular printouts, coloured diagram prints, plus regular discounts on paid online study material.';
    } else {
      summaryEl.innerHTML =
        '<strong>Standard Batch (20&ndash;25 students):</strong> Structured classroom teaching, Monthly 5-Test cycle (4 Minor + 1 Major), regular practice worksheets &amp; parent progress tracking.';
    }
  }

  function updateFeeTransparencyBox() {
    const titleEl = $('admFeeBoxTitle');
    const subEl = $('admFeeBoxSub');
    const amtEl = $('admFeeBoxAmount');
    const noteEl = $('admFeeBoxNote');
    if (!titleEl || !subEl || !amtEl) return;

    const className = ($('admClass') && $('admClass').value.trim()) || '';
    const board = getCheckedVal('board') || 'CBSE';
    const tier = String(getCheckedVal('batchTier') || 'STANDARD').toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'STANDARD';
    const tierLbl = formatTierLabel(tier);

    updateTierSummary();

    if (!className) {
      activeQuotedFee = null;
      titleEl.textContent = 'Monthly GPN Center Fee';
      subEl.textContent = 'Select Class, Board & Batch Tier above to view the published monthly fee.';
      amtEl.textContent = '\u2014';
      if (noteEl) noteEl.textContent = 'DOJ-anchored monthly billing \u00B7 Full-cycle settlement \u00B7 Zero hidden charges.';
      return;
    }

    const match = lookupMatrixFee(className, board, tier);
    if (match && match.monthlyFee > 0) {
      activeQuotedFee = match.monthlyFee;
      titleEl.textContent = 'Published Monthly GPN Center Fee';
      subEl.textContent = className + ' \u00B7 ' + board + ' \u00B7 ' + tierLbl + (activeCfg.sessionLabel ? (' \u00B7 Session ' + activeCfg.sessionLabel) : '');
      amtEl.textContent = formatINR(match.monthlyFee) + ' / mo';
      if (noteEl) {
        noteEl.textContent = 'DOJ-anchored monthly cycle \u00B7 Full-cycle billing \u00B7 Any sibling or merit concession is applied by Admin during center verification.';
      }
      return;
    }

    activeQuotedFee = null;
    titleEl.textContent = 'Monthly GPN Center Fee';
    subEl.textContent = className + ' \u00B7 ' + board + ' \u00B7 ' + tierLbl;
    amtEl.textContent = feeMatrixLoaded ? 'Confirm at Center' : 'Loading...';
    if (noteEl) {
      noteEl.textContent = feeMatrixLoaded
        ? 'Fee schedule for this selection is confirmed at our Sector 62 center desk or via WhatsApp Catalogue.'
        : 'Fetching latest published Session Fee Matrix...';
    }
  }

  function formatTitleHtml(rawTitle, sessionLabel) {
    let base = String(rawTitle || 'GPN Offline Admission Form').trim();
    if (sessionLabel) {
      const reTrail = new RegExp('\\s*' + sessionLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i');
      if (reTrail.test(base) && base.replace(reTrail, '').trim().length >= 4) {
        base = base.replace(reTrail, '').trim();
      }
    }
    return esc(base).replace(/(\d{4})-(\d{2,4})/g, '<span class="adm-nowrap">$1&#8209;$2</span>');
  }

  function applyAdmissionConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return;
    activeCfg = Object.assign({}, activeCfg, cfg);

    if (typeof GPN.ui.setOfficeHours === 'function') {
      GPN.ui.setOfficeHours(cfg);
    }
    renderOfficeHoursStrip();

    if (cfg.feeMatrix || cfg.fee_matrix) {
      setFeeMatrix(cfg.feeMatrix || cfg.fee_matrix);
    }

    const sessClean = String(activeCfg.sessionLabel || '').trim();
    let rawTitle = String(activeCfg.title || 'GPN Offline Admission Form').trim();
    if (/^gpn admission form/i.test(rawTitle) && !/offline/i.test(rawTitle)) {
      rawTitle = rawTitle.replace(/^gpn admission form/i, 'GPN Offline Admission Form');
    }
    document.title = (sessClean && !rawTitle.includes(sessClean) ? (rawTitle + ' ' + sessClean) : rawTitle) + ' — Guided Path Noida';

    const titleEl = $('admHeroTitle');
    if (titleEl) titleEl.innerHTML = formatTitleHtml(rawTitle, sessClean);

    const sessPill = $('admSessionPill');
    if (sessPill) {
      if (sessClean) {
        sessPill.innerHTML = 'Session ' + esc(sessClean).replace(/-/g, '&#8209;');
        sessPill.classList.remove('gpn-hidden');
      } else {
        sessPill.classList.add('gpn-hidden');
      }
    }

    const subEl = $('admHeroSub');
    if (subEl) {
      const isDefaultBilingual = /^you can fill the answers/i.test(String(activeCfg.subtitleEn || ''));
      if (activeCfg.subtitleEn && !isDefaultBilingual) {
        subEl.textContent = activeCfg.subtitleEn + (activeCfg.subtitleHi ? (' · ' + activeCfg.subtitleHi) : '');
      } else {
        subEl.textContent = 'Sector 62, Noida (Nursery–Class 12) · Fill in English or हिंदी';
      }
    }

    const setHref = (id, url) => {
      const el = $(id);
      if (!el || !url) return;
      const isExternalCustom = /^https?:\/\//i.test(url) && !url.includes(global.location.host + '/digital/');
      const hm = url.match(/#([a-z0-9-]+)/i);
      const previewKey = hm ? hm[1].toLowerCase() : (id.toLowerCase().includes('course') ? 'courses' : 'fees');
      if (el.tagName === 'BUTTON') {
        if (isExternalCustom) {
          el.removeAttribute('data-gpn-preview');
          el.onclick = () => global.open(url, '_blank', 'noopener,noreferrer');
        } else {
          el.setAttribute('data-gpn-preview', previewKey);
          el.onclick = null;
        }
        return;
      }
      if (isExternalCustom) {
        el.href = url;
        el.removeAttribute('data-gpn-preview');
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
      } else {
        el.href = 'javascript:void(0)';
        el.setAttribute('data-gpn-preview', previewKey);
        el.removeAttribute('target');
      }
    };

    setHref('lnkAdmCourses', activeCfg.coursesUrl);
    setHref('lnkFootCourses', activeCfg.coursesUrl);
    setHref('lnkAdmFees', activeCfg.feesUrl);
    setHref('lnkPolicyFees', activeCfg.feesUrl);
    setHref('lnkFootFees', activeCfg.feesUrl);
    setHref('lnkAdmCatalogue', activeCfg.catalogueUrl);
    setHref('lnkClosedCat', activeCfg.catalogueUrl);
    setHref('lnkFootCat', activeCfg.catalogueUrl);

    const closedMsgEl = $('admClosedMsg');
    if (closedMsgEl && activeCfg.closedMessage) closedMsgEl.textContent = activeCfg.closedMessage;

    if (activeCfg.isOpen === false) {
      formEl.classList.add('gpn-hidden');
      if (closedCard) closedCard.classList.remove('gpn-hidden');
    } else {
      if (closedCard) closedCard.classList.add('gpn-hidden');
      if (successCard && successCard.classList.contains('gpn-hidden')) {
        formEl.classList.remove('gpn-hidden');
      }
    }

    updateFeeTransparencyBox();
  }

  async function loadAdmissionConfigAndMatrix() {
    let hasMatrix = false;
    try {
      const r = await GPN.api('public.admissions.config', {}, { silentAuthRedirect: true });
      if (r && r.ok && r.data) {
        applyAdmissionConfig(r.data);
        if (r.data.feeMatrix || r.data.fee_matrix) hasMatrix = true;
      }
    } catch (e) {}

    if (!hasMatrix) {
      try {
        const mr = await GPN.api('public.fees.matrix', { sessionLabel: activeCfg.sessionLabel || '' }, { silentAuthRedirect: true });
        if (mr && mr.ok && mr.data) {
          setFeeMatrix(mr.data.matrix || mr.data.rows || mr.data.items || mr.data);
        } else {
          feeMatrixLoaded = true;
          updateFeeTransparencyBox();
        }
      } catch (e) {
        feeMatrixLoaded = true;
        updateFeeTransparencyBox();
      }
    }
  }

  const clsSel = $('admClass');
  if (clsSel) {
    clsSel.innerHTML = classOptionsHtml('', { placeholder: '-- Select Class / क्लास चुनें --' });
    clsSel.addEventListener('change', updateFeeTransparencyBox);
  }

  formEl.querySelectorAll('input[name="board"], input[name="batchTier"]').forEach((el) => {
    el.addEventListener('change', updateFeeTransparencyBox);
  });

  renderOfficeHoursStrip();
  updateFeeTransparencyBox();
  loadAdmissionConfigAndMatrix();

  global.addEventListener('gpn:officehours', renderOfficeHoursStrip);
  global.addEventListener('gpn:langchange', renderOfficeHoursStrip);

  /* ==========================================================================
   * 02. PRIVACY-SAFE EXISTING FAMILY & ONLINE STUDENT RECOGNITION
   *     Calls public.admissions.checkFamily({ phone, email }) — zero PII leaked.
   * ========================================================================== */
  const phoneInp = $('admPhone');
  const waInp = $('admWhatsapp');
  const emailInp = $('admEmail');
  const siblingBox = $('admSiblingHint');
  const famNoticeEl = $('admFamilyNoticeText');
  const upgradeRow = $('admOnlineUpgradeRow');
  const upgradeChk = $('admIsOnlineUpgrade');
  const siblingChk = $('admIsSibling');

  let famTimer = null;
  let famSeq = 0;
  let lastCheckedSig = '';

  function resetFamilyHints() {
    lastCheckedSig = '';
    if (siblingBox) siblingBox.classList.add('gpn-hidden');
    if (upgradeRow) upgradeRow.classList.add('gpn-hidden');
    if (upgradeChk) upgradeChk.checked = false;
    if (siblingChk) siblingChk.checked = false;
  }

  function applyFamilyRecognition(existingFamily, existingOnlineStudent) {
    if (!existingFamily && !existingOnlineStudent) {
      if (siblingBox) siblingBox.classList.add('gpn-hidden');
      if (upgradeRow) upgradeRow.classList.add('gpn-hidden');
      if (upgradeChk) upgradeChk.checked = false;
      if (siblingChk) siblingChk.checked = false;
      return;
    }

    if (famNoticeEl) {
      famNoticeEl.innerHTML = existingOnlineStudent
        ? '<strong>Existing GPN Online Student / Family Account Recognized:</strong> ' +
          'This mobile or email is already linked to a Guided Path Noida Online account. Select below whether you are <strong>upgrading the existing Online student to Offline + Online (BOTH)</strong> or enrolling a <strong>sibling</strong> — your history and portal login remain intact after center verification.'
        : '<strong>Existing GPN Family Mobile Recognized:</strong> ' +
          'This mobile number is already registered with a Guided Path Noida family account. If you are enrolling a sibling, your child will be automatically grouped under your existing Parent Portal login after center verification.';
    }

    if (upgradeRow) upgradeRow.classList.toggle('gpn-hidden', !existingOnlineStudent);
    if (!existingOnlineStudent && upgradeChk) upgradeChk.checked = false;
    if (siblingBox) siblingBox.classList.remove('gpn-hidden');
  }

  async function checkExistingFamily() {
    const rawPh = phoneInp ? phoneInp.value.trim() : '';
    const rawEm = emailInp ? emailInp.value.trim().toLowerCase() : '';
    const cleanPh = isValidPhone10(rawPh) ? cleanPhone10(rawPh) : '';
    const cleanEm = EMAIL_RE.test(rawEm) ? rawEm : '';

    if (!cleanPh && !cleanEm) {
      resetFamilyHints();
      return;
    }

    const sig = cleanPh + '|' + cleanEm;
    if (sig === lastCheckedSig) return;
    lastCheckedSig = sig;
    const seq = ++famSeq;

    const payload = {};
    if (cleanPh) payload.phone = cleanPh;
    if (cleanEm) payload.email = cleanEm;

    let res = null;
    try {
      res = await GPN.api('public.admissions.checkFamily', payload, { silentAuthRedirect: true });
    } catch (e) {
      res = null;
    }
    if (seq !== famSeq) return;
    if (!res || !res.ok || !res.data) {
      lastCheckedSig = '';
      return;
    }
    const d = res.data;
    applyFamilyRecognition(
      Boolean(d.existingFamily || d.existing_family),
      Boolean(d.existingOnlineStudent || d.existing_online_student)
    );
  }

  function scheduleFamilyCheck() {
    clearTimeout(famTimer);
    famTimer = setTimeout(checkExistingFamily, 260);
  }

  if (phoneInp) {
    phoneInp.addEventListener('input', () => {
      phoneInp.value = phoneInp.value.replace(/\D/g, '').slice(0, 10);
      if (phoneInp.value.length === 10 || (emailInp && EMAIL_RE.test(emailInp.value.trim()))) {
        scheduleFamilyCheck();
      } else {
        resetFamilyHints();
      }
    });
    phoneInp.addEventListener('blur', checkExistingFamily);
  }

  if (emailInp) {
    emailInp.addEventListener('input', () => {
      const em = emailInp.value.trim();
      if (EMAIL_RE.test(em) || (phoneInp && isValidPhone10(phoneInp.value.trim()))) {
        scheduleFamilyCheck();
      } else {
        resetFamilyHints();
      }
    });
    emailInp.addEventListener('blur', checkExistingFamily);
  }

  if (waInp) {
    waInp.addEventListener('input', () => {
      waInp.value = waInp.value.replace(/\D/g, '').slice(0, 10);
    });
  }

  /* Mutually exclusive choice: Upgrade existing ONLINE student (BOTH) vs Sibling */
  if (upgradeChk) {
    upgradeChk.addEventListener('change', () => {
      if (upgradeChk.checked && siblingChk) siblingChk.checked = false;
    });
  }
  if (siblingChk) {
    siblingChk.addEventListener('change', () => {
      if (siblingChk.checked && upgradeChk) upgradeChk.checked = false;
    });
  }

  /* ==========================================================================
   * 03. FORM VALIDATION, CLEAR, SUBMIT & SIBLING LOOP
   * ========================================================================== */
  let lastSubmitted = null;

  function showErr(msg) {
    if (!errBox) return;
    errBox.className = 'gpn-mt gpn-alert gpn-alert-err';
    errBox.textContent = msg;
    errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function clearErr() {
    if (!errBox) return;
    errBox.classList.add('gpn-hidden');
    errBox.textContent = '';
  }

  const clearBtn = $('btnAdmClear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (!global.confirm('Clear all entered form fields?')) return;
      formEl.reset();
      clearErr();
      if (clsSel) clsSel.value = '';
      resetFamilyHints();
      updateFeeTransparencyBox();
    });
  }

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErr();

    const studentName = $('admStudentName').value.trim();
    const fatherName = $('admFatherName').value.trim();
    const motherName = $('admMotherName').value.trim();
    const fatherOccupation = $('admFatherOcc').value.trim();
    const gender = getCheckedVal('gender');
    const dob = $('admDob').value.trim();
    const schoolName = $('admSchool').value.trim();
    const className = $('admClass').value.trim();
    const board = getCheckedVal('board');
    const batchTier = String(getCheckedVal('batchTier') || 'STANDARD').toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'STANDARD';
    const languagePref = getCheckedVal('languagePref');
    const rawPhone = $('admPhone').value.trim();
    const rawWa = $('admWhatsapp').value.trim();
    const parentEmail = $('admEmail').value.trim().toLowerCase();
    const currentAddress = $('admAddress').value.trim();
    const queries = $('admQueries').value.trim();
    const policyAccepted = $('admPolicy').checked;
    const isOnlineUpgrade = Boolean(upgradeChk && upgradeChk.checked);
    const isSiblingClaim = Boolean(!isOnlineUpgrade && siblingChk && siblingChk.checked);
    const website = $('admWebsite').value.trim();

    if (studentName.length < 2) return showErr("Please enter the Student's full name (विद्यार्थी का नाम).");
    if (fatherName.length < 2) return showErr("Please enter Father's / Guardian's name (पिता / संरक्षक का नाम).");
    if (motherName.length < 2) return showErr("Please enter Mother's name (माता का नाम).");
    if (!gender) return showErr('Please select Sex — Boy or Girl (लिंग चुनें).');
    if (!dob) return showErr('Please select Date of Birth (जन्म तिथि चुनें).');
    if (schoolName.length < 2) return showErr("Please enter School's name (स्कूल का नाम).");
    if (!className) return showErr('Please select Class from the dropdown (कृपया क्लास चुनें).');
    if (!board) return showErr('Please select your Education Board (अपना बोर्ड चुनें).');
    if (!languagePref) return showErr('Please select Language Preference (भाषा वरीयता चुनें).');
    if (!isValidPhone10(rawPhone)) return showErr('Please enter a valid 10-digit Indian mobile number (starts with 6–9).');
    if (rawWa && !isValidPhone10(rawWa)) return showErr('Please enter a valid 10-digit WhatsApp number or leave it blank.');
    if (!parentEmail || !EMAIL_RE.test(parentEmail)) return showErr('Please enter a valid email address (ईमेल अनिवार्य है — फीस रसीद व खाता लिंकिंग हेतु).');
    if (currentAddress.length < 5) return showErr('Please enter your current residential address (वर्तमान पता).');
    if (!policyAccepted) return showErr('Please tick the confirmation checkbox before submitting.');

    const matchedFee = lookupMatrixFee(className, board, batchTier);
    const quotedMonthlyFee = (matchedFee && matchedFee.monthlyFee > 0) ? matchedFee.monthlyFee : (activeQuotedFee || 0);

    const payload = {
      studentName,
      fatherName,
      motherName,
      fatherOccupation,
      gender,
      dob,
      schoolName,
      className,
      board,
      batchTier,
      batch_tier: batchTier,
      quotedMonthlyFee,
      quoted_monthly_fee: quotedMonthlyFee,
      languagePref,
      parentPhone: cleanPhone10(rawPhone),
      parentWhatsapp: rawWa ? cleanPhone10(rawWa) : cleanPhone10(rawPhone),
      parentEmail,
      currentAddress,
      queries,
      isSiblingClaim,
      isOnlineUpgrade,
      policyAccepted: true,
      website
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting Application...';

    let res = null;
    try {
      res = await GPN.api('public.admissions.submit', payload, { silentAuthRedirect: true });
    } catch (err) {
      res = null;
    }

    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Submit Admission Form &raquo;';

    if (!res || !res.ok) {
      showErr((res && res.error) || 'Could not submit application. Please check your connection and try again.');
      return;
    }

    const rd = res.data || {};
    const finalQuotedFee = Number(rd.quotedMonthlyFee ?? rd.quoted_monthly_fee ?? quotedMonthlyFee ?? 0) || 0;
    payload.quotedMonthlyFee = finalQuotedFee;
    payload.quoted_monthly_fee = finalQuotedFee;

    lastSubmitted = {
      applicationId: rd.applicationId || 'AD0001',
      submittedAt: rd.submittedAt || todayISTStr(),
      sessionLabel: rd.sessionLabel || activeCfg.sessionLabel || '',
      duplicate: Boolean(rd.duplicate),
      message: rd.message || 'Application submitted successfully!',
      payload
    };

    const reqTypeRow = payload.isOnlineUpgrade
      ? '<tr><th>Application Type</th><td><span class="gpn-badge gpn-badge-gold">Online Upgrade &rarr; Offline + Online (BOTH)</span></td></tr>'
      : (payload.isSiblingClaim ? '<tr><th>Application Type</th><td><span class="gpn-badge gpn-badge-ok">Sibling Admission (Existing Family)</span></td></tr>' : '');

    const feeRow = finalQuotedFee > 0
      ? '<tr><th>Monthly GPN Center Fee</th><td><strong>' + esc(formatINR(finalQuotedFee)) + ' / month</strong> (' + esc(formatTierLabel(batchTier)) + ')</td></tr>'
      : '<tr><th>Batch Tier</th><td><strong>' + esc(formatTierLabel(batchTier)) + '</strong> (Fee confirmed at center)</td></tr>';

    formEl.classList.add('gpn-hidden');
    if (successCard) {
      successCard.classList.remove('gpn-hidden');
      successCard.innerHTML =
        '<div class="gpn-ta-center">' +
          '<div class="adm-done-icon">&#10003;</div>' +
          '<h2 class="adm-title gpn-mt-sm">' + (lastSubmitted.duplicate ? 'Application Already Received' : 'Admission Application Submitted!') + '</h2>' +
          '<div class="adm-done-id">' + esc(lastSubmitted.applicationId) + '</div>' +
          '<p class="gpn-muted adm-done-msg">' +
            esc(lastSubmitted.message) + '<br>' +
            'कृपया अपना Application ID सुरक्षित रखें। हमारे सेक्टर 62, नोएडा केंद्र से शीघ्र ही संपर्क किया जाएगा।' +
          '</p>' +
        '</div>' +

        '<table class="adm-summary-tbl"><tbody>' +
          '<tr><th>Application ID</th><td><strong>' + esc(lastSubmitted.applicationId) + '</strong>' + (lastSubmitted.sessionLabel ? (' (<span class="adm-nowrap">' + esc(lastSubmitted.sessionLabel).replace(/-/g, '&#8209;') + '</span>)') : '') + '</td></tr>' +
          '<tr><th>Student Name</th><td><strong>' + esc(payload.studentName) + '</strong> (' + esc(payload.gender) + ' · DOB: ' + esc(DOCS.formatIsoToIstDisplay(payload.dob)) + ')</td></tr>' +
          '<tr><th>Class &amp; Board</th><td>' + esc(payload.className) + ' • ' + esc(payload.board) + ' • ' + esc(payload.languagePref) + '</td></tr>' +
          feeRow +
          '<tr><th>School</th><td>' + esc(payload.schoolName) + '</td></tr>' +
          '<tr><th>Father / Mother</th><td>' + esc(payload.fatherName) + ' / ' + esc(payload.motherName) + '</td></tr>' +
          '<tr><th>Mobile / Email</th><td>' + esc(payload.parentPhone) + ' · ' + esc(payload.parentEmail) + '</td></tr>' +
          reqTypeRow +
          '<tr><th>Submitted On (IST)</th><td>' + esc(lastSubmitted.submittedAt) + '</td></tr>' +
        '</tbody></table>' +

        '<div class="gpn-flex gpn-jc-center gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrintAdmSlip">' +
            r2Icon(DOCS.PRINT_ICO, 'icon-print', 'gpn-r2-ico-xs') + '<span>Print / Save Slip PDF</span>' +
          '</button>' +
          '<a class="gpn-btn gpn-btn-ok gpn-btn-sm" href="' + esc(activeCfg.catalogueUrl) + '" target="_blank" rel="noopener noreferrer">' +
            r2Icon(DOCS.WA_ICO, 'whatsapp', 'gpn-r2-ico-xs') + '<span>Fee Catalogue</span>' +
          '</a>' +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnAddSibling">+ Submit Sibling</button>' +
        '</div>';

      sweepBrokenImages(successCard);
      successCard.scrollIntoView({ behavior: 'smooth', block: 'start' });

      const printBtn = $('btnPrintAdmSlip');
      if (printBtn) {
        printBtn.addEventListener('click', () => {
          DOCS.printAdmissionSlip(
            lastSubmitted.applicationId,
            lastSubmitted.submittedAt,
            lastSubmitted.sessionLabel,
            lastSubmitted.payload
          );
        });
      }

      const sibBtn = $('btnAddSibling');
      if (sibBtn) {
        sibBtn.addEventListener('click', () => {
          $('admStudentName').value = '';
          $('admDob').value = '';
          $('admClass').value = '';
          $('admQueries').value = '';
          formEl.querySelectorAll('input[name="gender"]').forEach((r) => { r.checked = false; });
          if (upgradeChk) upgradeChk.checked = false;
          successCard.classList.add('gpn-hidden');
          formEl.classList.remove('gpn-hidden');
          lastCheckedSig = '';
          updateFeeTransparencyBox();
          checkExistingFamily();
          $('admStudentName').focus();
          formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }

    toast('Application ' + lastSubmitted.applicationId + ' submitted!', 'ok');
  });

  sweepBrokenImages(document);
})(window);
