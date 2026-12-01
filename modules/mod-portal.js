/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — Unified Student, Parent & Customer Portal Modules
 * Registers: portal-home, portal-offline, portal-online, portal-purchases,
 *            portal-leaderboard
 * Covers: Razorpay Fee & Wallet Pay (No Cash #7), Batch Timings (#12),
 * Welcome Kit PDF (#13), Zero Offline Tests (#24), Podium Leaderboard (#25),
 * Embedded Exam Room with Non-Expiring Drive Upload, Accidental Close Blocker
 * & Explicit Final Submit (#27), Wallet Hold Notice (#31), My Purchases with
 * Expiring Private R2 Signed Download Links (#35, #37), Non-Student Customer
 * Sandbox (U0001+ #36).
 * ============================================================================ */

(function () {
  'use strict';

  const { esc, formatINR, statusBadge, classOptions, toast, openModal, closeModal, printHtml, printWelcomeKit, loading, empty } = GPN.ui;

  let activeChildId = '';
  let examTimerHandle = null;
  let examRoomActive = false;

  window.addEventListener('beforeunload', (e) => {
    if (examRoomActive) {
      e.preventDefault();
      e.returnValue = 'Your online exam room is still open. Are you sure you want to leave?';
    }
  });

  function resolveStudentId(user) {
    if (!user) return '';
    if (user.role === 'STUDENT') return user.userId;
    if (user.role === 'PARENT') {
      const kids = Array.isArray(user.linkedStudentIds) ? user.linkedStudentIds : [];
      if (!activeChildId || !kids.includes(activeChildId)) activeChildId = kids[0] || '';
      return activeChildId;
    }
    return '';
  }

  function renderChildSwitcher(user, onSwitch) {
    if (!user || user.role !== 'PARENT') return '';
    const kids = Array.isArray(user.linkedStudentIds) ? user.linkedStudentIds : [];
    if (kids.length <= 1) return '';
    setTimeout(() => {
      const sel = document.getElementById('gpnChildSwitcher');
      if (sel) sel.addEventListener('change', () => { activeChildId = sel.value; onSwitch(); });
    }, 0);
    return (
      '<div class="gpn-toolbar">' +
        '<span class="gpn-muted"><strong>Viewing Child:</strong></span>' +
        '<select class="gpn-select" id="gpnChildSwitcher" style="max-width:220px">' +
          kids.map((id) => '<option value="' + esc(id) + '"' + (id === activeChildId ? ' selected' : '') + '>' + esc(id) + '</option>').join('') +
        '</select>' +
      '</div>'
    );
  }

  /* ---- 1. PORTAL HOME, WELCOME KIT PDF (#13) & RAZORPAY FEES (#7) ---- */
  async function renderHome(container, user) {
    const sid = resolveStudentId(user);
    if (!sid) { container.innerHTML = empty('No student profile linked to your account.'); return; }
    container.innerHTML = loading('Loading your profile & fee ledger...');

    const [stRes, feeRes] = await Promise.all([
      GPN.api('master.students.get', { studentId: sid }),
      GPN.api('fees.portalSummary', { studentId: sid })
    ]);
    if (!stRes.ok) { container.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(stRes.error) + '</div>'; return; }

    const s = (stRes.data && stRes.data.student) || {};
    const f = (feeRes.ok && feeRes.data) || { unpaidTotal: 0, cycles: [], receipts: [], razorpayKeyId: '' };
    const mentorLabel = (s.Teacher_ID === 'T0002' || s.Teacher_ID === 'T002') ? 'Academic Head (T0002)' : 'Super Admin (T0001)';

    container.innerHTML =
      renderChildSwitcher(user, () => renderHome(container, user)) +
      '<div class="gpn-grid gpn-grid-3">' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Student Profile</div><div class="gpn-kpi-value" style="font-size:1.18rem">' + esc(s.Student_Name) + '</div><div class="gpn-kpi-sub">' + esc(s.Student_ID) + ' • ' + esc(s.Class) + ' • ' + esc(s.Batch_Name || s.Mode) + '</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Pending Fees (DOJ)</div><div class="gpn-kpi-value" style="color:' + (f.unpaidTotal > 0 ? 'var(--gpn-warn)' : 'var(--gpn-ok)') + '">' + formatINR(f.unpaidTotal) + '</div><div class="gpn-kpi-sub">Full cycle fee only • IST dd-MMM-yyyy</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Academic Mentor</div><div class="gpn-kpi-value" style="font-size:1.12rem">' + esc(mentorLabel) + '</div><div class="gpn-kpi-sub"><a href="' + esc(GPN.URLS.ABOUT) + '" target="_blank" rel="noopener">About Guided Path Noida ↗</a></div></div>' +
      '</div>' +

      '<div class="gpn-banner-strip gpn-mt">' +
        '<div>' +
          '<strong style="color:var(--gpn-gold)">📄 Official Student &amp; Parent Welcome Kit PDF (#13)</strong>' +
          '<div class="gpn-muted">Save your IDs, batch timings, login guide, and institutional fee/exam policies as an A4 PDF.</div>' +
        '</div>' +
        '<div class="gpn-flex">' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnMyWelcomeKit">📄 Download Welcome Kit PDF</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnMyReportCard">🖨 Print Report Card</button>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Monthly Fee Cycles &amp; Receipts (DOJ-Anchored)</h3>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(f.feesUrl || GPN.URLS.FEES) + '" target="_blank" rel="noopener">Fee Policy ↗</a>' +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>Cycle</th><th>Period</th><th>Due Date</th><th>Full Fee</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          (f.cycles.length
            ? f.cycles.map((c) => {
                const paid = String(c.Payment_Status).toUpperCase() === 'PAID';
                return (
                  '<tr>' +
                    '<td><strong>' + esc(c.Cycle_Label) + '</strong><div class="gpn-muted">' + esc(c.Cycle_ID) + '</div></td>' +
                    '<td style="white-space:nowrap">' + esc(c.Cycle_Start) + ' → ' + esc(c.Cycle_End) + '</td>' +
                    '<td style="white-space:nowrap">' + esc(c.Due_Date) + '</td>' +
                    '<td><strong>' + formatINR(c.Cycle_Fee) + '</strong></td>' +
                    '<td>' + statusBadge(c.Payment_Status) + '</td>' +
                    '<td>' + (paid
                      ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnPrintRcp" data-rcp="' + esc(c.Receipt_No) + '">🖨 Receipt</button>'
                      : '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnPayFeeRzp" data-cid="' + esc(c.Cycle_ID) + '" data-fee="' + esc(c.Cycle_Fee) + '" data-lbl="' + esc(c.Cycle_Label) + '">💳 Pay Online</button>') +
                    '</td>' +
                  '</tr>'
                );
              }).join('')
            : '<tr><td colspan="6">' + empty('No fee cycles generated yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    container.querySelector('#btnMyWelcomeKit').addEventListener('click', async () => {
      toast('Generating Welcome Kit PDF...', 'info');
      const r = await GPN.api('reports.welcomeKit', { studentId: sid });
      if (!r.ok) { toast(r.error || 'Could not load Welcome Kit.', 'err'); return; }
      printWelcomeKit(r.data);
    });

    container.querySelector('#btnMyReportCard').addEventListener('click', () => printMyCard(sid));

    container.querySelectorAll('.btnPrintRcp').forEach((b) => {
      b.addEventListener('click', () => printMyReceipt(b.dataset.rcp));
    });

    container.querySelectorAll('.btnPayFeeRzp').forEach((b) => {
      b.addEventListener('click', async () => {
        const fee = Number(b.dataset.fee || 0);
        const cid = b.dataset.cid;
        const lbl = b.dataset.lbl;
        const opened = await GPN.razorpay.openCheckout({
          key: f.razorpayKeyId,
          amountInr: fee,
          description: 'Monthly Fee — ' + lbl + ' (' + s.Student_ID + ')',
          prefill: {
            name: s.Student_Name || user.displayName || '',
            email: s.Parent_Email || s.Student_Email || user.email || '',
            contact: s.Parent_Phone || ''
          },
          notes: {
            gpn_flow: 'FEE',
            cycle_id: cid,
            student_id: s.Student_ID,
            user_id: user.userId,
            expected_amount_paise: Math.round(fee * 100)
          },
          onSuccess: () => {
            toast('Fee payment captured! Your receipt will unlock automatically within seconds.', 'ok');
            setTimeout(() => renderHome(container, user), 3500);
          }
        });
        if (!opened && f.feesUrl) {
          window.open(f.feesUrl, '_blank', 'noopener');
        }
      });
    });
  }

  async function printMyReceipt(receiptNo) {
    const r = await GPN.api('reports.feeReceipt', { receiptNo });
    if (!r.ok) { toast(r.error, 'err'); return; }
    const d = r.data, rc = d.receipt, st = d.student;
    printHtml('Fee Receipt ' + rc.Receipt_No,
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(d.brand.logo) + '"><div><h2>' + esc(d.brand.name) + ' — Official Fee Receipt</h2><div class="meta">' + esc(d.brand.address) + '</div></div></div></div>' +
      '<table><tr><th>Receipt No</th><td><strong>' + esc(rc.Receipt_No) + '</strong></td><th>Paid At (IST)</th><td>' + esc(rc.Paid_At) + '</td></tr>' +
      '<tr><th>Student</th><td>' + esc(st.Student_Name) + ' (' + esc(st.Student_ID) + ')</td><th>Cycle</th><td>' + esc(rc.Cycle_Label) + '</td></tr>' +
      '<tr><th>Amount</th><td><strong>' + formatINR(rc.Amount) + '</strong></td><th>Method</th><td>' + esc(rc.Method) + '</td></tr></table>'
    );
  }

  async function printMyCard(studentId) {
    const r = await GPN.api('reports.studentCard', { studentId });
    if (!r.ok) { toast(r.error, 'err'); return; }
    const d = r.data, s = d.student || {};
    const scRows = (d.scores || []).map((x) =>
      '<tr><td>' + esc(x.Date) + '</td><td>' + esc(x.Title) + '</td><td>' + esc(x.Marks) + '/' + esc(x.Max) + '</td><td>' + esc(x.Pct) + '%</td></tr>'
    ).join('') || '<tr><td colspan="4">No published online tests yet.</td></tr>';
    printHtml('Progress Report — ' + s.Student_Name,
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(d.brand.logo) + '"><div><h2>' + esc(d.brand.name) + ' — Progress Report</h2><div class="meta">Session: ' + esc(d.brand.session) + ' • Generated: ' + esc(d.generatedAt) + '</div></div></div></div>' +
      '<table><tr><th>Student</th><td>' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</td><th>Attendance</th><td>' + esc(d.attendance.present) + '/' + esc(d.attendance.total) + ' (' + esc(d.attendance.pct) + '%)</td></tr></table>' +
      '<h3>Published Online Test Performance</h3><table><thead><tr><th>Date</th><th>Test</th><th>Marks</th><th>%</th></tr></thead><tbody>' + scRows + '</tbody></table>'
    );
  }

  /* ---- 2. BATCHES, TIMINGS (#12), ATTENDANCE, BADGES & STUDY FILES (NO OFFLINE TESTS #24) ---- */
  async function renderOffline(container, user) {
    const sid = resolveStudentId(user);
    if (!sid) { container.innerHTML = empty('No student profile linked.'); return; }
    container.innerHTML = loading('Loading batches, attendance & study files...');

    const res = await GPN.api('offline.portalSummary', { studentId: sid });
    if (!res.ok) { container.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const d = res.data || {};
    const att = d.attendance || { totalDays: 0, presentDays: 0, percentage: 0, recent: [] };
    const batches = Array.isArray(d.batches) ? d.batches : [];
    const remarks = Array.isArray(d.badgesAndRemarks) ? d.badgesAndRemarks : [];
    const files = Array.isArray(d.studyFiles) ? d.studyFiles : [];

    container.innerHTML =
      renderChildSwitcher(user, () => renderOffline(container, user)) +
      '<div class="gpn-grid gpn-grid-3">' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance Rate</div><div class="gpn-kpi-value">' + esc(att.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(att.presentDays) + ' / ' + esc(att.totalDays) + ' days present</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Active Batches</div><div class="gpn-kpi-value">' + esc(batches.length) + '</div><div class="gpn-kpi-sub">Class timings below</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Badges &amp; Remarks</div><div class="gpn-kpi-value">' + esc(remarks.length) + '</div><div class="gpn-kpi-sub">Teacher feedback</div></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mt">' +
        '<h3 class="gpn-card-title">🕒 My Batch Schedule &amp; Class Timings (#12)</h3>' +
        '<div class="gpn-scroll-frame compact gpn-mt">' +
          '<table class="gpn-table"><thead><tr><th>Batch</th><th>Subject</th><th>Days</th><th>Timing</th><th>Joined On</th></tr></thead><tbody>' +
          (batches.length
            ? batches.map((b) =>
                '<tr><td><strong>' + esc(b.Batch_Name) + '</strong> <span class="gpn-muted">(' + esc(b.Batch_ID) + ')</span></td><td>' + esc(b.Subject || 'All Subjects') + '</td><td><span class="gpn-badge gpn-badge-gold">' + esc(b.Days_Schedule || '-') + '</span></td><td><strong>' + esc(b.Timing || '-') + '</strong></td><td class="gpn-muted">' + esc(b.Joined_On || '-') + '</td></tr>'
              ).join('')
            : '<tr><td colspan="5">' + empty('No batch assigned yet. Contact Guided Path Noida Office.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">📚 GPN Study Material &amp; Notes</h3>' +
        '<div class="gpn-scroll-frame compact gpn-mt">' +
          '<table class="gpn-table"><thead><tr><th>Title</th><th>Category</th><th>Subject</th><th>Download</th></tr></thead><tbody>' +
          (files.length
            ? files.map((f) =>
                '<tr><td><strong>' + esc(f.Title) + '</strong><div class="gpn-muted">' + esc(f.Description || '') + '</div></td><td>' + statusBadge(f.Category) + '</td><td>' + esc(f.Subject || '-') + '</td><td><a class="gpn-btn gpn-btn-primary gpn-btn-sm btnStudyDl" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.Download_URL) + '" target="_blank" rel="noopener">Download PDF</a></td></tr>'
              ).join('')
            : '<tr><td colspan="4">' + empty('No study files assigned for your class yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-grid gpn-grid-2">' +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">Recent Attendance (Latest 20)</h3>' +
          '<div class="gpn-scroll-frame compact gpn-mt">' +
            '<table class="gpn-table"><thead><tr><th>Date</th><th>Status</th><th>Remarks</th></tr></thead><tbody>' +
            (att.recent.length
              ? att.recent.map((a) => '<tr><td style="white-space:nowrap">' + esc(a.Date) + '</td><td>' + statusBadge(a.Status) + '</td><td>' + esc(a.Remarks || '-') + '</td></tr>').join('')
              : '<tr><td colspan="3">' + empty('No attendance records yet.') + '</td></tr>') +
            '</tbody></table>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">Badges, Rewards &amp; Teacher Remarks</h3>' +
          '<div class="gpn-scroll-frame compact gpn-mt">' +
            '<table class="gpn-table"><thead><tr><th>Date</th><th>Type</th><th>Title &amp; Message</th><th>Pts</th></tr></thead><tbody>' +
            (remarks.length
              ? remarks.map((r) => '<tr><td class="gpn-muted" style="white-space:nowrap">' + esc(r.Awarded_At) + '</td><td>' + statusBadge(r.Type) + '</td><td><strong>' + esc(r.Title) + '</strong><div class="gpn-muted">' + esc(r.Message || '') + '</div></td><td>+' + esc(r.Points || 0) + '</td></tr>').join('')
              : '<tr><td colspan="4">' + empty('No badges or teacher remarks yet.') + '</td></tr>') +
            '</tbody></table>' +
          '</div>' +
        '</div>' +
      '</div>';

    container.querySelectorAll('.btnStudyDl').forEach((a) => {
      a.addEventListener('click', () => {
        GPN.api('offline.files.trackView', { fileId: a.dataset.fid }, { silentAuthRedirect: true });
      });
    });
  }

  /* ---- 3. ONLINE EXAMS, RAZORPAY WALLET (#7/#31) & EMBEDDED EXAM ROOM (#27) ---- */
  async function renderOnline(container, user) {
    const sid = resolveStudentId(user);
    if (!sid) { container.innerHTML = empty('No student profile linked.'); return; }
    container.innerHTML = loading('Loading online tests, wallet & sessions...');

    const res = await GPN.api('online.portalSummary', { studentId: sid });
    if (!res.ok) { container.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const d = res.data || {};
    const isStudent = user.role === 'STUDENT';
    const isHeld = String(d.walletStatus || 'ACTIVE').toUpperCase() === 'HELD';
    const walletHistory = Array.isArray(d.walletHistory) ? d.walletHistory : [];

    if (!d.onlineAccessEnabled) {
      container.innerHTML =
        renderChildSwitcher(user, () => renderOnline(container, user)) +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">Online Coaching &amp; Exams Not Activated</h3>' +
          '<p class="gpn-muted">Your account is currently in <strong>Offline-Only</strong> mode. Contact Guided Path Noida Administration if you would like to enroll in Online Programmes or Online Mock Tests.</p>' +
        '</div>';
      return;
    }

    container.innerHTML =
      renderChildSwitcher(user, () => renderOnline(container, user)) +
      (isHeld
        ? '<div class="gpn-alert gpn-alert-err"><strong>⚠ Wallet On Hold (#31):</strong> Your Exam Wallet has been temporarily frozen by Administration. Please contact Guided Path Noida Office before attempting paid tests.</div>'
        : '') +

      '<div class="gpn-grid gpn-grid-3">' +
        '<div class="gpn-kpi">' +
          '<div class="gpn-kpi-label">Exam Wallet Balance</div>' +
          '<div class="gpn-kpi-value">' + formatINR(d.walletBalance) + ' ' + statusBadge(d.walletStatus || 'ACTIVE') + '</div>' +
          '<div class="gpn-mt">' +
            (isStudent && !isHeld
              ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnTopupWallet">💳 Add Balance via Razorpay</button>'
              : '<span class="gpn-muted">Digital Razorpay top-up only (no cash)</span>') +
          '</div>' +
        '</div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Available Online Tests</div><div class="gpn-kpi-value">' + esc((d.tests || []).filter((t) => t.Status === 'AVAILABLE').length) + '</div><div class="gpn-kpi-sub">Dual-window (3-hr backup gap)</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Published Results</div><div class="gpn-kpi-value">' + esc((d.results || []).length) + '</div><div class="gpn-kpi-sub">Verified &amp; published scores</div></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mt">' +
        '<h3 class="gpn-card-title">📝 Online Tests &amp; Embedded Exam Room (#27)</h3>' +
        '<div class="gpn-scroll-frame compact gpn-mt">' +
          '<table class="gpn-table"><thead><tr><th>Test</th><th>Mode / Marks / Dur</th><th>Fee</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          ((d.tests || []).length
            ? d.tests.map((t) =>
                '<tr>' +
                  '<td><strong>' + esc(t.Title) + '</strong><div class="gpn-muted">' + esc(t.Test_ID) + ' • ' + esc(t.Class || '') + '</div></td>' +
                  '<td>' + statusBadge(t.Exam_Mode || 'GOOGLE_FORM') + '<div class="gpn-muted">' + esc(t.Total_Marks) + 'm • ' + esc(t.Duration_Min) + ' min</div></td>' +
                  '<td>' + (Number(t.Price) > 0 ? formatINR(t.Price) : '<span class="gpn-badge gpn-badge-ok">FREE</span>') + '</td>' +
                  '<td>' + statusBadge(t.Status) + '</td>' +
                  '<td>' + (isStudent && String(t.Status).toUpperCase() === 'AVAILABLE'
                    ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnStartTest" data-id="' + esc(t.Test_ID) + '" data-title="' + esc(t.Title) + '" data-price="' + esc(t.Price || 0) + '">Enter Exam Room</button>'
                    : '<span class="gpn-muted">' + (isStudent ? esc(t.Status) : 'Student login required') + '</span>') +
                  '</td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="5">' + empty('No online tests assigned right now.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-grid gpn-grid-2">' +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">Published Online Results</h3>' +
          '<div class="gpn-scroll-frame compact gpn-mt">' +
            '<table class="gpn-table"><thead><tr><th>Date</th><th>Test</th><th>Score</th><th>%</th></tr></thead><tbody>' +
            ((d.results || []).length
              ? d.results.map((r) => '<tr><td style="white-space:nowrap">' + esc(r.Test_Date) + '</td><td><strong>' + esc(r.Test_ID) + '</strong></td><td><strong>' + esc(r.Marks_Obtained) + '/' + esc(r.Max_Marks) + '</strong></td><td><span class="gpn-badge gpn-badge-gold">' + esc(r.Percentage) + '%</span></td></tr>').join('')
              : '<tr><td colspan="4">' + empty('No published online results yet.') + '</td></tr>') +
            '</tbody></table>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">Upcoming 1-on-1 &amp; Online Schedule</h3>' +
          '<div class="gpn-scroll-frame compact gpn-mt">' +
            '<table class="gpn-table"><thead><tr><th>Date &amp; Time</th><th>Type</th><th>Link / Note</th></tr></thead><tbody>' +
            ((d.sessions || []).length
              ? d.sessions.map((s) => '<tr><td style="white-space:nowrap"><strong>' + esc(s.Date) + '</strong> ' + esc(s.Start_Time) + '–' + esc(s.End_Time) + '</td><td>' + statusBadge(s.Type) + '</td><td>' + (s.Meeting_Link ? '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(s.Meeting_Link) + '" target="_blank" rel="noopener">Join ↗</a>' : esc(s.Notes || '-')) + '</td></tr>').join('')
              : '<tr><td colspan="3">' + empty('No scheduled sessions.') + '</td></tr>') +
            '</tbody></table>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">Recent Wallet Transactions</h3>' +
        '<div class="gpn-scroll-frame compact gpn-mt">' +
          '<table class="gpn-table"><thead><tr><th>Entry</th><th>Date (IST)</th><th>Type</th><th>Amount</th><th>Balance After</th><th>Note</th></tr></thead><tbody>' +
          (walletHistory.length
            ? walletHistory.map((w) => {
                const amt = Number(w.Amount || 0);
                return '<tr><td><strong>' + esc(w.Entry_ID) + '</strong></td><td class="gpn-muted" style="white-space:nowrap">' + esc(w.Entry_Date) + '</td><td>' + statusBadge(w.Type) + '</td><td style="font-weight:700;color:' + (amt >= 0 ? 'var(--gpn-ok)' : 'var(--gpn-err)') + '">' + (amt > 0 ? '+' : '') + formatINR(amt) + '</td><td><strong>' + formatINR(w.Balance_After) + '</strong></td><td class="gpn-muted">' + esc(w.Reason || w.Notes || '-') + '</td></tr>';
              }).join('')
            : '<tr><td colspan="6">' + empty('No wallet transactions yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    // Razorpay Wallet Top-Up Modal (Digital Only — NO Cash #7)
    const topBtn = container.querySelector('#btnTopupWallet');
    if (topBtn) {
      topBtn.addEventListener('click', () => {
        openModal('Add Exam Wallet Balance (Razorpay Online)',
          '<div class="gpn-alert">Instant auto-credit via Razorpay UPI / Cards / NetBanking. (Cash payments are not accepted online.)</div>' +
          '<div class="gpn-flex gpn-mb">' +
            [100, 250, 500, 1000].map((a) => '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnQuickAmt" data-a="' + a + '">₹' + a + '</button>').join('') +
          '</div>' +
          '<div class="gpn-field"><label for="rzpTopAmt">Amount (₹, minimum ₹50)</label><input class="gpn-input" type="number" min="50" max="20000" id="rzpTopAmt" value="250"></div>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnLaunchRzpWallet" style="width:100%">💳 Pay &amp; Recharge Wallet</button>'
        );
        document.querySelectorAll('.btnQuickAmt').forEach((qb) => {
          qb.addEventListener('click', () => { document.getElementById('rzpTopAmt').value = qb.dataset.a; });
        });
        document.getElementById('btnLaunchRzpWallet').addEventListener('click', async () => {
          const amt = Number(document.getElementById('rzpTopAmt').value || 0);
          if (isNaN(amt) || amt < 50) { toast('Minimum top-up is ₹50.', 'warn'); return; }
          closeModal(true);
          await GPN.razorpay.openCheckout({
            amountInr: amt,
            description: 'GPN Exam Wallet Recharge (' + user.userId + ')',
            prefill: { name: user.displayName || '', email: user.email || '' },
            notes: {
              gpn_flow: 'WALLET',
              student_id: user.userId,
              user_id: user.userId,
              expected_amount_paise: Math.round(amt * 100)
            },
            onSuccess: () => {
              toast('Wallet recharge received! Updating balance...', 'ok');
              setTimeout(() => renderOnline(container, user), 3500);
            }
          });
        });
      });
    }

    // Start Exam -> Policy Consent -> Embedded Exam Room (#27)
    container.querySelectorAll('.btnStartTest').forEach((btn) => {
      btn.addEventListener('click', () => {
        const price = Number(btn.dataset.price || 0);
        openModal('Enter Online Exam Room — ' + btn.dataset.title,
          '<div class="gpn-alert gpn-alert-warn"><strong>Important Exam &amp; Strict No-Refund Policy:</strong><div>' + esc(d.policyNotice || 'If failed, missed, or expired, the test fee remains charged with NO refund.') + '</div></div>' +
          '<p><strong>Test Fee:</strong> ' + (price > 0 ? (formatINR(price) + ' (deducted atomically from Exam Wallet)') : '<span class="gpn-badge gpn-badge-ok">FREE</span>') + '</p>' +
          '<label class="gpn-check-inline"><input type="checkbox" id="chkNoRef"> <span>I understand and accept the <a href="' + esc(d.refundsUrl || GPN.URLS.REFUNDS) + '" target="_blank" rel="noopener">No-Refund Exam Policy</a>.</span></label>' +
          '<div class="gpn-mt"><button type="button" class="gpn-btn gpn-btn-gold" id="btnConfirmStart" style="width:100%">Generate 6-Char Code &amp; Open Exam Room</button></div>'
        );

        document.getElementById('btnConfirmStart').addEventListener('click', async (e) => {
          if (!document.getElementById('chkNoRef').checked) { toast('Please accept the No-Refund Policy checkbox first.', 'warn'); return; }
          e.target.disabled = true;
          e.target.textContent = 'Opening Exam Room...';
          const r = await GPN.api('online.tests.start', { testId: btn.dataset.id, acceptedNoRefundPolicy: true });
          if (!r.ok) {
            e.target.disabled = false;
            e.target.textContent = 'Generate 6-Char Code & Open Exam Room';
            toast(r.error, 'err');
            return;
          }
          openEmbeddedExamRoom(r.data, user, () => renderOnline(container, user));
        });
      });
    });
  }

  function toEmbedUrl(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) return '';
    if (u.indexOf('docs.google.com/forms') >= 0 && u.indexOf('embedded=true') < 0) {
      return u + (u.indexOf('?') >= 0 ? '&embedded=true' : '?embedded=true');
    }
    return u;
  }

  function formatCountdown(sec) {
    const s = Math.max(0, Math.floor(sec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    return (hrs > 0 ? String(hrs).padStart(2, '0') + ':' : '') + String(mins).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
  }

  function openEmbeddedExamRoom(td, user, onFinished) {
    if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
    examRoomActive = true;

    const embedSrc = toEmbedUrl(td.formUrl || td.questionPaperUrl);
    const directSrc = td.formUrl || td.questionPaperUrl || '';
    let remainingSec = Number(td.remainingSeconds || 0);
    let uploadedName = td.uploadedFileName || '';

    const roomHtml =
      // TOP SECTION (Outside iframe — Read Carefully + Live Timer + 6-Char Token)
      '<div class="gpn-alert gpn-alert-warn">' +
        '<div><strong>READ CAREFULLY BEFORE STARTING:</strong> You may answer objective/short questions inside the form below, OR write subjective answers on paper, take clear photos / create a single PDF, and upload it in the <strong>Answer Sheet Upload</strong> box at the bottom. Your test is marked complete ONLY when you click <strong>Final Submit Test</strong>.</div>' +
      '</div>' +
      '<div class="gpn-between gpn-mb" style="background:#081529;border:1px solid var(--gpn-gold);border-radius:10px;padding:10px 14px">' +
        '<div>' +
          '<div class="gpn-muted">Student ID &amp; 6-Char Submission Code</div>' +
          '<div style="font-size:1.15rem;font-weight:900;letter-spacing:2px;color:var(--gpn-gold)">' + esc(user.userId) + ' &nbsp;|&nbsp; ' + esc(td.code) + '</div>' +
        '</div>' +
        '<div style="text-align:right">' +
          '<div class="gpn-muted">Time Remaining (Expires ' + esc(td.expiresAt) + ')</div>' +
          '<div id="exRoomTimer" style="font-size:1.35rem;font-weight:900;color:var(--gpn-cyan)">' + formatCountdown(remainingSec) + '</div>' +
        '</div>' +
      '</div>' +

      // MIDDLE SECTION (Embedded Google Form or Question Paper)
      (embedSrc
        ? '<div class="gpn-between gpn-mb">' +
            '<span class="gpn-muted">Embedded Exam Paper / Form</span>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(directSrc) + '" target="_blank" rel="noopener">Open in New Tab ↗</a>' +
          '</div>' +
          '<iframe src="' + esc(embedSrc) + '" title="GPN Online Exam" style="width:100%;height:460px;border:1px solid var(--gpn-border-soft);border-radius:10px;background:#fff"></iframe>'
        : '<div class="gpn-alert">No embedded form linked — upload your completed answer sheet below.</div>') +

      // BOTTOM SECTION (Outside iframe — Non-Expiring Drive Upload + Explicit Final Submit #27)
      '<div class="gpn-card gpn-mt" style="margin-bottom:0;border-color:var(--gpn-cyan)">' +
        '<h4 style="margin:0 0 6px;color:var(--gpn-cyan)">📎 Subjective Answer Sheet Upload (Optional for MCQ-Only Tests)</h4>' +
        '<p class="gpn-muted" style="margin:0 0 10px">Upload PDF, JPG, PNG, or WEBP (max 10 MB). Saved securely to your teacher\'s private Drive folder — never expires during evaluation.</p>' +
        '<div class="gpn-toolbar">' +
          '<input type="file" class="gpn-input" id="exAnsFile" accept="application/pdf,image/jpeg,image/png,image/webp" style="max-width:320px">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnExUpload">⬆ Upload Answer Sheet</button>' +
        '</div>' +
        '<div id="exUploadStatus" class="gpn-muted">' + (uploadedName ? ('✅ Uploaded: <strong>' + esc(uploadedName) + '</strong> (' + esc(td.uploadedAt || '') + ')') : 'No file uploaded yet.') + '</div>' +
        '<div class="gpn-field gpn-mt"><label for="exStudentNotes">Optional Note to Teacher</label><input class="gpn-input" id="exStudentNotes" placeholder="e.g. Uploaded 4-page handwritten PDF"></div>' +
      '</div>';

    const footerHtml =
      '<button type="button" class="gpn-btn gpn-btn-outline" id="btnExLeaveGuard">Close / Exit</button>' +
      '<button type="button" class="gpn-btn gpn-btn-ok" id="btnExFinalSubmit">✅ Final Submit Test</button>';

    // Locked modal prevents accidental backdrop/Escape dismissal (#27)
    openModal('GPN Exam Room — ' + (td.Test_Title || td.Test_ID), roomHtml, {
      locked: true,
      wide: true,
      footerHtml: footerHtml
    });

    const timerEl = document.getElementById('exRoomTimer');
    examTimerHandle = setInterval(() => {
      remainingSec = Math.max(0, remainingSec - 1);
      if (timerEl) {
        timerEl.textContent = formatCountdown(remainingSec);
        if (remainingSec <= 300) timerEl.style.color = 'var(--gpn-err)';
      }
      if (remainingSec <= 0) {
        clearInterval(examTimerHandle);
        examTimerHandle = null;
        if (timerEl) timerEl.textContent = 'TIME UP';
        toast('Exam timer reached 00:00 — click Final Submit immediately!', 'warn');
      }
    }, 1000);

    function cleanupAndClose() {
      if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
      examRoomActive = false;
      closeModal(true);
    }

    // Accidental Close Blocker (#27)
    document.getElementById('btnExLeaveGuard').addEventListener('click', () => {
      if (!confirm('Are you sure you want to close the Exam Room before clicking Final Submit? Your timer keeps running and expired attempts are non-refundable.')) {
        return;
      }
      cleanupAndClose();
    });

    // Direct Drive Upload (#27)
    document.getElementById('btnExUpload').addEventListener('click', async (e) => {
      const fileInp = document.getElementById('exAnsFile');
      const file = fileInp && fileInp.files && fileInp.files[0];
      if (!file) { toast('Choose a PDF or image file first.', 'warn'); return; }
      if (file.size > 10 * 1024 * 1024) { toast('File exceeds 10 MB limit. Compress PDF or image and retry.', 'err'); return; }

      const btn = e.target;
      const stEl = document.getElementById('exUploadStatus');
      btn.disabled = true;
      btn.textContent = 'Uploading to GPN Drive...';
      stEl.textContent = 'Uploading ' + file.name + '...';

      const reader = new FileReader();
      reader.onload = async () => {
        const res = await GPN.api('online.tests.uploadAnswer', {
          attemptId: td.Attempt_ID,
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          base64Data: String(reader.result || '')
        });
        btn.disabled = false;
        btn.textContent = '⬆ Upload Answer Sheet';
        if (res.ok) {
          uploadedName = res.data.File_Name;
          stEl.innerHTML = '<span style="color:var(--gpn-ok)">✅ Uploaded securely to Drive: <strong>' + esc(uploadedName) + '</strong> (' + esc(res.data.Uploaded_At) + ')</span>';
          toast('Answer sheet uploaded to GPN Drive!', 'ok');
        } else {
          stEl.innerHTML = '<span style="color:var(--gpn-err)">❌ ' + esc(res.error || 'Upload failed') + '</span>';
          toast(res.error || 'Upload failed.', 'err');
        }
      };
      reader.onerror = () => {
        btn.disabled = false;
        btn.textContent = '⬆ Upload Answer Sheet';
        toast('Could not read selected file.', 'err');
      };
      reader.readAsDataURL(file);
    });

    // Explicit Final Submit (#27)
    document.getElementById('btnExFinalSubmit').addEventListener('click', async (e) => {
      if (!confirm('Submit this test permanently now? Make sure you also clicked Submit inside the Google Form (if applicable) and uploaded any answer sheet.')) {
        return;
      }
      const btn = e.target;
      btn.disabled = true;
      btn.textContent = 'Submitting...';
      const r = await GPN.api('online.tests.finalSubmit', {
        attemptId: td.Attempt_ID,
        studentNotes: document.getElementById('exStudentNotes').value.trim()
      });
      if (!r.ok) {
        btn.disabled = false;
        btn.textContent = '✅ Final Submit Test';
        toast(r.error || 'Final submit failed.', 'err');
        return;
      }
      cleanupAndClose();
      toast('Exam submitted successfully! Results will appear once published by your teacher.', 'ok');
      if (onFinished) onFinished();
    });
  }

  /* ---- 4. MY PURCHASES & PRIVATE R2 SIGNED DOWNLOADS (S/P/U0001+ #35, #36, #37) ---- */
  async function renderPurchases(container, user) {
    container.innerHTML = loading('Loading your E-Store purchases...');
    const res = await GPN.api('estore.myPurchases');
    if (!res.ok) { container.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }

    const purchases = (res.data && res.data.purchases) || [];

    container.innerHTML =
      '<div class="gpn-banner-strip">' +
        '<div>' +
          '<strong style="color:var(--gpn-gold)">📦 My E-Store Purchases (' + esc(user.userId) + ')</strong>' +
          '<div class="gpn-muted">Paid digital materials are served via private, short-lived signed links (10-minute security window). Click Download anytime for a fresh link.</div>' +
        '</div>' +
        '<a class="gpn-btn gpn-btn-gold gpn-btn-sm" href="./estore.html">🛒 Browse E-Store</a>' +
      '</div>' +
      (purchases.length
        ? purchases.map((o) =>
            '<div class="gpn-card">' +
              '<div class="gpn-card-header">' +
                '<div><strong>Order ' + esc(o.Order_ID) + '</strong> <span class="gpn-muted">• ' + esc(o.Order_Date) + ' • ' + formatINR(o.Amount_Paid) + ' (' + esc(o.Method) + ')</span></div>' +
                '<div>' + statusBadge(o.Order_Source || 'AUTO') + ' ' + statusBadge(o.Payment_Status || 'PAID') + '</div>' +
              '</div>' +
              '<div class="gpn-table-wrap">' +
                '<table class="gpn-table"><thead><tr><th>Item</th><th>Category / Type</th><th>Qty</th><th>Access</th></tr></thead><tbody>' +
                (o.Items || []).map((it) =>
                  '<tr>' +
                    '<td><strong>' + esc(it.name) + '</strong> <span class="gpn-muted">(' + esc(it.productId) + ')</span></td>' +
                    '<td>' + esc(it.category || '-') + ' • ' + statusBadge(it.productType || 'DIGITAL') + '</td>' +
                    '<td>×' + esc(it.qty || 1) + '</td>' +
                    '<td>' + (it.hasDownload
                      ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnSignedDl" data-oid="' + esc(o.Order_ID) + '" data-pid="' + esc(it.productId) + '">🔒 Download Secure PDF</button>'
                      : '<span class="gpn-muted">Physical / Center Pickup</span>') +
                    '</td>' +
                  '</tr>'
                ).join('') +
                '</tbody></table>' +
              '</div>' +
            '</div>'
          ).join('')
        : '<div class="gpn-card">' + empty('You have not purchased any E-Store items yet. Visit the E-Store to browse study booklets and test packs!') + '</div>');

    container.querySelectorAll('.btnSignedDl').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const origText = btn.textContent;
        btn.textContent = 'Minting Secure Link...';
        const r = await GPN.api('estore.download.signUrl', {
          orderId: btn.dataset.oid,
          productId: btn.dataset.pid
        });
        btn.disabled = false;
        btn.textContent = origText;
        if (!r.ok) { toast(r.error || 'Could not generate download link.', 'err'); return; }
        const mins = Math.round((Number(r.data.expiresInSeconds) || 600) / 60);
        toast('Secure link ready (valid ' + mins + ' min). Starting download...', 'ok');
        window.open(r.data.url, '_blank', 'noopener');
      });
    });
  }

  /* ---- 5. PORTAL LEADERBOARD (Mirrored Top-3 Podium #25) ---- */
  async function renderLeaderboard(container, user) {
    container.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">🏆 Guided Path Noida Top Performers</h3>' +
          '<select class="gpn-select" id="plbClass" style="max-width:160px;min-height:36px">' + classOptions('ALL', { includeAll: true }) + '</select>' +
        '</div>' +
        '<div id="plbHost">' + loading('Loading GPN Leaderboard...') + '</div>' +
      '</div>';

    async function load() {
      const host = container.querySelector('#plbHost');
      host.innerHTML = loading('Loading rankings...');
      const res = await GPN.api('offline.leaderboard', { className: container.querySelector('#plbClass').value, limit: 50 });
      const board = (res.ok && res.data && res.data.leaderboard) || [];
      if (!board.length) { host.innerHTML = empty('Leaderboard will appear once online tests or badges are recorded.'); return; }

      const mySid = resolveStudentId(user);
      const medals = ['🥇', '🥈', '🥉'];
      const top3 = board.slice(0, 3);
      const podiumHtml =
        '<div class="gpn-podium">' +
          top3.map((r, idx) =>
            '<div class="gpn-podium-card rank-' + (idx + 1) + '">' +
              '<div class="gpn-podium-medal">' + medals[idx] + '</div>' +
              '<div class="gpn-badge gpn-badge-gold">Rank #' + (idx + 1) + '</div>' +
              '<div class="gpn-podium-name gpn-mt">' + esc(r.Student_Name) + '</div>' +
              '<div class="gpn-muted">' + esc(r.Class || '-') + '</div>' +
              '<div class="gpn-podium-score">' + esc(r.Leaderboard_Score) + ' pts</div>' +
            '</div>'
          ).join('') +
        '</div>';

      host.innerHTML =
        podiumHtml +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr><th>Rank</th><th>Student</th><th>Class</th><th>Online Tests</th><th>Avg %</th><th>Badge Pts</th><th>Total Score</th></tr></thead><tbody>' +
          board.map((r) =>
            '<tr' + (r.Student_ID === mySid ? ' style="background:rgba(255,213,79,0.14)"' : '') + '>' +
              '<td><strong>#' + esc(r.Rank) + '</strong></td>' +
              '<td><strong>' + esc(r.Student_Name) + '</strong></td>' +
              '<td>' + esc(r.Class || '-') + '</td>' +
              '<td>' + esc(r.Tests_Taken) + '</td>' +
              '<td>' + esc(r.Avg_Percentage) + '%</td>' +
              '<td>+' + esc(r.Badge_Points) + '</td>' +
              '<td><span class="gpn-badge gpn-badge-gold">' + esc(r.Leaderboard_Score) + '</span></td>' +
            '</tr>'
          ).join('') +
          '</tbody></table>' +
        '</div>';
    }

    container.querySelector('#plbClass').addEventListener('change', load);
    load();
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['portal-home'] = { render: renderHome };
  window.GPN_MODULES['portal-offline'] = { render: renderOffline };
  window.GPN_MODULES['portal-online'] = { render: renderOnline };
  window.GPN_MODULES['portal-purchases'] = { render: renderPurchases };
  window.GPN_MODULES['portal-leaderboard'] = { render: renderLeaderboard };
})();
