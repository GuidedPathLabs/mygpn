/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — Admin Overview, Reports PDF Hub (#9),
 * Settings & Modules Fix (#15), Error Reports & Activity, Pending Comments KPI
 * (#42), and Super Admin (T0001) Maintenance (#41).
 * ============================================================================ */

(function () {
  'use strict';

  const { esc, formatINR, statusBadge, classOptions, toast, openModal, closeModal, printHtml, printWelcomeKit, loading, empty } = GPN.ui;

  async function render(container, user) {
    const isSuper = user && user.role === 'SUPER_ADMIN';
    let activeTab = 'kpi';

    container.innerHTML =
      '<div class="gpn-subtabs">' +
        '<button type="button" class="gpn-subtab active" data-tab="kpi">Executive Overview</button>' +
        '<button type="button" class="gpn-subtab" data-tab="reports">Reports &amp; PDF Center</button>' +
        '<button type="button" class="gpn-subtab" data-tab="settings">Settings &amp; Modules</button>' +
        '<button type="button" class="gpn-subtab" data-tab="errors">Error Reports &amp; Activity</button>' +
        (isSuper ? '<button type="button" class="gpn-subtab" data-tab="maint">Maintenance (T0001)</button>' : '') +
      '</div>' +
      '<div id="ovContent">' + loading('Loading overview...') + '</div>';

    const contentEl = container.querySelector('#ovContent');

    container.querySelectorAll('.gpn-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-subtab').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    async function loadTab() {
      contentEl.innerHTML = loading('Fetching data...');
      if (activeTab === 'kpi') return renderKPIs(contentEl);
      if (activeTab === 'reports') return renderReportsHub(contentEl);
      if (activeTab === 'settings') return renderSettings(contentEl, isSuper);
      if (activeTab === 'errors') return renderErrorsAndLogs(contentEl);
      if (activeTab === 'maint' && isSuper) return renderMaintenance(contentEl);
    }

    loadTab();
  }

  /* ---- 1. EXECUTIVE OVERVIEW KPIs (+ #42 Pending Discussions KPI Card) ---- */
  async function renderKPIs(el) {
    const [res, discRes] = await Promise.all([
      GPN.api('master.overview'),
      GPN.api('discussions.admin.kpis', {}, { silentAuthRedirect: true })
    ]);
    if (!res.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>';
      return;
    }

    const d = res.data || {};
    const fees = d.fees || {};
    const byT = d.byTeacher || {};
    const t1Count = byT.T0001 != null ? byT.T0001 : (byT.T001 || 0);
    const t2Count = byT.T0002 != null ? byT.T0002 : (byT.T002 || 0);

    const discData = (discRes && discRes.ok && discRes.data) ? discRes.data : {};
    const discKpis = discData.kpis || { pending: 0, approved: 0, unanswered_questions: 0, official_teacher_replies: 0 };
    const discConfigured = Boolean(discData.configured);

    el.innerHTML =
      '<div class="gpn-alert ' + (d.launchEnabled ? 'gpn-alert-ok' : 'gpn-alert-warn') + '">' +
        '<div><strong>Session ' + esc(d.session || '2026-27') + '</strong> • Automation Kill-Switch: ' +
        statusBadge(d.launchEnabled ? 'ACTIVE' : 'DRAFT') + '</div>' +
        '<div class="gpn-muted">' +
          (d.launchEnabled
            ? 'Live WhatsApp &amp; Zoho SMTP reminders are ACTIVE.'
            : 'Safe staging mode (SYSTEM_LAUNCH_ENABLED = FALSE) — zero automated WhatsApp messages sent to students/parents.') +
        '</div>' +
      '</div>' +
      '<div class="gpn-grid gpn-grid-4">' +
        kpiCard('Active Students', d.activeStudents || 0, 'Total: ' + (d.totalStudents || 0) + ' • Inactive: ' + (d.inactiveStudents || 0)) +
        kpiCard('Offline / Online', (d.offlineActive || 0) + ' / ' + (d.onlineActive || 0), 'T0001: ' + t1Count + ' • T0002: ' + t2Count) +
        kpiCard('Fees Collected', formatINR(fees.paidTotal), 'Pending: ' + formatINR(fees.pendingTotal)) +
        kpiCard('Overdue Cycles', fees.overdueCycles || 0, 'Open Error Reports: ' + (d.openErrors || 0)) +
      '</div>' +
      '<div class="gpn-card gpn-mt">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">Community Discussions (#42), Customers &amp; Directory</h3>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnOvRefresh">↻ Refresh</button>' +
        '</div>' +
        '<div class="gpn-grid gpn-grid-4">' +
          '<div class="gpn-kpi clickable" id="kpiDiscCard" title="Open Student Discussions">' +
            '<div class="gpn-kpi-label">Pending Comments (#42)</div>' +
            '<div class="gpn-kpi-value" style="color:' + (discKpis.pending > 0 ? 'var(--gpn-warn)' : 'var(--gpn-cyan)') + '">' + esc(discKpis.pending || 0) + '</div>' +
            '<div class="gpn-kpi-sub">' + (discConfigured ? ('Approved: ' + (discKpis.approved || 0) + ' • Unanswered: ' + (discKpis.unanswered_questions || 0)) : 'Open Discussions Hub →') + '</div>' +
          '</div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Permanent Contact Directory</div><div class="gpn-kpi-value">' + esc(d.contactsCount || 0) + '</div><div class="gpn-kpi-sub">Forever-protected records</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">E-Store Customers (U0001+)</div><div class="gpn-kpi-value">' + esc(d.customersCount || 0) + '</div><div class="gpn-kpi-sub">Non-student Google buyers</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Faculty Load (T0001 / T0002)</div><div class="gpn-kpi-value">' + esc(t1Count) + ' / ' + esc(t2Count) + '</div><div class="gpn-kpi-sub"><a href="https://www.guidedpathnoida.in/about" target="_blank" rel="noopener">Dr. Abhishek &amp; Mrs. Rishu ↗</a></div></div>' +
        '</div>' +
      '</div>';

    el.querySelector('#btnOvRefresh').addEventListener('click', () => renderKPIs(el));
    const discCard = el.querySelector('#kpiDiscCard');
    if (discCard) {
      discCard.addEventListener('click', () => {
        if (window.GPN_ADMIN_NAV && typeof window.GPN_ADMIN_NAV.goTo === 'function') {
          window.GPN_ADMIN_NAV.goTo('admin-discussions');
        }
      });
    }
  }

  function kpiCard(label, value, sub) {
    return (
      '<div class="gpn-kpi">' +
        '<div class="gpn-kpi-label">' + esc(label) + '</div>' +
        '<div class="gpn-kpi-value">' + esc(value) + '</div>' +
        '<div class="gpn-kpi-sub">' + esc(sub) + '</div>' +
      '</div>'
    );
  }

  /* ---- 2. REPORTS & PDF CENTER (#9 & #13) ---- */
  async function renderReportsHub(el) {
    const [stRes, batRes] = await Promise.all([
      GPN.api('master.students.list', { status: 'ACTIVE' }),
      GPN.api('offline.batches.list')
    ]);
    const students = (stRes.ok && stRes.data && stRes.data.students) || [];
    const batches = (batRes.ok && batRes.data && batRes.data.batches) || [];

    const stuOptions = '<option value="">Select Active Student...</option>' +
      students.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ')</option>').join('');
    const batOptions = '<option value="ALL">All Batches</option>' +
      batches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_ID) + ' — ' + esc(b.Batch_Name) + '</option>').join('');

    el.innerHTML =
      '<div class="gpn-grid gpn-grid-2">' +
        // Card A: Student Welcome Kit & Report Card PDF
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">🎓 Student Welcome Kit (#13) &amp; Report Card PDF</h3>' +
          '<p class="gpn-muted">Generate branded A4 print/save-as-PDF onboarding kits and progress cards for any active student.</p>' +
          '<div class="gpn-field"><label for="rpStudentSel">Student</label><select class="gpn-select" id="rpStudentSel">' + stuOptions + '</select></div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="button" class="gpn-btn gpn-btn-gold" id="btnGenWelcomePdf">📄 Welcome Kit PDF</button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary" id="btnGenCardPdf">📊 Report Card PDF</button>' +
          '</div>' +
        '</div>' +

        // Card B: Fee Collection & Overdue Summary PDF
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">💰 Fee Collection &amp; Overdue Report PDF</h3>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="rpFeeClass">Class</label><select class="gpn-select" id="rpFeeClass">' + classOptions('ALL', { includeAll: true }) + '</select></div>' +
            '<div class="gpn-field"><label for="rpFeeStatus">Status</label><select class="gpn-select" id="rpFeeStatus"><option value="ALL">All Status</option><option value="PAID">PAID</option><option value="UNPAID">UNPAID</option><option value="OVERDUE">OVERDUE</option></select></div>' +
          '</div>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="rpFeeTeacher">Teacher</label><select class="gpn-select" id="rpFeeTeacher"><option value="ALL">All Teachers</option><option value="T0001">T0001</option><option value="T0002">T0002</option></select></div>' +
            '<div class="gpn-field"><label for="rpFeeMonth">Month Filter (optional)</label><input class="gpn-input" id="rpFeeMonth" placeholder="e.g. Dec 2026"></div>' +
          '</div>' +
          '<button type="button" class="gpn-btn gpn-btn-gold" id="btnGenFeePdf">🖨 Generate Fee Report PDF</button>' +
        '</div>' +

        // Card C: Batch Attendance Register PDF
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">📋 Batch Attendance Register PDF</h3>' +
          '<div class="gpn-field"><label for="rpAttBatch">Batch</label><select class="gpn-select" id="rpAttBatch">' + batOptions + '</select></div>' +
          '<div class="gpn-form-row gpn-mt">' +
            '<div class="gpn-field"><label for="rpAttFrom">From Date</label><input class="gpn-input" type="date" id="rpAttFrom"></div>' +
            '<div class="gpn-field"><label for="rpAttTo">To Date</label><input class="gpn-input" type="date" id="rpAttTo"></div>' +
          '</div>' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnGenAttPdf">🖨 Generate Attendance PDF</button>' +
        '</div>' +

        // Card D: E-Store Sales Report PDF
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">🛒 E-Store Sales Report PDF</h3>' +
          '<p class="gpn-muted">Print paid orders across Razorpay AUTO checkouts, Wallet spends, and Manual Admin fallback entries.</p>' +
          '<div class="gpn-field"><label for="rpStoreSrc">Order Source</label><select class="gpn-select" id="rpStoreSrc"><option value="ALL">All Paid Orders</option><option value="AUTO">AUTO (Razorpay)</option><option value="WALLET">WALLET</option><option value="MANUAL">MANUAL (Admin Fallback)</option></select></div>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnGenStorePdf">🖨 Generate Sales PDF</button>' +
        '</div>' +
      '</div>';

    el.querySelector('#btnGenWelcomePdf').addEventListener('click', async () => {
      const sid = el.querySelector('#rpStudentSel').value;
      if (!sid) { toast('Select a student first.', 'warn'); return; }
      toast('Building Welcome Kit PDF...', 'info');
      const r = await GPN.api('reports.welcomeKit', { studentId: sid });
      if (!r.ok) { toast(r.error, 'err'); return; }
      printWelcomeKit(r.data);
    });

    el.querySelector('#btnGenCardPdf').addEventListener('click', async () => {
      const sid = el.querySelector('#rpStudentSel').value;
      if (!sid) { toast('Select a student first.', 'warn'); return; }
      toast('Building Report Card...', 'info');
      const r = await GPN.api('reports.studentCard', { studentId: sid });
      if (!r.ok) { toast(r.error, 'err'); return; }
      const d = r.data, s = d.student || {};
      const scRows = (d.scores || []).map((x) =>
        '<tr><td>' + esc(x.Date) + '</td><td>' + esc(x.Title) + '</td><td>' + esc(x.Marks) + ' / ' + esc(x.Max) + '</td><td>' + esc(x.Pct) + '%</td></tr>'
      ).join('') || '<tr><td colspan="4">No published online tests yet.</td></tr>';
      const fRows = (d.fees || []).map((f) =>
        '<tr><td>' + esc(f.Cycle_Label) + '</td><td>' + esc(f.Due_Date) + '</td><td>' + formatINR(f.Cycle_Fee) + '</td><td>' + esc(f.Payment_Status) + '</td><td>' + esc(f.Receipt_No || '-') + '</td></tr>'
      ).join('') || '<tr><td colspan="5">No fee cycles yet.</td></tr>';
      printHtml('Report Card — ' + s.Student_ID,
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(d.brand.logo) + '"><div><h2>' + esc(d.brand.name) + ' — Student Report Card</h2><div class="meta">Session: ' + esc(d.brand.session) + ' • Generated: ' + esc(d.generatedAt) + '</div></div></div></div>' +
        '<table><tr><th>Student</th><td>' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</td><th>Class / Batch</th><td>' + esc(s.Class) + ' / ' + esc(s.Batch_Name || '-') + '</td></tr>' +
        '<tr><th>Parent</th><td>' + esc(s.Father_Name || '-') + ' (' + esc(s.Parent_Phone || '') + ')</td><th>Attendance</th><td>' + esc(d.attendance.present) + ' / ' + esc(d.attendance.total) + ' (' + esc(d.attendance.pct) + '%)</td></tr></table>' +
        '<h3>Published Online Test Performance</h3><table><thead><tr><th>Date</th><th>Test</th><th>Score</th><th>%</th></tr></thead><tbody>' + scRows + '</tbody></table>' +
        '<h3>Fee Ledger</h3><table><thead><tr><th>Cycle</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' + fRows + '</tbody></table>'
      );
    });

    el.querySelector('#btnGenFeePdf').addEventListener('click', async () => {
      toast('Building Fee Report...', 'info');
      const r = await GPN.api('reports.feeSummary', {
        className: el.querySelector('#rpFeeClass').value,
        status: el.querySelector('#rpFeeStatus').value,
        teacherId: el.querySelector('#rpFeeTeacher').value,
        monthLabel: el.querySelector('#rpFeeMonth').value.trim()
      });
      if (!r.ok) { toast(r.error, 'err'); return; }
      const d = r.data;
      const rows = (d.cycles || []).map((c) =>
        '<tr><td>' + esc(c.Cycle_ID) + '</td><td>' + esc(c.Student_ID) + ' — ' + esc(c.Student_Name) + '</td><td>' + esc(c.Cycle_Label) + '</td><td>' + esc(c.Due_Date) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + esc(c.Payment_Status) + '</td><td>' + esc(c.Receipt_No || '-') + '</td></tr>'
      ).join('') || '<tr><td colspan="7">No matching fee cycles.</td></tr>';
      printHtml('GPN Fee Report',
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '"><div><h2>Guided Path Noida — Fee Collection Report</h2><div class="meta">Session: ' + esc(d.session) + ' • Generated: ' + esc(d.generatedAt) + '</div></div></div></div>' +
        '<table><tr><th>Paid Cycles</th><td>' + esc(d.totals.paidCount) + ' (' + formatINR(d.totals.paidSum) + ')</td><th>Unpaid Cycles</th><td>' + esc(d.totals.unpaidCount) + ' (' + formatINR(d.totals.unpaidSum) + ')</td></tr></table>' +
        '<table><thead><tr><th>Cycle ID</th><th>Student</th><th>Cycle</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' + rows + '</tbody></table>'
      );
    });

    el.querySelector('#btnGenAttPdf').addEventListener('click', async () => {
      toast('Building Attendance Report...', 'info');
      const r = await GPN.api('reports.attendanceSummary', {
        batchId: el.querySelector('#rpAttBatch').value,
        dateFrom: el.querySelector('#rpAttFrom').value,
        dateTo: el.querySelector('#rpAttTo').value
      });
      if (!r.ok) { toast(r.error, 'err'); return; }
      const d = r.data, t = d.totals || {};
      const rows = (d.attendance || []).slice(0, 300).map((a) =>
        '<tr><td>' + esc(a.Date) + '</td><td>' + esc(a.Batch_ID) + '</td><td>' + esc(a.Student_ID) + '</td><td>' + esc(a.Status) + '</td><td>' + esc(a.Remarks || '-') + '</td></tr>'
      ).join('') || '<tr><td colspan="5">No attendance records match this filter.</td></tr>';
      printHtml('GPN Attendance Register',
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '"><div><h2>Guided Path Noida — Attendance Report</h2><div class="meta">Session: ' + esc(d.session) + ' • Generated: ' + esc(d.generatedAt) + '</div></div></div></div>' +
        '<table><tr><th>Total</th><td>' + esc(t.total || 0) + '</td><th>Present</th><td>' + esc(t.present || 0) + '</td><th>Absent</th><td>' + esc(t.absent || 0) + '</td><th>Late / Leave</th><td>' + esc((t.late || 0) + ' / ' + (t.leave || 0)) + '</td></tr></table>' +
        '<table><thead><tr><th>Date</th><th>Batch</th><th>Student ID</th><th>Status</th><th>Remarks</th></tr></thead><tbody>' + rows + '</tbody></table>'
      );
    });

    el.querySelector('#btnGenStorePdf').addEventListener('click', async () => {
      toast('Building E-Store Sales Report...', 'info');
      const r = await GPN.api('reports.estoreSales', { source: el.querySelector('#rpStoreSrc').value });
      if (!r.ok) { toast(r.error, 'err'); return; }
      const d = r.data, t = d.totals || {};
      const rows = (d.orders || []).map((o) =>
        '<tr><td>' + esc(o.Order_ID) + '</td><td>' + esc(o.Order_Date) + '</td><td>' + esc(o.Customer_Name) + ' (' + esc(o.Buyer_ID || '-') + ')</td><td>' + esc(o.Product_Name) + '</td><td>' + formatINR(o.Amount_Paid) + '</td><td>' + esc(o.Order_Source || 'AUTO') + ' / ' + esc(o.Method) + '</td></tr>'
      ).join('') || '<tr><td colspan="6">No paid orders found.</td></tr>';
      printHtml('GPN E-Store Sales Report',
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '"><div><h2>Guided Path Noida — E-Store Sales Report</h2><div class="meta">Session: ' + esc(d.session) + ' • Generated: ' + esc(d.generatedAt) + '</div></div></div></div>' +
        '<table><tr><th>Paid Orders</th><td>' + esc(t.orderCount || 0) + '</td><th>Total Revenue</th><td><strong>' + formatINR(t.totalRevenue || 0) + '</strong></td></tr></table>' +
        '<table><thead><tr><th>Order ID</th><th>Date</th><th>Buyer</th><th>Items</th><th>Amount</th><th>Source / Method</th></tr></thead><tbody>' + rows + '</tbody></table>'
      );
    });
  }

  /* ---- 3. SETTINGS & MODULES (#15 — Exact Setting_Key / Setting_Value & Label Mapping) ---- */
  async function renderSettings(el, isSuper) {
    const [setRes, modRes] = await Promise.all([
      GPN.api('master.settings.get'),
      GPN.api('master.modules.list')
    ]);
    if (!setRes.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(setRes.error) + '</div>';
      return;
    }

    const settings = (setRes.data && setRes.data.settings) || [];
    const modules = (modRes.ok && modRes.data && modRes.data.modules) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">Global System Settings</h3>' +
          (isSuper ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddSetting">+ Add / Update Key</button>' : '<span class="gpn-muted">Read-only (T0001 edits)</span>') +
        '</div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>Setting Key</th><th>Value</th><th>Description</th><th>Updated</th>' + (isSuper ? '<th>Action</th>' : '') + '</tr></thead><tbody>' +
          (settings.length
            ? settings.map((s) => {
                const k = s.Setting_Key || s.Key || '';
                const v = (s.Setting_Value !== undefined && s.Setting_Value !== '') ? s.Setting_Value : (s.Value || '');
                return (
                  '<tr>' +
                    '<td><strong>' + esc(k) + '</strong></td>' +
                    '<td style="max-width:280px;word-break:break-word">' + esc(v) + '</td>' +
                    '<td class="gpn-muted">' + esc(s.Description || '') + '</td>' +
                    '<td class="gpn-muted" style="white-space:nowrap">' + esc(s.Updated_At || '') + '</td>' +
                    (isSuper ? '<td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEditSet" data-key="' + esc(k) + '" data-val="' + esc(v) + '" data-desc="' + esc(s.Description || '') + '">Edit</button></td>' : '') +
                  '</tr>'
                );
              }).join('')
            : '<tr><td colspan="5">' + empty('No settings found.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +
      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">Modules Registry (Feature Toggles)</h3></div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>Module Key</th><th>Label</th><th>Allowed Roles</th><th>Status</th>' + (isSuper ? '<th>Toggle</th>' : '') + '</tr></thead><tbody>' +
          (modules.length
            ? modules.map((m) => {
                const on = String(m.Enabled).toUpperCase() === 'TRUE';
                return (
                  '<tr>' +
                    '<td><code>' + esc(m.Module_Key) + '</code></td>' +
                    '<td><strong>' + esc(m.Label || m.Display_Name || m.Module_Key) + '</strong></td>' +
                    '<td class="gpn-muted">' + esc(m.Allowed_Roles || 'SUPER_ADMIN,ADMIN') + '</td>' +
                    '<td>' + statusBadge(on ? 'ACTIVE' : 'INACTIVE') + '</td>' +
                    (isSuper ? '<td><button type="button" class="gpn-btn gpn-btn-sm ' + (on ? 'gpn-btn-outline' : 'gpn-btn-ok') + ' btnToggleMod" data-key="' + esc(m.Module_Key) + '" data-next="' + (!on) + '">' + (on ? 'Disable' : 'Enable') + '</button></td>' : '') +
                  '</tr>'
                );
              }).join('')
            : '<tr><td colspan="5">' + empty('No modules listed.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';

    if (isSuper) {
      const openSetModal = (k, v, desc) => {
        openModal(k ? 'Edit Setting — ' + k : 'Add / Update Setting',
          '<form id="frmSetUpd">' +
            '<div class="gpn-field"><label for="inpSetK">Setting_Key *</label><input class="gpn-input" id="inpSetK" value="' + esc(k || '') + '" ' + (k ? 'readonly' : 'required') + ' placeholder="e.g. GOOGLE_OAUTH_CLIENT_ID"></div>' +
            '<div class="gpn-field gpn-mt"><label for="inpSetV">Setting_Value *</label><textarea class="gpn-textarea" id="inpSetV" style="min-height:70px">' + esc(v || '') + '</textarea></div>' +
            '<div class="gpn-field gpn-mt"><label for="inpSetD">Description</label><input class="gpn-input" id="inpSetD" value="' + esc(desc || '') + '"></div>' +
            '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Save Setting</button></div>' +
          '</form>'
        );
        document.getElementById('frmSetUpd').addEventListener('submit', async (e) => {
          e.preventDefault();
          const r = await GPN.api('master.settings.update', {
            Setting_Key: document.getElementById('inpSetK').value.trim(),
            Setting_Value: document.getElementById('inpSetV').value.trim(),
            Description: document.getElementById('inpSetD').value.trim()
          });
          if (r.ok) { closeModal(true); toast('Setting saved.', 'ok'); renderSettings(el, true); }
          else toast(r.error, 'err');
        });
      };

      const addBtn = el.querySelector('#btnAddSetting');
      if (addBtn) addBtn.addEventListener('click', () => openSetModal('', '', ''));
      el.querySelectorAll('.btnEditSet').forEach((b) =>
        b.addEventListener('click', () => openSetModal(b.dataset.key, b.dataset.val, b.dataset.desc))
      );
      el.querySelectorAll('.btnToggleMod').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const r = await GPN.api('master.modules.toggle', { moduleKey: b.dataset.key, enabled: b.dataset.next === 'true' });
          if (r.ok) { toast('Module updated.', 'ok'); renderSettings(el, true); }
          else { toast(r.error, 'err'); b.disabled = false; }
        });
      });
    }
  }

  /* ---- 4. ERROR REPORTS & AUDIT LOG ---- */
  async function renderErrorsAndLogs(el) {
    const res = await GPN.api('master.settings.get');
    if (!res.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>';
      return;
    }
    const errs = (res.data && res.data.errorReports) || [];
    const acts = (res.data && res.data.recentActivity) || [];

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">Incoming User Error Reports (Latest 50)</h3></div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Time (IST)</th><th>User</th><th>Page / Tab</th><th>Description</th><th>Status</th></tr></thead><tbody>' +
          (errs.length
            ? errs.map((r) =>
                '<tr>' +
                  '<td><strong>' + esc(r.Report_ID) + '</strong></td>' +
                  '<td style="white-space:nowrap">' + esc(r.Reported_At) + '</td>' +
                  '<td>' + esc(r.User_ID) + ' (' + esc(r.User_Role) + ')</td>' +
                  '<td>' + esc(r.Page) + ' / ' + esc(r.Tab_Module) + '</td>' +
                  '<td>' + esc(r.Description) + '</td>' +
                  '<td>' + statusBadge(r.Status) + '</td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="6">' + empty('No error reports logged.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +
      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">Audit Activity Log (Latest 60)</h3></div>' +
        '<div class="gpn-scroll-frame compact">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Time (IST)</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead><tbody>' +
          (acts.length
            ? acts.map((a) =>
                '<tr>' +
                  '<td class="gpn-muted">' + esc(a.Activity_ID || '-') + '</td>' +
                  '<td style="white-space:nowrap">' + esc(a.Timestamp) + '</td>' +
                  '<td><strong>' + esc(a.User_ID || a.Actor_ID || 'SYSTEM') + '</strong> <span class="gpn-muted">(' + esc(a.Role || '') + ')</span></td>' +
                  '<td><span class="gpn-badge gpn-badge-gold">' + esc(a.Action) + '</span></td>' +
                  '<td>' + esc(a.Details) + '</td>' +
                '</tr>'
              ).join('')
            : '<tr><td colspan="5">' + empty('No activity logged yet.') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>';
  }

  /* ---- 5. SUPER ADMIN (T0001) MAINTENANCE ---- */
  function renderMaintenance(el) {
    el.innerHTML =
      '<div class="gpn-grid gpn-grid-2">' +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">Backup &amp; Schema Health Check</h3>' +
          '<p class="gpn-muted">Snapshot all 8 spreadsheets into <strong>GPN-Central-2026-Backups</strong> or run a live schema integrity audit.</p>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-primary" id="btnBackupNow">💾 Run Backup Now</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline" id="btnHealthCheck">🩺 Verify All Schemas</button>' +
          '</div>' +
          '<div id="backupStatus" class="gpn-muted gpn-mt"></div>' +
        '</div>' +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">Annual Session Rollover</h3>' +
          '<p class="gpn-muted">Runs a full backup first, updates active session dates, and optionally promotes active students (Nursery → Class 11) by one class.</p>' +
          '<form id="frmRollover">' +
            '<div class="gpn-form-row">' +
              '<div class="gpn-field"><label for="rolLabel">New Session Label</label><input class="gpn-input" id="rolLabel" placeholder="2027-28" required></div>' +
              '<div class="gpn-field"><label for="rolStart">Start Date</label><input class="gpn-input" type="date" id="rolStart" required></div>' +
              '<div class="gpn-field"><label for="rolEnd">End Date</label><input class="gpn-input" type="date" id="rolEnd" required></div>' +
            '</div>' +
            '<label class="gpn-check-inline"><input type="checkbox" id="rolPromote"> Promote active students to next class</label>' +
            '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold">Execute Session Rollover</button></div>' +
          '</form>' +
        '</div>' +
      '</div>' +
      '<div class="gpn-card" style="border-color:rgba(239,68,68,0.5)">' +
        '<h3 class="gpn-card-title" style="color:var(--gpn-err)">⚠ Verified Hard Delete Cascade (Operational Sheets Only)</h3>' +
        '<p class="gpn-muted">Archives a JSON snapshot to Drive, preserves the student as <strong>ARCHIVED</strong> inside the Forever-Protected Contact Directory, and removes operational rows (Batches, Attendance, Online Tests, Wallet, Fees).</p>' +
        '<div class="gpn-toolbar">' +
          '<input class="gpn-input" id="hdStudentId" placeholder="Student ID (e.g. S0001)" style="max-width:220px">' +
          '<button type="button" class="gpn-btn gpn-btn-danger" id="btnHdPreview">Preview Impact</button>' +
        '</div>' +
        '<div id="hdPreviewBox"></div>' +
      '</div>';

    el.querySelector('#btnBackupNow').addEventListener('click', async (e) => {
      const btn = e.target;
      btn.disabled = true;
      btn.textContent = 'Backing up all 8 sheets...';
      const r = await GPN.api('maintenance.backupNow');
      btn.disabled = false;
      btn.textContent = '💾 Run Backup Now';
      if (r.ok) {
        toast('Backup completed!', 'ok');
        el.querySelector('#backupStatus').textContent = 'Last manual backup: ' + r.data.backedUpAt;
      } else toast(r.error, 'err');
    });

    el.querySelector('#btnHealthCheck').addEventListener('click', async (e) => {
      const btn = e.target;
      btn.disabled = true;
      const r = await GPN.api('config.health.schema');
      btn.disabled = false;
      const box = el.querySelector('#backupStatus');
      if (r.ok && r.data && r.data.ok) {
        toast('All 8 databases & schemas healthy!', 'ok');
        box.innerHTML = '<span style="color:var(--gpn-ok)">✔ Schema Health PASS — 0 missing tabs or columns.</span>';
      } else {
        const issues = (r.data && r.data.issues) || [r.error || 'Schema check failed'];
        box.innerHTML = '<div class="gpn-alert gpn-alert-err">' + issues.map(esc).join('<br>') + '</div>';
      }
    });

    el.querySelector('#frmRollover').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!confirm('Confirm Annual Session Rollover? A full Drive backup will run automatically first.')) return;
      const r = await GPN.api('maintenance.rollover', {
        newSessionLabel: el.querySelector('#rolLabel').value.trim(),
        newSessionStart: el.querySelector('#rolStart').value,
        newSessionEnd: el.querySelector('#rolEnd').value,
        promoteClasses: el.querySelector('#rolPromote').checked
      });
      if (r.ok) toast('Rolled over to ' + r.data.sessionLabel + ' (Promoted: ' + r.data.promotedStudents + ')', 'ok');
      else toast(r.error, 'err');
    });

    el.querySelector('#btnHdPreview').addEventListener('click', async () => {
      const sid = el.querySelector('#hdStudentId').value.trim().toUpperCase();
      if (!sid) { toast('Enter a Student ID (e.g. S0001) first.', 'warn'); return; }
      const box = el.querySelector('#hdPreviewBox');
      box.innerHTML = loading('Calculating cascade impact...');
      const r = await GPN.api('maintenance.hardDelete.preview', { studentId: sid });
      if (!r.ok) { box.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }

      const d = r.data;
      const rowsHtml = Object.keys(d.willDelete).map((k) =>
        '<tr><td>' + esc(k) + '</td><td><strong>' + esc(d.willDelete[k]) + '</strong></td></tr>'
      ).join('');

      box.innerHTML =
        '<div class="gpn-alert gpn-alert-warn">' +
          '<strong>Target:</strong> ' + esc(d.student.Student_Name) + ' (' + esc(d.student.Student_ID) + ') • ' + esc(d.notice) +
        '</div>' +
        '<div class="gpn-scroll-frame compact"><table class="gpn-table"><thead><tr><th>Table</th><th>Rows Removed</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
        '<div class="gpn-toolbar gpn-mt">' +
          '<input class="gpn-input" id="hdConfirmInp" placeholder="Type ' + esc(d.confirmToken) + ' to confirm" style="max-width:260px">' +
          '<button type="button" class="gpn-btn gpn-btn-danger" id="btnHdExecute">Permanently Clear Operational Rows</button>' +
        '</div>';

      box.querySelector('#btnHdExecute').addEventListener('click', async () => {
        const txt = box.querySelector('#hdConfirmInp').value.trim();
        const exRes = await GPN.api('maintenance.hardDelete.execute', { studentId: d.student.Student_ID, confirmText: txt });
        if (exRes.ok) {
          toast('Cleared ' + d.student.Student_ID + ' (Contact Directory preserved).', 'ok');
          box.innerHTML = '<div class="gpn-alert gpn-alert-ok">Done. JSON archive saved to Drive and Contact Directory marked ARCHIVED.</div>';
        } else toast(exRes.error, 'err');
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-overview'] = { render };
})();
