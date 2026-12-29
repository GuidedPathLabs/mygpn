/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/modules/mod-portal-student-academics.js
 * Role: Pass 3 (File 7) — Student Portal Academics Companion
 *   - Mode-isolated Academics tab switcher (OFFLINE | ONLINE | BOTH)
 *   - Offline Coaching: OBS-26 student-scoped 1-Tap Google Calendar / .ics,
 *     Upcoming Live Schedule / Batches, Monthly 5-Test Scores, Attendance &
 *     Leave Notice modal (OBS-16), Public R2 GPN Study Files with view tracking
 *   - Online Exams & Wallet: Exam Wallet balance + Razorpay Top-Up, Programme
 *     Requests, Scheduled Exam Windows, Online Assessments (Enter / Resume Exam
 *     Room with windowId handoff), Private R2 Material Downloads & Results
 * Companion: modules/mod-portal-student-docs.js (window.GPN_PORTAL_STUDENT_DOCS)
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 *   4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_PORTAL_STUDENT_ACADEMICS
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, statusBadge, toast, helpIcon, contextualPolicyLinks,
    sweepBrokenImages, empty, skeletonCards
  } = GPN.ui;

  /* ==========================================================================
   * 01. ACADEMICS TAB SHELL (OFFLINE COACHING / ONLINE EXAMS & WALLET)
   * ========================================================================== */
  async function renderAcademics(el, user, sid, ctx, DOCS, helpers) {
    const { ICO, icoHtml } = DOCS;
    const { getModes, getCached, setCached } = helpers;

    let stu = getCached('stu_' + sid);
    if (!stu) {
      el.innerHTML = skeletonCards(3);
      const stRes = await GPN.api('master.students.get', { studentId: sid });
      if (ctx.tok !== ctx.getToken()) return;
      stu = (stRes.ok && stRes.data && stRes.data.student) || {};
      setCached('stu_' + sid, stu);
    }

    const modes = getModes(user, stu);
    let sub = modes.hasOffline ? 'offline' : 'online';

    el.innerHTML =
      (modes.hasOffline && modes.hasOnline
        ? '<div class="gpn-tabs">' +
            '<button type="button" class="gpn-tab-btn active" data-sub="offline">' + icoHtml(ICO.batches, 'icon-batches', 'gpn-r2-ico-xs') + '<span>Offline Coaching</span></button>' +
            '<button type="button" class="gpn-tab-btn" data-sub="online">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-xs') + '<span>Online Exams &amp; Wallet</span></button>' +
          '</div>'
        : '') +
      '<div id="acadBody">' + skeletonCards(3) + '</div>';

    sweepBrokenImages(el);
    const bodyEl = el.querySelector('#acadBody');

    el.querySelectorAll('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        if (sub === b.dataset.sub) return;
        sub = b.dataset.sub;
        el.querySelectorAll('[data-sub]').forEach((x) => x.classList.toggle('active', x === b));
        loadSub(false);
      });
    });

    function loadSub(force) {
      const subCtx = Object.assign({}, ctx, { forceRefresh: Boolean(force) });
      if (sub === 'offline' && modes.hasOffline) return renderOfflineAcademics(bodyEl, sid, subCtx, DOCS, helpers);
      if (sub === 'online' && modes.hasOnline) return renderOnlineAcademics(bodyEl, user, sid, subCtx, DOCS, helpers);
      bodyEl.innerHTML = empty('No academic section enabled for your account.');
    }
    loadSub(ctx.forceRefresh);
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

      /* OBS-26: Calendar subscription card hidden when empty */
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

    /* OBS-26: Pass { studentId: sid } to calendars APIs so only assigned faculty calendars return */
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
   * 03. ONLINE EXAMS, WALLET, PRIVATE R2 MATERIAL & PROGRAMME REQUESTS
   * ========================================================================== */
  async function renderOnlineAcademics(el, user, sid, ctx, DOCS, helpers) {
    const { ICO, icoHtml, fmtDateSafe } = DOCS;
    const { getCached, setCached, invalidateCache } = helpers;
    const cacheKey = 'acad_on_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(d) {
      const attByTest = {};
      (d.attempts || []).forEach((a) => { if (!attByTest[a.Test_ID]) attByTest[a.Test_ID] = a; });
      const winByTest = {};
      (d.examWindows || []).forEach((w) => { if (!winByTest[w.Test_ID]) winByTest[w.Test_ID] = w; });

      el.innerHTML =
        '<div class="gpn-card is-spotlight gpn-mb">' +
          '<div class="gpn-between gpn-gap-md">' +
            '<div class="gpn-flex gpn-gap-md">' +
              icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-md') +
              '<div>' +
                '<div class="gpn-muted">Online Exam Wallet ' + helpIcon('wallet') + '</div>' +
                '<div class="gpn-kpi-value gpn-text-gold">' + formatINR(d.walletBalance) + ' ' + statusBadge(d.walletStatus) + '</div>' +
                '<div class="gpn-muted gpn-text-xs">Active Programmes: ' +
                  ((d.enrolments || []).map((e) => esc(e.Programme_Name) + ' (' + esc(GPN.ui.humanLabel ? GPN.ui.humanLabel(e.Billing_Type) : e.Billing_Type) + ')').join(', ') || 'Open Class Access') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnTopupWal">' + icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-xs') + '<span>Top Up via Razorpay</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnReqProg">Request Programme</button>' +
            '</div>' +
          '</div>' +
          (d.walletStatus === 'HELD'
            ? '<div class="gpn-alert gpn-alert-err gpn-mt-sm">Wallet On Hold — Please contact Guided Path Noida office before attempting paid exams.</div>'
            : '') +
          '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
        '</div>' +

        ((d.examWindows || []).length
          ? '<div class="gpn-card gpn-mb">' +
              '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-sm') + '<span>Scheduled Exam Windows (' + d.examWindows.length + ')</span></h3>' +
              '<div class="gpn-row-list">' +
                d.examWindows.map((w) =>
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(w.Title || w.Test_ID) + '</span><span class="gpn-badge gpn-badge-gold">' + esc(w.Window_ID) + '</span>' + statusBadge(w.Status || 'OPEN') + '</div>' +
                        '<div class="gpn-row-meta"><span>' + esc(fmtDateSafe(w.Date)) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(w.Start_Time) + ' &ndash; ' + esc(w.End_Time) + ' IST</span></div>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>' +
            '</div>'
          : '') +

        '<div class="gpn-card gpn-mb">' +
          '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-sm') + '<span>Available Online Assessments (' + (d.tests || []).length + ')</span></h3>' +
          ((d.tests || []).length
            ? '<div class="gpn-row-list">' +
                d.tests.map((t) => {
                  const att = attByTest[t.Test_ID];
                  const attSt = att ? String(att.Status || '').toUpperCase() : '';
                  const isOpen = ['AVAILABLE', 'ACTIVE', 'OPEN'].includes(String(t.Status || '').toUpperCase());
                  const priceLbl = t.Prepaid_Included ? 'PREPAID INCLUDED (₹0)' : (Number(t.Effective_Price) > 0 ? formatINR(t.Effective_Price) : 'FREE');
                  const alreadySub = ['SUBMITTED', 'EVALUATED', 'PUBLISHED'].includes(attSt);
                  const inProg = ['ISSUED', 'IN_PROGRESS', 'UNLOCKED'].includes(attSt);
                  const win = winByTest[t.Test_ID];
                  return (
                    '<div class="gpn-row ' + (isOpen && !alreadySub ? 'is-ok' : 'is-cyan') + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(t.Title) + '</span>' + statusBadge(alreadySub ? attSt : t.Status) + '</div>' +
                          '<div class="gpn-row-meta"><span>' + esc(t.Test_ID) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Test_Type || 'MINOR') + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Total_Marks) + ' marks</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Duration_Min) + ' min</span><span class="gpn-row-dot">&middot;</span><span><strong>' + esc(priceLbl) + '</strong></span></div>' +
                          '<div class="gpn-mt-sm">' +
                            (isOpen && !alreadySub
                              ? '<button type="button" class="gpn-btn ' + (inProg ? 'gpn-btn-ok' : 'gpn-btn-primary') + ' gpn-btn-xs btnEnterExam" data-tid="' + esc(t.Test_ID) + '" data-wid="' + esc((win && win.Window_ID) || '') + '">' + (inProg ? 'Resume Exam Room' : 'Enter Exam Room &raquo;') + '</button>'
                              : '<span class="gpn-muted gpn-text-xs">' + (alreadySub ? 'Submitted (' + esc(attSt) + ')' : 'Window currently ' + esc(t.Status)) + '</span>') +
                          '</div>' +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>'
            : empty('No online exams available for your enrolled programmes yet.')) +
        '</div>' +

        '<div class="gpn-card gpn-mb">' +
          '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.privacy, 'info-privacy', 'gpn-r2-ico-sm') + '<span>Online Study Material (' + (d.studyMaterials || []).length + ')</span></h3>' +
          ((d.studyMaterials || []).length
            ? '<div class="gpn-row-list">' +
                d.studyMaterials.map((m) =>
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-title">' + esc(m.Title) + '</div>' +
                      '<div class="gpn-row-meta"><span>' + esc(m.Subject || m.Category) + (m.Description ? ' — ' + esc(m.Description) : '') + '</span></div>' +
                      '<div class="gpn-flex gpn-mt-sm gpn-gap-sm">' +
                        (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnDlOnlineMat" data-mid="' + esc(m.Material_ID) + '">Secure Download</button>' : '') +
                        (m.Demo_View_URL ? '<a class="gpn-btn gpn-btn-xs" href="' + esc(m.Demo_View_URL) + '" target="_blank" rel="noopener noreferrer">Free Preview</a>' : '') +
                      '</div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : empty('No online study material unlocked yet.')) +
        '</div>' +

        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>Published Online Results (' + (d.results || []).length + ')</span></h3>' +
          ((d.results || []).length
            ? '<div class="gpn-row-list">' +
                d.results.map((r) =>
                  '<div class="gpn-row is-ok">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(r.Test_Title) + '</span>' + statusBadge(r.Test_Type) + '</div>' +
                        '<div class="gpn-row-meta"><span>' + esc(fmtDateSafe(r.Test_Date)) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(r.Marks_Obtained) + '/' + esc(r.Max_Marks) + '</span>' + (r.Remarks ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(r.Remarks) + '</span>' : '') + '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right"><span class="gpn-row-metric">' + esc(r.Percentage) + '%</span></div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : empty('No published online results yet.')) +
        '</div>';

      sweepBrokenImages(el);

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
          const test = (d.tests || []).find((x) => x.Test_ID === b.dataset.tid);
          if (!test) return;
          if (global.GPN_PORTAL && typeof global.GPN_PORTAL.openExamRoom === 'function') {
            invalidateCache();
            global.GPN_PORTAL.openExamRoom({
              test,
              windowId: b.dataset.wid || undefined,
              existingAttempt: attByTest[test.Test_ID] || null,
              policyNotice: d.policyNotice,
              refundsUrl: d.refundsUrl
            });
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
            toast('Secure download link ready (expires in ' + Math.round((sr.data.expiresInSeconds || 600) / 60) + ' min).', 'ok');
          } else {
            toast(sr.error || 'Could not generate download link.', 'err');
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
