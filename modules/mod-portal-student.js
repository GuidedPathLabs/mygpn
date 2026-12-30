/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-portal-student.js
 * Role: Student Master Portal Main Controller & Home View
 * Companions:
 * - modules/mod-portal-student-docs.js      (window.GPN_PORTAL_STUDENT_DOCS)
 * - modules/mod-portal-student-academics.js (window.GPN_PORTAL_STUDENT_ACADEMICS)
 * - modules/mod-portal-student-views.js     (window.GPN_PORTAL_STUDENT_VIEWS)
 * Chat B Fixes Applied:
 * - Portal <-> E-Store state persistence: saves active Student Portal tab in
 *   sessionStorage before jumping to estore.html and restores it automatically
 *   when returning via Portal / Back to My Portal.
 * - Preserved all Wave 2 fixes: 4 honest button variants only (zero gold
 *   borders/orange ledges), strict ONLINE mode isolation (hide Offline Trend
 *   for pure ONLINE), student-scoped calendars, and Offline Trend Graph with
 *   compact test-by-test score list below.
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes.
 * Sections: home | academics | toppers | hubs | vault
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, statusBadge, toast, helpIcon,
    sweepBrokenImages, skeletonCards
  } = GPN.ui;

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

  async function ensureStudentCompanions(section) {
    if (!global.GPN_PORTAL_STUDENT_DOCS) {
      await loadCompanionScript('modules/mod-portal-student-docs.js');
    }
    if (section === 'academics' && !global.GPN_PORTAL_STUDENT_ACADEMICS) {
      await loadCompanionScript('modules/mod-portal-student-academics.js');
    }
    if ((section === 'toppers' || section === 'hubs' || section === 'vault') && !global.GPN_PORTAL_STUDENT_VIEWS) {
      await loadCompanionScript('modules/mod-portal-student-views.js');
    }
    return {
      DOCS: global.GPN_PORTAL_STUDENT_DOCS || null,
      ACAD: global.GPN_PORTAL_STUDENT_ACADEMICS || null,
      VIEWS: global.GPN_PORTAL_STUDENT_VIEWS || null
    };
  }

  /* ==========================================================================
   * 02. PORTAL <-> E-STORE SESSION STATE PERSISTENCE (ACTIVE TAB)
   * ========================================================================== */
  const PORTAL_STATE_KEY = 'gpn_portal_return_state';
  const PORTAL_STATE_TTL_MS = 6 * 60 * 60 * 1000;
  const VALID_STUDENT_SECTIONS = ['home', 'academics', 'toppers', 'hubs', 'vault'];

  let _bootRestoreChecked = false;
  let _estoreHookBound = false;
  let _lastPortalState = { userId: '', section: 'home' };

  function normalizeSection(sec) {
    const clean = String(sec || '').trim().toLowerCase();
    return VALID_STUDENT_SECTIONS.includes(clean) ? clean : 'home';
  }

  function readPortalReturnState(user) {
    try {
      const raw = global.sessionStorage.getItem(PORTAL_STATE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const uid = String((user && user.userId) || '').trim();
      if (parsed.role !== 'STUDENT' || (uid && String(parsed.userId || '').trim() !== uid)) {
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
        role: 'STUDENT',
        userId: String(parsed.userId || uid),
        section: normalizeSection(parsed.section),
        pendingRestore: Boolean(parsed.pendingRestore),
        ts: Number(parsed.ts || Date.now())
      };
    } catch (e) {
      return null;
    }
  }

  function savePortalReturnState(user, section, pendingRestore) {
    const uid = String((user && user.userId) || _lastPortalState.userId || '').trim();
    const sec = normalizeSection(section || _lastPortalState.section);
    _lastPortalState = { userId: uid, section: sec };
    try {
      global.sessionStorage.setItem(PORTAL_STATE_KEY, JSON.stringify({
        role: 'STUDENT',
        userId: uid,
        section: sec,
        childId: '',
        pendingRestore: Boolean(pendingRestore),
        ts: Date.now()
      }));
    } catch (e) {}
  }

  function markEstoreJump() {
    if (!_lastPortalState.userId) return;
    savePortalReturnState(
      { userId: _lastPortalState.userId },
      _lastPortalState.section,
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
   * 03. STALE-WHILE-REVALIDATE CACHE (90s TTL + WRITE INVALIDATION)
   * ========================================================================== */
  const CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);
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

  function getModes(user, studentObj) {
    const m = String((studentObj && studentObj.Mode) || '').toUpperCase();
    if (m === 'BOTH') return { hasOffline: true, hasOnline: true, isOnlineOnly: false };
    if (m === 'ONLINE') return { hasOffline: false, hasOnline: true, isOnlineOnly: true };
    if (m === 'OFFLINE') {
      const toggle = String((studentObj && studentObj.Online_Access_Toggle) || '').toUpperCase() === 'TRUE';
      return { hasOffline: true, hasOnline: toggle, isOnlineOnly: false };
    }
    const arr = Array.isArray(user && user.modes) ? user.modes.map((x) => String(x).toUpperCase()) : [];
    const hasOffline = arr.includes('OFFLINE') || !arr.includes('ONLINE');
    const hasOnline = arr.includes('ONLINE');
    return { hasOffline, hasOnline, isOnlineOnly: hasOnline && !hasOffline };
  }

  const sharedHelpers = {
    getModes,
    getCached,
    setCached,
    invalidateCache,
    savePortalState: (user, section, pendingRestore) => savePortalReturnState(user, section, pendingRestore),
    markEstoreJump
  };

  /* ==========================================================================
   * 04. ENTRY POINT & SECTION ROUTER
   * ========================================================================== */
  async function render(container, user, opts) {
    const section = normalizeSection((opts && opts.section) || 'home');
    const sid = user.userId;
    _renderToken++;
    const tok = _renderToken;
    const ctx = { tok, getToken: () => _renderToken, forceRefresh: Boolean(opts && opts.forceRefresh) };

    bindEstoreJumpHook();

    /* Restore saved Student Portal tab automatically when returning from E-Store */
    if (!_bootRestoreChecked) {
      _bootRestoreChecked = true;
      const savedState = readPortalReturnState(user);
      if (savedState && savedState.pendingRestore) {
        const rawHash = String(global.location.hash || '').replace(/^#/, '').trim().toLowerCase();
        const hasExplicitHash = Boolean(rawHash && VALID_STUDENT_SECTIONS.includes(rawHash));
        const targetSection = hasExplicitHash ? section : savedState.section;
        savePortalReturnState(user, targetSection, false);
        if (!hasExplicitHash && targetSection !== section && global.GPN_PORTAL && typeof global.GPN_PORTAL.openSection === 'function') {
          return global.GPN_PORTAL.openSection(targetSection);
        }
      }
    }

    savePortalReturnState(user, section, false);

    let companions;
    try {
      companions = await ensureStudentCompanions(section);
    } catch (err) {
      container.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((err && err.message) || 'Could not load Student Portal scripts.') + '</div>';
      return;
    }
    if (ctx.tok !== ctx.getToken()) return;

    const { DOCS, ACAD, VIEWS } = companions;
    if (!DOCS) {
      container.innerHTML = '<div class="gpn-alert gpn-alert-err">Student Portal document helper is unavailable. Please refresh the page.</div>';
      return;
    }

    if (section === 'academics') {
      if (!ACAD) {
        container.innerHTML = '<div class="gpn-alert gpn-alert-err">Academics view companion is unavailable. Please refresh.</div>';
        return;
      }
      return ACAD.renderAcademics(container, user, sid, ctx, DOCS, sharedHelpers);
    }
    if (section === 'toppers' || section === 'hubs' || section === 'vault') {
      if (!VIEWS) {
        container.innerHTML = '<div class="gpn-alert gpn-alert-err">Student views companion is unavailable. Please refresh.</div>';
        return;
      }
      if (section === 'toppers') return VIEWS.renderToppers(container, user, sid, ctx, DOCS, sharedHelpers);
      if (section === 'hubs') return VIEWS.renderHubs(container, ctx, DOCS, sharedHelpers);
      return VIEWS.renderVault(container, user, sid, ctx, DOCS, sharedHelpers);
    }
    return renderHome(container, user, sid, ctx, DOCS);
  }

  /* ==========================================================================
   * 05. SECTION 1: STUDENT HOME (MODE-ISOLATED TREND & QUICK ACCESS)
   * ========================================================================== */
  async function renderHome(el, user, sid, ctx, DOCS) {
    const { ICO, icoHtml, fmtDateSafe, resolveMasterBadge, tierClass } = DOCS;
    const cacheKey = 'home_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(bundle) {
      const stu = bundle.stu || {};
      const modes = getModes(user, stu);
      const notes = bundle.notes || [];
      const unreadNotes = notes.filter((n) => String(n.Status || '').toUpperCase() !== 'SEEN');
      const off = bundle.off || null;
      const on = bundle.on || null;
      const fee = bundle.fee || null;
      const lbRows = bundle.lbRows || [];

      const myLbRow = lbRows.find((r) => String(r.student_id || r.Student_ID || '').toUpperCase() === String(sid).toUpperCase());
      const myBadges = (modes.hasOffline && myLbRow && Array.isArray(myLbRow.badges))
        ? myLbRow.badges.map((b) => resolveMasterBadge(b)).filter(Boolean)
        : [];
      const myRewards = (modes.hasOffline && myLbRow && Array.isArray(myLbRow.rewards || myLbRow.claimable_rewards))
        ? (myLbRow.rewards || myLbRow.claimable_rewards)
        : [];

      /* Offline Trend Chart & Readable Test-by-Test Marks List (OFFLINE / BOTH only) */
      const offlineScores = (modes.hasOffline && off && Array.isArray(off.offlineScores))
        ? off.offlineScores.filter((x) => String(x.Absent_Flag || '').toUpperCase() !== 'TRUE')
        : [];
      const onlineResults = (modes.hasOnline && on && Array.isArray(on.results)) ? on.results : [];

      const trendPts = offlineScores.map((sc) => ({
        date: fmtDateSafe(sc.Test_Date || sc.Date || ''),
        label: sc.Test_Title || sc.Title || sc.Month_Label || 'Test',
        pct: Number(sc.Percentage ?? sc.Pct ?? 0),
        type: String(sc.Test_Type || 'MINOR').toUpperCase()
      }));

      const totalPublishedTests = offlineScores.length + onlineResults.length;
      const latestPct = offlineScores.length
        ? Math.round(Number(offlineScores[offlineScores.length - 1].Percentage ?? offlineScores[offlineScores.length - 1].Pct ?? 0))
        : (onlineResults.length ? Math.round(Number(onlineResults[0].Percentage ?? onlineResults[0].Pct ?? 0)) : null);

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

      const urgentHtml = [];
      if (modes.hasOnline && on && on.inactivityWarning) {
        urgentHtml.push('<div class="gpn-alert gpn-alert-warn"><strong>Account Activity Reminder:</strong> ' + esc(on.inactivityWarning.message) + '</div>');
      }
      if (modes.hasOnline && on && (on.examWindows || []).length) {
        const nextWin = on.examWindows[0];
        urgentHtml.push(
          '<div class="gpn-alert gpn-between">' +
            '<span><strong>Upcoming Online Exam:</strong> ' + esc(nextWin.Title) + ' &middot; ' + esc(fmtDateSafe(nextWin.Date)) + ' (' + esc(nextWin.Start_Time) + '&ndash;' + esc(nextWin.End_Time) + ' IST)</span>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnJumpExamHome">Open Exams &raquo;</button>' +
          '</div>'
        );
      }
      if (modes.hasOffline && fee && Number(fee.unpaidTotal) > 0) {
        urgentHtml.push(
          '<div class="gpn-alert gpn-alert-warn gpn-between">' +
            '<span><strong>Pending GPN Center Fees:</strong> ' + formatINR(fee.unpaidTotal) + '</span>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnJumpFeeHome">View &amp; Pay &raquo;</button>' +
          '</div>'
        );
      }

      const myBadgeStripHtml = myBadges.length
        ? '<div class="gpn-badge-strip gpn-mt-sm">' +
          myBadges.map((b, idx) =>
            '<button type="button" class="gpn-badge-chip ' + tierClass(b.tier) + ' btnStuBadgeTap" data-bidx="' + idx + '" title="Tap for badge details">' +
              icoHtml(b.iconUrl || ICO.star, b.filename || b.badge_key || 'badge-faculty-star', 'gpn-badge-thumb') +
              '<span>' + esc(b.shortTitle || b.title) + '</span>' +
            '</button>'
          ).join('') +
          '</div>'
        : '';

      const myRewardStripHtml = myRewards.length
        ? '<div class="gpn-badge-strip gpn-mt-sm">' +
          myRewards.map((rw) => {
            const code = rw.coupon_code || rw.couponCode || '';
            const lbl = rw.reward_label || rw.label || 'Unlocked Reward Coupon';
            return '<span class="gpn-coupon-chip">' + esc(lbl) + (code ? ': <strong>' + esc(code) + '</strong>' : '') + '</span>';
          }).join('') +
          '</div>'
        : '';

      const attObj = (off && off.attendance) || { percentage: 0, presentDays: 0, totalDays: 0 };
      const renderChart = typeof GPN.ui.renderSvgTrendChart === 'function'
        ? GPN.ui.renderSvgTrendChart
        : (() => '');

      el.innerHTML =
        '<div id="stuPushPromptHost"></div>' +

        '<div class="gpn-card is-spotlight gpn-mb">' +
          '<div class="gpn-between gpn-gap-md">' +
            '<div class="gpn-flex gpn-flex-1 gpn-minw-0 gpn-gap-md">' +
              icoHtml(ICO.student, 'student-portal', 'gpn-r2-ico-md') +
              '<div class="gpn-minw-0">' +
                '<h2 class="gpn-m-0 gpn-text-lg gpn-text-cyan">Namaste, ' + esc(stu.Student_Name || user.displayName) + '!</h2>' +
                '<div class="gpn-muted gpn-text-sm gpn-mt-xs">' +
                  esc(stu.Student_ID || sid) + ' &middot; ' + esc(stu.Class || '-') + ' &middot; ' + esc(stu.Mode || 'ONLINE') +
                  (stu.Batch_Name && modes.hasOffline ? ' &middot; ' + esc(stu.Batch_Name) : '') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex">' + statusBadge(stu.Student_Status || 'ACTIVE') + helpIcon('student-login') + '</div>' +
          '</div>' +
          myBadgeStripHtml +
          myRewardStripHtml +
          (unreadNotes.length
            ? unreadNotes.slice(0, 2).map((n) =>
                '<div class="gpn-alert gpn-alert-ok gpn-between gpn-mt-sm gpn-mb-0">' +
                  '<div><strong>Note from Parent:</strong> ' + esc(n.Message_Text || n.message_text || '') +
                    '<div class="gpn-muted gpn-text-xs">' + esc(fmtDateSafe(n.Sent_At || n.sent_at)) + '</div>' +
                  '</div>' +
                  '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnSeenNote" data-id="' + esc(n.Note_ID || n.note_id) + '">Mark Seen</button>' +
                '</div>'
              ).join('')
            : '') +
        '</div>' +

        urgentHtml.join('') +

        '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
          (modes.hasOffline && off
            ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Class Attendance</div><div class="gpn-kpi-value">' + esc(attObj.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(attObj.presentDays) + ' / ' + esc(attObj.totalDays) + ' classes</div></div>'
            : '') +
          (modes.hasOnline && on
            ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value gpn-text-gold">' + formatINR(on.walletBalance) + '</div><div class="gpn-kpi-sub">' + esc(on.walletStatus) + ' &middot; ' + (on.enrolments || []).length + ' programme(s)</div></div>'
            : '') +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Published Tests</div><div class="gpn-kpi-value">' + esc(totalPublishedTests) + '</div><div class="gpn-kpi-sub">' + (latestPct !== null ? ('Latest: ' + latestPct + '%') : 'Upcoming tests') + '</div></div>' +
        '</div>' +

        /* Offline Academic Trend strictly hidden for pure ONLINE students */
        (modes.hasOffline
          ? '<div class="gpn-card gpn-mb">' +
              '<div class="gpn-card-header"><h3 class="gpn-card-title">' + icoHtml(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>Performance Trend (Minor vs. Major)</span></h3></div>' +
              renderChart(trendPts) +
              scoreListHtml +
            '</div>'
          : (onlineResults.length
            ? '<div class="gpn-card gpn-mb">' +
                '<div class="gpn-card-header"><h3 class="gpn-card-title">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-sm') + '<span>Recent Online Exam Results</span></h3></div>' +
                '<div class="gpn-row-list">' +
                onlineResults.slice(0, 6).map((r) =>
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-title">' + esc(r.Test_Title || r.Title || 'Online Exam') + '</div>' +
                        '<div class="gpn-row-meta"><span>' + esc(fmtDateSafe(r.Test_Date || r.Date || '-')) + '</span><span class="gpn-row-dot">&middot;</span><span>Marks: <strong>' + esc(r.Marks_Obtained ?? r.Marks ?? 0) + '/' + esc(r.Max_Marks ?? r.Max ?? 0) + '</strong></span></div>' +
                      '</div>' +
                      '<div class="gpn-row-right"><span class="gpn-row-metric">' + esc(Math.round(Number(r.Percentage ?? r.Pct ?? 0))) + '%</span></div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
                '</div>' +
              '</div>'
            : '')) +

        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title gpn-mb">' + icoHtml(ICO.star, 'badge-faculty-star', 'gpn-r2-ico-sm') + '<span>Quick Access</span></h3>' +
          '<div class="gpn-grid gpn-grid-3">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" data-go="academics">' + icoHtml(modes.hasOffline ? ICO.batches : ICO.online, modes.hasOffline ? 'icon-batches' : 'icon-online-board', 'gpn-r2-ico-xs') + '<span>' + (modes.hasOffline ? 'Coaching &amp; Schedule' : 'Online Exams') + '</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" data-go="toppers">' + icoHtml(ICO.toppers, 'icon-toppers-leaderboard', 'gpn-r2-ico-xs') + '<span>Hall of Excellence</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" data-go="vault">' + icoHtml(ICO.vault, 'icon-vault', 'gpn-r2-ico-xs') + '<span>Receipts &amp; Vault</span></button>' +
            '<a class="gpn-btn gpn-btn-sm" href="./schedule.html">' + icoHtml(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-xs') + '<span>Live Schedule</span></a>' +
            '<a class="gpn-btn gpn-btn-sm" id="btnStuQuickStore" href="./estore.html">' + icoHtml(ICO.estore, 'estore-shop', 'gpn-r2-ico-xs') + '<span>GPN E-Store</span></a>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnStuProfQuick">' + icoHtml(ICO.profile, 'icon-profile', 'gpn-r2-ico-xs') + '<span>My Profile</span></button>' +
          '</div>' +
        '</div>';

      sweepBrokenImages(el);

      if (GPN.push && typeof GPN.push.renderPromptBar === 'function') {
        GPN.push.renderPromptBar(el.querySelector('#stuPushPromptHost'));
      }

      el.querySelectorAll('.btnStuBadgeTap').forEach((b) => {
        b.addEventListener('click', () => {
          const item = myBadges[Number(b.dataset.bidx)];
          if (item) DOCS.openStudentBadgeModal(item);
        });
      });

      el.querySelectorAll('.btnSeenNote').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('master.parentNotes.markSeen', { noteId: b.dataset.id });
          if (r.ok) {
            toast('Marked as Seen!', 'ok');
            invalidateCache(cacheKey);
            renderHome(el, user, sid, Object.assign({}, ctx, { forceRefresh: true }), DOCS);
          }
        });
      });

      el.querySelectorAll('[data-go]').forEach((b) => {
        b.addEventListener('click', () => {
          if (global.GPN_PORTAL) global.GPN_PORTAL.openSection(b.dataset.go);
        });
      });

      const jEx = el.querySelector('#btnJumpExamHome');
      if (jEx) jEx.addEventListener('click', () => global.GPN_PORTAL.openSection('academics'));
      const jFee = el.querySelector('#btnJumpFeeHome');
      if (jFee) jFee.addEventListener('click', () => global.GPN_PORTAL.openSection('vault'));
      const quickStore = el.querySelector('#btnStuQuickStore');
      if (quickStore) quickStore.addEventListener('click', markEstoreJump);
      const profBtn = el.querySelector('#btnStuProfQuick');
      if (profBtn) profBtn.addEventListener('click', () => GPN.openProfileModal());
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const stRes = await GPN.api('master.students.get', { studentId: sid });
    if (ctx.tok !== ctx.getToken()) return;
    if (!stRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(stRes.error) + '</div>'; return; }
    const stu = (stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);

    const [notesRes, offRes, onRes, feeRes, lbRes] = await Promise.all([
      GPN.api('master.parentNotes.list', { studentId: sid }),
      modes.hasOffline ? GPN.api('offline.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: 'ALL', limit: 100 }, { silentAuthRedirect: true }) : Promise.resolve({ ok: false })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      stu,
      notes: (notesRes.ok && notesRes.data && notesRes.data.notes) || [],
      off: (offRes.ok && offRes.data) || null,
      on: (onRes.ok && onRes.data) || null,
      fee: (feeRes.ok && feeRes.data) || null,
      lbRows: (lbRes && lbRes.ok && lbRes.data && Array.isArray(lbRes.data.leaderboard)) ? lbRes.data.leaderboard : []
    };
    setCached(cacheKey, fresh);
    setCached('stu_' + sid, stu);
    paint(fresh);
  }

  global.GPN_MODULES = global.GPN_MODULES || {};
  global.GPN_MODULES['portal-student'] = { render };
})(window);
