/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-leaderboard.js
 * Role: Pass 4B (File 2B) — Mode B Full Dual-Board Leaderboard Controller
 *       (Offline Center Board + Online Exams Board), Glowing 3D Podium,
 *       OBS-28 Zero #0/Rank 0 Guard, OBS-29 Class-Wise classGroups Sections
 *       & 4 Live View Tabs (patch-3t.js parity), and 16-Badge Modal Wiring.
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS +
 *           pages/page-leaderboard-guide.js + pages/page-leaderboard-peek.js
 * Rules: Zero injected stylesheets, zero inline styling, real Pass 1 CSS
 *        classes only (OBS-21 P0), compact & strictly < 25 KB for future scope.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  const G = global.GPN_LB_GUIDE;
  const C = global.GPN_LB_CORE;
  if (!GPN || !GPN.ui || !G || !C || C.isPeek) return;

  const { esc, imgWithFallback, sweepBrokenImages, classOptionsHtml, skeletonRows } = GPN.ui;
  const $ = (id) => document.getElementById(id);

  /* ==========================================================================
   * 01. SHELL BOOTSTRAP (EMBED VS FULL STANDALONE)
   * ========================================================================== */
  const clsSel = $('lbClassFilter');
  const typeSel = $('lbTypeFilter');
  const filtersRow = $('lbFiltersRow');
  const trophyBtn = $('btnOpenTrophyGuide');

  if (clsSel) {
    clsSel.innerHTML = classOptionsHtml(C.initClass, { includeAll: true, allLabel: 'All Classes' });
  }

  if (C.isEmbed) {
    document.body.classList.add('is-embed');
    const embedReport = $('embedReportStrip');
    if (embedReport) embedReport.classList.remove('gpn-hidden');
  } else {
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'leaderboard' });
    GPN.initWidgets('TOPPERS_BOARD');
    GPN.initMarquee('gpnMarqueeBar');
    GPN.initFooter('gpnFooter');
    if (typeof GPN.registerSW === 'function') GPN.registerSW();
  }

  /* OBS-29: Live 4-Tab Contract aligned 1:1 with VPS patch-3t.js & Student Portal */
  const BOARD_VIEWS = {
    offline: [
      { key: 'MONTHLY', labelEn: 'Monthly', labelHi: 'मासिक औसत' },
      { key: 'MAJOR_ONLY', labelEn: 'Major Only', labelHi: 'मेजर टेस्ट' },
      { key: 'ALL_TIME', labelEn: 'All-Time', labelHi: 'कुल प्रदर्शन' },
      { key: 'CLASS_WISE', labelEn: 'Class Wise', labelHi: 'कक्षा अनुसार' }
    ],
    online: [
      { key: 'BY_PROGRAMME', labelEn: 'By Programme', labelHi: 'प्रोग्राम अनुसार' },
      { key: 'CLASS_WISE', labelEn: 'Class Wise', labelHi: 'कक्षा अनुसार' },
      { key: 'SINGLE_TEST', labelEn: 'Single Test', labelHi: 'एकल टेस्ट' }
    ]
  };

  let activeBoard = C.initBoard;
  let activeView = BOARD_VIEWS[activeBoard][0].key;
  let didInitialAutoFallback = false;
  let loadSeq = 0;

  /* ==========================================================================
   * 02. BILINGUAL LABELS, ISOLATION BANNER & FILTER VISIBILITY
   * ========================================================================== */
  function syncBoardLanguage() {
    const hi = GPN.i18n.getLang() === 'hi';
    const isOffline = activeBoard === 'offline';

    const setTxt = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    setTxt('lblBoardOffline', hi ? 'ऑफ़लाइन सेंटर बोर्ड' : 'Offline Center Board');
    setTxt('subBoardOffline', hi
      ? 'मासिक 5-टेस्ट · केवल ऑफ़लाइन 3D बैज · शुद्ध मेरिट'
      : 'Monthly 5-Tests · Offline-Only 3D Badges · Pure Merit');
    setTxt('lblBoardOnline', hi ? 'ऑनलाइन परीक्षा बोर्ड' : 'Online Exams Board');
    setTxt('subBoardOnline', hi
      ? 'प्रोग्राम व ऑनलाइन टेस्ट · केवल शुद्ध मेरिट'
      : 'Programme & Online Tests · Pure Merit Only');
    setTxt('lblTrophyGuideBtn', hi ? 'ऑफ़लाइन ट्रॉफी गाइड' : 'Offline Trophy Guide');
    setTxt('lblRefreshBtn', hi ? 'रिफ्रेश' : 'Refresh');

    const clarityText = $('lbBoardClarityText');
    const clarityPill = $('lbBoardClarityPill');
    if (clarityText) {
      clarityText.innerHTML = isOffline
        ? (hi
            ? '<strong>ऑफ़लाइन सेंटर मेरिट बोर्ड (सेक्टर 62, नोएडा):</strong> मासिक 5-टेस्ट के शुद्ध अंकों पर आधारित रैंकिंग। सभी <strong>3D गेमिंग अचीवमेंट बैज केवल ऑफ़लाइन छात्रों के लिए</strong> हैं।'
            : '<strong>Offline Center Merit Board (Sector 62, Noida):</strong> Pure-mark rankings from Monthly 5-Tests. All <strong>3D Gaming Achievement Badges are exclusively for Offline Center students</strong>.')
        : (hi
            ? '<strong>ऑनलाइन परीक्षा मेरिट बोर्ड:</strong> प्रकाशित प्रोग्राम व ऑनलाइन टेस्ट के शुद्ध अंकों पर आधारित रैंकिंग। <strong>3D अचीवमेंट बैज केवल ऑफ़लाइन छात्रों के लिए</strong> होते हैं (ऑनलाइन बोर्ड शुद्ध अंक व पोडियम रैंक दिखाता है)।'
            : '<strong>Online Exams Merit Board:</strong> Programme-based &amp; online test rankings by pure marks. <strong>3D Achievement Badges are for Offline Center students only</strong> — Online Board displays pure merit &amp; Top-3 podium ranks.');
    }
    if (clarityPill) {
      clarityPill.textContent = isOffline
        ? (hi ? 'केवल ऑफ़लाइन बैज' : 'Offline-Only Badges')
        : (hi ? 'शुद्ध ऑनलाइन मेरिट' : 'Pure Online Merit');
    }

    setTxt('lbPrivacyText', isOffline
      ? (hi
          ? 'गोपनीयता-सुरक्षित बोर्ड: रैंकिंग केवल शुद्ध अंकों व समान-अंक समान-रैंक (1, 1, 2) पर आधारित है। 3D अचीवमेंट बैज केवल ऑफ़लाइन सेंटर छात्रों के लिए हैं — किसी भी बैज पर टैप करके विवरण देखें। कोई फ़ोन नंबर या निजी ID प्रदर्शित नहीं होती।'
          : 'Privacy-First Board: Rankings are strictly pure-mark based with dense tie-ranking (1, 1, 2). 3D Achievement Badges are exclusively for Offline Center students — tap any badge for details & holder count. Zero phone numbers or personal IDs are displayed.')
      : (hi
          ? 'गोपनीयता-सुरक्षित ऑनलाइन बोर्ड: रैंकिंग केवल प्रकाशित ऑनलाइन परीक्षाओं के शुद्ध अंकों व समान-अंक समान-रैंक (1, 1, 2) पर आधारित है। कोई फ़ोन नंबर या निजी ID प्रदर्शित नहीं होती।'
          : 'Privacy-First Online Board: Rankings are strictly pure-mark based from published online assessments with dense tie-ranking (1, 1, 2). Zero phone numbers or personal IDs are displayed.'));
  }

  function syncFilterVisibility() {
    const isOffline = activeBoard === 'offline';
    const hideType = !isOffline || activeView === 'MAJOR_ONLY';
    if (typeSel) typeSel.classList.toggle('gpn-hidden', hideType);
    if (filtersRow) filtersRow.classList.toggle('is-online-mode', hideType);
  }

  function syncBoardButtonsUI() {
    const isOffline = activeBoard === 'offline';
    const offBtn = $('btnBoardOffline');
    const onBtn = $('btnBoardOnline');
    if (offBtn) {
      offBtn.classList.toggle('active', isOffline);
      offBtn.setAttribute('aria-selected', isOffline ? 'true' : 'false');
    }
    if (onBtn) {
      onBtn.classList.toggle('active', !isOffline);
      onBtn.setAttribute('aria-selected', !isOffline ? 'true' : 'false');
    }
    if (trophyBtn) trophyBtn.classList.toggle('gpn-hidden', !isOffline);
    syncFilterVisibility();
    syncBoardLanguage();
  }

  function renderViewTabs() {
    const hi = GPN.i18n.getLang() === 'hi';
    const tabs = BOARD_VIEWS[activeBoard];
    const wrap = $('lbViewTabs');
    if (!wrap) return;
    wrap.innerHTML = tabs.map((t) => (
      '<button type="button" class="gpn-tab-btn' + (t.key === activeView ? ' active' : '') +
        '" data-lbview="' + esc(t.key) + '" role="tab" aria-selected="' + (t.key === activeView ? 'true' : 'false') + '">' +
        esc(hi ? t.labelHi : t.labelEn) +
      '</button>'
    )).join('');

    wrap.querySelectorAll('[data-lbview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeView = btn.dataset.lbview;
        didInitialAutoFallback = true;
        if (activeView === 'CLASS_WISE' && clsSel) {
          clsSel.value = 'ALL';
        }
        syncFilterVisibility();
        renderViewTabs();
        loadBoard(false);
      });
    });
  }

  /* ==========================================================================
   * 03. PODIUM & SLEEK FULL-WIDTH STUDENT ROW BUILDERS
   * ========================================================================== */
  function buildPodiumHtml(rows, isOffline) {
    const top3 = rows.slice(0, 3);
    if (top3.length < 2) return '';
    return (
      '<div class="gpn-podium">' +
        top3.map((r, idx) => {
          const slotNum = idx + 1;
          const podUrl = G.getPodiumUrl(slotNum);
          const podBadges = isOffline && r.badges.length
            ? '<div class="lb-podium-badges">' +
                r.badges.slice(0, 3).map((b) => {
                  const popId = G.registerBadgePopup(Object.assign({}, b, { studentClass: r.className }));
                  return (
                    '<button type="button" class="lb-podium-badge-tap" data-bpop="' + esc(popId) + '" title="' + esc(b.title) + ' — Tap for details">' +
                      imgWithFallback(b.iconUrl, b.filename || b.badge_key, b.title, '') +
                    '</button>'
                  );
                }).join('') +
              '</div>'
            : '';
          return (
            '<div class="gpn-podium-slot rank-' + slotNum + '">' +
              imgWithFallback(podUrl, 'podium-rank-' + slotNum, 'Rank ' + r.rank, 'gpn-podium-ico') +
              '<div class="lb-podium-rank-lbl">Rank ' + esc(r.rank) + '</div>' +
              '<div class="gpn-podium-name">' + esc(r.displayName) + '</div>' +
              '<div class="gpn-muted gpn-text-xs">' + esc(r.className) + (r.schoolName ? (' &middot; ' + esc(r.schoolName)) : '') + '</div>' +
              '<div class="gpn-podium-score">' + esc(r.scorePct.toFixed(1)) + '%</div>' +
              '<div class="gpn-muted gpn-text-xs">' + esc(r.testsCount) + ' test(s)</div>' +
              podBadges +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  function buildRowsListHtml(rows, isOffline) {
    return (
      '<div class="gpn-row-list">' +
        rows.map((r) => {
          const isTop3 = r.rank >= 1 && r.rank <= 3;
          const rankBadge = isTop3
            ? imgWithFallback(G.getPodiumUrl(r.rank), 'podium-rank-' + r.rank, 'Rank ' + r.rank, 'gpn-r2-ico gpn-r2-ico-md gpn-r2-ico-cyan')
            : '<span class="gpn-badge gpn-badge-info gpn-text-sm">#' + esc(r.rank) + '</span>';

          const badgeStrip = isOffline && r.badges.length
            ? '<div class="gpn-badge-strip">' +
                r.badges.map((b) => {
                  const popId = G.registerBadgePopup(Object.assign({}, b, { studentClass: r.className }));
                  return (
                    '<button type="button" class="lb-badge-btn ' + G.tierClass(b.tier) + '" data-bpop="' + esc(popId) + '" title="Tap for badge details">' +
                      imgWithFallback(b.iconUrl, b.filename || b.badge_key, b.title, '') +
                      '<span>' + esc(b.shortTitle || b.title) + '</span>' +
                    '</button>'
                  );
                }).join('') +
              '</div>'
            : '';

          const rewardStrip = isOffline && r.rewards.length
            ? '<div class="gpn-badge-strip">' +
                r.rewards.map((rw) => {
                  const lbl = rw.reward_label || rw.label || 'Super-Rare Reward Unlocked';
                  const code = rw.coupon_code || rw.couponCode || '';
                  return code
                    ? '<span class="gpn-coupon-chip">' + esc(lbl) + ': <strong>' + esc(code) + '</strong></span>'
                    : '<span class="lb-reward-callout">' + esc(lbl) + '</span>';
                }).join('') +
              '</div>'
            : '';

          return (
            '<div class="gpn-row is-cyan">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-left">' +
                  '<div class="gpn-shrink-0">' + rankBadge + '</div>' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-row-title">' + esc(r.displayName) + '</span>' +
                      '<span class="gpn-badge ' + (r.rank === 1 ? 'gpn-badge-gold' : 'gpn-badge-info') + '">Rank ' + esc(r.rank) + '</span>' +
                    '</div>' +
                    '<div class="gpn-row-meta">' +
                      (r.className ? '<span>' + esc(r.className) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                      (r.schoolName ? '<span>' + esc(r.schoolName) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                      '<span>' + esc(r.testsCount) + ' Test(s)</span>' +
                      (r.examTitle ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(r.examTitle) + (r.examDate ? ' (' + esc(r.examDate) + ')' : '') + '</span>' : '') +
                    '</div>' +
                    badgeStrip +
                    rewardStrip +
                  '</div>' +
                '</div>' +
                '<div class="gpn-row-right">' +
                  '<span class="gpn-row-metric">' + esc(r.scorePct.toFixed(1)) + '%</span>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  /* ==========================================================================
   * 04. PAYLOAD RENDERER (FLAT + OBS-29 CLASS-WISE classGroups SECTIONS)
   * ========================================================================== */
  function extractClassSections(data, board) {
    if (activeView !== 'CLASS_WISE' || !data || !Array.isArray(data.classGroups)) return null;
    const sections = data.classGroups
      .map((g) => ({
        className: g.className || g.class_name || 'Class',
        rows: C.normalizeRows(g.leaderboard || g.students || g.rows || [], board)
      }))
      .filter((s) => s.rows.length > 0);
    return sections.length ? sections : [];
  }

  function renderBoardPayload(d, rows, sections, autoNote) {
    const body = $('lbBody');
    const ctxBar = $('lbContextBar');
    const isOffline = activeBoard === 'offline';
    G.resetBadgePopupRegistry();

    const metaBadge = $('lbMetaBadge');
    if (d.session && metaBadge) {
      metaBadge.textContent = 'Session ' + d.session + (d.updatedAt ? (' · ' + d.updatedAt) : '');
    }

    if (d.enabled === false) {
      body.innerHTML =
        '<div class="lb-empty-card">' +
          imgWithFallback(GPN.URLS.ICON_INFO_PRIVACY, 'info-privacy', 'Paused', 'gpn-r2-ico gpn-r2-ico-xl') +
          '<h2>Public Leaderboards Paused</h2>' +
          '<p class="gpn-muted gpn-m-0">Guided Path Noida has temporarily paused the public leaderboard display. Enrolled students can check their results inside the Student Portal.</p>' +
        '</div>';
      sweepBrokenImages(body);
      return;
    }

    const totalCount = sections && sections.length
      ? sections.reduce((sum, s) => sum + s.rows.length, 0)
      : rows.length;

    if (d.hasResults === false || !totalCount) {
      body.innerHTML =
        '<div class="lb-empty-card">' +
          imgWithFallback(GPN.URLS.ICON_TOPPERS, 'icon-toppers-leaderboard', 'Upcoming', 'gpn-r2-ico gpn-r2-ico-xl gpn-r2-ico-cyan') +
          '<h2>' + esc(d.emptyMessage || 'Upcoming Test Results') + '</h2>' +
          '<p class="gpn-muted gpn-m-0' + (isOffline ? ' gpn-mb-sm' : '') + '">' +
            (isOffline
              ? 'Offline Center Monthly 5-Test rankings appear here automatically as soon as evaluated scores are published.'
              : 'Online Programme &amp; Exam rankings appear here automatically as soon as evaluated online test results are published.') +
          '</p>' +
          (isOffline
            ? '<button type="button" class="gpn-btn gpn-btn-sm" id="btnEmptyOpenGuide">View Offline 3D Trophy Guide &raquo;</button>'
            : '') +
        '</div>';
      sweepBrokenImages(body);
      const eg = $('btnEmptyOpenGuide');
      if (eg) eg.addEventListener('click', G.openTrophyGuideModal);
      return;
    }

    const ctxParts = [];
    if (autoNote) ctxParts.push(autoNote);
    if (isOffline) {
      if (d.activeTestTitle) ctxParts.push('Latest Test: ' + d.activeTestTitle);
      if (d.activeMonth) ctxParts.push('Month: ' + d.activeMonth);
    } else if (activeView === 'CLASS_WISE' && d.minTestsApplied > 1) {
      ctxParts.push('Min ' + d.minTestsApplied + ' published online tests required');
    }
    if (sections && sections.length) {
      ctxParts.push(sections.length + ' Class Group(s) · ' + totalCount + ' student(s)');
    } else {
      ctxParts.push('Showing ' + totalCount + ' student(s)');
    }
    if (isOffline) ctxParts.push('Tap any 3D badge for details');
    ctxBar.textContent = ctxParts.join(' · ');
    ctxBar.classList.remove('gpn-hidden');

    if (sections && sections.length) {
      /* OBS-29: Independent per-class Rank 1, 2, 3 podium & row list sections */
      body.innerHTML = sections.map((sec) => (
        '<div class="gpn-sec-label">' + esc(sec.className) + '</div>' +
        buildPodiumHtml(sec.rows, isOffline) +
        buildRowsListHtml(sec.rows, isOffline)
      )).join('');
    } else {
      body.innerHTML = buildPodiumHtml(rows, isOffline) + buildRowsListHtml(rows, isOffline);
    }

    sweepBrokenImages(body);
    G.wireBadgePopups(body);
  }

  /* ==========================================================================
   * 05. LIVE BOARD LOADER & SMART INITIAL AUTO-FALLBACK
   * ========================================================================== */
  async function loadBoard(allowAutoFallback) {
    const tok = ++loadSeq;
    const body = $('lbBody');
    const ctxBar = $('lbContextBar');
    body.innerHTML = skeletonRows(4);
    ctxBar.classList.add('gpn-hidden');
    ctxBar.textContent = '';

    const clsVal = clsSel ? clsSel.value : 'ALL';
    const typeVal = typeSel ? typeSel.value : 'ALL';

    const res = await C.fetchBoardData(activeBoard, activeView, clsVal, typeVal, C.initLimit);
    if (tok !== loadSeq) return;
    if (!res || !res.ok || !res.data) {
      body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((res && res.error) || 'Could not load leaderboard right now.') + '</div>';
      return;
    }

    let d = res.data;
    let sections = extractClassSections(d, activeBoard);
    let rows = sections ? [] : C.normalizeRows(d, activeBoard);
    let hasData = sections ? sections.length > 0 : rows.length > 0;
    let autoNote = '';

    if (allowAutoFallback && !didInitialAutoFallback && !hasData && d.enabled !== false) {
      didInitialAutoFallback = true;
      const tryViews = activeBoard === 'offline'
        ? ['ALL_TIME', 'MAJOR_ONLY', 'CLASS_WISE']
        : ['SINGLE_TEST', 'CLASS_WISE'];

      for (let i = 0; i < tryViews.length; i++) {
        const vKey = tryViews[i];
        if (vKey === activeView) continue;
        const alt = await C.fetchBoardData(activeBoard, vKey, clsVal, typeVal, C.initLimit);
        if (tok !== loadSeq) return;
        if (alt && alt.ok && alt.data) {
          activeView = vKey;
          const altSec = extractClassSections(alt.data, activeBoard);
          const altRows = altSec ? [] : C.normalizeRows(alt.data, activeBoard);
          if ((altSec && altSec.length) || altRows.length) {
            d = alt.data;
            sections = altSec;
            rows = altRows;
            hasData = true;
            const vObj = BOARD_VIEWS[activeBoard].find((x) => x.key === vKey);
            autoNote = 'Auto-switched to ' + (vObj ? vObj.labelEn : vKey);
            syncFilterVisibility();
            renderViewTabs();
            break;
          }
          activeView = BOARD_VIEWS[activeBoard][0].key;
        }
      }

      if (!hasData && !C.explicitBoard && activeBoard === 'offline') {
        const onViews = ['BY_PROGRAMME', 'SINGLE_TEST'];
        for (let j = 0; j < onViews.length; j++) {
          const onRes = await C.fetchBoardData('online', onViews[j], clsVal, 'ALL', C.initLimit);
          if (tok !== loadSeq) return;
          if (onRes && onRes.ok && onRes.data) {
            const onRows = C.normalizeRows(onRes.data, 'online');
            if (onRows.length) {
              activeBoard = 'online';
              activeView = onViews[j];
              d = onRes.data;
              sections = null;
              rows = onRows;
              hasData = true;
              autoNote = 'Showing Online Exams Board (live results)';
              syncBoardButtonsUI();
              renderViewTabs();
              break;
            }
          }
        }
      }
    }

    if (activeBoard === 'offline') {
      const flatForCounts = sections ? sections.reduce((acc, s) => acc.concat(s.rows), []) : rows;
      G.absorbBadgeCounts(d, flatForCounts);
    }
    renderBoardPayload(d, rows, sections, autoNote);
  }

  function setBoard(board, allowAuto) {
    activeBoard = board === 'online' ? 'online' : 'offline';
    activeView = BOARD_VIEWS[activeBoard][0].key;
    syncBoardButtonsUI();
    renderViewTabs();
    loadBoard(Boolean(allowAuto));
  }

  /* ==========================================================================
   * 06. EVENT WIRING & INITIAL BOOT
   * ========================================================================== */
  const btnOff = $('btnBoardOffline');
  const btnOn = $('btnBoardOnline');
  const btnRef = $('btnLbRefresh');
  if (btnOff) btnOff.addEventListener('click', () => { didInitialAutoFallback = true; setBoard('offline', false); });
  if (btnOn) btnOn.addEventListener('click', () => { didInitialAutoFallback = true; setBoard('online', false); });
  if (trophyBtn) trophyBtn.addEventListener('click', G.openTrophyGuideModal);
  if (clsSel) clsSel.addEventListener('change', () => { didInitialAutoFallback = true; loadBoard(false); });
  if (typeSel) typeSel.addEventListener('change', () => { didInitialAutoFallback = true; loadBoard(false); });
  if (btnRef) btnRef.addEventListener('click', () => loadBoard(false));

  global.addEventListener('gpn:langchange', () => {
    syncBoardLanguage();
    renderViewTabs();
  });

  (async function init() {
    syncBoardLanguage();
    await G.loadBadgeCatalog();
    setBoard(activeBoard, true);
    sweepBrokenImages(document);
  })();
})(window);
