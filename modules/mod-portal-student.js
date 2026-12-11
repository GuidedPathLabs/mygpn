/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 4)
 * Module: portal-student (mod-portal-student.js)
 * Mode-Aware Student Portal (OFFLINE | ONLINE | BOTH):
 * - Sections: home | academics | toppers | hubs | vault
 * - Unread Parent Notes (❤️ Seen), Urgent Action Strip (90d Warning, Exam Windows, Fees)
 * - Pure-SVG Minor/Major Trend Graph, Live Calendars (Offline/Both), Leave Notices (LVxxxx)
 * - Online Programmes, Exam Windows, Private R2 Study Material (SMxxxx), Wallet Razorpay Top-Up,
 *   Programme Request Box (PRxxxx), Dual-Board Toppers, GPN Hubs, Pure-White Receipts & Report Vault.
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, helpIcon, contextualPolicyLinks,
    renderSvgTrendChart, printPureWhitePdf, imgWithFallback, sweepBrokenImages,
    loading, empty, skeletonCards
  } = GPN.ui;

  function getModes(user, studentObj) {
    const m = String((studentObj && studentObj.Mode) || '').toUpperCase();
    if (m === 'BOTH') return { hasOffline: true, hasOnline: true };
    if (m === 'ONLINE') return { hasOffline: false, hasOnline: true };
    if (m === 'OFFLINE') {
      const toggle = String((studentObj && studentObj.Online_Access_Toggle) || '').toUpperCase() === 'TRUE';
      return { hasOffline: true, hasOnline: toggle };
    }
    const arr = Array.isArray(user && user.modes) ? user.modes.map((x) => String(x).toUpperCase()) : [];
    const hasOffline = arr.includes('OFFLINE') || !arr.includes('ONLINE');
    const hasOnline = arr.includes('ONLINE');
    return { hasOffline, hasOnline };
  }

  function buildReceiptHtml(d) {
    const b = d.brand || {};
    const r = d.receipt || {};
    const s = d.student || {};
    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(b.logo || GPN.URLS.LOGO) + '" alt="GPN">' +
      '<div><h2>' + esc(b.name || 'Guided Path Noida') + ' — Official Fee Receipt</h2>' +
      '<div class="meta">Receipt: <strong>' + esc(r.Receipt_No) + '</strong> • Paid: ' + esc(r.Paid_At || '') + '</div></div></div></div>' +
      '<div class="box"><table><tbody>' +
      '<tr><th>Student</th><td><strong>' + esc(s.Student_Name || r.Student_Name) + '</strong> (' + esc(s.Student_ID || r.Student_ID) + ')</td><th>Class</th><td>' + esc(s.Class || r.Class || '-') + '</td></tr>' +
      '<tr><th>Fee Cycle</th><td>' + esc(r.Cycle_Label) + '</td><th>Amount Paid</th><td><strong>' + formatINR(r.Amount) + '</strong> (' + esc(r.Method || '-') + ')</td></tr>' +
      '</tbody></table></div>' +
      '<div class="box"><div class="meta">Official Refund Policy: <a href="' + esc(b.refundsUrl || GPN.URLS.REFUNDS) + '">' + esc(b.refundsUrl || GPN.URLS.REFUNDS) + '</a></div></div>'
    );
  }

  function buildReportCardHtml(d) {
    const b = d.brand || {};
    const st = d.student || {};
    const att = d.attendance || { total: 0, present: 0, pct: 0 };
    const offScores = Array.isArray(d.offlineScores) ? d.offlineScores : [];
    const onScores = Array.isArray(d.onlineScores) ? d.onlineScores : [];
    const trendPts = offScores.concat(onScores).map((sc) => ({
      label: sc.Date || sc.Month_Label || sc.Title,
      pct: Number(sc.Pct || 0),
      type: sc.Test_Type || 'MINOR'
    }));
    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(b.logo || GPN.URLS.LOGO) + '" alt="GPN">' +
      '<div><h2>' + esc(b.name || 'Guided Path Noida') + ' — Academic Report Card</h2>' +
      '<div class="meta">Session ' + esc(b.session || '2026-27') + ' • Generated: ' + esc(d.generatedAt || todayISTStr()) + '</div></div></div></div>' +
      '<div class="box"><table><tbody>' +
      '<tr><th>Student</th><td><strong>' + esc(st.Student_Name) + '</strong> (' + esc(st.Student_ID) + ')</td><th>Class</th><td>' + esc(st.Class) + ' (' + esc(st.Board || 'CBSE') + ')</td></tr>' +
      '<tr><th>Mode / Batch</th><td>' + esc(st.Mode) + (st.Batch_Name ? ' • ' + esc(st.Batch_Name) : '') + '</td><th>Attendance</th><td><strong>' + esc(att.present) + '/' + esc(att.total) + ' (' + esc(att.pct) + '%)</strong></td></tr>' +
      '</tbody></table></div>' +
      '<div class="box"><h3>Minor vs. Major Performance Trend</h3>' + renderSvgTrendChart(trendPts, { printMode: true }) + '</div>' +
      (offScores.length
        ? '<div class="box"><h3>Offline Center Monthly Tests</h3><table><thead><tr><th>Date</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          offScores.map((s) => '<tr><td>' + esc(s.Date) + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Test_Type) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
          '</tbody></table></div>'
        : '') +
      (onScores.length
        ? '<div class="box"><h3>Online Exam Results</h3><table><thead><tr><th>Date</th><th>Exam</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          onScores.map((s) => '<tr><td>' + esc(s.Date) + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Test_Type) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
          '</tbody></table></div>'
        : '')
    );
  }

  /* ==========================================================================
   * ENTRY POINT (Called by portal.html with { section })
   * ========================================================================== */
  async function render(container, user, opts) {
    const section = (opts && opts.section) || 'home';
    const sid = user.userId;
    container.innerHTML = skeletonCards(3);

    if (section === 'home') return renderHome(container, user, sid);
    if (section === 'academics') return renderAcademics(container, user, sid);
    if (section === 'toppers') return renderToppers(container, user, sid);
    if (section === 'hubs') return renderHubs(container);
    if (section === 'vault') return renderVault(container, user, sid);
    return renderHome(container, user, sid);
  }

  /* ==========================================================================
   * 1. FIVE-ZONE STUDENT APP HOME
   * ========================================================================== */
  async function renderHome(el, user, sid) {
    const initModes = getModes(user, null);
    const [stRes, notesRes, offRes, onRes, feeRes] = await Promise.all([
      GPN.api('master.students.get', { studentId: sid }),
      GPN.api('master.parentNotes.list', { studentId: sid }),
      initModes.hasOffline ? GPN.api('offline.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      initModes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      initModes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false })
    ]);

    if (!stRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(stRes.error) + '</div>'; return; }
    const stu = (stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);
    const notes = (notesRes.ok && notesRes.data && notesRes.data.notes) || [];
    const unreadNotes = notes.filter((n) => String(n.Status).toUpperCase() !== 'SEEN');
    const off = (offRes.ok && offRes.data) || null;
    const on = (onRes.ok && onRes.data) || null;
    const fee = (feeRes.ok && feeRes.data) || null;

    // Combine Minor/Major trend points across allowed modes
    const trendPts = [];
    if (modes.hasOffline && off && Array.isArray(off.offlineScores)) {
      off.offlineScores.filter((x) => String(x.Absent_Flag).toUpperCase() !== 'TRUE').forEach((sc) => {
        trendPts.push({ label: sc.Test_Date || sc.Month_Label || sc.Test_Title, pct: Number(sc.Percentage || 0), type: sc.Test_Type || 'MINOR' });
      });
    }
    if (modes.hasOnline && on && Array.isArray(on.results)) {
      on.results.slice().reverse().forEach((r) => {
        trendPts.push({ label: r.Test_Date || r.Test_Title, pct: Number(r.Percentage || 0), type: r.Test_Type || 'MINOR' });
      });
    }

    // Zone 2: Urgent Action Strip
    const urgentHtml = [];
    if (modes.hasOnline && on && on.inactivityWarning) {
      urgentHtml.push('<div class="gpn-alert gpn-alert-warn">⏳ <strong>Account Activity Reminder:</strong> ' + esc(on.inactivityWarning.message) + '</div>');
    }
    if (modes.hasOnline && on && (on.examWindows || []).length) {
      const nextWin = on.examWindows[0];
      urgentHtml.push(
        '<div class="gpn-alert gpn-between" style="border-color:rgba(34,211,238,0.5)">' +
        '<span>📝 <strong>Upcoming Online Exam:</strong> ' + esc(nextWin.Title) + ' • ' + esc(nextWin.Date) + ' (' + esc(nextWin.Start_Time) + '–' + esc(nextWin.End_Time) + ' IST)</span>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpExamHome">Open Exams →</button></div>'
      );
    }
    if (modes.hasOffline && fee && Number(fee.unpaidTotal) > 0) {
      urgentHtml.push(
        '<div class="gpn-alert gpn-alert-warn gpn-between">' +
        '<span>💰 <strong>Pending GPN Center Fees:</strong> ' + formatINR(fee.unpaidTotal) + '</span>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpFeeHome">View &amp; Pay →</button></div>'
      );
    }

    el.innerHTML =
      // Zone 1: Greeting + Unread Parent Note Banner
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
      '<div>' +
      '<h2 style="margin:0;font-size:1.22rem;color:var(--gpn-gold)">👋 Namaste, ' + esc(stu.Student_Name || user.displayName) + '!</h2>' +
      '<div class="gpn-muted" style="margin-top:3px">' + esc(stu.Student_ID) + ' • ' + esc(stu.Class) + ' • ' + esc(stu.Mode) + (stu.Batch_Name && modes.hasOffline ? ' • ' + esc(stu.Batch_Name) : '') + '</div>' +
      '</div>' +
      '<div class="gpn-flex">' + statusBadge(stu.Student_Status) + helpIcon('student-login') + '</div>' +
      '</div>' +
      (unreadNotes.length
        ? unreadNotes.slice(0, 2).map((n) =>
            '<div class="gpn-alert gpn-alert-ok gpn-between gpn-mt-sm" style="margin-bottom:0">' +
            '<div><strong>' + esc(n.Emoji || '❤️') + ' Note from Parent:</strong> ' + esc(n.Message_Text) + '<div class="gpn-muted" style="font-size:0.74rem">' + esc(n.Sent_At) + '</div></div>' +
            '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnSeenNote" data-id="' + esc(n.Note_ID) + '">❤️ Seen</button>' +
            '</div>'
          ).join('')
        : '') +
      '</div>' +

      // Zone 2: Urgent Action Strip
      urgentHtml.join('') +

      // Zone 3: Performance & Attendance Snapshot
      '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
      (modes.hasOffline && off
        ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Class Attendance</div><div class="gpn-kpi-value">' + esc(off.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(off.attendance.presentDays) + ' / ' + esc(off.attendance.totalDays) + ' classes</div></div>'
        : '') +
      (modes.hasOnline && on
        ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value" style="color:var(--gpn-gold)">' + formatINR(on.walletBalance) + '</div><div class="gpn-kpi-sub">' + esc(on.walletStatus) + ' • ' + (on.enrolments || []).length + ' programme(s)</div></div>'
        : '') +
      '<div class="gpn-kpi"><div class="gpn-kpi-label">Published Tests</div><div class="gpn-kpi-value">' + esc(trendPts.length) + '</div><div class="gpn-kpi-sub">' + (trendPts.length ? 'Latest: ' + Math.round(trendPts[trendPts.length - 1].pct) + '%' : 'Upcoming tests') + '</div></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📈 Performance Trend (Minor vs. Major)</h3></div>' +
      renderSvgTrendChart(trendPts) +
      '</div>' +

      // Zone 5: Quick Access Grid
      '<div class="gpn-card">' +
      '<h3 class="gpn-card-title" style="margin-bottom:10px">⚡ Quick Access</h3>' +
      '<div class="gpn-grid gpn-grid-3">' +
      '<button type="button" class="gpn-btn gpn-btn-primary" data-go="academics">' + (modes.hasOffline ? '📚 Coaching, Files &amp; Schedule' : '💻 Online Exams &amp; Material') + '</button>' +
      '<button type="button" class="gpn-btn gpn-btn-gold" data-go="toppers">🏆 Hall of Excellence</button>' +
      '<button type="button" class="gpn-btn gpn-btn-outline" data-go="vault">🧾 Receipts &amp; Report Vault</button>' +
      '<button type="button" class="gpn-btn gpn-btn-outline" data-go="hubs">🌐 GPN Hubs &amp; Channels</button>' +
      '<a class="gpn-btn gpn-btn-outline" href="./estore.html">🛒 Browse GPN E-Store</a>' +
      '<button type="button" class="gpn-btn gpn-btn-outline" id="btnStuProfQuick">👤 My Profile &amp; Password</button>' +
      '</div></div>';

    el.querySelectorAll('.btnSeenNote').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('master.parentNotes.markSeen', { noteId: b.dataset.id });
        if (r.ok) { toast('Marked as Seen ❤️', 'ok'); renderHome(el, user, sid); }
      });
    });
    el.querySelectorAll('[data-go]').forEach((b) => {
      b.addEventListener('click', () => { if (window.GPN_PORTAL) window.GPN_PORTAL.openSection(b.dataset.go); });
    });
    const jEx = el.querySelector('#btnJumpExamHome');
    if (jEx) jEx.addEventListener('click', () => window.GPN_PORTAL.openSection('academics'));
    const jFee = el.querySelector('#btnJumpFeeHome');
    if (jFee) jFee.addEventListener('click', () => window.GPN_PORTAL.openSection('vault'));
    el.querySelector('#btnStuProfQuick').addEventListener('click', () => GPN.openProfileModal());
  }

  /* ==========================================================================
   * 2. ACADEMICS: MODE-ISOLATED OFFLINE COACHING & ONLINE EXAMS
   * ========================================================================== */
  async function renderAcademics(el, user, sid) {
    const stRes = await GPN.api('master.students.get', { studentId: sid });
    const stu = (stRes.ok && stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);

    let sub = modes.hasOffline ? 'offline' : 'online';
    el.innerHTML =
      (modes.hasOffline && modes.hasOnline
        ? '<div class="gpn-tabs">' +
          '<button type="button" class="gpn-tab-btn active" data-sub="offline">🏫 Offline Coaching</button>' +
          '<button type="button" class="gpn-tab-btn" data-sub="online">💻 Online Exams &amp; Wallet</button>' +
          '</div>'
        : '') +
      '<div id="acadBody">' + skeletonCards(3) + '</div>';

    const bodyEl = el.querySelector('#acadBody');
    el.querySelectorAll('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        sub = b.dataset.sub;
        el.querySelectorAll('[data-sub]').forEach((x) => x.classList.toggle('active', x === b));
        loadSub();
      });
    });

    function loadSub() {
      if (sub === 'offline' && modes.hasOffline) return renderOfflineAcademics(bodyEl, sid);
      if (sub === 'online' && modes.hasOnline) return renderOnlineAcademics(bodyEl, user, sid);
      bodyEl.innerHTML = empty('No academic section enabled for your account.');
    }
    loadSub();
  }

  /* ---- 2A. OFFLINE COACHING (Strictly Hidden from ONLINE-Only Students) ---- */
  async function renderOfflineAcademics(el, sid) {
    el.innerHTML = skeletonCards(3);
    const [offRes, calRes] = await Promise.all([
      GPN.api('offline.portalSummary', { studentId: sid }),
      GPN.api('offline.calendars.events', { daysAhead: 14 }, { silentAuthRedirect: true })
    ]);
    if (!offRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(offRes.error) + '</div>'; return; }
    const d = offRes.data || {};
    const events = (calRes.ok && calRes.data && calRes.data.events) || [];

    el.innerHTML =
      // Live Class Schedule
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<h3 class="gpn-card-title" style="margin-bottom:8px">📅 Upcoming Live Class Schedule</h3>' +
      (events.length
        ? '<div class="gpn-grid gpn-grid-2">' +
          events.slice(0, 12).map((ev) =>
            '<div class="gpn-card" style="padding:10px;margin:0;border-left:4px solid ' + esc(ev.color || '#0891B2') + '">' +
            '<strong>' + esc(ev.title) + '</strong>' +
            '<div class="gpn-muted" style="font-size:0.8rem">' + esc(ev.dateIst) + ' • ' + esc(ev.startTimeIst) + (ev.endTimeIst ? ' – ' + esc(ev.endTimeIst) : '') + '</div>' +
            '<div class="gpn-muted" style="font-size:0.75rem">' + esc(ev.teacherName || ev.calendarTitle) + '</div></div>'
          ).join('') + '</div>'
        : ((d.batches || []).length
          ? '<div class="gpn-grid gpn-grid-2">' + d.batches.map((b) => '<div class="gpn-card" style="padding:10px;margin:0"><strong>' + esc(b.Batch_Name) + '</strong><div class="gpn-muted" style="font-size:0.8rem">' + esc(b.Days_Schedule) + ' • ' + esc(b.Timing || '-') + '</div></div>').join('') + '</div>'
          : empty('No scheduled classes found.'))) +
      '</div>' +

      // Offline Monthly 5-Test Scores
      '<div class="gpn-card gpn-mb">' +
      '<h3 class="gpn-card-title" style="margin-bottom:8px">📝 Offline Monthly 5-Test Scores (' + (d.offlineScores || []).length + ')</h3>' +
      ((d.offlineScores || []).length
        ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Date</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          d.offlineScores.slice().reverse().map((s) =>
            '<tr><td>' + esc(s.Test_Date || s.Month_Label) + '</td><td><strong>' + esc(s.Test_Title) + '</strong></td><td>' + statusBadge(s.Test_Type) + '</td><td>' + (String(s.Absent_Flag).toUpperCase() === 'TRUE' ? '<span class="gpn-badge gpn-badge-err">ABSENT</span>' : esc(s.Marks_Obtained) + '/' + esc(s.Max_Marks)) + '</td><td><strong>' + esc(s.Percentage) + '%</strong></td></tr>'
          ).join('') + '</tbody></table></div>'
        : empty('No offline monthly test scores published yet.')) +
      '</div>' +

      // Attendance & Leave Notice
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">✅ Attendance (' + esc(d.attendance.percentage) + '%) &amp; Leave Notice</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSubLeave">+ Submit Leave Notice</button></div>' +
      ((d.attendance.recent || []).length
        ? '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
          d.attendance.recent.slice(0, 20).map((a) => '<span class="gpn-badge ' + (a.Status === 'PRESENT' ? 'gpn-badge-ok' : a.Status === 'ABSENT' ? 'gpn-badge-err' : 'gpn-badge-warn') + '">' + esc(a.Date) + ': ' + esc(a.Status) + '</span>').join('') +
          '</div>'
        : empty('No attendance records yet.')) +
      ((d.leaveRequests || []).length
        ? '<div class="gpn-mt-sm" style="font-size:0.82rem"><strong>Recent Leave Notices:</strong> ' +
          d.leaveRequests.slice(0, 5).map((lv) => esc(lv.From_Date) + ' (' + esc(lv.Status) + ')').join(' • ') + '</div>'
        : '') +
      '</div>' +

      // Public R2 Study Files
      '<div class="gpn-card">' +
      '<h3 class="gpn-card-title" style="margin-bottom:8px">📚 GPN Study Files (' + (d.studyFiles || []).length + ')</h3>' +
      ((d.studyFiles || []).length
        ? '<div class="gpn-grid gpn-grid-2">' +
          d.studyFiles.map((f) =>
            '<div class="gpn-card" style="padding:11px;margin:0">' +
            '<div style="font-weight:800;color:#FFF">' + esc(f.Title) + '</div>' +
            '<div class="gpn-muted" style="font-size:0.78rem;margin:3px 0 8px">' + esc(f.Subject || f.Category) + ' • ' + esc(f.Class || 'All Classes') + '</div>' +
            '<div class="gpn-flex">' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm btnTrackSf" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.View_URL) + '" target="_blank" rel="noopener noreferrer">👁 View ↗</a>' +
            '<a class="gpn-btn gpn-btn-gold gpn-btn-sm btnTrackSf" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.Download_URL) + '" target="_blank" rel="noopener noreferrer">⬇ Download</a>' +
            '</div></div>'
          ).join('') + '</div>'
        : empty('No study files uploaded for your class yet.')) +
      '</div>';

    el.querySelectorAll('.btnTrackSf').forEach((a) => {
      a.addEventListener('click', () => { GPN.api('offline.files.trackView', { fileId: a.dataset.fid }, { silentAuthRedirect: true }); });
    });

    el.querySelector('#btnSubLeave').addEventListener('click', () => {
      const batchId = (d.batches && d.batches[0] && d.batches[0].Batch_ID) || '';
      openModal('📨 Submit Leave Notice',
        '<form id="frmLv">' +
        '<div class="gpn-form-row">' +
        '<div class="gpn-field"><label>From Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="lvFrom" value="' + esc(todayISTStr()) + '" required></div>' +
        '<div class="gpn-field"><label>To Date (dd-MMM-yyyy)</label><input class="gpn-input" id="lvTo" value="' + esc(todayISTStr()) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Reason *</label><textarea class="gpn-textarea" id="lvRea" rows="3" required minlength="3" placeholder="e.g. School exam / Family function / Fever"></textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Send Leave Notice</button></form>',
        { size: 'sm' }
      );
      document.getElementById('frmLv').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('offline.leaves.submit', {
          studentId: sid,
          batchId,
          fromDate: document.getElementById('lvFrom').value.trim(),
          toDate: document.getElementById('lvTo').value.trim(),
          reason: document.getElementById('lvRea').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Leave notice submitted!', 'ok'); renderOfflineAcademics(el, sid); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
  }

  /* ---- 2B. ONLINE EXAMS, WALLET (RAZORPAY ONLY), PRIVATE R2 MATERIAL & REQUEST BOX ---- */
  async function renderOnlineAcademics(el, user, sid) {
    el.innerHTML = skeletonCards(3);
    const res = await GPN.api('online.portalSummary', { studentId: sid });
    if (!res.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const d = res.data || {};
    const attByTest = {};
    (d.attempts || []).forEach((a) => { attByTest[a.Test_ID] = a; });

    el.innerHTML =
      // Exam Wallet Card (Razorpay Only)
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
      '<div>' +
      '<div class="gpn-muted">Online Exam Wallet ' + helpIcon('wallet') + '</div>' +
      '<div style="font-size:1.65rem;font-weight:800;color:var(--gpn-gold)">' + formatINR(d.walletBalance) + ' ' + statusBadge(d.walletStatus) + '</div>' +
      '<div class="gpn-muted" style="font-size:0.78rem">Active Programmes: ' + ((d.enrolments || []).map((e) => esc(e.Programme_Name) + ' (' + esc(e.Billing_Type) + ')').join(', ') || 'Open Class Access') + '</div>' +
      '</div>' +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-gold" id="btnTopupWal">➕ Top Up via Razorpay</button>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnReqProg">📬 Request Programme / Material</button>' +
      '</div></div>' +
      (d.walletStatus === 'HELD' ? '<div class="gpn-alert gpn-alert-err gpn-mt-sm">Wallet On Hold — Please contact Guided Path Noida office before attempting paid exams.</div>' : '') +
      '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
      '</div>' +

      // Available Online Exams (Strict Programme Lock)
      '<div class="gpn-card gpn-mb">' +
      '<h3 class="gpn-card-title" style="margin-bottom:10px">📝 Available Online Assessments (' + (d.tests || []).length + ')</h3>' +
      ((d.tests || []).length
        ? '<div class="gpn-grid gpn-grid-2">' +
          d.tests.map((t) => {
            const att = attByTest[t.Test_ID];
            const isOpen = String(t.Status).toUpperCase() === 'AVAILABLE';
            const priceLbl = t.Prepaid_Included ? 'PREPAID INCLUDED (₹0)' : (Number(t.Effective_Price) > 0 ? formatINR(t.Effective_Price) : 'FREE');
            const alreadySub = att && ['SUBMITTED', 'EVALUATED', 'PUBLISHED'].includes(String(att.Status).toUpperCase());
            const inProg = att && String(att.Status).toUpperCase() === 'ISSUED';

            return (
              '<div class="gpn-card" style="padding:13px;margin:0">' +
              '<div class="gpn-between" style="align-items:flex-start">' +
              '<div><strong>' + esc(t.Title) + '</strong><div class="gpn-muted" style="font-size:0.76rem">' + esc(t.Test_ID) + ' • ' + esc(t.Test_Type || 'MINOR') + ' • ' + esc(t.Exam_Mode) + '</div></div>' +
              statusBadge(alreadySub ? att.Status : t.Status) +
              '</div>' +
              '<div class="gpn-muted" style="font-size:0.8rem;margin:6px 0">🎯 ' + esc(t.Total_Marks) + ' marks • ⏱ ' + esc(t.Duration_Min) + ' min • 💰 <strong>' + esc(priceLbl) + '</strong></div>' +
              (isOpen && !alreadySub
                ? '<button type="button" class="gpn-btn ' + (inProg ? 'gpn-btn-warn' : 'gpn-btn-gold') + ' gpn-btn-sm btnEnterExam" data-tid="' + esc(t.Test_ID) + '">' + (inProg ? '▶ Resume Exam Room' : '🚀 Enter Exam Room') + '</button>'
                : '<span class="gpn-muted" style="font-size:0.78rem">' + (alreadySub ? '✅ Submitted (' + esc(att.Status) + ')' : 'Window currently ' + esc(t.Status)) + '</span>') +
              '</div>'
            );
          }).join('') + '</div>'
        : empty('No online exams available for your enrolled programmes yet.')) +
      '</div>' +

      // Online Study Material (SMxxxx — Private R2 + Public Demo)
      '<div class="gpn-card gpn-mb">' +
      '<h3 class="gpn-card-title" style="margin-bottom:10px">🔐 Online Study Material (' + (d.studyMaterials || []).length + ')</h3>' +
      ((d.studyMaterials || []).length
        ? '<div class="gpn-grid gpn-grid-2">' +
          d.studyMaterials.map((m) =>
            '<div class="gpn-card" style="padding:12px;margin:0">' +
            '<div style="font-weight:800;color:#FFF">' + esc(m.Title) + '</div>' +
            '<div class="gpn-muted" style="font-size:0.78rem;margin:3px 0 8px">' + esc(m.Subject || m.Category) + (m.Description ? ' — ' + esc(m.Description) : '') + '</div>' +
            '<div class="gpn-flex">' +
            (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnDlOnlineMat" data-mid="' + esc(m.Material_ID) + '">🔐 Secure Download</button>' : '') +
            (m.Demo_View_URL ? '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(m.Demo_View_URL) + '" target="_blank" rel="noopener noreferrer">👁 Free Preview ↗</a>' : '') +
            '</div></div>'
          ).join('') + '</div>'
        : empty('No online study material unlocked yet.')) +
      '</div>' +

      // Published Online Results
      '<div class="gpn-card">' +
      '<h3 class="gpn-card-title" style="margin-bottom:8px">📊 Published Online Results (' + (d.results || []).length + ')</h3>' +
      ((d.results || []).length
        ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Date</th><th>Exam</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          d.results.map((r) => '<tr><td>' + esc(r.Test_Date) + '</td><td><strong>' + esc(r.Test_Title) + '</strong></td><td>' + statusBadge(r.Test_Type) + '</td><td>' + esc(r.Marks_Obtained) + '/' + esc(r.Max_Marks) + '</td><td><strong style="color:var(--gpn-gold)">' + esc(r.Percentage) + '%</strong></td></tr>').join('') +
          '</tbody></table></div>'
        : empty('No published online results yet.')) +
      '</div>';

    // Top-Up Wallet via Razorpay
    el.querySelector('#btnTopupWal').addEventListener('click', () => {
      openModal('➕ Top Up Online Exam Wallet',
        '<form id="frmWalTop">' +
        '<div class="gpn-field"><label>Amount (INR, ₹10 – ₹50,000)</label><input class="gpn-input" type="number" min="10" max="50000" id="wtAmt" value="200" required></div>' +
        '<div class="gpn-flex gpn-mt-sm">' +
        [100, 200, 500, 1000].map((v) => '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnQuickW" data-v="' + v + '">₹' + v + '</button>').join('') +
        '</div>' +
        '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt">Proceed to Razorpay Checkout</button></form>',
        { size: 'sm' }
      );
      document.querySelectorAll('.btnQuickW').forEach((b) => b.addEventListener('click', () => { document.getElementById('wtAmt').value = b.dataset.v; }));
      document.getElementById('frmWalTop').addEventListener('submit', async (e) => {
        e.preventDefault();
        const amt = Number(document.getElementById('wtAmt').value || 0);
        closeModal(true);
        await GPN.payments.startCheckout(
          { flow: 'WALLET', gpnFlow: 'WALLET', studentId: sid, beneficiaryStudentId: sid, amount: amt },
          { onSuccess: () => renderOnlineAcademics(el, user, sid) }
        );
      });
    });

    // Enter Distraction-Free Exam Room (mod-portal-exam.js)
    el.querySelectorAll('.btnEnterExam').forEach((b) => {
      b.addEventListener('click', () => {
        const test = (d.tests || []).find((x) => x.Test_ID === b.dataset.tid);
        if (!test) return;
        if (window.GPN_PORTAL && typeof window.GPN_PORTAL.openExamRoom === 'function') {
          window.GPN_PORTAL.openExamRoom({
            test,
            existingAttempt: attByTest[test.Test_ID] || null,
            policyNotice: d.policyNotice,
            refundsUrl: d.refundsUrl
          });
        }
      });
    });

    // Download Private R2 Material (SMxxxx)
    el.querySelectorAll('.btnDlOnlineMat').forEach((b) => {
      b.addEventListener('click', async () => {
        b.disabled = true;
        const sr = await GPN.api('online.material.signUrl', { materialId: b.dataset.mid, studentId: sid });
        b.disabled = false;
        if (sr.ok && sr.data && sr.data.url) {
          window.open(sr.data.url, '_blank', 'noopener');
          toast('Secure download link ready (expires in ' + Math.round((sr.data.expiresInSeconds || 600) / 60) + ' min).', 'ok');
        } else {
          toast(sr.error || 'Could not generate download link.', 'err');
        }
      });
    });

    // Programme / Material Request Box (PRxxxx)
    el.querySelector('#btnReqProg').addEventListener('click', () => {
      openModal('📬 Request Programme / Material',
        '<form id="frmPrReq">' +
        '<div class="gpn-field"><label>Request Type</label><select class="gpn-select" id="prqType"><option value="PROGRAMME">Enrol in Online Programme</option><option value="MATERIAL">Request Study Material</option><option value="TEST">Request Specific Chapter Test</option></select></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Subject / Topic</label><input class="gpn-input" id="prqSub" placeholder="e.g. Class 10 Maths Board Test Series"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Message *</label><textarea class="gpn-textarea" id="prqMsg" rows="3" required minlength="4" placeholder="Tell GPN faculty what you need..."></textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Submit Request</button></form>',
        { size: 'sm' }
      );
      document.getElementById('frmPrReq').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('online.requests.submit', {
          studentId: sid,
          requestType: document.getElementById('prqType').value,
          subject: document.getElementById('prqSub').value.trim(),
          message: document.getElementById('prqMsg').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Request ' + r.data.Request_ID + ' sent to GPN Faculty!', 'ok'); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
  }

  /* ==========================================================================
   * 3. DUAL-BOARD HALL OF EXCELLENCE (MODE-AWARE)
   * ========================================================================== */
  async function renderToppers(el, user, sid) {
    const stRes = await GPN.api('master.students.get', { studentId: sid });
    const stu = (stRes.ok && stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);
    let board = modes.hasOffline ? 'offline' : 'online';

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🏆 GPN Hall of Excellence ' + helpIcon('leaderboard') + '</h3>' +
      '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="./leaderboard.html" target="_blank" rel="noopener noreferrer">Public View ↗</a></div>' +
      (modes.hasOffline && modes.hasOnline
        ? '<div class="gpn-tabs"><button type="button" class="gpn-tab-btn active" data-bd="offline">🏫 Offline Center Board</button><button type="button" class="gpn-tab-btn" data-bd="online">💻 Online Exams Board</button></div>'
        : '') +
      '<div id="topWrap">' + skeletonCards(2) + '</div>' +
      '</div>';

    async function loadBoard() {
      const wrap = el.querySelector('#topWrap');
      wrap.innerHTML = loading('Loading verified merit board...');
      const action = board === 'offline' ? 'offline.leaderboard' : 'online.leaderboard';
      const r = await GPN.api(action, { className: stu.Class || 'ALL', limit: 30 });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Rank</th><th>Student</th><th>Class</th><th>Tests</th><th>Avg %</th><th>Badges</th></tr></thead><tbody>' +
        rows.map((x) => {
          const isMe = String(x.Student_ID) === String(sid);
          return (
            '<tr' + (isMe ? ' style="background:rgba(250,204,21,0.12)"' : '') + '>' +
            '<td><span class="gpn-badge gpn-badge-gold">#' + esc(x.Rank) + '</span></td>' +
            '<td><strong>' + esc(x.Display_Name || x.Student_Name) + (isMe ? ' (You)' : '') + '</strong></td>' +
            '<td>' + esc(x.Class) + '</td><td>' + esc(x.Tests_Count) + '</td>' +
            '<td><strong style="color:var(--gpn-gold)">' + esc(x.Avg_Percentage) + '%</strong></td>' +
            '<td>' + (x.Auto_Badges || []).map((b) => '<span class="gpn-badge gpn-badge-info" style="margin:2px">' + esc(b) + '</span>').join('') + '</td></tr>'
          );
        }).join('') +
        '</tbody></table></div>';
    }

    el.querySelectorAll('[data-bd]').forEach((b) => {
      b.addEventListener('click', () => {
        board = b.dataset.bd;
        el.querySelectorAll('[data-bd]').forEach((x) => x.classList.toggle('active', x === b));
        loadBoard();
      });
    });
    loadBoard();
  }

  /* ==========================================================================
   * 4. GPN HUBS & CHANNELS
   * ========================================================================== */
  async function renderHubs(el) {
    el.innerHTML = skeletonCards(2);
    const r = await GPN.api('promos.hubs.list');
    const hubs = ((r.ok && r.data && r.data.hubs) || []).filter((h) => String(h.Status || 'ACTIVE').toUpperCase() === 'ACTIVE');
    hubs.sort((a, b) => (Number(a.Display_Order) || 99) - (Number(b.Display_Order) || 99));

    el.innerHTML =
      '<div class="gpn-card">' +
      '<h3 class="gpn-card-title" style="margin-bottom:10px">🌐 Guided Path Noida Hubs &amp; Official Channels</h3>' +
      (hubs.length
        ? '<div class="gpn-grid gpn-grid-2">' +
          hubs.map((h) =>
            '<a class="gpn-card" href="' + esc(h.URL) + '" target="_blank" rel="noopener noreferrer" style="padding:14px;margin:0;display:flex;align-items:center;gap:12px;text-decoration:none">' +
            imgWithFallback(h.Icon_URL || '', h.Platform || 'website', h.Title, '', 'style="width:48px;height:48px;border-radius:12px;object-fit:cover;flex-shrink:0"') +
            '<div><div style="font-weight:800;color:var(--gpn-gold)">' + esc(GPN.i18n.getLang() === 'hi' && h.Title_HI ? h.Title_HI : h.Title) + ' ↗</div>' +
            '<div class="gpn-muted" style="font-size:0.8rem">' + esc(h.Subtitle || '') + '</div></div></a>'
          ).join('') + '</div>'
        : empty('Official channels coming soon.')) +
      '</div>';
    sweepBrokenImages(el);
  }

  /* ==========================================================================
   * 5. RECEIPTS, FEES & PURE-WHITE REPORT VAULT (Zero Welcome Kit Temp-PW Exposure)
   * ========================================================================== */
  async function renderVault(el, user, sid) {
    el.innerHTML = skeletonCards(3);
    const stRes = await GPN.api('master.students.get', { studentId: sid });
    const stu = (stRes.ok && stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);

    const [feeRes, purRes] = await Promise.all([
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.myPurchases', { studentId: sid })
    ]);
    const fee = (feeRes.ok && feeRes.data) || { cycles: [], receipts: [], unpaidTotal: 0 };
    const purchases = (purRes.ok && purRes.data && purRes.data.purchases) || [];

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
      '<div><h3 class="gpn-card-title">🧾 Receipts &amp; Academic Report Vault</h3>' +
      '<div class="gpn-muted">Download official Pure-White A4 Report Cards, Fee Receipts, and E-Store Downloads.</div></div>' +
      '<button type="button" class="gpn-btn gpn-btn-gold" id="btnPrintStuRc">🖨️ Print Dual-Board Report Card PDF</button>' +
      '</div></div>' +

      (modes.hasOffline
        ? '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header"><h3 class="gpn-card-title">💰 GPN Center Fee Cycles ' + helpIcon('fees') + '</h3>' +
          '<span class="gpn-badge ' + (fee.unpaidTotal > 0 ? 'gpn-badge-warn' : 'gpn-badge-ok') + '">Pending: ' + formatINR(fee.unpaidTotal) + '</span></div>' +
          '<div class="gpn-mb">' + contextualPolicyLinks(['fees', 'refunds']) + '</div>' +
          ((fee.cycles || []).length
            ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Cycle</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
              fee.cycles.map((c) => {
                const paid = String(c.Payment_Status).toUpperCase() === 'PAID';
                const unpaid = String(c.Payment_Status).toUpperCase() === 'UNPAID';
                return (
                  '<tr><td><strong>' + esc(c.Cycle_Label) + '</strong></td><td>' + esc(c.Due_Date) + '</td><td><strong>' + formatINR(c.Cycle_Fee) + '</strong></td>' +
                  '<td>' + statusBadge(c.Payment_Status) + '</td>' +
                  '<td>' + (paid && c.Receipt_No
                    ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnStuRcp" data-rcp="' + esc(c.Receipt_No) + '">🖨️ Receipt</button>'
                    : (unpaid ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnStuPayFee" data-cid="' + esc(c.Cycle_ID) + '">💳 Pay Full Fee</button>' : '-')) +
                  '</td></tr>'
                );
              }).join('') + '</tbody></table></div>'
            : empty('No fee cycles generated yet.')) +
          '</div>'
        : '') +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📦 My E-Store Purchases (' + purchases.length + ')</h3>' +
      '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="./estore.html#purchases">Open Full E-Store →</a></div>' +
      (purchases.length
        ? purchases.map((o) =>
            '<div class="gpn-card" style="padding:11px;margin-bottom:8px">' +
            '<div class="gpn-between"><strong>' + esc(o.Order_ID) + ' • ' + esc(o.Order_Date) + '</strong><strong>' + formatINR(o.Amount_Paid) + '</strong></div>' +
            (o.Items || []).map((it) =>
              '<div class="gpn-between gpn-mt-sm" style="font-size:0.84rem"><span>' + esc(it.name) + '</span>' +
              (it.hasDownload ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnStuDl" data-oid="' + esc(o.Order_ID) + '" data-pid="' + esc(it.productId) + '">⬇ Download</button>' : '<span class="gpn-muted">' + esc(it.productType) + '</span>') +
              '</div>'
            ).join('') + '</div>'
          ).join('')
        : empty('No E-Store purchases yet.')) +
      '</div>';

    el.querySelector('#btnPrintStuRc').addEventListener('click', async () => {
      const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
      if (!r.ok) { toast(r.error || 'Could not build report card.', 'err'); return; }
      printPureWhitePdf('Report Card — ' + sid, buildReportCardHtml(r.data));
    });

    el.querySelectorAll('.btnStuRcp').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('reports.feeReceipt', { receiptNo: b.dataset.rcp });
        if (!r.ok) { toast(r.error || 'Receipt not found.', 'err'); return; }
        printPureWhitePdf('Receipt — ' + b.dataset.rcp, buildReceiptHtml(r.data));
      });
    });

    el.querySelectorAll('.btnStuPayFee').forEach((b) => {
      b.addEventListener('click', async () => {
        await GPN.payments.startCheckout(
          { flow: 'FEE', gpnFlow: 'FEE', cycleId: b.dataset.cid },
          { onSuccess: () => renderVault(el, user, sid) }
        );
      });
    });

    el.querySelectorAll('.btnStuDl').forEach((b) => {
      b.addEventListener('click', async () => {
        b.disabled = true;
        const r = await GPN.api('estore.download.signUrl', { orderId: b.dataset.oid, productId: b.dataset.pid });
        b.disabled = false;
        if (r.ok && r.data.url) window.open(r.data.url, '_blank', 'noopener');
        else toast(r.error || 'Download failed.', 'err');
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['portal-student'] = { render };
})();
