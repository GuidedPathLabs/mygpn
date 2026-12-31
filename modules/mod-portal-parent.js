/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-portal-parent.js
 * Role: Parent Executive Portal Main Controller & Overview
 * Companions:
 *   - modules/mod-portal-parent-docs.js  (window.GPN_PORTAL_PARENT_DOCS)
 *   - modules/mod-portal-parent-views.js (window.GPN_PORTAL_PARENT_VIEWS)
 * Handoff 52 Fixes Applied:
 *   - Removed Welcome Kit button from Parent Portal Overview (Admin-only rule)
 *   - Fixed Encouraging Notes preset text contrast (explicit light text class)
 *   - Made Published Online Exam results clickable to open full Question-by-
 *     Question Result Breakdown Modal + Checked Answer Sheet PDF viewer (EN/HI)
 *   - Integrated GPN_NAV sessionStorage stack ({ tab, childId }) for seamless
 *     floating Back restoration across child switches & page jumps
 *   - Preserved all Wave 2 & Chat B fixes: 4 honest button variants only,
 *     equal-width horizontal multi-child switcher, strict ONLINE mode
 *     isolation, encouraging notes fallbackText, student-scoped calendars,
 *     and Offline Trend Graph + test-by-test score list.
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes.
 * Sections: home | fees-cart | toppers | hubs | vault
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, toast, helpIcon, openModal, renderSvgTrendChart,
    printPureWhitePdf, sweepBrokenImages, empty, skeletonCards
  } = GPN.ui;

  const getNav = () => global.GPN_NAV || (global.GPN && global.GPN.nav) || null;
  const isHindi = () => Boolean(GPN.i18n && typeof GPN.i18n.getLang === 'function' && GPN.i18n.getLang() === 'hi');

  /* ==========================================================================
   * 01. DEFENSIVE COMPANION LOADER
   * ========================================================================== */
  const _companionPromises = Object.create(null);

  function loadCompanionScript(relPath) {
    if (_companionPromises[relPath]) return _companionPromises[relPath];
    let p;
    if (global.GPN_BOOT && typeof global.GPN_BOOT.loadScript === 'function') {
      p = global.GPN_BOOT.loadScript(relPath);
    } else {
      p = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        const ver = (global.GPN && global.GPN.VERSION) || '2026.6.1';
        const base = (global.GPN && typeof global.GPN.resolveAsset === 'function')
          ? global.GPN.resolveAsset(relPath)
          : ('./' + relPath);
        s.src = base + '?v=' + encodeURIComponent(ver);
        s.async = false;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Could not load ' + relPath));
        (document.head || document.documentElement).appendChild(s);
      });
    }
    _companionPromises[relPath] = p.catch((err) => {
      delete _companionPromises[relPath];
      throw err;
    });
    return _companionPromises[relPath];
  }

  async function ensureParentCompanions(needViews) {
    if (!global.GPN_PORTAL_PARENT_DOCS) {
      await loadCompanionScript('modules/mod-portal-parent-docs.js');
    }
    if (needViews && !global.GPN_PORTAL_PARENT_VIEWS) {
      await loadCompanionScript('modules/mod-portal-parent-views.js');
    }
    return {
      DOCS: global.GPN_PORTAL_PARENT_DOCS || null,
      VIEWS: global.GPN_PORTAL_PARENT_VIEWS || null
    };
  }

  /* ==========================================================================
   * 02. PORTAL <-> E-STORE SESSION STATE PERSISTENCE (TAB + SELECTED CHILD)
   * ========================================================================== */
  const PORTAL_STATE_KEY = 'gpn_portal_return_state';
  const PORTAL_STATE_TTL_MS = 6 * 60 * 60 * 1000;
  const VALID_PARENT_SECTIONS = ['home', 'fees-cart', 'toppers', 'hubs', 'vault'];

  let _bootRestoreChecked = false;
  let _estoreHookBound = false;
  let _lastPortalState = { userId: '', section: 'home', childId: '' };

  function normalizeSection(sec) {
    const clean = String(sec || '').trim().toLowerCase();
    return VALID_PARENT_SECTIONS.includes(clean) ? clean : 'home';
  }

  function readPortalReturnState(user) {
    try {
      const raw = global.sessionStorage.getItem(PORTAL_STATE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const uid = String((user && user.userId) || '').trim();
      if (parsed.role !== 'PARENT' || (uid && String(parsed.userId || '').trim() !== uid)) {
        if (uid && parsed.userId && String(parsed.userId).trim() !== uid) {
          global.sessionStorage.removeItem(PORTAL_STATE_KEY);
        }
        return null;
      }
      if (parsed.ts && (Date.now() - Number(parsed.ts)) > PORTAL_STATE_TTL_MS) {
        global.sessionStorage.removeItem(PORTAL_STATE_KEY);
        return null;
      }
      return {
        role: 'PARENT',
        userId: String(parsed.userId || uid),
        section: normalizeSection(parsed.section),
        childId: String(parsed.childId || '').trim(),
        pendingRestore: Boolean(parsed.pendingRestore),
        ts: Number(parsed.ts || Date.now())
      };
    } catch (e) {
      return null;
    }
  }

  function savePortalReturnState(user, section, childId, pendingRestore) {
    const uid = String((user && user.userId) || _lastPortalState.userId || '').trim();
    const sec = normalizeSection(section || _lastPortalState.section);
    const cid = String(childId || (GPN.auth && GPN.auth.getActiveChildId && GPN.auth.getActiveChildId()) || _lastPortalState.childId || '').trim();
    _lastPortalState = { userId: uid, section: sec, childId: cid };

    const nav = getNav();
    if (nav && typeof nav.setContext === 'function') {
      nav.setContext({ tab: sec, childId: cid, role: 'PARENT', userId: uid });
    }

    try {
      global.sessionStorage.setItem(PORTAL_STATE_KEY, JSON.stringify({
        role: 'PARENT',
        userId: uid,
        section: sec,
        childId: cid,
        pendingRestore: Boolean(pendingRestore),
        ts: Date.now()
      }));
    } catch (e) {}
  }

  function markEstoreJump() {
    if (!_lastPortalState.userId) return;
    const activeCid = (GPN.auth && typeof GPN.auth.getActiveChildId === 'function' && GPN.auth.getActiveChildId())
      || _lastPortalState.childId
      || '';
    if (activeCid && GPN.auth && typeof GPN.auth.setActiveChildId === 'function') {
      GPN.auth.setActiveChildId(activeCid);
    }
    savePortalReturnState(
      { userId: _lastPortalState.userId },
      _lastPortalState.section,
      activeCid,
      true
    );
  }

  function bindEstoreJumpHook() {
    if (_estoreHookBound) return;
    _estoreHookBound = true;
    document.addEventListener('click', (ev) => {
      const target = ev.target && typeof ev.target.closest === 'function'
        ? ev.target.closest('a[href]')
        : null;
      if (!target) return;
      const href = String(target.getAttribute('href') || '').trim().toLowerCase();
      if (!href) return;
      if (/(^|\/)estore\.html($|[?#])/.test(href)) {
        markEstoreJump();
      }
    }, true);
  }

  /* ==========================================================================
   * 02B. CLICKABLE PUBLISHED ONLINE RESULT BREAKDOWN MODAL (EN + HI)
   * ========================================================================== */
  function openCheckedPdfBlob(data) {
    try {
      const bin = atob(String(data.contentBase64 || ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: data.mimeType || 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const w = global.open(url, '_blank', 'noopener,noreferrer');
      if (!w) {
        const a = document.createElement('a');
        a.href = url;
        a.download = data.fileName || 'checked-answer-sheet.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 60000);
    } catch (e) {
      toast(isHindi() ? 'पीडीएफ खोलने में समस्या आई।' : 'Could not open checked PDF.', 'err');
    }
  }

  async function openOnlineResultBreakdownModal(resultRow, studentId, fmtDateSafe) {
    const hi = isHindi();
    const title = resultRow.Test_Title || resultRow.testTitle || resultRow.Title || (hi ? 'ऑनलाइन परीक्षा परिणाम' : 'Online Exam Result');
    const resultId = resultRow.Result_ID || resultRow.resultId || '';
    const attemptId = resultRow.Attempt_ID || resultRow.attemptId || '';
    const testId = resultRow.Test_ID || resultRow.testId || '';

    openModal(
      title,
      `<div class="gpn-center gpn-muted">${hi ? 'परिणाम विवरण लोड हो रहा है...' : 'Loading detailed result breakdown...'}</div>`,
      {
        size: 'lg',
        centeredZoom: true,
        footerHtml: `<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" onclick="GPN.ui.closeModal()">${hi ? 'बंद करें' : 'Close'}</button>`
      }
    );

    const res = await GPN.api('online.results.detail', {
      resultId,
      attemptId,
      testId,
      studentId
    });

    const bodyEl = document.getElementById('gpnModalBody');
    if (!bodyEl) return;

    if (!res || !res.ok || !res.data) {
      bodyEl.innerHTML = `<div class="gpn-alert gpn-alert-err">${esc((res && res.error) || (hi ? 'विवरण लोड नहीं हो सका।' : 'Could not load result breakdown.'))}</div>`;
      return;
    }

    const d = res.data;
    const items = Array.isArray(d.breakdown) ? d.breakdown : [];
    const pct = Math.round(Number(d.percentage || 0));

    const qListHtml = items.length
      ? items.map((q) => {
          const stCls = q.isCorrect === true ? 'is-correct' : (q.isCorrect === false ? 'is-wrong' : '');
          const statusLbl = q.isCorrect === true
            ? `<span class="gpn-badge gpn-badge-ok">${hi ? '✓ सही' : '✓ Correct'}</span>`
            : (q.isCorrect === false
              ? `<span class="gpn-badge gpn-badge-err">${hi ? '✕ गलत' : '✕ Incorrect'}</span>`
              : `<span class="gpn-badge gpn-badge-info">${hi ? 'मूल्यांकित' : 'Evaluated'}</span>`);
          const mkTxt = (q.marksAwarded !== null && q.marksAwarded !== undefined)
            ? `${q.marksAwarded} / ${q.maxMarks}`
            : `— / ${q.maxMarks}`;

          return (
            `<div class="gpn-rb-item ${stCls}">` +
              '<div class="gpn-rb-qhead">' +
                `<div class="gpn-rb-prompt">Q${esc(q.qNo)}. ${esc(q.prompt)}</div>` +
                `<div class="gpn-rb-marks">${esc(mkTxt)}</div>` +
              '</div>' +
              `<div class="gpn-mb-xs">${statusLbl}</div>` +
              '<div class="gpn-rb-ans-grid">' +
                '<div class="gpn-rb-ans-box">' +
                  `<div class="gpn-muted gpn-text-xs">${hi ? 'छात्र का उत्तर' : 'Student Answer'}</div>` +
                  `<div>${esc(q.studentAnswer || (hi ? '(कोई उत्तर नहीं)' : '(No answer)'))}</div>` +
                '</div>' +
                (q.correctAnswer
                  ? '<div class="gpn-rb-ans-box">' +
                      `<div class="gpn-muted gpn-text-xs">${hi ? 'सही उत्तर' : 'Correct Answer'}</div>` +
                      `<div class="gpn-txt-ok">${esc(q.correctAnswer)}</div>` +
                    '</div>'
                  : '') +
              '</div>' +
              (q.evaluatorNote
                ? `<div class="gpn-rb-note"><strong>${hi ? 'शिक्षक टिप्पणी:' : 'Teacher Note:'}</strong> ${esc(q.evaluatorNote)}</div>`
                : '') +
            '</div>'
          );
        }).join('')
      : `<div class="gpn-alert">${hi ? 'यह परीक्षा पीडीएफ/हस्तलिखित मोड में थी। कुल अंक और शिक्षक टिप्पणी ऊपर दी गई है।' : 'This exam was submitted in PDF/handwritten mode. Overall score and teacher remarks are shown above.'}</div>`;

    bodyEl.innerHTML =
      '<div class="gpn-rb-summary">' +
        `<div class="gpn-kpi"><div class="gpn-kpi-label">${hi ? 'कुल अंक' : 'Total Score'}</div><div class="gpn-kpi-value">${esc(d.marksObtained)} / ${esc(d.maxMarks)}</div><div class="gpn-kpi-sub">${esc(d.subject || d.className || '')}</div></div>` +
        `<div class="gpn-kpi"><div class="gpn-kpi-label">${hi ? 'प्रतिशत' : 'Percentage'}</div><div class="gpn-kpi-value gpn-text-gold">${esc(pct)}%</div><div class="gpn-kpi-sub">${hi ? 'प्रकाशित:' : 'Published:'} ${esc(fmtDateSafe(d.publishedAt))}</div></div>` +
        `<div class="gpn-kpi"><div class="gpn-kpi-label">${hi ? 'ऑटो / मैनुअल' : 'Auto / Manual'}</div><div class="gpn-kpi-value">${esc(d.autoMarks)} + ${esc(d.manualMarks)}</div><div class="gpn-kpi-sub">${esc(d.studentName)}</div></div>` +
      '</div>' +
      (d.remarks
        ? `<div class="gpn-alert gpn-alert-ok"><strong>${hi ? 'शिक्षक की समग्र टिप्पणी:' : 'Overall Teacher Remarks:'}</strong> ${esc(d.remarks)}</div>`
        : '') +
      (d.hasCheckedPdf
        ? '<div class="gpn-card gpn-mb">' +
            '<div class="gpn-between gpn-gap-sm">' +
              `<div><strong>${hi ? 'जाँची गई उत्तर पुस्तिका (PDF)' : 'Checked / Annotated Answer Sheet PDF'}</strong><div class="gpn-muted gpn-text-xs">${esc(d.checkedFileName || 'checked-sheet.pdf')}</div></div>` +
              `<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnParDlCheckedPdf">${hi ? 'जाँची गई कॉपी देखें / डाउनलोड करें' : 'View / Download Checked PDF'}</button>` +
            '</div>' +
          '</div>'
        : '') +
      `<h4 class="gpn-mt-0 gpn-mb-sm gpn-text-cyan">${hi ? 'प्रश्न-वार विवरण' : 'Question-by-Question Review'}</h4>` +
      qListHtml;

    const dlBtn = bodyEl.querySelector('#btnParDlCheckedPdf');
    if (dlBtn) {
      dlBtn.addEventListener('click', async () => {
        dlBtn.disabled = true;
        const pdfRes = await GPN.api('online.results.getCheckedPdf', {
          attemptId: d.attemptId,
          resultId: d.resultId
        });
        dlBtn.disabled = false;
        if (!pdfRes || !pdfRes.ok || !pdfRes.data) {
          toast((pdfRes && pdfRes.error) || (hi ? 'पीडीएफ लोड नहीं हो सकी।' : 'Could not load checked PDF.'), 'err');
          return;
        }
        openCheckedPdfBlob(pdfRes.data);
      });
    }
  }

  /* ==========================================================================
   * 03. STALE-WHILE-REVALIDATE CACHE (90s TTL + WRITE INVALIDATION)
   * ========================================================================== */
  const CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);
  let _childCache = null;
  let _renderToken = 0;

  function getCached(key) {
    const item = _cache[key];
    if (!item || (Date.now() - item.ts) > CACHE_TTL_MS) return null;
    return item.data;
  }

  function setCached(key, data) {
    _cache[key] = { data, ts: Date.now() };
  }

  function invalidateCache(keys) {
    if (!keys) {
      Object.keys(_cache).forEach((k) => { delete _cache[k]; });
      return;
    }
    (Array.isArray(keys) ? keys : [keys]).forEach((k) => { delete _cache[k]; });
  }

  async function resolveChildren(user, force) {
    const ids = Array.isArray(user && user.linkedStudentIds) ? user.linkedStudentIds : [];
    if (!ids.length) return [];
    if (!force && _childCache && _childCache.parentId === user.userId && (Date.now() - _childCache.ts) <= CACHE_TTL_MS) {
      return _childCache.list;
    }
    const results = await Promise.all(ids.map((id) => GPN.api('master.students.get', { studentId: id })));
    const list = results
      .filter((r) => r.ok && r.data && r.data.student)
      .map((r) => r.data.student);
    _childCache = { parentId: user.userId, list, ts: Date.now() };
    return list;
  }

  function getActiveChild(children, preferredId) {
    if (!children.length) return null;
    const saved = GPN.auth.getActiveChildId();
    const found =
      (preferredId && children.find((c) => c.Student_ID === preferredId)) ||
      (saved && children.find((c) => c.Student_ID === saved)) ||
      children[0];
    GPN.auth.setActiveChildId(found.Student_ID);
    return found;
  }

  function childModes(stu) {
    const m = String((stu && stu.Mode) || 'OFFLINE').toUpperCase();
    const hasOffline = m === 'OFFLINE' || m === 'BOTH';
    const hasOnline = m === 'ONLINE' || m === 'BOTH' || String((stu && stu.Online_Access_Toggle) || '').toUpperCase() === 'TRUE';
    return { hasOffline, hasOnline, isOnlineOnly: hasOnline && !hasOffline };
  }

  const sharedHelpers = {
    childModes,
    getCached,
    setCached,
    invalidateCache,
    savePortalState: (user, section, childId, pendingRestore) => savePortalReturnState(user, section, childId, pendingRestore),
    markEstoreJump,
    openOnlineResultBreakdownModal
  };

  /* ==========================================================================
   * 04. ENTRY POINT & SECTION ROUTER
   * ========================================================================== */
  async function render(container, user, opts) {
    const section = normalizeSection((opts && opts.section) || 'home');
    const forceRefresh = Boolean(opts && opts.forceRefresh);
    const needViews = section !== 'home';
    _renderToken++;
    const tok = _renderToken;
    const ctx = { tok, getToken: () => _renderToken, forceRefresh };

    bindEstoreJumpHook();

    let companions;
    try {
      companions = await ensureParentCompanions(needViews);
    } catch (err) {
      container.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((err && err.message) || 'Could not load Parent Portal scripts.') + '</div>';
      return;
    }
    if (ctx.tok !== ctx.getToken()) return;

    const { DOCS, VIEWS } = companions;
    if (!DOCS || (needViews && !VIEWS)) {
      container.innerHTML = '<div class="gpn-alert gpn-alert-err">Parent Portal companions are unavailable. Please refresh the page.</div>';
      return;
    }

    const children = await resolveChildren(user, forceRefresh);
    if (ctx.tok !== ctx.getToken()) return;
    if (!children.length) {
      container.innerHTML = empty('No student profiles are linked to your Parent account yet. Please contact Guided Path Noida.');
      return;
    }

    /* Restore saved Parent Portal tab + selected child (from GPN_NAV or E-Store return) */
    let preferredChildId = String((opts && opts.childId) || '').trim();
    if (!_bootRestoreChecked) {
      _bootRestoreChecked = true;
      const nav = getNav();
      const pendingNav = nav && typeof nav.consumePendingRestore === 'function' ? nav.consumePendingRestore() : null;
      const savedState = readPortalReturnState(user);
      const restoreSrc = (pendingNav && (pendingNav.tab || pendingNav.childId))
        ? { section: normalizeSection(pendingNav.tab || section), childId: pendingNav.childId || '', pendingRestore: true }
        : savedState;

      if (restoreSrc) {
        if (restoreSrc.childId && children.some((c) => c.Student_ID === restoreSrc.childId)) {
          preferredChildId = restoreSrc.childId;
          GPN.auth.setActiveChildId(restoreSrc.childId);
        }
        const rawHash = String(global.location.hash || '').replace(/^#/, '').trim().toLowerCase();
        const hasExplicitHash = Boolean(rawHash && VALID_PARENT_SECTIONS.includes(rawHash));
        if (restoreSrc.pendingRestore) {
          const targetSection = hasExplicitHash ? section : restoreSrc.section;
          const resolvedKid = getActiveChild(children, preferredChildId);
          savePortalReturnState(user, targetSection, resolvedKid ? resolvedKid.Student_ID : preferredChildId, false);
          if (!hasExplicitHash && targetSection !== section && global.GPN_PORTAL && typeof global.GPN_PORTAL.openSection === 'function') {
            return global.GPN_PORTAL.openSection(targetSection);
          }
        }
      }
    }

    const child = getActiveChild(children, preferredChildId);
    savePortalReturnState(user, section, child.Student_ID, false);

    const reload = (force) => render(container, user, Object.assign({}, opts || {}, { forceRefresh: Boolean(force) }));

    if (section === 'fees-cart') return VIEWS.renderFeesAndCart(container, user, children, child, reload, ctx, DOCS, sharedHelpers);
    if (section === 'toppers') return VIEWS.renderToppers(container, children, child, reload, ctx, DOCS, sharedHelpers);
    if (section === 'hubs') return VIEWS.renderHubs(container, children, child, reload, ctx, DOCS, sharedHelpers);
    if (section === 'vault') return VIEWS.renderVault(container, user, children, child, reload, ctx, DOCS, sharedHelpers);
    return renderChildOverview(container, user, children, child, reload, ctx, DOCS);
  }

  /* ==========================================================================
   * 05. CHILD OVERVIEW (MODE-ISOLATED TREND, CALENDARS & ENCOURAGING NOTES)
   * ========================================================================== */
  async function renderChildOverview(el, user, children, child, reload, ctx, DOCS) {
    const { ICO, icoHtml, fmtDateSafe, resolveMasterBadge, tierClass } = DOCS;
    const sid = child.Student_ID;
    const modes = childModes(child);
    const isHi = isHindi();
    const cacheKey = 'par_home_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(b) {
      const off = b.off || null;
      const on = b.on || null;
      const fee = b.fee || { unpaidTotal: 0 };
      const savedCart = b.savedCart || { items: [], subtotal: 0 };
      const presets = b.presets || [];
      const sentNotes = b.sentNotes || [];
      const pubCals = b.pubCals || [];
      const calEvents = b.calEvents || [];
      const lbRows = b.lbRows || [];

      const childLbRow = lbRows.find((r) => String(r.student_id || r.Student_ID || '').toUpperCase() === String(sid).toUpperCase());
      const childBadges = (modes.hasOffline && childLbRow && Array.isArray(childLbRow.badges))
        ? childLbRow.badges.map((bg) => resolveMasterBadge(bg)).filter(Boolean)
        : [];
      const childRewards = (modes.hasOffline && childLbRow && Array.isArray(childLbRow.rewards || childLbRow.claimable_rewards))
        ? (childLbRow.rewards || childLbRow.claimable_rewards)
        : [];

      /* Offline Trend Chart & Readable Test-by-Test Marks List (OFFLINE / BOTH only) */
      const offlineScores = (modes.hasOffline && off && Array.isArray(off.offlineScores))
        ? off.offlineScores.filter((x) => String(x.Absent_Flag || '').toUpperCase() !== 'TRUE')
        : [];
      const trendPts = offlineScores.map((s) => ({
        date: fmtDateSafe(s.Test_Date || s.Date || ''),
        label: s.Test_Title || s.Title || s.Month_Label || 'Test',
        pct: Number(s.Percentage ?? s.Pct ?? 0),
        type: String(s.Test_Type || 'MINOR').toUpperCase()
      }));

      const scoreListHtml = offlineScores.length
        ? '<div class="gpn-row-list gpn-mt">' +
            offlineScores.slice().reverse().slice(0, 8).map((s) => {
              const dt = fmtDateSafe(s.Test_Date || s.Date || s.Month_Label || '-');
              const ttl = s.Test_Title || s.Title || 'Monthly Test';
              const tp = String(s.Test_Type || 'MINOR').toUpperCase();
              const marks = s.Marks_Obtained ?? s.Marks ?? 0;
              const maxM = s.Max_Marks ?? s.Max ?? 0;
              const pctVal = Math.round(Number(s.Percentage ?? s.Pct ?? 0));
              return (
                '<div class="gpn-row ' + (tp === 'MAJOR' ? 'is-ok' : 'is-cyan') + '">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-title">' + esc(ttl) + '</span>' +
                        '<span class="gpn-badge ' + (tp === 'MAJOR' ? 'gpn-badge-gold' : 'gpn-badge-info') + '">' + esc(tp) + '</span>' +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        '<span>' + esc(dt) + '</span>' +
                        '<span class="gpn-row-dot">&middot;</span>' +
                        '<span>Marks: <strong>' + esc(marks) + '/' + esc(maxM) + '</strong></span>' +
                      '</div>' +
                    '</div>' +
                    '<div class="gpn-row-right"><span class="gpn-row-metric">' + esc(pctVal) + '%</span></div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>'
        : '';

      const childBadgeHtml = childBadges.length
        ? '<div class="gpn-badge-strip gpn-mt-sm">' +
            childBadges.map((bg, idx) =>
              '<button type="button" class="gpn-badge-chip ' + tierClass(bg.tier) + ' btnParBadgeTap" data-bidx="' + idx + '" title="Tap for badge details">' +
                icoHtml(bg.iconUrl || ICO.star, bg.filename || bg.badge_key || 'badge-faculty-star', 'gpn-badge-thumb') +
                '<span>' + esc(bg.shortTitle || bg.title) + '</span>' +
              '</button>'
            ).join('') +
          '</div>'
        : '';

      const childRewardHtml = childRewards.length
        ? '<div class="gpn-badge-strip gpn-mt-sm">' +
            childRewards.map((rw) => {
              const code = rw.coupon_code || rw.couponCode || '';
              const lbl = rw.reward_label || rw.label || 'Unlocked Reward Coupon';
              return '<span class="gpn-coupon-chip">' + esc(lbl) + (code ? ': <strong>' + esc(code) + '</strong>' : '') + '</span>';
            }).join('') +
          '</div>'
        : '';

      /* Calendar card shown strictly for OFFLINE/BOTH and hidden when empty */
      const calSubscribeHtml = modes.hasOffline && (pubCals.length || calEvents.length)
        ? '<div class="gpn-card gpn-mb">' +
            '<div class="gpn-card-header">' +
              '<h3 class="gpn-card-title">' + icoHtml(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-sm') + '<span>Live Class Schedule &amp; Calendar</span></h3>' +
              '<a class="gpn-btn gpn-btn-xs" href="./schedule.html">Today IST</a>' +
            '</div>' +
            (pubCals.length
              ? '<div class="gpn-row-list">' +
                  pubCals.map((c) => {
                    const gUrl = c.googleSubscribeUrl || c.google_subscribe_url || '';
                    const iUrl = c.icsUrl || c.ics_url || '';
                    return (
                      '<div class="gpn-row is-cyan">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-title">' + esc(c.title || c.Title || 'Faculty Schedule') + '</div>' +
                          '<div class="gpn-row-meta"><span>' + esc(c.subtitle || c.Subtitle || 'Live IST Class Calendar') + '</span></div>' +
                          '<div class="gpn-flex gpn-mt-sm gpn-gap-sm">' +
                            (gUrl ? '<a class="gpn-btn gpn-btn-primary gpn-btn-xs" href="' + esc(gUrl) + '" target="_blank" rel="noopener noreferrer">' + icoHtml(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-xs') + '<span>Add to Google Calendar</span></a>' : '') +
                            (iUrl ? '<a class="gpn-btn gpn-btn-xs" href="' + esc(iUrl) + '" target="_blank" rel="noopener noreferrer">Apple / Outlook (.ics)</a>' : '') +
                          '</div>' +
                        '</div>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>'
              : '') +
            (calEvents.length
              ? '<div class="gpn-row-list gpn-mt-sm">' +
                  calEvents.slice(0, 6).map((ev) =>
                    '<div class="gpn-cal-slot">' +
                      '<div class="gpn-cal-slot-title">' + esc(ev.title) + '</div>' +
                      '<div class="gpn-cal-slot-time">' + esc(ev.dateIst) + ' &middot; ' + esc(ev.startTimeIst) + (ev.endTimeIst ? ' &ndash; ' + esc(ev.endTimeIst) : '') + '</div>' +
                    '</div>'
                  ).join('') +
                '</div>'
              : '') +
          '</div>'
        : '';

      const attObj = (off && off.attendance) || { percentage: 0, presentDays: 0, totalDays: 0 };
      const onResults = (on && Array.isArray(on.results)) ? on.results : [];

      el.innerHTML =
        '<div id="parPushPromptHost"></div>' +
        DOCS.renderChildSwitcherHtml(children, child) +

        '<div class="gpn-card is-spotlight gpn-mb">' +
          '<div class="gpn-between gpn-gap-md">' +
            '<div class="gpn-flex gpn-flex-1 gpn-minw-0 gpn-gap-md">' +
              icoHtml(ICO.student, 'student-portal', 'gpn-r2-ico-md') +
              '<div class="gpn-minw-0">' +
                '<h2 class="gpn-m-0 gpn-text-lg gpn-text-cyan">' + esc(child.Student_Name) + ' (' + esc(child.Student_ID) + ')</h2>' +
                '<div class="gpn-muted gpn-text-sm gpn-mt-xs">' +
                  esc(child.Class) + ' &middot; ' + esc(child.Mode) + (child.Batch_Name && modes.hasOffline ? ' &middot; ' + esc(child.Batch_Name) : '') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex gpn-gap-sm">' +
              (modes.hasOffline ? '<button type="button" class="gpn-btn gpn-btn-xs" id="btnParLeave">' + icoHtml(ICO.attendance, 'icon-attendance', 'gpn-r2-ico-xs') + '<span>Leave Notice</span></button>' : '') +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnParRc">' + icoHtml(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Report Card</span></button>' +
              helpIcon('parent-login') +
            '</div>' +
          '</div>' +
          childBadgeHtml +
          childRewardHtml +
        '</div>' +

        (savedCart.items && savedCart.items.length
          ? '<div class="gpn-alert gpn-between gpn-mb">' +
              '<span class="gpn-inline-flex gpn-gap-sm">' + icoHtml(ICO.cart, 'icon-cart', 'gpn-r2-ico-xs') + '<span><strong>' + esc(child.Student_Name) + ' saved ' + savedCart.items.length + ' E-Store item(s)</strong> (' + formatINR(savedCart.subtotal) + ') for your approval.</span></span>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnJumpCart">Review &amp; Pay &raquo;</button>' +
            '</div>'
          : '') +

        '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
          (modes.hasOffline && off
            ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(attObj.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(attObj.presentDays) + '/' + esc(attObj.totalDays) + ' classes</div></div>'
            : '') +
          (modes.hasOffline
            ? '<button type="button" class="gpn-kpi gpn-ta-left" id="kpiParFee"><div class="gpn-kpi-label">Pending Center Fees</div><div class="gpn-kpi-value ' + (fee.unpaidTotal > 0 ? 'gpn-text-warn' : 'gpn-text-ok') + '">' + formatINR(fee.unpaidTotal) + '</div><div class="gpn-kpi-sub">Tap to view / pay &raquo;</div></button>'
            : '') +
          (modes.hasOnline && on
            ? '<button type="button" class="gpn-kpi gpn-ta-left" id="kpiParWal"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value gpn-text-gold">' + formatINR(on.walletBalance) + '</div><div class="gpn-kpi-sub">' + esc(on.walletStatus) + ' &middot; Tap to top up</div></button>'
            : '') +
          (modes.isOnlineOnly && on
            ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Online Exams Completed</div><div class="gpn-kpi-value">' + esc(onResults.length) + '</div><div class="gpn-kpi-sub">Online Coaching Mode</div></div>'
            : '') +
        '</div>' +

        calSubscribeHtml +

        /* Offline Academic Trend strictly hidden for pure ONLINE students */
        (modes.hasOffline
          ? '<div class="gpn-card gpn-mb">' +
              '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>' + esc(child.Student_Name) + '\'s Academic Trend (Minor vs. Major)</span></h3>' +
              renderSvgTrendChart(trendPts) +
              scoreListHtml +
            '</div>'
          : '') +

        /* Published Online Exam Results (clickable for full Question-by-Question Breakdown) */
        (modes.hasOnline && onResults.length
          ? '<div class="gpn-card gpn-mb">' +
              '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-sm') + '<span>' + esc(child.Student_Name) + (isHi ? ' के ऑनलाइन परीक्षा परिणाम' : '\'s Published Online Results') + '</span></h3>' +
              '<div class="gpn-row-list">' +
                onResults.slice(0, 6).map((r, rIdx) => {
                  const dt = fmtDateSafe(r.Published_At || r.publishedAt || r.Test_Date || r.Date || '-');
                  return (
                    '<button type="button" class="gpn-row is-cyan is-clickable gpn-ta-left gpn-w-full btnParResultDetail" data-ridx="' + rIdx + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-title">' + esc(r.Test_Title || r.testTitle || r.Title || 'Online Exam') + '</div>' +
                          '<div class="gpn-row-meta">' +
                            '<span>' + esc(dt) + '</span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + (isHi ? 'अंक:' : 'Marks:') + ' <strong>' + esc(r.Marks_Obtained ?? r.marksObtained ?? r.Marks ?? 0) + '/' + esc(r.Max_Marks ?? r.maxMarks ?? r.Max ?? 0) + '</strong></span>' +
                            (r.hasCheckedPdf ? '<span class="gpn-row-dot">&middot;</span><span class="gpn-badge gpn-badge-ok">' + (isHi ? 'जाँची गई PDF' : 'Checked PDF') + '</span>' : '') +
                          '</div>' +
                        '</div>' +
                        '<div class="gpn-row-right">' +
                          '<span class="gpn-row-metric">' + esc(Math.round(Number(r.Percentage ?? r.percentage ?? r.Pct ?? 0))) + '%</span>' +
                          '<span class="gpn-row-chev" aria-hidden="true">›</span>' +
                        '</div>' +
                      '</div>' +
                    '</button>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          : '') +

        /* Clean encouraging notes preset list + explicit light text lock */
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title gpn-mb-xs">' + icoHtml(ICO.ann, 'icon-announcements', 'gpn-r2-ico-sm') + '<span>Send an Encouraging Note to ' + esc(child.Student_Name) + '</span></h3>' +
          '<p class="gpn-muted gpn-mt-0 gpn-text-sm">Tap any curated warm note below — it appears right at the top of your child\'s portal home with a Seen confirmation.</p>' +
          (presets.length
            ? '<div class="gpn-row-list">' +
                presets.map((p, idx) => {
                  const txt = (isHi && (p.Text_HI || p.body_hi)) ? (p.Text_HI || p.body_hi) : (p.Text_EN || p.body_en || '');
                  const hiTxt = p.Text_HI || p.body_hi || '';
                  const pid = p.Preset_ID || p.preset_id || '';
                  return (
                    '<button type="button" class="gpn-row is-cyan is-clickable gpn-ta-left gpn-w-full btnSendPreset" data-pid="' + esc(pid) + '" data-pidx="' + idx + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-title gpn-text-cyan">' + esc(p.Category || p.label_en || 'Encouragement') + '</div>' +
                          '<div class="gpn-text-sm gpn-text-strong gpn-mt-xs">' + esc(txt) + '</div>' +
                          (hiTxt && !isHi ? '<div class="gpn-muted gpn-text-xs gpn-mt-xs">' + esc(hiTxt) + '</div>' : '') +
                        '</div>' +
                        '<span class="gpn-badge gpn-badge-info">Send &raquo;</span>' +
                      '</div>' +
                    '</button>'
                  );
                }).join('') +
              '</div>'
            : empty('No encouraging note presets are available right now.')) +
          (sentNotes.length
            ? '<hr class="gpn-divider"><div class="gpn-text-sm"><strong>Recent Notes Sent:</strong>' +
                '<div class="gpn-stack-xs gpn-mt-sm">' +
                  sentNotes.slice(0, 5).map((n) => {
                    const seen = String(n.Status || '').toUpperCase() === 'SEEN';
                    return (
                      '<div class="gpn-between">' +
                        '<span>' + esc(n.Message_Text || n.message_text || '') + '</span>' +
                        '<span class="gpn-badge ' + (seen ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' +
                          (seen ? ('Seen ' + esc(fmtDateSafe(n.Seen_At || n.seen_at))) : ('Sent ' + esc(fmtDateSafe(n.Sent_At || n.sent_at)))) +
                        '</span>' +
                      '</div>'
                    );
                  }).join('') +
                '</div></div>'
            : '') +
        '</div>';

      sweepBrokenImages(el);
      DOCS.wireChildSwitcher(el, (nextId) => {
        const nav = getNav();
        if (nextId && nextId !== sid && nav && typeof nav.pushCurrent === 'function') {
          nav.pushCurrent({ tab: 'home', childId: sid });
        }
        if (nextId) savePortalReturnState(user, 'home', nextId, false);
        reload(false);
      });

      if (GPN.push && typeof GPN.push.renderPromptBar === 'function') {
        GPN.push.renderPromptBar(el.querySelector('#parPushPromptHost'));
      }

      el.querySelectorAll('.btnParBadgeTap').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = childBadges[Number(btn.dataset.bidx)];
          if (item) DOCS.openParentBadgeModal(item);
        });
      });

      el.querySelectorAll('.btnParResultDetail').forEach((btn) => {
        btn.addEventListener('click', () => {
          const row = onResults[Number(btn.dataset.ridx)];
          if (row) openOnlineResultBreakdownModal(row, sid, fmtDateSafe);
        });
      });

      const jCart = el.querySelector('#btnJumpCart');
      if (jCart) jCart.addEventListener('click', () => global.GPN_PORTAL.openSection('fees-cart'));
      const kFee = el.querySelector('#kpiParFee');
      if (kFee) kFee.addEventListener('click', () => global.GPN_PORTAL.openSection('fees-cart'));
      const kWal = el.querySelector('#kpiParWal');
      if (kWal) kWal.addEventListener('click', () => global.GPN_PORTAL.openSection('fees-cart'));

      const rcBtn = el.querySelector('#btnParRc');
      if (rcBtn) {
        rcBtn.addEventListener('click', async () => {
          const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
          if (!r.ok) { toast(r.error || 'Could not load report card.', 'err'); return; }
          printPureWhitePdf('Report Card — ' + sid, DOCS.buildReportCardHtml(r.data), { extraCss: DOCS.PRINT_DOC_CSS });
        });
      }

      const lvBtn = el.querySelector('#btnParLeave');
      if (lvBtn) {
        lvBtn.addEventListener('click', () => {
          DOCS.openLeaveNoticeModal(child, () => invalidateCache(cacheKey));
        });
      }

      el.querySelectorAll('.btnSendPreset').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const pObj = presets[Number(btn.dataset.pidx)] || {};
          const fallbackText = (isHi && (pObj.Text_HI || pObj.body_hi))
            ? (pObj.Text_HI || pObj.body_hi)
            : (pObj.Text_EN || pObj.body_en || pObj.Text_HI || '');
          btn.disabled = true;
          const r = await GPN.api('master.parentNotes.send', {
            studentId: sid,
            presetId: btn.dataset.pid,
            lang: isHi ? 'HI' : 'EN',
            fallbackText: String(fallbackText || '').trim()
          });
          btn.disabled = false;
          if (r.ok) {
            toast('Encouraging note sent to ' + child.Student_Name + '!', 'ok');
            invalidateCache(cacheKey);
            reload(true);
          } else {
            toast(r.error || 'Could not send note.', 'err');
          }
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const [offRes, onRes, feeRes, cartRes, presetRes, notesRes, lbRes, pubCalRes, calEvRes] = await Promise.all([
      modes.hasOffline ? GPN.api('offline.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.savedCart.get', { studentId: sid }),
      GPN.api('master.notePresets.list', {}),
      GPN.api('master.parentNotes.list', { studentId: sid }),
      modes.hasOffline ? GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: 'ALL', limit: 100 }, { silentAuthRedirect: true }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('offline.calendars.publicList', { studentId: sid }, { silentAuthRedirect: true }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('offline.calendars.events', { studentId: sid, daysAhead: 7 }, { silentAuthRedirect: true }) : Promise.resolve({ ok: false })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      off: (offRes.ok && offRes.data) || null,
      on: (onRes.ok && onRes.data) || null,
      fee: (feeRes.ok && feeRes.data) || { unpaidTotal: 0 },
      savedCart: (cartRes.ok && cartRes.data) || { items: [], subtotal: 0 },
      presets: (presetRes.ok && presetRes.data && presetRes.data.presets) || [],
      sentNotes: (notesRes.ok && notesRes.data && notesRes.data.notes) || [],
      pubCals: (pubCalRes && pubCalRes.ok && pubCalRes.data && Array.isArray(pubCalRes.data.calendars)) ? pubCalRes.data.calendars : [],
      calEvents: (calEvRes && calEvRes.ok && calEvRes.data && Array.isArray(calEvRes.data.events)) ? calEvRes.data.events : [],
      lbRows: (lbRes && lbRes.ok && lbRes.data && Array.isArray(lbRes.data.leaderboard)) ? lbRes.data.leaderboard : []
    };
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  global.GPN_MODULES = global.GPN_MODULES || {};
  global.GPN_MODULES['portal-parent'] = { render };
})(window);
