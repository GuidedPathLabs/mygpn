/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-portal-student-academics.js
 * Role: Student Portal Academics Companion
 *   - Mode-isolated Academics tab switcher (OFFLINE | ONLINE | BOTH)
 *   - Auto-selects Online Exams tab when arriving from Live/5-Min Spotlight
 *   - Offline Coaching: OBS-26 student-scoped 1-Tap Google Calendar / .ics,
 *     Upcoming Live Schedule / Batches, Monthly 5-Test Scores, Attendance &
 *     Leave Notice modal (OBS-16), Public R2 GPN Study Files with view tracking
 *   - Online Exams & Wallet (Handoff 52 World-Class Order):
 *     1. Live / Upcoming Exam Spotlight (30m red countdown, 5m auto-focus,
 *        <15m live entry / >=15m +3h backup window countdown)
 *     2. Available Online Assessments (active & unattempted only, zero Minor/Major)
 *     3. Published Online Results (clickable -> full Question-by-Question
 *        Result Breakdown Modal + Checked Answer Sheet PDF)
 *     4. Exam Wallet & Programme Requests
 *     5. Online Study Material (at bottom; collapsed when empty)
 *   - Full bilingual EN / हिन्दी coverage across Online Exams UI
 * Companion: modules/mod-portal-student-docs.js (window.GPN_PORTAL_STUDENT_DOCS)
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 *        4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_PORTAL_STUDENT_ACADEMICS
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, statusBadge, toast, helpIcon, contextualPolicyLinks,
    sweepBrokenImages, empty, skeletonCards
  } = GPN.ui;

  const isHindi = () => Boolean(GPN.i18n && typeof GPN.i18n.getLang === 'function' && GPN.i18n.getLang() === 'hi');

  let _acadCountdownTimer = null;

  function clearAcadCountdownTimer() {
    if (_acadCountdownTimer) {
      clearInterval(_acadCountdownTimer);
      _acadCountdownTimer = null;
    }
  }

  function formatExamModeLabel(rawMode, hi) {
    const m = String(rawMode || '').trim().toUpperCase();
    if (m === 'PDF_BOOK_UPLOAD') return hi ? 'PDF पेपर + उत्तर अपलोड' : 'PDF Paper & Upload';
    if (m === 'EMBEDDED_UPLOAD') return hi ? 'इन-ऐप अपलोड' : 'Answer Sheet Upload';
    if (m === 'GOOGLE_FORM') return hi ? 'गूगल फॉर्म' : 'Google Form';
    if (m === 'HYBRID') return hi ? 'हाइब्रिड परीक्षा' : 'Hybrid Exam';
    return hi ? 'इंटरैक्टिव फ़ील्ड्स' : 'Interactive Fields';
  }

  /* ==========================================================================
   * 01. ACADEMICS TAB SHELL (OFFLINE COACHING / ONLINE EXAMS & WALLET)
   * ========================================================================== */
  async function renderAcademics(el, user, sid, ctx, DOCS, helpers) {
    const { ICO, icoHtml } = DOCS;
    const { getModes, getCached, setCached } = helpers;
    const hi = isHindi();

    clearAcadCountdownTimer();

    let stu = getCached('stu_' + sid);
    if (!stu) {
      el.innerHTML = skeletonCards(3);
      const stRes = await GPN.api('master.students.get', { studentId: sid });
      if (ctx.tok !== ctx.getToken()) return;
      stu = (stRes.ok && stRes.data && stRes.data.student) || {};
      setCached('stu_' + sid, stu);
    }

    const modes = getModes(user, stu);
    const pendingFocus = typeof helpers.consumePendingExamFocus === 'function'
      ? helpers.consumePendingExamFocus()
      : null;

    let sub = (pendingFocus && modes.hasOnline)
      ? 'online'
      : (modes.hasOffline ? 'offline' : 'online');

    el.innerHTML =
      (modes.hasOffline && modes.hasOnline
        ? '<div class="gpn-tabs">' +
            '<button type="button" class="gpn-tab-btn' + (sub === 'offline' ? ' active' : '') + '" data-sub="offline">' + icoHtml(ICO.batches, 'icon-batches', 'gpn-r2-ico-xs') + '<span>' + (hi ? 'ऑफ़लाइन कोचिंग' : 'Offline Coaching') + '</span></button>' +
            '<button type="button" class="gpn-tab-btn' + (sub === 'online' ? ' active' : '') + '" data-sub="online">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-xs') + '<span>' + (hi ? 'ऑनलाइन परीक्षाएँ' : 'Online Exams &amp; Wallet') + '</span></button>' +
          '</div>'
        : '') +
      '<div id="acadBody">' + skeletonCards(3) + '</div>';

    sweepBrokenImages(el);
    const bodyEl = el.querySelector('#acadBody');

    el.querySelectorAll('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        if (sub === b.dataset.sub) return;
        sub = b.dataset.sub;
        clearAcadCountdownTimer();
        el.querySelectorAll('[data-sub]').forEach((x) => x.classList.toggle('active', x === b));
        loadSub(false, null);
      });
    });

    function loadSub(force, focusObj) {
      const subCtx = Object.assign({}, ctx, { forceRefresh: Boolean(force), examFocus: focusObj || null });
      if (sub === 'offline' && modes.hasOffline) return renderOfflineAcademics(bodyEl, sid, subCtx, DOCS, helpers);
      if (sub === 'online' && modes.hasOnline) return renderOnlineAcademics(bodyEl, user, sid, subCtx, DOCS, helpers);
      bodyEl.innerHTML = empty(hi ? 'आपके खाते के लिए कोई शैक्षणिक अनुभाग सक्रिय नहीं है।' : 'No academic section enabled for your account.');
    }
    loadSub(ctx.forceRefresh, pendingFocus);
  }

  /* ==========================================================================
   * 02. OFFLINE COACHING (OBS-26 STUDENT-SCOPED CALENDARS)
   * ========================================================================== */
  async function renderOfflineAcademics(el, sid, ctx, DOCS, helpers) {
    const { ICO, icoHtml, fmtDateSafe } = DOCS;
    const { getCached, setCached, invalidateCache } = helpers;
    const cacheKey = 'acad_off_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(bundle) {
      const d = bundle.d || {};
      const events = bundle.events || [];
      const pubCals = bundle.pubCals || [];
      const att = d.attendance || { percentage: 0, recent: [] };

      const addCalCardHtml = pubCals.length
        ? '<div class="gpn-card gpn-mb">' +
            '<div class="gpn-card-header">' +
              '<h3 class="gpn-card-title">' + icoHtml(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-sm') + '<span>1-Tap Add to My Calendar</span></h3>' +
              '<a class="gpn-btn gpn-btn-xs" href="./schedule.html">Full Schedule</a>' +
            '</div>' +
            '<p class="gpn-muted gpn-mt-0 gpn-mb-sm gpn-text-xs">Subscribe once to your teacher\'s calendar — all batch timing updates and extra classes sync automatically with phone reminders.</p>' +
            '<div class="gpn-row-list">' +
              pubCals.map((c) => {
                const gUrl = c.googleSubscribeUrl || c.google_subscribe_url || '';
                const iUrl = c.icsUrl || c.ics_url || '';
                return (
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-title">' + esc(c.title || c.Title || 'Faculty Schedule') + '</div>' +
                        '<div class="gpn-row-meta"><span>' + esc(c.subtitle || c.Subtitle || 'Live IST Class Calendar') + '</span></div>' +
                        '<div class="gpn-flex gpn-mt-sm gpn-gap-sm">' +
                          (gUrl ? '<a class="gpn-btn gpn-btn-primary gpn-btn-xs" href="' + esc(gUrl) + '" target="_blank" rel="noopener noreferrer">' + icoHtml(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-xs') + '<span>Add to Google Calendar</span></a>' : '') +
                          (iUrl ? '<a class="gpn-btn gpn-btn-xs" href="' + esc(iUrl) + '" target="_blank" rel="noopener noreferrer">Apple / Outlook (.ics)</a>' : '') +
                        '</div>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      const scheduleCardHtml = (events.length || (d.batches || []).length)
        ? '<div class="gpn-card is-spotlight gpn-mb">' +
            '<div class="gpn-card-header">' +
              '<h3 class="gpn-card-title">' + icoHtml(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-sm') + '<span>Upcoming Live Class Schedule</span></h3>' +
              '<a class="gpn-btn gpn-btn-xs" href="./schedule.html">Today IST</a>' +
            '</div>' +
            (events.length
              ? '<div class="gpn-row-list">' +
                  events.slice(0, 12).map((ev) =>
                    '<div class="gpn-cal-slot">' +
                      '<div class="gpn-cal-slot-title">' + esc(ev.title) + '</div>' +
                      '<div class="gpn-cal-slot-time">' + esc(ev.dateIst) + ' &middot; ' + esc(ev.startTimeIst) + (ev.endTimeIst ? ' &ndash; ' + esc(ev.endTimeIst) : '') + '</div>' +
                      (ev.teacherName || ev.calendarTitle ? '<div class="gpn-muted gpn-text-xs">' + esc(ev.teacherName || ev.calendarTitle) + '</div>' : '') +
                    '</div>'
                  ).join('') +
                '</div>'
              : '<div class="gpn-row-list">' +
                  (d.batches || []).map((b) =>
                    '<div class="gpn-row is-cyan"><div class="gpn-row-body"><div class="gpn-row-title">' + esc(b.Batch_Name) + '</div><div class="gpn-row-meta"><span>' + esc(b.Days_Schedule) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(b.Timing || '-') + '</span></div></div></div>'
                  ).join('') +
                '</div>') +
          '</div>'
        : '';

      el.innerHTML =
        addCalCardHtml +
        scheduleCardHtml +

        '<div class="gpn-card gpn-mb">' +
          '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>Offline Monthly 5-Test Scores (' + (d.offlineScores || []).length + ')</span></h3>' +
          ((d.offlineScores || []).length
            ? '<div class="gpn-row-list">' +
                d.offlineScores.slice().reverse().map((s) => {
                  const abs = String(s.Absent_Flag || '').toUpperCase() === 'TRUE';
                  const isMaj = String(s.Test_Type || '').toUpperCase() === 'MAJOR';
                  return (
                    '<div class="gpn-row ' + (abs ? 'is-err' : (isMaj ? 'is-ok' : 'is-cyan')) + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(s.Test_Title) + '</span>' + statusBadge(s.Test_Type) + '</div>' +
                          '<div class="gpn-row-meta"><span>' + esc(fmtDateSafe(s.Test_Date || s.Month_Label)) + '</span><span class="gpn-row-dot">&middot;</span><span>' + (abs ? 'ABSENT' : esc(s.Marks_Obtained) + '/' + esc(s.Max_Marks)) + '</span></div>' +
                        '</div>' +
                        '<div class="gpn-row-right">' + (abs ? '<span class="gpn-badge gpn-badge-err">ABS</span>' : '<span class="gpn-row-metric">' + esc(s.Percentage) + '%</span>') + '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>'
            : empty('No offline monthly test scores published yet.')) +
        '</div>' +

        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + icoHtml(ICO.attendance, 'icon-attendance', 'gpn-r2-ico-sm') + '<span>Attendance (' + esc(att.percentage) + '%) &amp; Leave Notice</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSubLeave">+ Leave Notice</button>' +
          '</div>' +
          ((att.recent || []).length
            ? '<div class="gpn-flex gpn-gap-sm">' +
                att.recent.slice(0, 20).map((a) =>
                  '<span class="gpn-badge ' + (a.Status === 'PRESENT' ? 'gpn-badge-ok' : a.Status === 'ABSENT' ? 'gpn-badge-err' : 'gpn-badge-warn') + '">' + esc(fmtDateSafe(a.Date)) + ': ' + esc(a.Status) + '</span>'
                ).join('') +
              '</div>'
            : empty('No attendance records yet.')) +
          ((d.leaveRequests || []).length
            ? '<div class="gpn-mt-sm gpn-text-sm"><strong>Recent Leave Notices:</strong> ' +
                d.leaveRequests.slice(0, 5).map((lv) => esc(fmtDateSafe(lv.From_Date)) + ' (' + esc(lv.Status) + ')').join(' &middot; ') +
              '</div>'
            : '') +
        '</div>' +

        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.files, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>GPN Study Files (' + (d.studyFiles || []).length + ')</span></h3>' +
          ((d.studyFiles || []).length
            ? '<div class="gpn-row-list">' +
                d.studyFiles.map((f) =>
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-title">' + esc(f.Title) + '</div>' +
                        '<div class="gpn-row-meta"><span>' + esc(f.Subject || f.Category) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(f.Class || 'All Classes') + '</span></div>' +
                        '<div class="gpn-flex gpn-mt-sm gpn-gap-sm">' +
                          (f.View_URL ? '<a class="gpn-btn gpn-btn-xs btnTrackSf" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.View_URL) + '" target="_blank" rel="noopener noreferrer">View</a>' : '') +
                          (f.Download_URL ? '<a class="gpn-btn gpn-btn-primary gpn-btn-xs btnTrackSf" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.Download_URL) + '" target="_blank" rel="noopener noreferrer">Download</a>' : '') +
                        '</div>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : empty('No study files uploaded for your class yet.')) +
        '</div>';

      sweepBrokenImages(el);

      el.querySelectorAll('.btnTrackSf').forEach((a) => {
        a.addEventListener('click', () => {
          GPN.api('offline.files.trackView', { fileId: a.dataset.fid }, { silentAuthRedirect: true });
        });
      });

      const lvBtn = el.querySelector('#btnSubLeave');
      if (lvBtn) {
        lvBtn.addEventListener('click', () => {
          const batchId = (d.batches && d.batches[0] && d.batches[0].Batch_ID) || '';
          DOCS.openLeaveNoticeModal(sid, batchId, () => {
            invalidateCache(cacheKey);
            renderOfflineAcademics(el, sid, Object.assign({}, ctx, { forceRefresh: true }), DOCS, helpers);
          });
        });
      }
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const [offRes, calRes, pubCalRes] = await Promise.all([
      GPN.api('offline.portalSummary', { studentId: sid }),
      GPN.api('offline.calendars.events', { studentId: sid, daysAhead: 14 }, { silentAuthRedirect: true }),
      GPN.api('offline.calendars.publicList', { studentId: sid }, { silentAuthRedirect: true })
    ]);
    if (ctx.tok !== ctx.getToken()) return;
    if (!offRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(offRes.error) + '</div>'; return; }

    const fresh = {
      d: offRes.data || {},
      events: (calRes.ok && calRes.data && calRes.data.events) || [],
      pubCals: (pubCalRes && pubCalRes.ok && pubCalRes.data && Array.isArray(pubCalRes.data.calendars)) ? pubCalRes.data.calendars : []
    };
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  /* ==========================================================================
   * 03. ONLINE EXAMS (SPOTLIGHT -> AVAILABLE -> PUBLISHED RESULTS -> WALLET -> MATERIAL)
   * ========================================================================== */
  async function renderOnlineAcademics(el, user, sid, ctx, DOCS, helpers) {
    const { ICO, icoHtml, fmtDateSafe } = DOCS;
    const { getCached, setCached, invalidateCache } = helpers;
    const cacheKey = 'acad_on_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function launchExamRoom(d, attByTest, testObj, wid) {
      if (!testObj) return;
      clearAcadCountdownTimer();
      if (global.GPN_PORTAL && typeof global.GPN_PORTAL.openExamRoom === 'function') {
        invalidateCache();
        global.GPN_PORTAL.openExamRoom({
          test: testObj,
          windowId: wid || undefined,
          existingAttempt: attByTest[String(testObj.Test_ID || testObj.testId || '').toUpperCase()] || null,
          policyNotice: d.policyNotice,
          refundsUrl: d.refundsUrl
        });
      }
    }

    function paint(d) {
      clearAcadCountdownTimer();
      const hi = isHindi();

      const attempts = Array.isArray(d.attempts) ? d.attempts : [];
      const windows = Array.isArray(d.windows || d.examWindows) ? (d.windows || d.examWindows) : [];
      const allTests = Array.isArray(d.tests) ? d.tests : [];
      const results = Array.isArray(d.results) ? d.results : [];
      const materials = Array.isArray(d.studyMaterials) ? d.studyMaterials : [];

      const attByTest = {};
      attempts.forEach((a) => {
        const tid = String(a.Test_ID || a.testId || a.test_id || '').toUpperCase();
        if (tid && !attByTest[tid]) attByTest[tid] = a;
      });
      const winByTest = {};
      windows.forEach((w) => {
        const tid = String(w.Test_ID || w.testId || '').toUpperCase();
        if (tid && !winByTest[tid]) winByTest[tid] = w;
      });

      const spotlight = typeof helpers.pickTopSpotlight === 'function'
        ? helpers.pickTopSpotlight(windows, attempts)
        : null;

      /* Active / Unattempted Online Assessments ONLY (exclude submitted/evaluated tests) */
      const availableTests = allTests.filter((t) => {
        const tid = String(t.Test_ID || t.testId || '').toUpperCase();
        const att = attByTest[tid];
        const attSt = att ? String(att.Status || att.status || '').toUpperCase() : '';
        const alreadySub = ['SUBMITTED', 'EVALUATED', 'PENDING_EVAL', 'AUTO_GRADED', 'PUBLISHED'].includes(attSt);
        const isOpen = ['AVAILABLE', 'ACTIVE', 'OPEN'].includes(String(t.Status || t.status || '').toUpperCase());
        return isOpen && !alreadySub;
      });

      /* Submitted / Awaiting Evaluation count (not yet published) */
      const pendingEvalCount = attempts.filter((a) => {
        const st = String(a.Status || a.status || '').toUpperCase();
        return ['SUBMITTED', 'PENDING_EVAL'].includes(st);
      }).length;

      const materialsHtml = materials.length
        ? '<div class="gpn-card">' +
            '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.privacy, 'info-privacy', 'gpn-r2-ico-sm') + '<span>' + (hi ? 'ऑनलाइन अध्ययन सामग्री' : 'Online Study Material') + ' (' + materials.length + ')</span></h3>' +
            '<div class="gpn-row-list">' +
              materials.map((m) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-title">' + esc(m.Title) + '</div>' +
                    '<div class="gpn-row-meta"><span>' + esc(m.Subject || m.Category) + (m.Description ? ' — ' + esc(m.Description) : '') + '</span></div>' +
                    '<div class="gpn-flex gpn-mt-sm gpn-gap-sm">' +
                      (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnDlOnlineMat" data-mid="' + esc(m.Material_ID) + '">' + (hi ? 'सुरक्षित डाउनलोड' : 'Secure Download') + '</button>' : '') +
                      (m.Demo_View_URL ? '<a class="gpn-btn gpn-btn-xs" href="' + esc(m.Demo_View_URL) + '" target="_blank" rel="noopener noreferrer">' + (hi ? 'फ्री प्रीव्यू' : 'Free Preview') + '</a>' : '') +
                    '</div>' +
                  '</div>' +
                '</div>'
              ).join('') +
            '</div>' +
          '</div>'
        : '<details class="gpn-card">' +
            '<summary class="gpn-card-title">' + icoHtml(ICO.privacy, 'info-privacy', 'gpn-r2-ico-sm') + '<span>' + (hi ? 'ऑनलाइन अध्ययन सामग्री (0)' : 'Online Study Material (0)') + '</span></summary>' +
            '<div class="gpn-mt-sm">' + empty(hi ? 'अभी कोई ऑनलाइन अध्ययन सामग्री अनलॉक नहीं है।' : 'No online study material unlocked yet.') + '</div>' +
          '</details>';

      el.innerHTML =
        /* 1. LIVE / UPCOMING EXAM SPOTLIGHT (TOP PRIORITY) */
        '<div id="acadSpotlightHost">' +
          (spotlight && typeof helpers.renderExamSpotlightHtml === 'function'
            ? helpers.renderExamSpotlightHtml(spotlight, { ctaId: 'btnAcadSpotlightAction', inAcademics: true })
            : '') +
        '</div>' +

        /* 2. AVAILABLE ONLINE ASSESSMENTS (ACTIVE & UNATTEMPTED ONLY — ZERO MINOR/MAJOR) */
        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-sm') + '<span>' + (hi ? 'उपलब्ध ऑनलाइन परीक्षाएँ' : 'Available Online Assessments') + ' (' + availableTests.length + ')</span></h3>' +
            (pendingEvalCount > 0 ? '<span class="gpn-badge gpn-badge-gold">' + pendingEvalCount + ' ' + (hi ? 'मूल्यांकन लंबित' : 'Awaiting Result') + '</span>' : '') +
          '</div>' +
          (availableTests.length
            ? '<div class="gpn-row-list">' +
                availableTests.map((t) => {
                  const tid = String(t.Test_ID || t.testId || '').toUpperCase();
                  const att = attByTest[tid];
                  const attSt = att ? String(att.Status || att.status || '').toUpperCase() : '';
                  const inProg = ['ISSUED', 'IN_PROGRESS', 'UNLOCKED'].includes(attSt);
                  const priceLbl = t.Prepaid_Included
                    ? (hi ? 'प्रीपेड शामिल (₹0)' : 'PREPAID INCLUDED (₹0)')
                    : (Number(t.Effective_Price) > 0 ? formatINR(t.Effective_Price) : (hi ? 'निःशुल्क' : 'FREE'));
                  const win = winByTest[tid];
                  const modeLbl = formatExamModeLabel(t.examMode || t.Exam_Mode || t.exam_mode, hi);
                  const isFocused = Boolean(ctx.examFocus && String(ctx.examFocus.testId || '').toUpperCase() === tid);

                  return (
                    '<div class="gpn-row ' + (isFocused || inProg ? 'is-ok' : 'is-cyan') + '" data-test-card="' + esc(tid) + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head">' +
                            '<span class="gpn-row-title">' + esc(t.Title || t.title) + '</span>' +
                            statusBadge(inProg ? 'IN_PROGRESS' : 'AVAILABLE') +
                          '</div>' +
                          '<div class="gpn-row-meta">' +
                            '<span>' + esc(tid) + '</span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + esc(modeLbl) + '</span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + esc(t.Total_Marks || t.maxMarks || 20) + ' ' + (hi ? 'अंक' : 'marks') + '</span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + esc(t.Duration_Min || t.durationMins || 60) + ' ' + (hi ? 'मिनट' : 'min') + '</span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span><strong>' + esc(priceLbl) + '</strong></span>' +
                          '</div>' +
                          '<div class="gpn-mt-sm">' +
                            '<button type="button" class="gpn-btn ' + (inProg ? 'gpn-btn-ok' : 'gpn-btn-primary') + ' gpn-btn-xs btnEnterExam" data-tid="' + esc(tid) + '" data-wid="' + esc((win && (win.Window_ID || win.windowId)) || '') + '">' +
                              (inProg ? (hi ? 'परीक्षा कक्ष जारी रखें »' : 'Resume Exam Room »') : (hi ? 'परीक्षा कक्ष में प्रवेश करें »' : 'Enter Exam Room »')) +
                            '</button>' +
                          '</div>' +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>'
            : empty(hi ? 'अभी कोई नई सक्रिय ऑनलाइन परीक्षा उपलब्ध नहीं है।' : 'No active unattempted online exams right now.')) +
        '</div>' +

        /* 3. PUBLISHED ONLINE RESULTS (DIRECTLY BELOW EXAMS — CLICKABLE BREAKDOWN) */
        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + icoHtml(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>' + (hi ? 'प्रकाशित ऑनलाइन परिणाम' : 'Published Online Results') + ' (' + results.length + ')</span></h3>' +
            '<span class="gpn-muted gpn-text-xs">' + (hi ? 'विवरण के लिए किसी भी परिणाम पर टैप करें' : 'Tap any result for full breakdown') + '</span>' +
          '</div>' +
          (results.length
            ? '<div class="gpn-row-list">' +
                results.map((r, rIdx) => {
                  const dt = fmtDateSafe(r.Published_At || r.publishedAt || r.Test_Date || r.Date || '-');
                  const subj = r.Subject || r.subject || '';
                  return (
                    '<button type="button" class="gpn-row is-ok is-clickable gpn-ta-left gpn-w-full btnAcadResultDetail" data-ridx="' + rIdx + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head">' +
                            '<span class="gpn-row-title">' + esc(r.Test_Title || r.testTitle || 'Online Exam') + '</span>' +
                            (subj ? '<span class="gpn-badge gpn-badge-info">' + esc(subj) + '</span>' : '') +
                            (r.hasCheckedPdf ? '<span class="gpn-badge gpn-badge-ok">' + (hi ? 'जाँची गई PDF' : 'Checked PDF') + '</span>' : '') +
                          '</div>' +
                          '<div class="gpn-row-meta">' +
                            '<span>' + esc(dt) + '</span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + (hi ? 'अंक:' : 'Marks:') + ' <strong>' + esc(r.Marks_Obtained ?? r.marksObtained ?? 0) + '/' + esc(r.Max_Marks ?? r.maxMarks ?? 0) + '</strong></span>' +
                            (r.Remarks || r.remarks ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(r.Remarks || r.remarks) + '</span>' : '') +
                          '</div>' +
                        '</div>' +
                        '<div class="gpn-row-right">' +
                          '<span class="gpn-row-metric">' + esc(Math.round(Number(r.Percentage ?? r.percentage ?? 0))) + '%</span>' +
                          '<span class="gpn-row-chev" aria-hidden="true">›</span>' +
                        '</div>' +
                      '</div>' +
                    '</button>'
                  );
                }).join('') +
              '</div>'
            : empty(hi ? 'अभी कोई ऑनलाइन परीक्षा परिणाम प्रकाशित नहीं हुआ है।' : 'No published online results yet.')) +
        '</div>' +

        /* 4. EXAM WALLET & PROGRAMME REQUESTS */
        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-between gpn-gap-md">' +
            '<div class="gpn-flex gpn-gap-md">' +
              icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-md') +
              '<div>' +
                '<div class="gpn-muted">' + (hi ? 'ऑनलाइन परीक्षा वॉलेट' : 'Online Exam Wallet') + ' ' + helpIcon('wallet') + '</div>' +
                '<div class="gpn-kpi-value gpn-text-gold">' + formatINR(d.walletBalance) + ' ' + statusBadge(d.walletStatus) + '</div>' +
                '<div class="gpn-muted gpn-text-xs">' + (hi ? 'सक्रिय प्रोग्राम:' : 'Active Programmes:') + ' ' +
                  ((d.enrolments || []).map((e) => esc(e.Programme_Name) + ' (' + esc(GPN.ui.humanLabel ? GPN.ui.humanLabel(e.Billing_Type) : e.Billing_Type) + ')').join(', ') || (hi ? 'ओपन क्लास एक्सेस' : 'Open Class Access')) +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnTopupWal">' + icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-xs') + '<span>' + (hi ? 'वॉलेट टॉप-अप' : 'Top Up via Razorpay') + '</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnReqProg">' + (hi ? 'प्रोग्राम अनुरोध' : 'Request Programme') + '</button>' +
            '</div>' +
          '</div>' +
          (d.walletStatus === 'HELD'
            ? '<div class="gpn-alert gpn-alert-err gpn-mt-sm">' + (hi ? 'वॉलेट होल्ड पर है — कृपया सशुल्क परीक्षा से पहले गाइडेड पाथ नोएडा कार्यालय से संपर्क करें।' : 'Wallet On Hold — Please contact Guided Path Noida office before attempting paid exams.') + '</div>'
            : '') +
          '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
        '</div>' +

        /* 5. ONLINE STUDY MATERIAL (AT BOTTOM, COLLAPSED WHEN EMPTY) */
        materialsHtml;

      sweepBrokenImages(el);

      const wireSpotlightBtn = () => {
        const spBtn = el.querySelector('#btnAcadSpotlightAction');
        if (!spBtn) return;
        spBtn.addEventListener('click', () => {
          const tid = String(spBtn.dataset.tid || '').toUpperCase();
          const wid = String(spBtn.dataset.wid || '');
          const testObj = allTests.find((x) => String(x.Test_ID || x.testId || '').toUpperCase() === tid);
          if (spBtn.dataset.direct === '1' && testObj) {
            launchExamRoom(d, attByTest, testObj, wid);
            return;
          }
          const card = el.querySelector('[data-test-card="' + tid + '"]');
          if (card) {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else if (testObj) {
            launchExamRoom(d, attByTest, testObj, wid);
          } else {
            toast(hi ? 'यह परीक्षा निर्धारित समय पर स्वतः अनलॉक होगी।' : 'This exam will unlock automatically at the scheduled time.', 'info');
          }
        });
      };
      wireSpotlightBtn();

      /* Live 1-second countdown ticker on Academics Spotlight */
      if (windows.length && typeof helpers.pickTopSpotlight === 'function') {
        let lastPhase = spotlight ? spotlight.phase : '';
        _acadCountdownTimer = setInterval(() => {
          if (ctx.tok !== ctx.getToken() || !document.body.contains(el)) {
            clearAcadCountdownTimer();
            return;
          }
          const liveSpot = helpers.pickTopSpotlight(windows, attempts, Date.now());
          const host = el.querySelector('#acadSpotlightHost');
          if (!host) return;
          if (!liveSpot) {
            if (host.innerHTML) host.innerHTML = '';
            return;
          }
          if (liveSpot.phase !== lastPhase) {
            lastPhase = liveSpot.phase;
            host.innerHTML = helpers.renderExamSpotlightHtml(liveSpot, { ctaId: 'btnAcadSpotlightAction', inAcademics: true });
            wireSpotlightBtn();
          } else {
            const valEl = host.querySelector('[data-gpn-cd-val]');
            if (valEl && typeof helpers.fmtCountdown === 'function') {
              valEl.textContent = helpers.fmtCountdown(liveSpot.countdownMs);
            }
          }
        }, 1000);
      }

      /* Scroll spotlight cleanly into view if auto-routed */
      if (ctx.examFocus) {
        const spHost = el.querySelector('#acadSpotlightHost');
        if (spHost && spHost.innerHTML) {
          try { global.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
        }
      }

      const topBtn = el.querySelector('#btnTopupWal');
      if (topBtn) {
        topBtn.addEventListener('click', () => {
          DOCS.openWalletTopUpModal(sid, () => {
            invalidateCache();
            renderOnlineAcademics(el, user, sid, Object.assign({}, ctx, { forceRefresh: true }), DOCS, helpers);
          });
        });
      }

      el.querySelectorAll('.btnEnterExam').forEach((b) => {
        b.addEventListener('click', () => {
          const tid = String(b.dataset.tid || '').toUpperCase();
          const testObj = allTests.find((x) => String(x.Test_ID || x.testId || '').toUpperCase() === tid);
          launchExamRoom(d, attByTest, testObj, b.dataset.wid || '');
        });
      });

      el.querySelectorAll('.btnAcadResultDetail').forEach((b) => {
        b.addEventListener('click', () => {
          const row = results[Number(b.dataset.ridx)];
          if (row && typeof helpers.openOnlineResultBreakdownModal === 'function') {
            helpers.openOnlineResultBreakdownModal(row, sid, fmtDateSafe);
          }
        });
      });

      el.querySelectorAll('.btnDlOnlineMat').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const sr = await GPN.api('online.material.signUrl', { materialId: b.dataset.mid, studentId: sid });
          b.disabled = false;
          if (sr.ok && sr.data && sr.data.url) {
            global.open(sr.data.url, '_blank', 'noopener');
            toast(
              (hi ? 'सुरक्षित डाउनलोड लिंक तैयार है (समय-सीमा ' : 'Secure download link ready (expires in ') +
              Math.round((sr.data.expiresInSeconds || 600) / 60) + (hi ? ' मिनट)।' : ' min).'),
              'ok'
            );
          } else {
            toast(sr.error || (hi ? 'डाउनलोड लिंक नहीं बन सका।' : 'Could not generate download link.'), 'err');
          }
        });
      });

      const reqBtn = el.querySelector('#btnReqProg');
      if (reqBtn) reqBtn.addEventListener('click', () => DOCS.openProgrammeRequestModal(sid));
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const res = await GPN.api('online.portalSummary', { studentId: sid });
    if (ctx.tok !== ctx.getToken()) return;
    if (!res.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const fresh = res.data || {};
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  global.GPN_PORTAL_STUDENT_ACADEMICS = {
    renderAcademics,
    renderOfflineAcademics,
    renderOnlineAcademics
  };
})(window);
