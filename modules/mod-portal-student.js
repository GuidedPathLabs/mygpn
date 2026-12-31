/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-portal-student.js
 * Role: Student Master Portal Main Controller & Home View
 * Companions:
 *   - modules/mod-portal-student-docs.js      (window.GPN_PORTAL_STUDENT_DOCS)
 *   - modules/mod-portal-student-academics.js (window.GPN_PORTAL_STUDENT_ACADEMICS)
 *   - modules/mod-portal-student-views.js     (window.GPN_PORTAL_STUDENT_VIEWS)
 * Handoff 52 Fixes Applied:
 *   - Hides Live Class Schedule quick-access button for ONLINE-only students
 *   - Unmissable Live/Upcoming Exam Spotlight Card (.gpn-exam-spotlight) with
 *     live 1-second red countdown timer (starting 30 min prior), 5-min auto-
 *     routing to Online Exams entry (fresh login & already logged in), and
 *     Late Entry Rule (<15 min late -> live test; >=15 min late -> +3h backup
 *     window with its own live countdown)
 *   - Clickable Published Online Results opening full bilingual (EN/HI)
 *     Question-by-Question Result Breakdown Modal + Checked PDF viewer
 *   - Integrated GPN_NAV sessionStorage Back stack ({ tab }) restoration
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 *        4 honest button variants only (zero gold borders / orange ledges).
 * Sections: home | academics | toppers | hubs | vault
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, statusBadge, toast, helpIcon, openModal,
    sweepBrokenImages, skeletonCards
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
  const AUTO_ROUTED_PREFIX = 'gpn_exam_autorouted_';

  let _bootRestoreChecked = false;
  let _estoreHookBound = false;
  let _lastPortalState = { userId: '', section: 'home' };
  let _pendingExamFocus = null;
  let _homeCountdownTimer = null;

  function clearHomeCountdownTimer() {
    if (_homeCountdownTimer) {
      clearInterval(_homeCountdownTimer);
      _homeCountdownTimer = null;
    }
  }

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

    const nav = getNav();
    if (nav && typeof nav.setContext === 'function') {
      nav.setContext({ tab: sec, childId: '', role: 'STUDENT', userId: uid });
    }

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
   * 02B. LIVE/UPCOMING EXAM SPOTLIGHT ENGINE (30m / 5m / 15m LATE -> +3H BACKUP)
   * ========================================================================== */
  function fmtCountdown(ms) {
    const secTotal = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(secTotal / 3600);
    const mins = Math.floor((secTotal % 3600) / 60);
    const secs = secTotal % 60;
    const p2 = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${p2(hrs)}:${p2(mins)}:${p2(secs)}` : `${p2(mins)}:${p2(secs)}`;
  }

  function fmtIstClock(ms) {
    try {
      const d = new Date(ms);
      const ist = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
      const p2 = (n) => String(n).padStart(2, '0');
      return `${p2(ist.getHours())}:${p2(ist.getMinutes())} IST`;
    } catch (e) {
      return '';
    }
  }

  function parseWindowTs(win) {
    const sRaw = win.windowStart || win.Window_Start || '';
    const eRaw = win.windowEnd || win.Window_End || '';
    const subRaw = win.submissionEnd || win.Submission_End || '';
    const startMs = sRaw ? new Date(sRaw).getTime() : NaN;
    const endMs = eRaw ? new Date(eRaw).getTime() : NaN;
    const subMs = subRaw ? new Date(subRaw).getTime() : NaN;
    const gapHrs = Math.max(1, Number(win.gapHours || win.Gap_Hours || 3));
    const durMins = Math.max(10, Number(win.durationMins || win.Duration_Mins || 60));
    const effEndMs = !isNaN(endMs) ? endMs : (!isNaN(startMs) ? startMs + durMins * 60000 : NaN);
    const backupStartMs = !isNaN(startMs) ? startMs + gapHrs * 3600000 : NaN;
    const backupEndMs = !isNaN(backupStartMs) ? backupStartMs + durMins * 60000 : NaN;
    const hardEndMs = !isNaN(subMs) ? Math.max(subMs, backupEndMs || 0) : backupEndMs;
    return { startMs, endMs: effEndMs, backupStartMs, backupEndMs, hardEndMs, gapHrs, durMins };
  }

  /**
   * Computes live state for an exam window against current time:
   * - UPCOMING_CALM (>30m before start)
   * - COUNTDOWN_30M (5m..30m before start -> red countdown)
   * - ALERT_5M (0..5m before start -> red countdown + auto-focus)
   * - LIVE_OPEN (0..<15m after start, or in-progress attempt -> direct entry + auto-focus)
   * - BACKUP_WAIT (>=15m late for Window 1 -> automatically switches to +3h Backup Window countdown)
   * - BACKUP_ALERT_5M (0..5m before Backup Window)
   * - BACKUP_LIVE (0..<15m into Backup Window -> direct entry + auto-focus)
   * - EXPIRED (past late-entry cutoff on backup window)
   */
  function evaluateExamWindow(win, attempts, nowMs) {
    const now = nowMs || Date.now();
    const tid = String(win.testId || win.Test_ID || '').toUpperCase();
    const wid = String(win.windowId || win.Window_ID || '').toUpperCase();
    const att = (Array.isArray(attempts) ? attempts : []).find(
      (a) => String(a.testId || a.Test_ID || a.test_id || '').toUpperCase() === tid
    );
    const attStatus = att ? String(att.status || att.Status || '').toUpperCase() : '';
    const isCompleted = ['SUBMITTED', 'EVALUATED', 'PENDING_EVAL', 'AUTO_GRADED', 'PUBLISHED'].includes(attStatus);
    const isInProgress = ['UNLOCKED', 'IN_PROGRESS'].includes(attStatus);

    if (isCompleted) return null;

    const ts = parseWindowTs(win);
    if (isNaN(ts.startMs)) return null;

    const msToStart = ts.startMs - now;
    const msSinceStart = now - ts.startMs;
    const lateLimitMs = 15 * 60 * 1000;

    // If student already started and attempt is still open
    if (isInProgress && now < (ts.hardEndMs || (ts.endMs + 3600000))) {
      return {
        win, tid, wid, att, ts,
        phase: 'LIVE_OPEN',
        isLive: true,
        isBackup: false,
        isRedCountdown: true,
        shouldAutoRoute: true,
        canEnterNow: true,
        countdownMs: Math.max(0, (ts.endMs || now) - now),
        targetClock: fmtIstClock(ts.endMs)
      };
    }

    if (msToStart > 30 * 60 * 1000) {
      return {
        win, tid, wid, att, ts,
        phase: 'UPCOMING_CALM',
        isLive: false,
        isBackup: false,
        isRedCountdown: false,
        shouldAutoRoute: false,
        canEnterNow: false,
        countdownMs: msToStart,
        targetClock: fmtIstClock(ts.startMs)
      };
    }

    if (msToStart > 5 * 60 * 1000) {
      return {
        win, tid, wid, att, ts,
        phase: 'COUNTDOWN_30M',
        isLive: false,
        isBackup: false,
        isRedCountdown: true,
        shouldAutoRoute: false,
        canEnterNow: false,
        countdownMs: msToStart,
        targetClock: fmtIstClock(ts.startMs)
      };
    }

    if (msToStart > 0) {
      return {
        win, tid, wid, att, ts,
        phase: 'ALERT_5M',
        isLive: false,
        isBackup: false,
        isRedCountdown: true,
        shouldAutoRoute: true,
        canEnterNow: false,
        countdownMs: msToStart,
        targetClock: fmtIstClock(ts.startMs)
      };
    }

    // Window 1 started: < 15 min late -> direct entry into live test
    if (msSinceStart < lateLimitMs && now < ts.endMs) {
      return {
        win, tid, wid, att, ts,
        phase: 'LIVE_OPEN',
        isLive: true,
        isBackup: false,
        isRedCountdown: true,
        shouldAutoRoute: true,
        canEnterNow: true,
        countdownMs: Math.max(0, ts.endMs - now),
        targetClock: fmtIstClock(ts.endMs)
      };
    }

    // >= 15 min late -> automatically switch to +3-hour Backup Window
    const msToBackup = ts.backupStartMs - now;
    const msSinceBackup = now - ts.backupStartMs;

    if (msToBackup > 5 * 60 * 1000) {
      return {
        win, tid, wid, att, ts,
        phase: 'BACKUP_WAIT',
        isLive: false,
        isBackup: true,
        isRedCountdown: msToBackup <= 30 * 60 * 1000,
        shouldAutoRoute: false,
        canEnterNow: false,
        countdownMs: msToBackup,
        targetClock: fmtIstClock(ts.backupStartMs)
      };
    }

    if (msToBackup > 0) {
      return {
        win, tid, wid, att, ts,
        phase: 'BACKUP_ALERT_5M',
        isLive: false,
        isBackup: true,
        isRedCountdown: true,
        shouldAutoRoute: true,
        canEnterNow: false,
        countdownMs: msToBackup,
        targetClock: fmtIstClock(ts.backupStartMs)
      };
    }

    if (msSinceBackup < lateLimitMs && now < ts.backupEndMs) {
      return {
        win, tid, wid, att, ts,
        phase: 'BACKUP_LIVE',
        isLive: true,
        isBackup: true,
        isRedCountdown: true,
        shouldAutoRoute: true,
        canEnterNow: true,
        countdownMs: Math.max(0, ts.backupEndMs - now),
        targetClock: fmtIstClock(ts.backupEndMs)
      };
    }

    return null;
  }

  function pickTopSpotlight(windows, attempts, nowMs) {
    const list = (Array.isArray(windows) ? windows : [])
      .map((w) => evaluateExamWindow(w, attempts, nowMs))
      .filter(Boolean);
    if (!list.length) return null;

    const prio = (x) => {
      if (x.phase === 'LIVE_OPEN' || x.phase === 'BACKUP_LIVE') return 0;
      if (x.phase === 'ALERT_5M' || x.phase === 'BACKUP_ALERT_5M') return 1;
      if (x.phase === 'COUNTDOWN_30M') return 2;
      if (x.phase === 'BACKUP_WAIT') return 3;
      return 4;
    };
    list.sort((a, b) => prio(a) - prio(b) || a.countdownMs - b.countdownMs);
    return list[0];
  }

  function renderExamSpotlightHtml(spot, opts = {}) {
    if (!spot) return '';
    const hi = isHindi();
    const w = spot.win;
    const title = w.testTitle || w.Test_Title || w.title || w.Title || w.testId || 'Online Exam';
    const dur = spot.ts.durMins;
    const gap = spot.ts.gapHrs;
    const badgeCls = spot.isRedCountdown ? 'gpn-exam-countdown' : 'gpn-exam-countdown is-calm';
    const cardCls = 'gpn-exam-spotlight' + (spot.isLive ? ' is-live' : '') + (spot.isBackup ? ' is-backup' : '');

    let kicker = '';
    let subNote = '';
    let timerPrefix = '';
    let ctaLabel = '';

    if (spot.phase === 'LIVE_OPEN' || spot.phase === 'BACKUP_LIVE') {
      kicker = spot.isBackup
        ? (hi ? 'लाइव बैकअप विंडो — अभी प्रवेश करें' : 'LIVE BACKUP WINDOW — ENTER NOW')
        : (hi ? 'परीक्षा लाइव है — अभी शुरू करें' : 'EXAM LIVE NOW — ENTER IMMEDIATELY');
      timerPrefix = hi ? 'शेष समय' : 'Time Left';
      subNote = hi
        ? 'आप 15-मिनट प्रवेश सीमा के भीतर हैं। सीधे परीक्षा कक्ष में प्रवेश करें।'
        : 'You are within the 15-minute entry window. Proceed straight into the exam room.';
      ctaLabel = spot.att
        ? (hi ? 'परीक्षा जारी रखें »' : 'Resume Live Exam »')
        : (hi ? 'अभी परीक्षा शुरू करें »' : 'Enter Live Exam Now »');
    } else if (spot.phase === 'ALERT_5M' || spot.phase === 'BACKUP_ALERT_5M') {
      kicker = spot.isBackup
        ? (hi ? 'बैकअप परीक्षा 5 मिनट से कम में शुरू' : 'BACKUP EXAM STARTS IN UNDER 5 MIN')
        : (hi ? 'परीक्षा 5 मिनट से कम में शुरू हो रही है' : 'EXAM STARTING IN UNDER 5 MINUTES');
      timerPrefix = hi ? 'शुरू होने में' : 'Starts In';
      subNote = hi
        ? 'तैयार रहें — समय होते ही आप सीधे परीक्षा कक्ष में प्रवेश कर सकेंगे।'
        : 'Stay on this screen — entry unlocks automatically as the countdown hits 00:00.';
      ctaLabel = opts.inAcademics
        ? (hi ? 'परीक्षा निर्देश देखें »' : 'Open Exam Entry »')
        : (hi ? 'परीक्षा स्क्रीन पर जाएँ »' : 'Go to Exam Entry »');
    } else if (spot.phase === 'BACKUP_WAIT') {
      kicker = hi
        ? `मुख्य विंडो (≥15 मिनट देरी) समाप्त — +${gap} घंटे की बैकअप विंडो सक्रिय`
        : `MISSED MAIN ENTRY (≥15 MIN LATE) — +${gap}H BACKUP WINDOW ACTIVE`;
      timerPrefix = hi ? 'बैकअप शुरू' : 'Backup Starts In';
      subNote = hi
        ? `मुख्य विंडो में 15+ मिनट की देरी के कारण आपको स्वचालित रूप से ${spot.targetClock} की बैकअप विंडो में स्थानांतरित कर दिया गया है।`
        : `Because entry passed the 15-minute cutoff, you were automatically shifted to the +${gap}-hour backup window at ${spot.targetClock}.`;
      ctaLabel = hi ? 'बैकअप विंडो देखें »' : 'View Backup Window »';
    } else if (spot.phase === 'COUNTDOWN_30M') {
      kicker = hi ? 'आगामी परीक्षा — 30 मिनट से कम शेष' : 'UPCOMING EXAM — UNDER 30 MINUTES';
      timerPrefix = hi ? 'शुरू होने में' : 'Starts In';
      subNote = hi
        ? `निर्धारित समय: ${spot.targetClock} · अवधि: ${dur} मिनट · समय पर प्रवेश करें (<15 मिनट)।`
        : `Scheduled: ${spot.targetClock} · Duration: ${dur} mins · Enter within 15 mins of start.`;
      ctaLabel = hi ? 'परीक्षा अनुभाग खोलें »' : 'Open Exams Section »';
    } else {
      kicker = hi ? 'आगामी ऑनलाइन परीक्षा' : 'UPCOMING ONLINE EXAM';
      timerPrefix = hi ? 'शुरू होने में' : 'Starts In';
      subNote = hi
        ? `निर्धारित समय: ${spot.targetClock} · अवधि: ${dur} मिनट`
        : `Scheduled: ${spot.targetClock} · Duration: ${dur} mins`;
      ctaLabel = hi ? 'परीक्षा विवरण देखें »' : 'View Exam Details »';
    }

    const btnId = opts.ctaId || 'btnSpotlightExamAction';
    const showDirectStart = Boolean(opts.inAcademics && spot.canEnterNow);

    return (
      `<div class="${cardCls}" data-spotlight-wid="${esc(spot.wid)}" data-spotlight-tid="${esc(spot.tid)}">` +
        '<div class="gpn-exam-spotlight-head">' +
          '<div class="gpn-minw-0">' +
            `<div class="gpn-badge ${spot.isLive ? 'gpn-badge-ok' : 'gpn-badge-gold'}"><span class="gpn-live-dot"></span> ${esc(kicker)}</div>` +
            `<h3 class="gpn-m-0 gpn-mt-xs gpn-text-lg gpn-text-strong">${esc(title)}</h3>` +
          '</div>' +
          `<div class="${badgeCls}" data-gpn-cd-box="1">${esc(timerPrefix)}: <span data-gpn-cd-val="1">${esc(fmtCountdown(spot.countdownMs))}</span></div>` +
        '</div>' +
        `<div class="gpn-text-sm gpn-muted gpn-mb-sm">${esc(subNote)}</div>` +
        '<div class="gpn-between gpn-gap-sm">' +
          `<span class="gpn-text-xs gpn-text-cyan">${esc(w.className || w.Class || '')}${w.subject || w.Subject ? ' · ' + esc(w.subject || w.Subject) : ''} · ${esc(dur)} ${hi ? 'मिनट' : 'mins'}</span>` +
          `<button type="button" class="gpn-btn ${spot.isLive ? 'gpn-btn-ok' : 'gpn-btn-primary'} gpn-btn-sm" id="${esc(btnId)}" data-tid="${esc(spot.tid)}" data-wid="${esc(spot.wid)}" data-direct="${showDirectStart ? '1' : '0'}">${esc(ctaLabel)}</button>` +
        '</div>' +
      '</div>'
    );
  }

  function maybeAutoRouteToSpotlight(spot, section) {
    if (!spot || !spot.shouldAutoRoute) return false;
    if (document.body && document.body.classList.contains('exam-room-active')) return false;
    const key = AUTO_ROUTED_PREFIX + spot.wid + '_' + spot.phase;
    try {
      if (global.sessionStorage.getItem(key) === '1') return false;
      global.sessionStorage.setItem(key, '1');
    } catch (e) {}

    _pendingExamFocus = { windowId: spot.wid, testId: spot.tid, phase: spot.phase };
    if (section !== 'academics' && global.GPN_PORTAL && typeof global.GPN_PORTAL.openSection === 'function') {
      toast(
        isHindi()
          ? 'आपकी ऑनलाइन परीक्षा तैयार है — सीधे परीक्षा स्क्रीन पर ले जाया जा रहा है!'
          : 'Your Online Exam is live / starting within 5 minutes — routing to Exam Entry!',
        'info'
      );
      global.GPN_PORTAL.openSection('academics');
      return true;
    }
    return false;
  }

  /* ==========================================================================
   * 02C. CLICKABLE PUBLISHED ONLINE RESULT BREAKDOWN MODAL (EN + HI)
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
                  `<div class="gpn-muted gpn-text-xs">${hi ? 'आपका उत्तर' : 'Your Answer'}</div>` +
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
              `<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnStuDlCheckedPdf">${hi ? 'जाँची गई कॉपी देखें / डाउनलोड करें' : 'View / Download Checked PDF'}</button>` +
            '</div>' +
          '</div>'
        : '') +
      `<h4 class="gpn-mt-0 gpn-mb-sm gpn-text-cyan">${hi ? 'प्रश्न-वार विवरण' : 'Question-by-Question Review'}</h4>` +
      qListHtml;

    const dlBtn = bodyEl.querySelector('#btnStuDlCheckedPdf');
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
    markEstoreJump,
    evaluateExamWindow,
    pickTopSpotlight,
    renderExamSpotlightHtml,
    fmtCountdown,
    openOnlineResultBreakdownModal,
    consumePendingExamFocus: () => {
      const f = _pendingExamFocus;
      _pendingExamFocus = null;
      return f;
    }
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

    clearHomeCountdownTimer();
    bindEstoreJumpHook();

    /* Restore saved Student Portal tab automatically (from GPN_NAV or E-Store return) */
    if (!_bootRestoreChecked) {
      _bootRestoreChecked = true;
      const nav = getNav();
      const pendingNav = nav && typeof nav.consumePendingRestore === 'function' ? nav.consumePendingRestore() : null;
      const savedState = readPortalReturnState(user);
      const restoreSrc = (pendingNav && pendingNav.tab)
        ? { section: normalizeSection(pendingNav.tab), pendingRestore: true }
        : savedState;

      if (restoreSrc && restoreSrc.pendingRestore) {
        const rawHash = String(global.location.hash || '').replace(/^#/, '').trim().toLowerCase();
        const hasExplicitHash = Boolean(rawHash && VALID_STUDENT_SECTIONS.includes(rawHash));
        const targetSection = hasExplicitHash ? section : restoreSrc.section;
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
   * 05. SECTION 1: STUDENT HOME (EXAM SPOTLIGHT, MODE ISOLATION & BREAKDOWN)
   * ========================================================================== */
  async function renderHome(el, user, sid, ctx, DOCS) {
    const { ICO, icoHtml, fmtDateSafe, resolveMasterBadge, tierClass } = DOCS;
    const cacheKey = 'home_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(bundle) {
      clearHomeCountdownTimer();
      const stu = bundle.stu || {};
      const modes = getModes(user, stu);
      const hi = isHindi();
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

      const offlineScores = (modes.hasOffline && off && Array.isArray(off.offlineScores))
        ? off.offlineScores.filter((x) => String(x.Absent_Flag || '').toUpperCase() !== 'TRUE')
        : [];
      const onlineResults = (modes.hasOnline && on && Array.isArray(on.results)) ? on.results : [];
      const onlineWindows = (modes.hasOnline && on && Array.isArray(on.windows || on.examWindows))
        ? (on.windows || on.examWindows)
        : [];
      const onlineAttempts = (modes.hasOnline && on && Array.isArray(on.attempts)) ? on.attempts : [];

      const spotlight = modes.hasOnline ? pickTopSpotlight(onlineWindows, onlineAttempts) : null;
      if (spotlight && maybeAutoRouteToSpotlight(spotlight, 'home')) {
        return;
      }

      const trendPts = offlineScores.map((sc) => ({
        date: fmtDateSafe(sc.Test_Date || sc.Date || ''),
        label: sc.Test_Title || sc.Title || sc.Month_Label || 'Test',
        pct: Number(sc.Percentage ?? sc.Pct ?? 0),
        type: String(sc.Test_Type || 'MINOR').toUpperCase()
      }));

      const totalPublishedTests = offlineScores.length + onlineResults.length;
      const latestPct = offlineScores.length
        ? Math.round(Number(offlineScores[offlineScores.length - 1].Percentage ?? offlineScores[offlineScores.length - 1].Pct ?? 0))
        : (onlineResults.length ? Math.round(Number(onlineResults[0].Percentage ?? onlineResults[0].percentage ?? onlineResults[0].Pct ?? 0)) : null);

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

        '<div id="stuHomeSpotlightHost">' +
          (spotlight ? renderExamSpotlightHtml(spotlight, { ctaId: 'btnHomeSpotlightExam', inAcademics: false }) : '') +
        '</div>' +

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
          : '') +

        /* Clickable Published Online Results */
        (modes.hasOnline && onlineResults.length
          ? '<div class="gpn-card gpn-mb">' +
              '<div class="gpn-card-header"><h3 class="gpn-card-title">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-sm') + '<span>' + (hi ? 'प्रकाशित ऑनलाइन परीक्षा परिणाम' : 'Published Online Exam Results') + '</span></h3></div>' +
              '<div class="gpn-row-list">' +
                onlineResults.slice(0, 6).map((r, rIdx) => {
                  const dt = fmtDateSafe(r.Published_At || r.publishedAt || r.Test_Date || r.Date || '-');
                  return (
                    '<button type="button" class="gpn-row is-cyan is-clickable gpn-ta-left gpn-w-full btnStuResultDetail" data-ridx="' + rIdx + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-title">' + esc(r.Test_Title || r.testTitle || r.Title || 'Online Exam') + '</div>' +
                          '<div class="gpn-row-meta">' +
                            '<span>' + esc(dt) + '</span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + (hi ? 'अंक:' : 'Marks:') + ' <strong>' + esc(r.Marks_Obtained ?? r.marksObtained ?? r.Marks ?? 0) + '/' + esc(r.Max_Marks ?? r.maxMarks ?? r.Max ?? 0) + '</strong></span>' +
                            (r.hasCheckedPdf ? '<span class="gpn-row-dot">&middot;</span><span class="gpn-badge gpn-badge-ok">' + (hi ? 'जाँची गई PDF' : 'Checked PDF') + '</span>' : '') +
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

        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title gpn-mb">' + icoHtml(ICO.star, 'badge-faculty-star', 'gpn-r2-ico-sm') + '<span>Quick Access</span></h3>' +
          '<div class="gpn-grid gpn-grid-3">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" data-go="academics">' + icoHtml(modes.hasOffline ? ICO.batches : ICO.online, modes.hasOffline ? 'icon-batches' : 'icon-online-board', 'gpn-r2-ico-xs') + '<span>' + (modes.hasOffline ? 'Coaching &amp; Schedule' : 'Online Exams') + '</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" data-go="toppers">' + icoHtml(ICO.toppers, 'icon-toppers-leaderboard', 'gpn-r2-ico-xs') + '<span>Hall of Excellence</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" data-go="vault">' + icoHtml(ICO.vault, 'icon-vault', 'gpn-r2-ico-xs') + '<span>Receipts &amp; Vault</span></button>' +
            (modes.hasOffline
              ? '<a class="gpn-btn gpn-btn-sm" href="./schedule.html">' + icoHtml(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-xs') + '<span>Live Schedule</span></a>'
              : '') +
            '<a class="gpn-btn gpn-btn-sm" id="btnStuQuickStore" href="./estore.html">' + icoHtml(ICO.estore, 'estore-shop', 'gpn-r2-ico-xs') + '<span>GPN E-Store</span></a>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnStuProfQuick">' + icoHtml(ICO.profile, 'icon-profile', 'gpn-r2-ico-xs') + '<span>My Profile</span></button>' +
          '</div>' +
        '</div>';

      sweepBrokenImages(el);

      if (GPN.push && typeof GPN.push.renderPromptBar === 'function') {
        GPN.push.renderPromptBar(el.querySelector('#stuPushPromptHost'));
      }

      const wireSpotlightAction = () => {
        const spBtn = el.querySelector('#btnHomeSpotlightExam');
        if (spBtn) {
          spBtn.addEventListener('click', () => {
            _pendingExamFocus = { windowId: spBtn.dataset.wid, testId: spBtn.dataset.tid };
            if (global.GPN_PORTAL) global.GPN_PORTAL.openSection('academics');
          });
        }
      };
      wireSpotlightAction();

      /* Live 1-second countdown ticker + 5-min auto-route while already logged in */
      if (modes.hasOnline && onlineWindows.length) {
        let lastPhase = spotlight ? spotlight.phase : '';
        _homeCountdownTimer = setInterval(() => {
          if (ctx.tok !== ctx.getToken() || !document.body.contains(el)) {
            clearHomeCountdownTimer();
            return;
          }
          const liveSpot = pickTopSpotlight(onlineWindows, onlineAttempts, Date.now());
          const host = el.querySelector('#stuHomeSpotlightHost');
          if (!host) return;
          if (!liveSpot) {
            if (host.innerHTML) host.innerHTML = '';
            return;
          }
          if (maybeAutoRouteToSpotlight(liveSpot, 'home')) {
            clearHomeCountdownTimer();
            return;
          }
          if (liveSpot.phase !== lastPhase) {
            lastPhase = liveSpot.phase;
            host.innerHTML = renderExamSpotlightHtml(liveSpot, { ctaId: 'btnHomeSpotlightExam', inAcademics: false });
            wireSpotlightAction();
          } else {
            const valEl = host.querySelector('[data-gpn-cd-val]');
            if (valEl) valEl.textContent = fmtCountdown(liveSpot.countdownMs);
          }
        }, 1000);
      }

      el.querySelectorAll('.btnStuBadgeTap').forEach((b) => {
        b.addEventListener('click', () => {
          const item = myBadges[Number(b.dataset.bidx)];
          if (item) DOCS.openStudentBadgeModal(item);
        });
      });

      el.querySelectorAll('.btnStuResultDetail').forEach((b) => {
        b.addEventListener('click', () => {
          const row = onlineResults[Number(b.dataset.ridx)];
          if (row) openOnlineResultBreakdownModal(row, sid, fmtDateSafe);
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
