/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 4)
 * Module: admin-overview (mod-admin-overview.js)
 * Executive KPIs, Single-Fetch Financial Console, Pure-White PDF Hub,
 * Clean Settings (incl. Phase 3.5 Welcome Reward Caps), Staff Manager (T0001),
 * Error Reports & Activity Log, and T0001 Diagnostics / Maintenance Console.
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, formatDateIST, todayISTStr, statusBadge, classOptionsHtml,
    toast, openModal, closeModal, confirm: confirmDialog,
    printPureWhitePdf, renderSvgTrendChart, loading, empty, skeletonCards
  } = GPN.ui;

  function openMod(modId) {
    if (typeof window.GPN_ADMIN_OPEN_MODULE === 'function') {
      window.GPN_ADMIN_OPEN_MODULE(modId);
    }
  }

  function downloadCsv(filename, headers, rows) {
    const clean = (v) => {
      const s = String(v == null ? '' : v).replace(/"/g, '""');
      return /[",\n\r]/.test(s) ? '"' + s + '"' : s;
    };
    const lines = [headers.map(clean).join(',')].concat(
      rows.map((r) => r.map(clean).join(','))
    );
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 300);
  }

  /* ==========================================================================
   * SHARED PURE-WHITE WELCOME KIT BUILDER (3-Way: BOTH | HI | EN)
   * Also exported on window.GPN_ADMIN_PDF for reuse in mod-admin-students.js
   * ========================================================================== */
  function buildWelcomeKitHtml(d, langMode) {
    const mode = String(langMode || 'BOTH').toUpperCase();
    const showEn = mode === 'BOTH' || mode === 'EN';
    const showHi = mode === 'BOTH' || mode === 'HI';
    const b = d.brand || {};
    const st = d.student || {};
    const pr = d.parent || null;
    const lg = d.loginGuide || {};
    const pol = d.policies || {};
    const batches = Array.isArray(d.batches) ? d.batches : [];
    const contacts = Array.isArray(d.supportContacts) ? d.supportContacts : [];

    const header =
      '<div class="hdr">' +
      '<div class="hdr-left">' +
      '<img src="' + esc(b.logo || GPN.URLS.LOGO) + '" alt="Guided Path Noida">' +
      '<div>' +
      '<h2>' + esc(b.name || 'Guided Path Noida') + '</h2>' +
      '<div class="meta">' + esc(b.address || 'Sector 62, Noida, Uttar Pradesh') + ' • Session ' + esc(b.session || '2026-27') + '</div>' +
      '<div class="meta">Issued: ' + esc(b.issuedDate || todayISTStr()) + ' • Official Student &amp; Parent Welcome Kit</div>' +
      '</div></div>' +
      '<div style="text-align:right;font-size:11.5px">' +
      '<div><strong>Portal:</strong> <a href="' + esc(b.portalUrl || GPN.URLS.PORTAL) + '">' + esc(b.portalUrl || GPN.URLS.PORTAL) + '</a></div>' +
      '<div><strong>YouTube:</strong> <a href="' + esc(b.youtube || GPN.URLS.YOUTUBE) + '">@GPNPathshala</a></div>' +
      '</div></div>';

    const profileTbl =
      '<div class="box">' +
      '<h3>Student &amp; Admission Details</h3>' +
      '<table><tbody>' +
      '<tr><th style="width:24%">Student ID</th><td><strong>' + esc(st.Student_ID) + '</strong></td><th style="width:24%">Student Name</th><td><strong>' + esc(st.Student_Name) + '</strong></td></tr>' +
      '<tr><th>Class / Board</th><td>' + esc(st.Class) + ' (' + esc(st.Board || 'CBSE') + ')</td><th>Coaching Mode</th><td>' + esc(st.Mode || 'OFFLINE') + '</td></tr>' +
      '<tr><th>Father / Guardian</th><td>' + esc(st.Father_Name || '-') + '</td><th>Date of Joining</th><td>' + esc(st.DOJ || '-') + '</td></tr>' +
      '<tr><th>Parent Mobile</th><td>' + esc(st.Parent_Phone || '-') + '</td><th>GPN Center Fees</th><td>' + (String(st.Mode).toUpperCase() === 'ONLINE' ? 'Online Mode (Per-Test / Bundle)' : formatINR(st.Monthly_Fee) + ' / month') + '</td></tr>' +
      '<tr><th>School</th><td colspan="3">' + esc(st.School_Name || '-') + '</td></tr>' +
      '</tbody></table>' +
      (batches.length
        ? '<div class="meta" style="margin-top:6px"><strong>Assigned Batch(es):</strong> ' +
          batches.map((bt) => esc(bt.Batch_Name) + (bt.Days_Schedule ? ' (' + esc(bt.Days_Schedule) + (bt.Timing ? ', ' + esc(bt.Timing) : '') + ')' : '')).join(' • ') +
          '</div>'
        : '') +
      '</div>';

    const enSection = showEn ? (
      '<div class="box">' +
      '<h3>Portal Login Credentials &amp; First-Time Steps (English)</h3>' +
      '<table><thead><tr><th>Account</th><th>Login URL</th><th>Login ID</th><th>One-Time Onboarding Code</th></tr></thead><tbody>' +
      '<tr><td><strong>Student Portal</strong></td><td><a href="' + esc(lg.studentLoginUrl || (GPN.URLS.PORTAL + 'login.html?role=student')) + '">' + esc(lg.studentLoginUrl || (GPN.URLS.PORTAL + 'login.html?role=student')) + '</a></td><td><strong>' + esc(lg.studentId || st.Student_ID) + '</strong></td><td>' +
      (lg.studentTempPassword ? '<strong>' + esc(lg.studentTempPassword) + '</strong><div class="meta">Auto-wiped after first password change</div>' : '<span class="meta">' + esc(lg.studentPasswordStatus || 'Personal password active') + '</span>') +
      '</td></tr>' +
      (pr ? (
        '<tr><td><strong>Parent Portal</strong></td><td><a href="' + esc(lg.parentLoginUrl || (GPN.URLS.PORTAL + 'login.html?role=parent')) + '">' + esc(lg.parentLoginUrl || (GPN.URLS.PORTAL + 'login.html?role=parent')) + '</a></td><td><strong>' + esc(pr.Parent_ID) + '</strong><div class="meta">or ' + esc(pr.Parent_Phone) + '</div></td><td>' +
        (lg.parentTempPassword ? '<strong>' + esc(lg.parentTempPassword) + '</strong><div class="meta">Auto-wiped after first password change</div>' : '<span class="meta">' + esc(lg.parentPasswordStatus || 'Personal password active') + '</span>') +
        '</td></tr>'
      ) : '') +
      '</tbody></table>' +
      '<ol style="margin:6px 0 0;padding-left:18px;font-size:12px">' +
      '<li>Open <strong>' + esc(b.portalUrl || GPN.URLS.PORTAL) + '</strong> on mobile or computer and tap Student or Parent.</li>' +
      '<li>Sign in with your ID and the one-time onboarding code above. Immediately set your personal 8+ character password.</li>' +
      '<li><strong>GPN Center Fees Policy:</strong> ' + esc(pol.feePolicy || 'Monthly GPN Center Fees are anchored to your Date of Joining. Full cycle payment only.') + '</li>' +
      '<li><strong>Online Exams:</strong> ' + esc(pol.examPolicy || 'Dual-window exam tokens are non-refundable once unlocked or expired.') + '</li>' +
      '</ol></div>'
    ) : '';

    const hiSection = showHi ? (
      '<div class="box">' +
      '<h3>पोर्टल लॉगिन विवरण और दिशा-निर्देश (हिन्दी)</h3>' +
      '<p style="margin:0 0 6px;font-size:12.5px">गाइडेड पाथ नोएडा (Guided Path Noida) परिवार में आपका हार्दिक स्वागत है। छात्र और अभिभावक नीचे दिए गए विवरण से अपना पोर्टल लॉगिन कर सकते हैं:</p>' +
      '<ul style="margin:0;padding-left:18px;font-size:12.5px">' +
      '<li><strong>Student Portal:</strong> Student ID <strong>' + esc(lg.studentId || st.Student_ID) + '</strong>' +
      (lg.studentTempPassword ? ' | वन-टाइम कोड: <strong>' + esc(lg.studentTempPassword) + '</strong>' : ' (व्यक्तिगत पासवर्ड सक्रिय है)') + '</li>' +
      (pr ? '<li><strong>Parent Portal:</strong> Parent ID <strong>' + esc(pr.Parent_ID) + '</strong> (या मोबाइल ' + esc(pr.Parent_Phone) + ')' +
      (lg.parentTempPassword ? ' | वन-टाइम कोड: <strong>' + esc(lg.parentTempPassword) + '</strong>' : ' (व्यक्तिगत पासवर्ड सक्रिय है)') + '</li>' : '') +
      '<li>पहली बार लॉगिन करने पर कम से कम 8 अक्षरों का अपना नया निजी पासवर्ड बनाना अनिवार्य है। पासवर्ड बदलते ही यह अस्थायी कोड स्वतः समाप्त हो जाएगा।</li>' +
      '<li><strong>GPN Center Fees नियम:</strong> मासिक फीस छात्र के Date of Joining (DOJ) से जुड़ी होती है। देय तिथि हर चक्र के दिन 10 को होती है तथा पूरे माह की पूर्ण फीस एक साथ जमा करनी होती है।</li>' +
      '<li><strong>ऑनलाइन परीक्षा नियम:</strong> ऑनलाइन टेस्ट के टोकन समाप्त या छूट जाने पर कोई ऑटो-रिफंड नहीं मिलता।</li>' +
      '</ul></div>'
    ) : '';

    const linksBox =
      '<div class="box">' +
      '<h3>Official Links &amp; Faculty Support</h3>' +
      '<div class="meta" style="margin-bottom:6px">' +
      '<strong>Policies &amp; Info Hub:</strong> ' +
      '<a href="' + esc(pol.feesUrl || GPN.URLS.FEES) + '">Fee Guide</a> • ' +
      '<a href="' + esc(pol.refundsUrl || GPN.URLS.REFUNDS) + '">Refund Policy</a> • ' +
      '<a href="' + esc(pol.examRulesUrl || GPN.URLS.EXAM_RULES) + '">Online Exam Rules</a> • ' +
      '<a href="' + esc(pol.privacyUrl || GPN.URLS.PRIVACY) + '">Privacy Policy</a> • ' +
      '<a href="' + esc(pol.contactUrl || GPN.URLS.CONTACT) + '">Contact &amp; Locate</a>' +
      '</div>' +
      '<div class="meta" style="margin-bottom:6px">' +
      '<strong>Study Resources:</strong> ' +
      '<a href="' + esc(b.website || GPN.URLS.WEBSITE) + '">Main Website</a> • ' +
      '<a href="' + esc(b.youtube || GPN.URLS.YOUTUBE) + '">YouTube (@GPNPathshala)</a> • ' +
      '<a href="' + esc(b.estoreUrl || (GPN.URLS.PORTAL + 'estore.html')) + '">GPN Study E-Store</a>' +
      '</div>' +
      (contacts.length
        ? '<div class="meta"><strong>Support Contacts:</strong> ' +
          contacts.map((c) => esc(c.fullName || c.displayName) + (c.email ? ' (' + esc(c.email) + ')' : '')).join(' | ') +
          '</div>'
        : '') +
      '</div>';

    return header + profileTbl + enSection + hiSection + linksBox;
  }

  async function openWelcomeKitModal(studentId, studentName) {
    const body =
      '<p class="gpn-muted" style="margin-top:0">Generate an official A4 Pure-White Welcome Kit PDF for <strong>' + esc(studentName || studentId) + ' (' + esc(studentId) + ')</strong>. Includes auto-wiping one-time onboarding codes (if not yet changed).</p>' +
      '<div class="gpn-field">' +
      '<label for="wkLangMode">Welcome Kit Language</label>' +
      '<select class="gpn-select" id="wkLangMode">' +
      '<option value="BOTH">Both हिन्दी + English (Recommended)</option>' +
      '<option value="HI">हिन्दी Only</option>' +
      '<option value="EN">English Only</option>' +
      '</select></div>' +
      '<div class="gpn-flex gpn-mt">' +
      '<button type="button" class="gpn-btn gpn-btn-gold" id="btnGenWkPdf">🖨️ Generate Pure-White PDF</button>' +
      '</div>';
    openModal('📄 3-Way Bilingual Welcome Kit', body, { size: 'sm' });

    document.getElementById('btnGenWkPdf').addEventListener('click', async () => {
      const btn = document.getElementById('btnGenWkPdf');
      const lang = document.getElementById('wkLangMode').value;
      btn.disabled = true;
      btn.textContent = 'Generating...';
      const res = await GPN.api('reports.welcomeKit', { studentId });
      btn.disabled = false;
      btn.textContent = '🖨️ Generate Pure-White PDF';
      if (!res.ok) {
        toast(res.error || 'Could not generate Welcome Kit.', 'err');
        return;
      }
      closeModal(true);
      printPureWhitePdf('Welcome Kit — ' + studentId, buildWelcomeKitHtml(res.data, lang));
    });
  }

  function buildStudentReportCardHtml(d) {
    const b = d.brand || {};
    const st = d.student || {};
    const att = d.attendance || { total: 0, present: 0, pct: 0 };
    const offScores = Array.isArray(d.offlineScores) ? d.offlineScores : [];
    const onScores = Array.isArray(d.onlineScores) ? d.onlineScores : [];
    const remarks = Array.isArray(d.remarks) ? d.remarks : [];

    const trendPts = offScores.concat(onScores).map((sc) => ({
      label: sc.Date || sc.Month_Label || sc.Title,
      pct: Number(sc.Pct || 0),
      type: sc.Test_Type || 'MINOR'
    }));

    return (
      '<div class="hdr">' +
      '<div class="hdr-left">' +
      '<img src="' + esc(b.logo || GPN.URLS.LOGO) + '" alt="Guided Path Noida">' +
      '<div><h2>' + esc(b.name || 'Guided Path Noida') + ' — Academic Report Card</h2>' +
      '<div class="meta">Session: ' + esc(b.session || '2026-27') + ' • Generated: ' + esc(d.generatedAt || todayISTStr()) + '</div>' +
      '</div></div></div>' +
      '<div class="box">' +
      '<table><tbody>' +
      '<tr><th>Student Name</th><td><strong>' + esc(st.Student_Name) + '</strong></td><th>Student ID</th><td><strong>' + esc(st.Student_ID) + '</strong></td></tr>' +
      '<tr><th>Class / Board</th><td>' + esc(st.Class) + ' (' + esc(st.Board || 'CBSE') + ')</td><th>Mode / Batch</th><td>' + esc(st.Mode) + (st.Batch_Name ? ' • ' + esc(st.Batch_Name) : '') + '</td></tr>' +
      '<tr><th>Father / Guardian</th><td>' + esc(st.Father_Name || '-') + '</td><th>Attendance</th><td><strong>' + esc(att.present) + '/' + esc(att.total) + ' (' + esc(att.pct) + '%)</strong></td></tr>' +
      '</tbody></table></div>' +
      '<div class="box"><h3>Performance Trend (Minor vs. Major Tests)</h3>' +
      renderSvgTrendChart(trendPts, { printMode: true }) + '</div>' +
      '<div class="box"><h3>Offline Center Monthly 5-Test Scores (' + offScores.length + ')</h3>' +
      (offScores.length
        ? '<table><thead><tr><th>Date</th><th>Month</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          offScores.map((s) => '<tr><td>' + esc(s.Date) + '</td><td>' + esc(s.Month_Label || '-') + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Test_Type) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
          '</tbody></table>'
        : '<div class="meta">No offline test scores recorded for this session.</div>') +
      '</div>' +
      '<div class="box"><h3>Online Assessment Results (' + onScores.length + ')</h3>' +
      (onScores.length
        ? '<table><thead><tr><th>Date</th><th>Assessment</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          onScores.map((s) => '<tr><td>' + esc(s.Date) + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Test_Type) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
          '</tbody></table>'
        : '<div class="meta">No published online exam results for this session.</div>') +
      '</div>' +
      (remarks.length
        ? '<div class="box"><h3>Faculty Badges &amp; Remarks</h3><ul>' +
          remarks.slice(0, 12).map((r) => '<li><strong>' + esc(r.Title) + '</strong> (' + esc(r.Type) + '): ' + esc(r.Message || '') + '</li>').join('') +
          '</ul></div>'
        : '')
    );
  }

  window.GPN_ADMIN_PDF = {
    openWelcomeKitModal,
    buildWelcomeKitHtml,
    buildStudentReportCardHtml
  };

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const isSuper = user && user.role === 'SUPER_ADMIN';
    let activeTab = 'overview';

    container.innerHTML =
      '<div class="gpn-tabs">' +
      '<button type="button" class="gpn-tab-btn active" data-tab="overview">📊 Executive &amp; Finance</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="pdfhub">🖨️ Pure-White PDF Hub</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="settings">⚙️ Settings &amp; Staff</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="logs">📋 Errors &amp; Activity</button>' +
      (isSuper ? '<button type="button" class="gpn-tab-btn" data-tab="maint">🛠️ Maintenance (T0001)</button>' : '') +
      '</div>' +
      '<div id="ovBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#ovBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'overview') return renderExecutiveAndFinance(bodyEl, isSuper);
      if (activeTab === 'pdfhub') return renderPdfHub(bodyEl);
      if (activeTab === 'settings') return renderSettingsAndStaff(bodyEl, isSuper);
      if (activeTab === 'logs') return renderErrorsAndActivity(bodyEl, isSuper);
      if (activeTab === 'maint' && isSuper) return renderMaintenance(bodyEl);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: EXECUTIVE OVERVIEW + SINGLE-FETCH FINANCIAL CONSOLE
   * ========================================================================== */
  async function renderExecutiveAndFinance(el, isSuper) {
    el.innerHTML = skeletonCards(4);

    const [ovRes, finRes, discRes] = await Promise.all([
      GPN.api('master.overview'),
      GPN.api('reports.financialConsole', { sessionLabel: 'ALL' }),
      GPN.api('discussions.admin.kpis', {}, { silentAuthRedirect: true })
    ]);

    if (!ovRes.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(ovRes.error || 'Could not load overview.') + '</div>';
      return;
    }

    const d = ovRes.data || {};
    const fc = (finRes.ok && finRes.data) ? finRes.data : { totals: {}, admins: [], batches: [], feeCycles: [], estoreOrders: [], walletCredits: [] };
    const dk = (discRes.ok && discRes.data && discRes.data.kpis) ? discRes.data.kpis : {};
    const pendingComments = Number(dk.pending || 0);
    const activeAdmins = Array.isArray(d.admins) && d.admins.length ? d.admins : (fc.admins || []);
    const byT = d.byTeacher || {};

    const alertChips = [];
    if (d.pendingApprovals > 0) {
      alertChips.push('<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm" id="btnJumpPending">⏳ ' + d.pendingApprovals + ' Online Self-Reg Pending →</button>');
    }
    if (d.reactivationRequests > 0) {
      alertChips.push('<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnJumpReact">🔄 ' + d.reactivationRequests + ' Reactivation Request(s) →</button>');
    }
    if (pendingComments > 0) {
      alertChips.push('<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpDisc">💬 ' + pendingComments + ' Pending Student Comments →</button>');
    }

    el.innerHTML =
      '<div class="gpn-alert ' + (d.launchEnabled ? 'gpn-alert-ok' : 'gpn-alert-warn') + ' gpn-between">' +
      '<div><strong>Guided Path Noida</strong> • Session <strong>' + esc(d.session || '2026-27') + '</strong> • Automation Status: ' +
      (d.launchEnabled ? '<span class="gpn-badge gpn-badge-ok">LIVE</span> Live WhatsApp/Email Active' : '<span class="gpn-badge gpn-badge-warn">DRAFT</span> Safe Pre-Launch Staging Mode') +
      '</div>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnOvRefresh">↻ Refresh</button>' +
      '</div>' +

      (alertChips.length ? '<div class="gpn-flex gpn-mb">' + alertChips.join('') + '</div>' : '') +

      '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
      '<div class="gpn-kpi" data-jump="admin-students" style="cursor:pointer">' +
      '<div class="gpn-kpi-label">Active Students</div>' +
      '<div class="gpn-kpi-value">' + esc(d.activeStudents || 0) + '</div>' +
      '<div class="gpn-kpi-sub">Offline: ' + esc(d.offlineActive || 0) + ' • Online: ' + esc(d.onlineActive || 0) + '</div></div>' +

      '<div class="gpn-kpi" data-jump="admin-fees" style="cursor:pointer">' +
      '<div class="gpn-kpi-label">GPN Center Fees</div>' +
      '<div class="gpn-kpi-value">' + formatINR((d.fees && d.fees.paidTotal) || 0) + '</div>' +
      '<div class="gpn-kpi-sub">Pending: ' + formatINR((d.fees && d.fees.pendingTotal) || 0) + ' • Overdue: ' + esc((d.fees && d.fees.overdueCycles) || 0) + '</div></div>' +

      '<div class="gpn-kpi" data-jump="admin-estore-promos" style="cursor:pointer">' +
      '<div class="gpn-kpi-label">E-Store &amp; Customers</div>' +
      '<div class="gpn-kpi-value">' + formatINR((fc.totals && fc.totals.estoreSales) || 0) + '</div>' +
      '<div class="gpn-kpi-sub">Customers: ' + esc(d.customersCount || 0) + ' • Contacts: ' + esc(d.contactsCount || 0) + '</div></div>' +

      '<div class="gpn-kpi" data-jump="admin-discussions" style="cursor:pointer">' +
      '<div class="gpn-kpi-label">Discussions &amp; Alerts</div>' +
      '<div class="gpn-kpi-value">' + esc(pendingComments) + '</div>' +
      '<div class="gpn-kpi-sub">Pending Comments • Open Errors: ' + esc(d.openErrors || 0) + '</div></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">Active Faculty Student Load</h3><span class="gpn-muted">Live from MASTER &gt; Admins</span></div>' +
      '<div class="gpn-grid gpn-grid-3">' +
      activeAdmins.map((a) =>
        '<div class="gpn-kpi">' +
        '<div class="gpn-kpi-label">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</div>' +
        '<div class="gpn-kpi-value">' + esc(byT[a.Admin_ID] || 0) + '</div>' +
        '<div class="gpn-kpi-sub">' + esc(a.Role) + ' • ' + esc(a.Full_Name || a.Email || '') + '</div>' +
        '</div>'
      ).join('') +
      '</div></div>' +

      '<div class="gpn-card gpn-card-gold">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">💰 Financial Overview Console (Tax-Ready In-Browser Slicing)</h3>' +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnFinCsv">⬇ Export CSV</button>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnFinPrint">🖨️ Pure-White Print</button>' +
      '</div></div>' +
      '<p class="gpn-muted" style="margin-top:0">Instant zero-lag slicing across GPN Center Fees, E-Store Sales, and Exam Wallet Credits.</p>' +

      '<div class="gpn-filter-bar gpn-mb">' +
      '<select class="gpn-select" id="finTeacher" style="max-width:170px"><option value="ALL">All Faculty</option>' +
      activeAdmins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
      '</select>' +
      '<select class="gpn-select" id="finClass" style="max-width:150px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
      '<select class="gpn-select" id="finBatch" style="max-width:170px"><option value="ALL">All Batches</option>' +
      (fc.batches || []).map((b) => '<option value="' + esc(b.Batch_Name) + '">' + esc(b.Batch_Name) + '</option>').join('') +
      '</select>' +
      '<select class="gpn-select" id="finSource" style="max-width:160px">' +
      '<option value="ALL">All Sources / Modes</option>' +
      '<option value="RAZORPAY">Online / Razorpay</option>' +
      '<option value="MANUAL">Manual / Cash / UPI</option>' +
      '</select>' +
      '<select class="gpn-select" id="finSession" style="max-width:140px"><option value="ALL">All Sessions</option></select>' +
      '</div>' +

      '<div id="finSliceOutput"></div>' +
      '</div>';

    // Populate unique sessions from data
    const sessSet = new Set([d.session || '2026-27']);
    (fc.feeCycles || []).forEach((x) => { if (x.Session_Label) sessSet.add(String(x.Session_Label)); });
    (fc.estoreOrders || []).forEach((x) => { if (x.Session_Label) sessSet.add(String(x.Session_Label)); });
    (fc.walletCredits || []).forEach((x) => { if (x.Session_Label) sessSet.add(String(x.Session_Label)); });
    const sessSel = el.querySelector('#finSession');
    Array.from(sessSet).sort().reverse().forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      sessSel.appendChild(opt);
    });

    el.querySelector('#btnOvRefresh').addEventListener('click', () => renderExecutiveAndFinance(el, isSuper));
    el.querySelectorAll('[data-jump]').forEach((card) => {
      card.addEventListener('click', () => openMod(card.dataset.jump));
    });
    const jPend = el.querySelector('#btnJumpPending');
    if (jPend) jPend.addEventListener('click', () => openMod('admin-online'));
    const jReact = el.querySelector('#btnJumpReact');
    if (jReact) jReact.addEventListener('click', () => openMod('admin-online'));
    const jDisc = el.querySelector('#btnJumpDisc');
    if (jDisc) jDisc.addEventListener('click', () => openMod('admin-discussions'));

    let lastSliced = { rows: [], feePaid: 0, feePending: 0, estorePaid: 0, walletPaid: 0, grandTotal: 0 };

    function computeSlice() {
      const tF = el.querySelector('#finTeacher').value;
      const cF = el.querySelector('#finClass').value;
      const bF = el.querySelector('#finBatch').value;
      const srcF = el.querySelector('#finSource').value;
      const sF = el.querySelector('#finSession').value;

      function matchSource(method, source) {
        if (srcF === 'ALL') return true;
        const comb = (String(method || '') + ' ' + String(source || '')).toUpperCase();
        const isRzp = comb.includes('RAZORPAY') || comb.includes('AUTO');
        return srcF === 'RAZORPAY' ? isRzp : !isRzp;
      }

      const fees = (fc.feeCycles || []).filter((r) => {
        if (tF !== 'ALL' && String(r.Teacher_ID) !== tF) return false;
        if (cF !== 'ALL' && String(r.Class) !== cF) return false;
        if (bF !== 'ALL' && String(r.Batch_Name) !== bF) return false;
        if (sF !== 'ALL' && r.Session_Label && String(r.Session_Label) !== sF) return false;
        if (r.Payment_Status === 'PAID' && !matchSource(r.Payment_Method, r.Payment_Source)) return false;
        return true;
      });

      const orders = (fc.estoreOrders || []).filter((r) => {
        if (tF !== 'ALL' && String(r.Teacher_ID) !== tF) return false;
        if (cF !== 'ALL' && String(r.Class) !== cF) return false;
        if (sF !== 'ALL' && r.Session_Label && String(r.Session_Label) !== sF) return false;
        if (!matchSource(r.Method, r.Order_Source)) return false;
        return true;
      });

      const wallets = (fc.walletCredits || []).filter((r) => {
        if (tF !== 'ALL' && String(r.Teacher_ID) !== tF) return false;
        if (cF !== 'ALL' && String(r.Class) !== cF) return false;
        if (sF !== 'ALL' && r.Session_Label && String(r.Session_Label) !== sF) return false;
        if (!matchSource(r.Method, r.Type)) return false;
        return true;
      });

      let feePaid = 0, feePending = 0;
      const byClass = {};
      const bump = (cls, key, val) => {
        const k = cls || 'General / Unassigned';
        if (!byClass[k]) byClass[k] = { cls: k, fees: 0, estore: 0, wallet: 0 };
        byClass[k][key] += Number(val || 0);
      };

      fees.forEach((f) => {
        if (f.Payment_Status === 'PAID') {
          const amt = Number(f.Paid_Amount || f.Cycle_Fee || 0);
          feePaid += amt;
          bump(f.Class, 'fees', amt);
        } else if (f.Payment_Status === 'UNPAID') {
          feePending += Number(f.Cycle_Fee || 0);
        }
      });

      let estorePaid = 0;
      orders.forEach((o) => {
        const amt = Number(o.Amount_Paid || 0);
        estorePaid += amt;
        bump(o.Class, 'estore', amt);
      });

      let walletPaid = 0;
      wallets.forEach((w) => {
        const amt = Number(w.Amount || 0);
        walletPaid += amt;
        bump(w.Class, 'wallet', amt);
      });

      const grandTotal = feePaid + estorePaid + walletPaid;
      const breakdownRows = Object.values(byClass).sort((a, b) => (b.fees + b.estore + b.wallet) - (a.fees + a.estore + a.wallet));
      lastSliced = { rows: breakdownRows, feePaid, feePending, estorePaid, walletPaid, grandTotal, feeCount: fees.filter((x) => x.Payment_Status === 'PAID').length, orderCount: orders.length, walletCount: wallets.length };

      el.querySelector('#finSliceOutput').innerHTML =
        '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees Paid</div><div class="gpn-kpi-value" style="color:var(--gpn-ok)">' + formatINR(feePaid) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(feePending) + '</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">E-Store Paid Sales</div><div class="gpn-kpi-value" style="color:var(--gpn-cyan)">' + formatINR(estorePaid) + '</div><div class="gpn-kpi-sub">' + orders.length + ' paid order(s)</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet Credits</div><div class="gpn-kpi-value">' + formatINR(walletPaid) + '</div><div class="gpn-kpi-sub">' + wallets.length + ' credit(s)</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Grand Total Collected</div><div class="gpn-kpi-value" style="color:var(--gpn-gold)">' + formatINR(grandTotal) + '</div><div class="gpn-kpi-sub">Isolated Tax Summary</div></div>' +
        '</div>' +
        '<div class="gpn-table-wrap">' +
        '<table class="gpn-table"><thead><tr><th>Class / Segment</th><th>GPN Center Fees</th><th>E-Store Sales</th><th>Exam Wallet</th><th>Total Collected</th></tr></thead><tbody>' +
        (breakdownRows.length
          ? breakdownRows.map((r) =>
              '<tr><td><strong>' + esc(r.cls) + '</strong></td><td>' + formatINR(r.fees) + '</td><td>' + formatINR(r.estore) + '</td><td>' + formatINR(r.wallet) + '</td><td><strong>' + formatINR(r.fees + r.estore + r.wallet) + '</strong></td></tr>'
            ).join('')
          : '<tr><td colspan="5">' + empty('No financial records match the selected slice.') + '</td></tr>') +
        '</tbody></table></div>';
    }

    ['finTeacher', 'finClass', 'finBatch', 'finSource', 'finSession'].forEach((id) => {
      el.querySelector('#' + id).addEventListener('change', computeSlice);
    });
    computeSlice();

    el.querySelector('#btnFinCsv').addEventListener('click', () => {
      downloadCsv(
        'GPN_Financial_Summary_' + todayISTStr() + '.csv',
        ['Class / Segment', 'GPN Center Fees (INR)', 'E-Store Sales (INR)', 'Exam Wallet Credits (INR)', 'Total Collected (INR)'],
        lastSliced.rows.map((r) => [r.cls, r.fees, r.estore, r.wallet, r.fees + r.estore + r.wallet])
      );
      toast('Financial CSV exported.', 'ok');
    });

    el.querySelector('#btnFinPrint').addEventListener('click', () => {
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN">' +
        '<div><h2>Guided Path Noida — Financial &amp; Tax Summary</h2>' +
        '<div class="meta">Generated: ' + esc(todayISTStr()) + ' • Teacher: ' + esc(el.querySelector('#finTeacher').value) + ' • Class: ' + esc(el.querySelector('#finClass').value) + ' • Source: ' + esc(el.querySelector('#finSource').value) + '</div></div></div></div>' +
        '<div class="box"><table><thead><tr><th>Revenue Stream</th><th>Collected (INR)</th><th>Notes</th></tr></thead><tbody>' +
        '<tr><td>GPN Center Fees</td><td><strong>' + formatINR(lastSliced.feePaid) + '</strong></td><td>' + lastSliced.feeCount + ' paid cycles • Pending: ' + formatINR(lastSliced.feePending) + '</td></tr>' +
        '<tr><td>GPN Study E-Store</td><td><strong>' + formatINR(lastSliced.estorePaid) + '</strong></td><td>' + lastSliced.orderCount + ' paid orders</td></tr>' +
        '<tr><td>Online Exam Wallet Credits</td><td><strong>' + formatINR(lastSliced.walletPaid) + '</strong></td><td>' + lastSliced.walletCount + ' wallet credits</td></tr>' +
        '<tr><th>Grand Total</th><th>' + formatINR(lastSliced.grandTotal) + '</th><th>Isolated Multi-Stream Total</th></tr>' +
        '</tbody></table></div>' +
        '<div class="box"><h3>Class-Wise Collection Breakdown</h3><table><thead><tr><th>Class</th><th>Center Fees</th><th>E-Store</th><th>Wallet</th><th>Total</th></tr></thead><tbody>' +
        lastSliced.rows.map((r) => '<tr><td>' + esc(r.cls) + '</td><td>' + formatINR(r.fees) + '</td><td>' + formatINR(r.estore) + '</td><td>' + formatINR(r.wallet) + '</td><td><strong>' + formatINR(r.fees + r.estore + r.wallet) + '</strong></td></tr>').join('') +
        '</tbody></table></div>';
      printPureWhitePdf('GPN Financial Summary — ' + todayISTStr(), html);
    });
  }

  /* ==========================================================================
   * TAB 2: PURE-WHITE PDF HUB (4 Core A4 Docs + E-Store Sales)
   * ========================================================================== */
  async function renderPdfHub(el) {
    el.innerHTML = skeletonCards(3);
    const [stRes, bRes, admRes] = await Promise.all([
      GPN.api('master.students.list', { status: 'ACTIVE' }),
      GPN.api('offline.batches.list', { status: 'ALL' }),
      GPN.api('master.admins.list')
    ]);

    const students = (stRes.ok && stRes.data && stRes.data.students) || [];
    const batches = (bRes.ok && bRes.data && bRes.data.batches) || [];
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || []).filter((a) => String(a.Admin_Status).toUpperCase() === 'ACTIVE');

    const stuOpts = students.map((s) =>
      '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ')</option>'
    ).join('');

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🖨️ Official Pure-White A4 PDF Hub</h3><span class="gpn-badge gpn-badge-gold">Zero Dark Ink Waste</span></div>' +
      '<p class="gpn-muted" style="margin-top:0">All documents render on clean #FFFFFF A4 layouts with clickable policy links and crisp Hindi Devanagari support.</p>' +
      '</div>' +

      '<div class="gpn-grid gpn-grid-2">' +

      // 1. 3-Way Bilingual Welcome Kit
      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">1. 3-Way Bilingual Welcome Kit PDF</h4>' +
      '<p class="gpn-muted" style="margin-top:0">Admin-only onboarding kit with auto-wiping one-time codes for Student &amp; Parent.</p>' +
      '<div class="gpn-field"><label>Select Student</label><select class="gpn-select" id="pdfWkStu">' + (stuOpts || '<option value="">No active students</option>') + '</select></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Language Mode</label><select class="gpn-select" id="pdfWkLang"><option value="BOTH">Both हिन्दी + English</option><option value="HI">हिन्दी Only</option><option value="EN">English Only</option></select></div>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnPdfWk">🖨️ Print Welcome Kit PDF</button>' +
      '</div>' +

      // 2. Dual-Board Student Report Card
      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">2. Dual-Board Student Report Card PDF</h4>' +
      '<p class="gpn-muted" style="margin-top:0">Offline Monthly 5-Tests + Online Exams + Pure-SVG Minor/Major trend chart.</p>' +
      '<div class="gpn-field"><label>Select Student</label><select class="gpn-select" id="pdfRcStu">' + (stuOpts || '<option value="">No active students</option>') + '</select></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Session Filter (Optional)</label><input class="gpn-input" id="pdfRcSess" placeholder="ALL or 2026-27" value="ALL"></div>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnPdfRc">🖨️ Print Report Card PDF</button>' +
      '</div>' +

      // 3. GPN Center Fee & Overdue Summary
      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">3. GPN Center Fee &amp; Overdue Summary PDF</h4>' +
      '<p class="gpn-muted" style="margin-top:0">Filtered collection or overdue roster with live digital/#refunds link.</p>' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="pdfFeeSt"><option value="OVERDUE">OVERDUE</option><option value="UNPAID">UNPAID</option><option value="PAID">PAID</option><option value="ALL">ALL</option></select></div>' +
      '<div class="gpn-field"><label>Class</label><select class="gpn-select" id="pdfFeeCls">' + classOptionsHtml('ALL', { includeAll: true }) + '</select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Faculty</label><select class="gpn-select" id="pdfFeeT"><option value="ALL">All Faculty</option>' + admins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + '</option>').join('') + '</select></div>' +
      '<div class="gpn-field"><label>Batch</label><select class="gpn-select" id="pdfFeeB"><option value="ALL">All Batches</option>' + batches.map((b) => '<option value="' + esc(b.Batch_Name) + '">' + esc(b.Batch_Name) + '</option>').join('') + '</select></div>' +
      '</div>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnPdfFee">🖨️ Print Fee Summary PDF</button>' +
      '</div>' +

      // 4. Offline Attendance Register & E-Store Sales
      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">4. Attendance Register &amp; E-Store Sales PDFs</h4>' +
      '<div class="gpn-field"><label>Offline Batch</label><select class="gpn-select" id="pdfAttBatch"><option value="ALL">All Batches</option>' + batches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_Name) + ' (' + esc(b.Class) + ')</option>').join('') + '</select></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>From Date (dd-MMM-yyyy)</label><input class="gpn-input" id="pdfAttFrom" placeholder="01-Dec-2026"></div>' +
      '<div class="gpn-field"><label>To Date (dd-MMM-yyyy)</label><input class="gpn-input" id="pdfAttTo" placeholder="' + esc(todayISTStr()) + '"></div>' +
      '</div>' +
      '<div class="gpn-flex gpn-mt">' +
      '<button type="button" class="gpn-btn gpn-btn-primary" id="btnPdfAtt">🖨️ Attendance Register PDF</button>' +
      '<button type="button" class="gpn-btn gpn-btn-outline" id="btnPdfEst">🖨️ E-Store Sales PDF</button>' +
      '</div></div>' +

      '</div>';

    el.querySelector('#btnPdfWk').addEventListener('click', async () => {
      const sid = el.querySelector('#pdfWkStu').value;
      if (!sid) { toast('Select a student first.', 'warn'); return; }
      const res = await GPN.api('reports.welcomeKit', { studentId: sid });
      if (!res.ok) { toast(res.error || 'Failed to build Welcome Kit.', 'err'); return; }
      printPureWhitePdf('Welcome Kit — ' + sid, buildWelcomeKitHtml(res.data, el.querySelector('#pdfWkLang').value));
    });

    el.querySelector('#btnPdfRc').addEventListener('click', async () => {
      const sid = el.querySelector('#pdfRcStu').value;
      if (!sid) { toast('Select a student first.', 'warn'); return; }
      const res = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: el.querySelector('#pdfRcSess').value.trim() || 'ALL' });
      if (!res.ok) { toast(res.error || 'Failed to build Report Card.', 'err'); return; }
      printPureWhitePdf('Report Card — ' + sid, buildStudentReportCardHtml(res.data));
    });

    el.querySelector('#btnPdfFee').addEventListener('click', async () => {
      const res = await GPN.api('reports.feeSummary', {
        status: el.querySelector('#pdfFeeSt').value,
        className: el.querySelector('#pdfFeeCls').value,
        teacherId: el.querySelector('#pdfFeeT').value,
        batchName: el.querySelector('#pdfFeeB').value
      });
      if (!res.ok) { toast(res.error || 'Failed to load Fee Summary.', 'err'); return; }
      const fd = res.data || {};
      const list = fd.cycles || [];
      const tot = fd.totals || {};
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN">' +
        '<div><h2>Guided Path Noida — GPN Center Fee Summary</h2>' +
        '<div class="meta">Session ' + esc(fd.session || '2026-27') + ' • Generated: ' + esc(fd.generatedAt || todayISTStr()) + '</div></div></div></div>' +
        '<div class="box"><strong>Paid:</strong> ' + formatINR(tot.paidSum) + ' (' + (tot.paidCount || 0) + ' cycles) &nbsp;|&nbsp; <strong>Unpaid:</strong> ' + formatINR(tot.unpaidSum) + ' (' + (tot.unpaidCount || 0) + ' cycles)<div class="meta">Refund Policy: <a href="' + esc(fd.refundsUrl || GPN.URLS.REFUNDS) + '">' + esc(fd.refundsUrl || GPN.URLS.REFUNDS) + '</a></div></div>' +
        '<table><thead><tr><th>Cycle</th><th>Student</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt / Ref</th></tr></thead><tbody>' +
        list.map((c) => '<tr><td>' + esc(c.Cycle_Label) + '</td><td><strong>' + esc(c.Student_Name) + '</strong> (' + esc(c.Student_ID) + ')</td><td>' + esc(c.Due_Date) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + esc(c.Payment_Status) + '</td><td>' + esc(c.Receipt_No || c.Payment_Method || '-') + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN Center Fee Summary', html);
    });

    el.querySelector('#btnPdfAtt').addEventListener('click', async () => {
      const res = await GPN.api('reports.attendanceSummary', {
        batchId: el.querySelector('#pdfAttBatch').value,
        dateFrom: el.querySelector('#pdfAttFrom').value.trim(),
        dateTo: el.querySelector('#pdfAttTo').value.trim()
      });
      if (!res.ok) { toast(res.error || 'Failed to load Attendance.', 'err'); return; }
      const ad = res.data || {};
      const t = ad.totals || {};
      const list = ad.attendance || [];
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN">' +
        '<div><h2>Guided Path Noida — Offline Attendance Register</h2>' +
        '<div class="meta">Session ' + esc(ad.session || '2026-27') + ' • Generated: ' + esc(ad.generatedAt || todayISTStr()) + '</div></div></div></div>' +
        '<div class="box">Total: <strong>' + (t.total || 0) + '</strong> • Present: <strong>' + (t.present || 0) + '</strong> • Absent: <strong>' + (t.absent || 0) + '</strong> • Late: <strong>' + (t.late || 0) + '</strong> • Leave: <strong>' + (t.leave || 0) + '</strong></div>' +
        '<table><thead><tr><th>Date</th><th>Batch</th><th>Student ID</th><th>Status</th><th>Remarks</th></tr></thead><tbody>' +
        list.slice(0, 400).map((r) => '<tr><td>' + esc(r.Date) + '</td><td>' + esc(r.Batch_ID) + '</td><td>' + esc(r.Student_ID) + '</td><td><strong>' + esc(r.Status) + '</strong></td><td>' + esc(r.Remarks || '-') + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN Attendance Register', html);
    });

    el.querySelector('#btnPdfEst').addEventListener('click', async () => {
      const res = await GPN.api('reports.estoreSales', {});
      if (!res.ok) { toast(res.error || 'Failed to load E-Store sales.', 'err'); return; }
      const ed = res.data || {};
      const list = ed.orders || [];
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN">' +
        '<div><h2>Guided Path Noida — E-Store Paid Sales Report</h2>' +
        '<div class="meta">Orders: ' + ((ed.totals && ed.totals.orderCount) || 0) + ' • Total Revenue: ' + formatINR((ed.totals && ed.totals.totalRevenue) || 0) + '</div></div></div></div>' +
        '<table><thead><tr><th>Order ID</th><th>Date</th><th>Buyer</th><th>Product</th><th>Amount</th><th>Method</th></tr></thead><tbody>' +
        list.map((o) => '<tr><td>' + esc(o.Order_ID) + '</td><td>' + esc(o.Order_Date) + '</td><td>' + esc(o.Customer_Name) + ' (' + esc(o.Buyer_ID) + ')</td><td>' + esc(o.Product_Name) + '</td><td><strong>' + formatINR(o.Amount_Paid) + '</strong></td><td>' + esc(o.Method || o.Order_Source) + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN E-Store Sales Report', html);
    });
  }

  /* ==========================================================================
   * TAB 3: CLEAN SETTINGS CARDS (+ Phase 3.5 Welcome Caps) & STAFF MANAGER
   * Note: Modules_Registry is intentionally omitted from Settings UI (File 12 §1.3)
   * ========================================================================== */
  const CURATED_TOGGLES = [
    { key: 'SYSTEM_LAUNCH_ENABLED', label: 'Master Launch Kill-Switch', hint: 'Keep FALSE during staging. Flip TRUE only at Go-Live.', dangerOnTrue: true },
    { key: 'LEADERBOARD_PUBLIC_ENABLED', label: 'Public Merit Leaderboards', hint: 'Enables PII-free Offline & Online leaderboards.' },
    { key: 'COMMENTS_ENABLED', label: 'Student Discussions (Blogger)', hint: 'Global toggle for post-only Student Discussions.' },
    { key: 'ESTORE_ENABLED', label: 'GPN Study E-Store', hint: 'Controls public storefront availability.' },
    { key: 'ONLINE_SELF_REG_ENABLED', label: 'Online Student Self-Registration', hint: 'Allows new online students to register with WhatsApp OTP.' }
  ];

  const CURATED_INPUTS = [
    { key: 'ESTORE_WELCOME_5_CAP', label: 'E-Store 5% Welcome Cap (₹)', type: 'number', hint: 'Max discount cap in INR for 50% profile coupon (GPN5-Uxxxx).' },
    { key: 'ESTORE_WELCOME_10_CAP', label: 'E-Store 10% Welcome Cap (₹)', type: 'number', hint: 'Max discount cap in INR for 100% WhatsApp-verified coupon (GPN10-Uxxxx).' },
    { key: 'REFUND_POLICY_URL', label: 'Official Refund Policy URL', type: 'url', hint: 'Keep pointed to https://my.guidedpathnoida.in/digital/#refunds.' },
    { key: 'R2_LINK_TTL_SECONDS', label: 'Private R2 Link Expiry (Seconds)', type: 'number', hint: 'Default 600s (10 minutes) for paid downloads.' },
    { key: 'ONLINE_LB_MIN_TESTS', label: 'Online Leaderboard Min Tests', type: 'number', hint: 'Minimum published online tests required to rank (default 2).' },
    { key: 'ADMIN_EMAIL_TO', label: 'Admin Digest & Alert Email', type: 'email', hint: 'Receives Day 15/20/25/30 overdue digests and payment alerts.' },
    { key: 'TEST_ADMIN_WHATSAPP', label: 'Staging Whitelist WhatsApp (10-Digit)', type: 'tel', hint: 'Only number allowed real OTPs while Launch Kill-Switch is FALSE.' }
  ];

  async function renderSettingsAndStaff(el, isSuper) {
    el.innerHTML = skeletonCards(3);
    const res = await GPN.api('master.settings.get');
    if (!res.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>';
      return;
    }
    const sMap = (res.data && res.data.settingsMap) || {};
    const allSettings = (res.data && res.data.settings) || [];
    const admins = (res.data && res.data.admins) || [];
    const curatedKeys = new Set(CURATED_TOGGLES.map((x) => x.key).concat(CURATED_INPUTS.map((x) => x.key)));
    const devSettings = allSettings.filter((s) => !curatedKeys.has(s.Setting_Key));

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">⚙️ Core System Controls</h3>' +
      (isSuper ? '<span class="gpn-badge gpn-badge-gold">Super Admin Editable</span>' : '<span class="gpn-badge gpn-badge-info">Read-Only (T0001 Edits)</span>') +
      '</div>' +
      '<div class="gpn-grid gpn-grid-2">' +
      CURATED_TOGGLES.map((t) => {
        const isOn = String(sMap[t.key] || 'FALSE').toUpperCase() === 'TRUE';
        return (
          '<div class="gpn-card" style="padding:12px;margin:0">' +
          '<div class="gpn-between">' +
          '<div><strong>' + esc(t.label) + '</strong><div class="gpn-muted" style="font-size:0.78rem">' + esc(t.hint) + '</div></div>' +
          '<button type="button" class="gpn-btn gpn-btn-sm ' + (isOn ? (t.dangerOnTrue ? 'gpn-btn-ok' : 'gpn-btn-primary') : 'gpn-btn-outline') + ' btnToggleSet" data-key="' + esc(t.key) + '" data-val="' + (isOn ? 'TRUE' : 'FALSE') + '" data-danger="' + (t.dangerOnTrue ? '1' : '0') + '"' + (isSuper ? '' : ' disabled') + '>' + (isOn ? 'ON (TRUE)' : 'OFF (FALSE)') + '</button>' +
          '</div></div>'
        );
      }).join('') +
      '</div>' +

      '<hr class="gpn-divider">' +
      '<h4 style="margin:0 0 10px;color:var(--gpn-gold)">Policy, E-Store Welcome Caps &amp; Operational Values</h4>' +
      '<div class="gpn-grid gpn-grid-2">' +
      CURATED_INPUTS.map((inp) =>
        '<div class="gpn-field">' +
        '<label>' + esc(inp.label) + '</label>' +
        '<div class="gpn-flex">' +
        '<input class="gpn-input" type="' + esc(inp.type) + '" id="setInp_' + esc(inp.key) + '" value="' + esc(sMap[inp.key] ?? '') + '"' + (isSuper ? '' : ' readonly') + '>' +
        (isSuper ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnSaveSet" data-key="' + esc(inp.key) + '">Save</button>' : '') +
        '</div>' +
        '<small class="gpn-muted">' + esc(inp.hint) + '</small>' +
        '</div>'
      ).join('') +
      '</div>' +

      '<details class="gpn-mt">' +
      '<summary style="cursor:pointer;font-weight:700;color:var(--gpn-cyan)">🔧 Developer &amp; Template Invariants (' + devSettings.length + ' keys)</summary>' +
      '<div class="gpn-table-wrap gpn-mt-sm">' +
      '<table class="gpn-table"><thead><tr><th>Setting_Key</th><th>Setting_Value</th><th>Description</th>' + (isSuper ? '<th>Action</th>' : '') + '</tr></thead><tbody>' +
      devSettings.map((s) =>
        '<tr><td><code>' + esc(s.Setting_Key) + '</code></td>' +
        '<td>' + (isSuper ? '<input class="gpn-input devSetVal" data-key="' + esc(s.Setting_Key) + '" value="' + esc(s.Setting_Value) + '" style="min-width:180px">' : esc(s.Setting_Value)) + '</td>' +
        '<td class="gpn-muted" style="font-size:0.78rem">' + esc(s.Description || '-') + '</td>' +
        (isSuper ? '<td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnSaveDevSet" data-key="' + esc(s.Setting_Key) + '">Save</button></td>' : '') +
        '</tr>'
      ).join('') +
      '</tbody></table></div>' +
      '</details>' +
      '</div>' +

      // Staff & Teachers Manager
      '<div class="gpn-card">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">👩‍🏫 Staff &amp; Teachers Directory (' + admins.length + ')</h3>' +
      (isSuper ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddStaff">+ Add Staff / Teacher</button>' : '') +
      '</div>' +
      '<p class="gpn-muted" style="margin-top:0">Teachers (T0003+) automatically see only Offline Coaching, Online &amp; Exams, and Student Discussions.</p>' +
      '<div class="gpn-table-wrap">' +
      '<table class="gpn-table"><thead><tr><th>Staff ID</th><th>Name</th><th>Role</th><th>Email &amp; Phone</th><th>Status</th>' + (isSuper ? '<th>Actions</th>' : '') + '</tr></thead><tbody>' +
      admins.map((a) => {
        const isCore = a.Admin_ID === 'T0001' || a.Admin_ID === 'T0002';
        return (
          '<tr>' +
          '<td><strong>' + esc(a.Admin_ID) + '</strong></td>' +
          '<td><strong>' + esc(a.Display_Name) + '</strong><div class="gpn-muted" style="font-size:0.78rem">' + esc(a.Full_Name || '') + '</div></td>' +
          '<td>' + statusBadge(a.Role) + '</td>' +
          '<td><div>' + esc(a.Email || '-') + '</div><div class="gpn-muted" style="font-size:0.78rem">' + esc(a.Phone || '-') + '</div></td>' +
          '<td>' + statusBadge(a.Admin_Status) + '</td>' +
          (isSuper
            ? '<td><div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdStaff" data-id="' + esc(a.Admin_ID) + '">Edit</button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnRstStaff" data-id="' + esc(a.Admin_ID) + '">🔑 Reset PW</button>' +
              (a.Admin_ID !== 'T0001' ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnTogStaff" data-id="' + esc(a.Admin_ID) + '">' + (String(a.Admin_Status).toUpperCase() === 'ACTIVE' ? 'Deactivate' : 'Activate') + '</button>' : '') +
              (!isCore ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelStaff" data-id="' + esc(a.Admin_ID) + '">Delete</button>' : '') +
              '</div></td>'
            : '') +
          '</tr>'
        );
      }).join('') +
      '</tbody></table></div></div>';

    if (!isSuper) return;

    el.querySelectorAll('.btnToggleSet').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.key;
        const nextVal = btn.dataset.val === 'TRUE' ? 'FALSE' : 'TRUE';
        if (btn.dataset.danger === '1' && nextVal === 'TRUE') {
          const ok = await confirmDialog(
            'Enable Live Production Automation?',
            'Flipping SYSTEM_LAUNCH_ENABLED to TRUE activates real WhatsApp templates, emails, and blocks Pre-Launch Factory Reset. Confirm only after passing Go-Live gates.',
            { requireText: 'GO-LIVE', okText: 'Enable Live Mode', danger: true }
          );
          if (!ok) return;
        }
        btn.disabled = true;
        const r = await GPN.api('master.settings.update', { Setting_Key: key, Setting_Value: nextVal });
        if (r.ok) {
          toast(key + ' updated to ' + nextVal, 'ok');
          renderSettingsAndStaff(el, isSuper);
        } else {
          btn.disabled = false;
          toast(r.error || 'Update failed.', 'err');
        }
      });
    });

    el.querySelectorAll('.btnSaveSet').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.key;
        const val = el.querySelector('#setInp_' + key).value.trim();
        btn.disabled = true;
        const r = await GPN.api('master.settings.update', { Setting_Key: key, Setting_Value: val });
        btn.disabled = false;
        if (r.ok) toast('Saved ' + key, 'ok');
        else toast(r.error || 'Save failed.', 'err');
      });
    });

    el.querySelectorAll('.btnSaveDevSet').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.key;
        const inp = el.querySelector('.devSetVal[data-key="' + key + '"]');
        const r = await GPN.api('master.settings.update', { Setting_Key: key, Setting_Value: inp ? inp.value.trim() : '' });
        if (r.ok) toast('Saved ' + key, 'ok');
        else toast(r.error || 'Save failed.', 'err');
      });
    });

    el.querySelector('#btnAddStaff').addEventListener('click', () => openStaffModal(null, () => renderSettingsAndStaff(el, isSuper)));

    el.querySelectorAll('.btnEdStaff').forEach((b) => {
      b.addEventListener('click', () => {
        const stf = admins.find((x) => x.Admin_ID === b.dataset.id);
        if (stf) openStaffModal(stf, () => renderSettingsAndStaff(el, isSuper));
      });
    });

    el.querySelectorAll('.btnRstStaff').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Reset Staff Password?', 'Generate a fresh one-time login password for ' + b.dataset.id + '?');
        if (!ok) return;
        const r = await GPN.api('master.users.resetPassword', { userType: 'ADMIN', userId: b.dataset.id });
        if (!r.ok) { toast(r.error || 'Reset failed.', 'err'); return; }
        openModal('🔑 Temporary Staff Password',
          '<p>Share this one-time password securely with <strong>' + esc(b.dataset.id) + '</strong>:</p>' +
          '<div class="gpn-alert gpn-alert-ok" style="font-size:1.2rem;font-weight:800;text-align:center">' + esc(r.data.temporaryPassword) + '</div>' +
          '<p class="gpn-muted">They will be prompted to set a personal password on next sign-in.</p>',
          { size: 'sm' }
        );
      });
    });

    el.querySelectorAll('.btnTogStaff').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('master.admins.toggleStatus', { adminId: b.dataset.id });
        if (r.ok) { toast(b.dataset.id + ' -> ' + r.data.Admin_Status, 'ok'); renderSettingsAndStaff(el, isSuper); }
        else toast(r.error || 'Status update failed.', 'err');
      });
    });

    el.querySelectorAll('.btnDelStaff').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Staff Member?', 'Permanently delete ' + b.dataset.id + '? Blocked automatically if active students or batches are still assigned.', { requireText: 'DELETE', danger: true, okText: 'Delete Staff' });
        if (!ok) return;
        const r = await GPN.api('master.admins.delete', { adminId: b.dataset.id, confirmText: 'DELETE' });
        if (r.ok) { toast('Staff ' + b.dataset.id + ' deleted.', 'ok'); renderSettingsAndStaff(el, isSuper); }
        else toast(r.error || 'Could not delete staff.', 'err');
      });
    });
  }

  function openStaffModal(staff, onSaved) {
    const isEdit = Boolean(staff);
    const s = staff || {};
    openModal(isEdit ? 'Edit Staff — ' + s.Admin_ID : 'Add Staff / Teacher',
      '<form id="frmStaff">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Display Name *</label><input class="gpn-input" id="stfDisp" value="' + esc(s.Display_Name || '') + '" placeholder="e.g. Mr. Verma Sir" required></div>' +
      '<div class="gpn-field"><label>Full Name *</label><input class="gpn-input" id="stfFull" value="' + esc(s.Full_Name || '') + '" placeholder="Full official name" required></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Role *</label><select class="gpn-select" id="stfRole"' + (s.Admin_ID === 'T0001' ? ' disabled' : '') + '>' +
      (s.Admin_ID === 'T0001' ? '<option value="SUPER_ADMIN" selected>SUPER_ADMIN</option>' : '') +
      '<option value="TEACHER"' + (s.Role === 'TEACHER' || !isEdit ? ' selected' : '') + '>TEACHER (Offline, Online, Discussions)</option>' +
      '<option value="ADMIN"' + (s.Role === 'ADMIN' ? ' selected' : '') + '>ADMIN (Full Operations)</option>' +
      '</select></div>' +
      '<div class="gpn-field"><label>10-Digit Mobile</label><input class="gpn-input" type="tel" maxlength="10" id="stfPhone" value="' + esc(s.Phone || '') + '" placeholder="9876543210"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Official Gmail / Email (Used for Google Sign-In) *</label><input class="gpn-input" type="email" id="stfEmail" value="' + esc(s.Email || '') + '" required></div>' +
      '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold" id="btnStfSave">' + (isEdit ? 'Update Staff' : 'Create Staff Account') + '</button></div>' +
      '</form>',
      { size: 'sm' }
    );

    document.getElementById('frmStaff').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnStfSave');
      btn.disabled = true;
      const r = await GPN.api('master.admins.save', {
        Admin_ID: isEdit ? s.Admin_ID : '',
        Display_Name: document.getElementById('stfDisp').value.trim(),
        Full_Name: document.getElementById('stfFull').value.trim(),
        Role: s.Admin_ID === 'T0001' ? 'SUPER_ADMIN' : document.getElementById('stfRole').value,
        Email: document.getElementById('stfEmail').value.trim(),
        Phone: document.getElementById('stfPhone').value.trim()
      });
      btn.disabled = false;
      if (!r.ok) { toast(r.error || 'Failed to save staff.', 'err'); return; }
      closeModal(true);
      if (r.data && r.data.temporaryPassword) {
        openModal('✅ Staff Created — ' + r.data.Admin_ID,
          '<p>Account <strong>' + esc(r.data.Admin_ID) + '</strong> is active. They can sign in via Google Sign-In or with this one-time password:</p>' +
          '<div class="gpn-alert gpn-alert-ok" style="font-size:1.2rem;font-weight:800;text-align:center">' + esc(r.data.temporaryPassword) + '</div>',
          { size: 'sm' }
        );
      } else {
        toast('Staff updated.', 'ok');
      }
      if (onSaved) onSaved();
    });
  }

  /* ==========================================================================
   * TAB 4: ERROR REPORTS & ACTIVITY LOG
   * ========================================================================== */
  async function renderErrorsAndActivity(el, isSuper) {
    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">⚠️ User Error Reports</h3>' +
      '<div class="gpn-flex">' +
      '<select class="gpn-select" id="errFilterSt" style="max-width:130px"><option value="OPEN">OPEN</option><option value="RESOLVED">RESOLVED</option><option value="ALL">ALL</option></select>' +
      (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnPurgeErr">🗑 Purge Resolved</button>' : '') +
      (isSuper ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnArch90">📦 Archive &gt;90d Logs</button>' : '') +
      '</div></div>' +
      '<div id="errListWrap">' + loading('Loading error reports...') + '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📜 System Activity Audit Log</h3></div>' +
      '<div class="gpn-filter-bar gpn-mb">' +
      '<input class="gpn-input" id="actSearch" placeholder="Search action, actor ID, details..." style="max-width:260px">' +
      '<input class="gpn-input" id="actActor" placeholder="Actor ID (e.g. T0001)" style="max-width:150px">' +
      '<select class="gpn-select" id="actLimit" style="max-width:120px"><option value="50">Last 50</option><option value="100" selected>Last 100</option><option value="250">Last 250</option></select>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnActLoad">Filter</button>' +
      '</div>' +
      '<div id="actListWrap">' + loading('Loading activity log...') + '</div>' +
      '</div>';

    async function loadErrors() {
      const wrap = el.querySelector('#errListWrap');
      const res = await GPN.api('master.errors.list', { status: el.querySelector('#errFilterSt').value });
      if (!res.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
      const list = (res.data && res.data.errorReports) || [];
      if (!list.length) { wrap.innerHTML = empty('No error reports in this view.'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>ID &amp; Time</th><th>User</th><th>Page / Section</th><th>Description</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
        list.map((r) => {
          const isOpen = String(r.Status || 'OPEN').toUpperCase() === 'OPEN';
          return (
            '<tr>' +
            '<td><strong>' + esc(r.Report_ID) + '</strong><div class="gpn-muted" style="font-size:0.76rem">' + esc(r.Reported_At) + '</div></td>' +
            '<td>' + esc(r.User_ID || 'Guest') + '<div class="gpn-muted" style="font-size:0.76rem">' + esc(r.User_Role || '') + '</div></td>' +
            '<td>' + esc(r.Page || '-') + '<div class="gpn-muted" style="font-size:0.76rem">' + esc(r.Tab_Module || '') + '</div></td>' +
            '<td style="max-width:260px">' + esc(r.Description) + '</td>' +
            '<td>' + statusBadge(r.Status) + (r.Resolved_At ? '<div class="gpn-muted" style="font-size:0.74rem">' + esc(r.Resolved_By) + ' • ' + esc(r.Resolved_At) + '</div>' : '') + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn ' + (isOpen ? 'gpn-btn-ok' : 'gpn-btn-outline') + ' gpn-btn-sm btnResErr" data-id="' + esc(r.Report_ID) + '" data-next="' + (isOpen ? 'RESOLVED' : 'OPEN') + '">' + (isOpen ? '✓ Resolve' : 'Reopen') + '</button>' +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelErr" data-id="' + esc(r.Report_ID) + '">Delete</button>' : '') +
            '</div></td></tr>'
          );
        }).join('') +
        '</tbody></table></div>';

      wrap.querySelectorAll('.btnResErr').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('master.errors.resolve', { reportId: b.dataset.id, status: b.dataset.next });
          if (r.ok) { toast('Report ' + b.dataset.id + ' -> ' + b.dataset.next, 'ok'); loadErrors(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
      wrap.querySelectorAll('.btnDelErr').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('master.errors.purgeResolved', { reportId: b.dataset.id });
          if (r.ok) { toast('Deleted ' + b.dataset.id, 'ok'); loadErrors(); }
          else toast(r.error || 'Delete failed.', 'err');
        });
      });
    }

    async function loadActivity() {
      const wrap = el.querySelector('#actListWrap');
      const res = await GPN.api('master.activity.list', {
        search: el.querySelector('#actSearch').value.trim(),
        actorId: el.querySelector('#actActor').value.trim() || 'ALL',
        limit: Number(el.querySelector('#actLimit').value) || 100
      });
      if (!res.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
      const list = (res.data && res.data.activity) || [];
      if (!list.length) { wrap.innerHTML = empty('No activity log entries match your filter.'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Timestamp (IST)</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead><tbody>' +
        list.map((a) =>
          '<tr><td style="white-space:nowrap">' + esc(a.Timestamp) + '</td><td><strong>' + esc(a.User_ID) + '</strong> <span class="gpn-muted">(' + esc(a.Role) + ')</span></td><td><code>' + esc(a.Action) + '</code></td><td>' + esc(a.Details) + '</td></tr>'
        ).join('') +
        '</tbody></table></div>';
    }

    el.querySelector('#errFilterSt').addEventListener('change', loadErrors);
    el.querySelector('#btnActLoad').addEventListener('click', loadActivity);
    el.querySelector('#actSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadActivity(); });

    const btnPurge = el.querySelector('#btnPurgeErr');
    if (btnPurge) {
      btnPurge.addEventListener('click', async () => {
        const ok = await confirmDialog('Purge All Resolved Reports?', 'Permanently delete every RESOLVED error report row?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('master.errors.purgeResolved', {});
        if (r.ok) { toast('Purged ' + (r.data.deletedCount || 0) + ' resolved report(s).', 'ok'); loadErrors(); }
        else toast(r.error || 'Purge failed.', 'err');
      });
    }

    const btnArch = el.querySelector('#btnArch90');
    if (btnArch) {
      btnArch.addEventListener('click', async () => {
        const ok = await confirmDialog('Archive Logs Older Than 90 Days?', 'Moves 90+ day old Activity, Resolved Errors, and Automation logs to a JSON archive in Drive Backups.');
        if (!ok) return;
        const r = await GPN.api('maintenance.logs.archiveNow', {});
        if (r.ok) { toast('Archived ' + (r.data.totalArchived || 0) + ' old log rows.', 'ok'); loadErrors(); loadActivity(); }
        else toast(r.error || 'Archive failed.', 'err');
      });
    }

    loadErrors();
    loadActivity();
  }

  /* ==========================================================================
   * TAB 5: SUPER-ADMIN (T0001) DIAGNOSTICS, SYNC ALL, CLEANERS, RESTORE & RESET
   * ========================================================================== */
  async function renderMaintenance(el) {
    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">🩺 1-Click System Diagnostics &amp; Self-Healing Sync All</h3>' +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnRunDiag">🩺 Run Diagnostics</button>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnRunSync">🔄 Fix / Sync All Sheets</button>' +
      '</div></div>' +
      '<p class="gpn-muted" style="margin-top:0">Verifies all 8 Spreadsheets, 3 Bound Drive Folders, 20 Script Properties, Cloudflare Workers, and n8n Bridge.</p>' +
      '<div id="diagResultWrap">' + empty('Click "Run Diagnostics" to inspect live system health.') + '</div>' +
      '</div>' +

      '<div class="gpn-grid gpn-grid-2 gpn-mb">' +

      // D1 & R2 Cleaners
      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">🧹 Cloudflare D1 SQL &amp; R2 Hygiene Cleaners</h4>' +
      '<p class="gpn-muted" style="margin-top:0">Safe edge maintenance without touching raw SQL or buckets.</p>' +
      '<div class="gpn-flex" style="flex-wrap:wrap">' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnD1Rate">Clear Expired Rate-Limits</button>' +
      '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm" id="btnD1Spam">Delete Spam &amp; Rejected</button>' +
      '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnD1Purge">Purge Test Comments (Pre-Launch)</button>' +
      '</div>' +
      '<hr class="gpn-divider">' +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnR2Scan">Scan R2 Paths</button>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnR2Fix">Auto-Fix R2 Domain Prefixes</button>' +
      '</div>' +
      '<div id="cleanerOut" class="gpn-mt-sm"></div>' +
      '</div>' +

      // Backups & 1-Workbook Restore
      '<div class="gpn-card">' +
      '<div class="gpn-card-header">' +
      '<h4 class="gpn-card-title">💾 Vault Backups &amp; 1-Workbook Restore</h4>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnBackupNow">+ Instant Backup</button>' +
      '</div>' +
      '<div id="backupWrap">' + loading('Loading Drive Backup Vault...') + '</div>' +
      '</div>' +

      '</div>' +

      '<div class="gpn-grid gpn-grid-2">' +

      // Annual Session Rollover
      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">📅 Annual Academic Session Rollover</h4>' +
      '<p class="gpn-muted" style="margin-top:0">Takes a PreAction backup first, updates session dates, and optionally promotes active classes.</p>' +
      '<form id="frmRollover">' +
      '<div class="gpn-field"><label>New Session Label *</label><input class="gpn-input" id="roLabel" placeholder="2027-28" required></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Start Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="roStart" placeholder="01-Apr-2027" required></div>' +
      '<div class="gpn-field"><label>End Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="roEnd" placeholder="31-Mar-2028" required></div>' +
      '</div>' +
      '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer"><input type="checkbox" id="roPromote"> Auto-promote active students (Nursery → Class 12)</label>' +
      '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Run Session Rollover</button>' +
      '</form></div>' +

      // Kill-Switch Pre-Launch Factory Reset
      '<div class="gpn-card" style="border-color:rgba(239,68,68,0.5)">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px;color:#FCA5A5">🧨 Pre-Launch Factory Reset (Staging Only)</h4>' +
      '<p class="gpn-muted" style="margin-top:0">Hard-blocked whenever <code>SYSTEM_LAUNCH_ENABLED = TRUE</code>. Preserves Admins, Settings, Modules, Presets, Categories, Footer, Socials, Counters &amp; Hubs; wipes operational dummy rows and resets IDs to 0001.</p>' +
      '<div class="gpn-grid gpn-grid-2" style="gap:6px;font-size:0.84rem">' +
      '<label><input type="checkbox" id="frProd"> Also wipe Products</label>' +
      '<label><input type="checkbox" id="frCpn"> Also wipe Coupons</label>' +
      '<label><input type="checkbox" id="frAnn"> Also wipe Announcements</label>' +
      '<label><input type="checkbox" id="frFiles"> Also wipe Study Files</label>' +
      '<label><input type="checkbox" id="frMat"> Also wipe Online Material</label>' +
      '<label><input type="checkbox" id="frCont"> Also wipe dummy Contacts</label>' +
      '</div>' +
      '<button type="button" class="gpn-btn gpn-btn-danger gpn-mt" id="btnFactoryReset">🧨 Run Pre-Launch Factory Reset</button>' +
      '</div>' +

      '</div>';

    // 1. Diagnostics
    el.querySelector('#btnRunDiag').addEventListener('click', async () => {
      const wrap = el.querySelector('#diagResultWrap');
      wrap.innerHTML = loading('Checking all 8 workbooks, Drive folders, Script Properties & Cloudflare Workers...');
      const r = await GPN.api('maintenance.diagnostics');
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const c = r.data || {};
      const badge = (ok) => ok ? '<span class="gpn-badge gpn-badge-ok">OK</span>' : '<span class="gpn-badge gpn-badge-err">FAIL</span>';

      wrap.innerHTML =
        '<div class="gpn-grid gpn-grid-2">' +
        '<div class="gpn-card" style="padding:10px;margin:0"><strong>8 Spreadsheets</strong><div class="gpn-mt-sm">' +
        (c.spreadsheets || []).map((s) => '<div class="gpn-between" style="font-size:0.82rem;margin-bottom:4px"><span>' + esc(s.key) + ' (' + esc(s.tabs || 0) + ' tabs)</span>' + badge(s.ok) + '</div>').join('') +
        '</div></div>' +
        '<div class="gpn-card" style="padding:10px;margin:0"><strong>Drive Folders &amp; External Edge</strong><div class="gpn-mt-sm">' +
        (c.driveFolders || []).map((f) => '<div class="gpn-between" style="font-size:0.82rem;margin-bottom:4px"><span>📁 ' + esc(f.expectedName) + '</span>' + badge(f.ok) + '</div>').join('') +
        (c.externalServices || []).map((x) => '<div class="gpn-between" style="font-size:0.82rem;margin-bottom:4px"><span>🌐 ' + esc(x.name) + '</span>' + badge(x.ok) + '</div>').join('') +
        '</div></div>' +
        '</div>' +
        '<details class="gpn-mt-sm"><summary style="cursor:pointer;font-size:0.84rem;color:var(--gpn-cyan)">Script Properties (' + (c.scriptProperties || []).filter((p) => p.set).length + '/' + (c.scriptProperties || []).length + ' configured)</summary>' +
        '<div class="gpn-flex gpn-mt-sm" style="flex-wrap:wrap">' +
        (c.scriptProperties || []).map((p) => '<span class="gpn-badge ' + (p.set ? 'gpn-badge-ok' : 'gpn-badge-warn') + '">' + esc(p.key) + '</span>').join('') +
        '</div></details>';
    });

    // 2. Sync All
    el.querySelector('#btnRunSync').addEventListener('click', async () => {
      const ok = await confirmDialog('Run Self-Healing Sync All?', 'Restores any missing tabs/headers/@ text formats, binds Drive folders, and runs safe in-place migrations.');
      if (!ok) return;
      const btn = el.querySelector('#btnRunSync');
      btn.disabled = true;
      btn.textContent = 'Syncing...';
      const r = await GPN.api('maintenance.syncAll', { forcePrune: false });
      btn.disabled = false;
      btn.textContent = '🔄 Fix / Sync All Sheets';
      if (!r.ok) { toast(r.error || 'Sync failed.', 'err'); return; }
      const rep = r.data || {};
      toast('Sync All complete! Created: ' + (rep.createdTabs || []).length + ', Extended: ' + (rep.extendedTabs || []).length + ', Pruned: ' + (rep.prunedTabsDeleted || []).length, 'ok');
    });

    // 3. D1 SQL Cleaner & R2 Hygiene
    async function runD1Clean(action, needPurge) {
      let confirmText = '';
      if (needPurge) {
        const ok = await confirmDialog('Purge Pre-Launch Test Comments?', 'Permanently deletes all test comments from Cloudflare D1 (strictly blocked in Live Mode).', { requireText: 'PURGE', danger: true, okText: 'Purge D1' });
        if (!ok) return;
        confirmText = 'PURGE';
      }
      const r = await GPN.api('discussions.admin.cleanD1', { cleanAction: action, confirmText });
      if (r.ok) {
        toast('D1 Cleaner (' + action + ') completed.', 'ok');
        el.querySelector('#cleanerOut').innerHTML = '<div class="gpn-alert gpn-alert-ok" style="font-size:0.82rem">' + esc(JSON.stringify(r.data)) + '</div>';
      } else {
        toast(r.error || 'D1 Cleaner failed.', 'err');
      }
    }
    el.querySelector('#btnD1Rate').addEventListener('click', () => runD1Clean('CLEAR_EXPIRED_RATE_LIMITS', false));
    el.querySelector('#btnD1Spam').addEventListener('click', () => runD1Clean('DELETE_SPAM_REJECTED', false));
    el.querySelector('#btnD1Purge').addEventListener('click', () => runD1Clean('PURGE_TEST_COMMENTS', true));

    async function runR2(autoFix) {
      const r = await GPN.api('maintenance.r2Hygiene', { autoFix });
      if (!r.ok) { toast(r.error || 'R2 Hygiene failed.', 'err'); return; }
      const d = r.data || {};
      el.querySelector('#cleanerOut').innerHTML =
        '<div class="gpn-alert ' + (d.issuesCount ? 'gpn-alert-warn' : 'gpn-alert-ok') + '" style="font-size:0.82rem">' +
        'Scanned 3 R2 tables: <strong>' + (d.issuesCount || 0) + '</strong> issue(s) found, <strong>' + (d.fixedCount || 0) + '</strong> auto-fixed.</div>';
    }
    el.querySelector('#btnR2Scan').addEventListener('click', () => runR2(false));
    el.querySelector('#btnR2Fix').addEventListener('click', () => runR2(true));

    // 4. Backups & 1-Workbook Restore
    async function loadBackups() {
      const wrap = el.querySelector('#backupWrap');
      const r = await GPN.api('maintenance.backups.list');
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.backups) || [];
      const flag = r.data && r.data.restoreInProgress;

      wrap.innerHTML =
        (flag ? '<div class="gpn-alert gpn-alert-warn gpn-between"><span>Restore Flag: ' + esc(flag) + '</span><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnClrFlag">Clear Flag</button></div>' : '') +
        (list.length
          ? '<div class="gpn-field"><label>Select Backup Snapshot</label><select class="gpn-select" id="selBakFile">' +
            list.map((b) => '<option value="' + esc(b.fileId) + '">[' + esc(b.bucket) + '] ' + esc(b.fileName) + ' (' + esc(b.sizeKb) + ' KB)</option>').join('') +
            '</select></div>' +
            '<div class="gpn-field gpn-mt-sm"><label>Target Workbook (1-Workbook Timeout-Proof Restore)</label><select class="gpn-select" id="selBakWb">' +
            ['MASTER', 'OFFLINE', 'ONLINE', 'FEE_LEDGER', 'ESTORE', 'AUTOMATION', 'PROMOTIONS', 'CONTACT_DIRECTORY'].map((w) => '<option value="' + w + '">' + w + '</option>').join('') +
            '</select></div>' +
            '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm gpn-mt" id="btnRestoreWb">♻️ Restore Selected Workbook</button>'
          : empty('No JSON backup snapshots found yet. Click "+ Instant Backup".'));

      const clrBtn = wrap.querySelector('#btnClrFlag');
      if (clrBtn) {
        clrBtn.addEventListener('click', async () => {
          const cr = await GPN.api('maintenance.restore.clearFlag');
          if (cr.ok) { toast('Restore flag cleared.', 'ok'); loadBackups(); }
        });
      }

      const restBtn = wrap.querySelector('#btnRestoreWb');
      if (restBtn) {
        restBtn.addEventListener('click', async () => {
          const fid = wrap.querySelector('#selBakFile').value;
          const wb = wrap.querySelector('#selBakWb').value;
          const ok = await confirmDialog('Restore ' + wb + ' Workbook?', 'Creates an automatic PreRestore snapshot first, then overwrites ' + wb + ' tabs from the chosen backup.', { requireText: 'RESTORE', danger: true, okText: 'Restore ' + wb });
          if (!ok) return;
          restBtn.disabled = true;
          const rr = await GPN.api('maintenance.restore.workbook', { backupFileId: fid, workbookKey: wb, confirmText: 'RESTORE' });
          restBtn.disabled = false;
          if (rr.ok) { toast('Restored ' + wb + ' (' + (rr.data.restoredTabs || []).length + ' tabs).', 'ok'); loadBackups(); }
          else toast(rr.error || 'Restore failed.', 'err');
        });
      }
    }
    loadBackups();

    el.querySelector('#btnBackupNow').addEventListener('click', async () => {
      const btn = el.querySelector('#btnBackupNow');
      btn.disabled = true;
      btn.textContent = 'Backing up...';
      const r = await GPN.api('maintenance.backupNow');
      btn.disabled = false;
      btn.textContent = '+ Instant Backup';
      if (r.ok) { toast('Backup created: ' + r.data.fileName, 'ok'); loadBackups(); }
      else toast(r.error || 'Backup failed.', 'err');
    });

    // 5. Session Rollover
    el.querySelector('#frmRollover').addEventListener('submit', async (e) => {
      e.preventDefault();
      const label = el.querySelector('#roLabel').value.trim();
      const ok = await confirmDialog('Run Annual Session Rollover?', 'Roll over active session to ' + label + '? A full backup snapshot is taken automatically first.', { requireText: label, danger: true });
      if (!ok) return;
      const r = await GPN.api('maintenance.rollover', {
        newSessionLabel: label,
        newSessionStart: el.querySelector('#roStart').value.trim(),
        newSessionEnd: el.querySelector('#roEnd').value.trim(),
        promoteClasses: el.querySelector('#roPromote').checked
      });
      if (r.ok) toast('Session rolled over to ' + r.data.sessionLabel + ' (Promoted: ' + r.data.promotedStudents + ')', 'ok');
      else toast(r.error || 'Rollover failed.', 'err');
    });

    // 6. Pre-Launch Factory Reset
    el.querySelector('#btnFactoryReset').addEventListener('click', async () => {
      const ok = await confirmDialog(
        'Pre-Launch Factory Reset',
        'Takes a PreAction backup first, then wipes operational dummy rows and resets IDs to 0001. Blocked if SYSTEM_LAUNCH_ENABLED = TRUE.',
        { requireText: 'RESET-FOR-LAUNCH', danger: true, okText: 'Execute Factory Reset' }
      );
      if (!ok) return;
      const btn = el.querySelector('#btnFactoryReset');
      btn.disabled = true;
      const r = await GPN.api('maintenance.factoryReset', {
        confirmText: 'RESET-FOR-LAUNCH',
        wipeProducts: el.querySelector('#frProd').checked,
        wipeCoupons: el.querySelector('#frCpn').checked,
        wipeAnnouncements: el.querySelector('#frAnn').checked,
        wipeStudyFiles: el.querySelector('#frFiles').checked,
        wipeOnlineMaterial: el.querySelector('#frMat').checked,
        wipeContacts: el.querySelector('#frCont').checked
      });
      btn.disabled = false;
      if (r.ok) {
        toast('Factory Reset Complete! Wiped ' + r.data.totalRowsWiped + ' rows. Backup: ' + r.data.backupFile, 'ok');
      } else {
        toast(r.error || 'Factory Reset blocked/failed.', 'err');
      }
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-overview'] = { render };
})();
