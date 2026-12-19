/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.4 — Compact Student Rows)
 * Module: admin-students (mod-admin-students.js)
 * Compact Horizontal Student Rows (built for 200+ students: ID | Name | Mobile
 * | DOJ | Due/Late Status | Paid/Unpaid toggle + tap-to-open Detail Popup),
 * Multi-Filter Search (incl. Fee Status) & Pagination (10/20/50/100),
 * Single-ID Elevation Flow 3 (live lookup + Upgrade to BOTH), Student 360°
 * Popup (+ Pure-White PDF), 3-Layer Bulk Register (20 rows/call + Undo Batch),
 * Parents & Bilingual Note Presets (NPxxxx), E-Store Customers (U0001+) CRUD,
 * Forever-Protected Contact Directory (C0001+) + Alumni Import, Promotion Roster.
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, isValidPhone10, cleanPhone10,
    classOptionsHtml, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, printPureWhitePdf, loading, empty, skeletonCards
  } = GPN.ui;

  /* ==========================================================================
   * SCOPED COMPACT HORIZONTAL ROW & TABLE-BUTTON CSS (Injected Once)
   * Obsidian-Navy + Glowing Cyan 4px Brick System • Mobile & Tablet Safe
   * ========================================================================== */
  function injectStudentsStyles() {
    if (document.getElementById('gpnAdminStudentsCss')) return;
    const style = document.createElement('style');
    style.id = 'gpnAdminStudentsCss';
    style.textContent = [
      '.gpn-stu-summary-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 12px;margin-bottom:10px;border-radius:4px;background:rgba(6,18,36,0.82);border:1px solid rgba(56,189,248,0.28);font-size:0.82rem;}',
      '.gpn-stu-pills{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
      '.gpn-stu-list{display:flex;flex-direction:column;gap:6px;}',
      '.gpn-stu-head{display:grid;grid-template-columns:24px 72px minmax(150px,1.5fr) 128px 104px minmax(132px,1.1fr) 118px;align-items:center;gap:10px;padding:7px 12px;border-radius:4px;background:rgba(10,26,50,0.92);border:1px solid rgba(56,189,248,0.34);font-size:0.72rem;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:#7DD3FC;}',
      '.gpn-stu-head.no-chk{grid-template-columns:72px minmax(150px,1.5fr) 128px 104px minmax(132px,1.1fr) 118px;}',
      '.gpn-stu-row{display:grid;grid-template-columns:24px 72px minmax(150px,1.5fr) 128px 104px minmax(132px,1.1fr) 118px;align-items:center;gap:10px;padding:9px 12px;border-radius:4px;background:linear-gradient(180deg,#0E213E 0%,#081529 100%);border:1px solid rgba(56,189,248,0.32);box-shadow:0 3px 0 #040B16;cursor:pointer;transition:border-color 0.15s ease,transform 0.12s ease,background 0.15s ease;}',
      '.gpn-stu-row.no-chk{grid-template-columns:72px minmax(150px,1.5fr) 128px 104px minmax(132px,1.1fr) 118px;}',
      '@media (hover:hover){.gpn-stu-row:hover{border-color:rgba(56,189,248,0.78);background:linear-gradient(180deg,#122B50 0%,#0A1A33 100%);transform:translateY(-1px);}}',
      '.gpn-stu-row:active{transform:translateY(1px);}',
      '.gpn-stu-row.is-overdue{border-left:3px solid #EF4444;}',
      '.gpn-stu-row.is-unpaid{border-left:3px solid #F59E0B;}',
      '.gpn-stu-row.is-paid{border-left:3px solid #10B981;}',
      '.gpn-stu-row.is-online{border-left:3px solid #38BDF8;}',
      '.gpn-stu-id{display:inline-flex;align-items:center;justify-content:center;padding:3px 7px;border-radius:4px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.48);color:#7DD3FC;font-weight:800;font-size:0.78rem;font-family:monospace;white-space:nowrap;}',
      '.gpn-stu-name-col{min-width:0;}',
      '.gpn-stu-name{font-weight:800;font-size:0.9rem;color:#F8FAFC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25;}',
      '.gpn-stu-sub{font-size:0.74rem;color:#94A3B8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;}',
      '.gpn-stu-phone{font-size:0.82rem;color:#DCE7F7;font-variant-numeric:tabular-nums;white-space:nowrap;display:flex;align-items:center;gap:5px;}',
      '.gpn-stu-wa{display:inline-flex;align-items:center;justify-content:center;padding:2px 5px;border-radius:3px;border:1px solid rgba(16,185,129,0.48);background:rgba(16,185,129,0.14);color:#6EE7B7;font-size:0.7rem;font-weight:700;text-decoration:none;white-space:nowrap;}',
      '.gpn-stu-doj{font-size:0.8rem;color:#B8CBE3;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-stu-fee{min-width:0;font-size:0.78rem;line-height:1.25;}',
      '.gpn-stu-due-late{color:#FCA5A5;font-weight:800;}',
      '.gpn-stu-due-soon{color:#FCD34D;font-weight:700;}',
      '.gpn-stu-due-paid{color:#6EE7B7;font-weight:700;}',
      '.gpn-stu-due-online{color:#7DD3FC;font-weight:700;}',
      '.gpn-stu-due-meta{font-size:0.71rem;color:#94A3B8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.gpn-stu-act{display:flex;justify-content:flex-end;align-items:center;}',
      '.gpn-stu-paybtn{white-space:nowrap!important;min-height:32px!important;padding:5px 10px!important;font-size:0.76rem!important;font-weight:800!important;}',
      '.gpn-stu-detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px;}',
      '.gpn-stu-kv{padding:8px 10px;border-radius:4px;background:rgba(7,19,36,0.78);border:1px solid rgba(56,189,248,0.22);}',
      '.gpn-stu-kv-k{font-size:0.7rem;text-transform:uppercase;letter-spacing:0.05em;color:#7DD3FC;font-weight:700;}',
      '.gpn-stu-kv-v{font-size:0.86rem;color:#F8FAFC;font-weight:700;margin-top:2px;overflow-wrap:anywhere;}',
      '.gpn-stu-detail-actions{display:flex;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid rgba(56,189,248,0.22);}',
      '.gpn-stu-detail-actions .gpn-btn{white-space:nowrap;}',
      '#stModBody .gpn-table td .gpn-btn{white-space:nowrap;flex-shrink:0;}',
      '#stModBody .gpn-table td .gpn-flex{flex-wrap:nowrap;gap:6px;}',
      '@media (max-width:860px){',
      '  .gpn-stu-head{display:none;}',
      '  .gpn-stu-row,.gpn-stu-row.no-chk{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:9px 10px;}',
      '  .gpn-stu-id{order:1;}',
      '  .gpn-stu-name-col{order:2;flex:1 1 130px;min-width:0;}',
      '  .gpn-stu-act{order:3;margin-left:auto;}',
      '  .gpn-stu-phone{order:4;font-size:0.76rem;}',
      '  .gpn-stu-doj{order:5;font-size:0.75rem;}',
      '  .gpn-stu-doj::before{content:"DOJ: ";color:#7DD3FC;font-weight:700;}',
      '  .gpn-stu-fee{order:6;flex:1 1 100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:5px;border-top:1px dashed rgba(56,189,248,0.18);}',
      '  .gpn-stu-detail-grid{grid-template-columns:minmax(0,1fr);}',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function waHref(phone10) {
    const p = cleanPhone10(phone10);
    return p ? ('https://wa.me/91' + p) : '';
  }

  function downloadCsv(filename, headers, rows) {
    const clean = (v) => {
      const s = String(v == null ? '' : v).replace(/"/g, '""');
      return /[",\n\r]/.test(s) ? '"' + s + '"' : s;
    };
    const lines = [headers.map(clean).join(',')].concat(rows.map((r) => r.map(clean).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 300);
  }

  function parseDelimitedRows(rawText) {
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return lines.map((line) => {
      const sep = line.includes('\t') ? '\t' : ',';
      return line.split(sep).map((cell) => cell.trim().replace(/^"|"$/g, ''));
    });
  }

  function isLikelyEmail(val) {
    const s = String(val || '').trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  }

  function getStudentFeeMeta(s) {
    const mode = String(s.Mode || 'OFFLINE').toUpperCase();
    if (mode === 'ONLINE') {
      return {
        key: 'ONLINE',
        rowClass: 'is-online',
        statusHtml: '<span class="gpn-stu-due-online">Online Mode</span>',
        metaText: '₹0 Center Fee',
        isPaid: false,
        isOnline: true
      };
    }
    const st = String(s.Fee_Status || 'UNPAID').toUpperCase();
    const daysLate = Number(s.Days_Late || 0);
    const amt = Number(s.Fee_Amount != null ? s.Fee_Amount : (s.Monthly_Fee || 0));
    const dueStr = s.Fee_Due_Date || '';
    const monthStr = s.Fee_Month || '';

    if (st === 'PAID') {
      return {
        key: 'PAID',
        rowClass: 'is-paid',
        statusHtml: '<span class="gpn-stu-due-paid">✓ Paid (' + formatINR(amt) + ')</span>',
        metaText: (monthStr ? monthStr : 'Current cycle') + (s.Fee_Receipt_ID ? ' • ' + s.Fee_Receipt_ID : ''),
        isPaid: true,
        isOnline: false
      };
    }
    if (st === 'WAIVED') {
      return {
        key: 'PAID',
        rowClass: 'is-paid',
        statusHtml: '<span class="gpn-stu-due-paid">Waived</span>',
        metaText: monthStr || 'Cycle waived',
        isPaid: true,
        isOnline: false
      };
    }
    if (st === 'OVERDUE' || daysLate > 0) {
      return {
        key: 'OVERDUE',
        rowClass: 'is-overdue',
        statusHtml: '<span class="gpn-stu-due-late">Late by ' + daysLate + ' day' + (daysLate === 1 ? '' : 's') + '</span>',
        metaText: formatINR(amt) + (dueStr ? ' • Due ' + dueStr : ''),
        isPaid: false,
        isOnline: false
      };
    }
    return {
      key: 'UNPAID',
      rowClass: 'is-unpaid',
      statusHtml: '<span class="gpn-stu-due-soon">Due' + (dueStr ? ' ' + dueStr : '') + '</span>',
      metaText: formatINR(amt) + (monthStr ? ' • ' + monthStr : ' / month'),
      isPaid: false,
      isOnline: false
    };
  }

  /* ==========================================================================
   * SHARED LOOKUPS (Active Faculty & Offline Batches)
   * ========================================================================== */
  async function loadLookups() {
    const [admRes, batRes] = await Promise.all([
      GPN.api('master.admins.list'),
      GPN.api('offline.batches.list', { status: 'ACTIVE' })
    ]);
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || [])
      .filter((a) => String(a.Admin_Status || a.status || '').toUpperCase() === 'ACTIVE');
    const batches = (batRes.ok && batRes.data && batRes.data.batches) || [];
    return { admins, batches };
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    injectStudentsStyles();
    const isSuper = user && user.role === 'SUPER_ADMIN';
    let activeTab = 'students';
    const lookups = await loadLookups();

    container.innerHTML =
      '<div class="gpn-tabs">' +
      '<button type="button" class="gpn-tab-btn active" data-tab="students">🎓 Students</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="bulk">📥 Bulk Register</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="parents">👪 Parents &amp; Presets</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="customers">🛒 Customers (U)</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="contacts">📇 Contact Directory</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="promote">🚀 Promotion Roster</button>' +
      '</div>' +
      '<div id="stModBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#stModBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'students') return renderStudentsTab(bodyEl, isSuper, lookups);
      if (activeTab === 'bulk') return renderBulkTab(bodyEl, isSuper, lookups);
      if (activeTab === 'parents') return renderParentsAndPresetsTab(bodyEl);
      if (activeTab === 'customers') return renderCustomersTab(bodyEl, lookups);
      if (activeTab === 'contacts') return renderContactsTab(bodyEl, isSuper);
      if (activeTab === 'promote') return renderPromoteTab(bodyEl);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: UNIFIED STUDENTS (COMPACT HORIZONTAL ROWS + DETAIL POPUP + FEE TOGGLE)
   * ========================================================================== */
  async function renderStudentsTab(el, isSuper, lookups) {
    let rawList = [];
    let filteredList = [];
    let currentPage = 1;
    let pageSize = 20;
    const selectedIds = new Set();

    el.innerHTML =
      '<div class="gpn-card">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">🎓 Unified Students Directory</h3>' +
      '<div class="gpn-flex">' +
      (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm gpn-hidden" id="btnBulkHardDel">🗑 Bulk Delete (<span id="bulkSelCnt">0</span>)</button>' : '') +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddStudent">+ Add Student</button>' +
      '</div></div>' +

      '<div class="gpn-filter-bar gpn-mb">' +
      '<input class="gpn-input" id="fStSearch" placeholder="Search ID, name, mobile, email, school..." style="max-width:250px">' +
      '<select class="gpn-select" id="fStStatus" style="max-width:138px">' +
      '<option value="ACTIVE">Active</option><option value="PENDING_APPROVAL">Pending Approval</option>' +
      '<option value="AUTO_INACTIVE_90D_NO_TEST">Inactive 90d</option><option value="INACTIVE">Inactive</option>' +
      '<option value="ALUMNI">Alumni</option><option value="ALL">All Status</option></select>' +
      '<select class="gpn-select" id="fStFeeStatus" style="max-width:142px">' +
      '<option value="ALL">All Fee Status</option>' +
      '<option value="OVERDUE">Late / Overdue</option>' +
      '<option value="UNPAID">Due / Unpaid</option>' +
      '<option value="PAID">Paid</option>' +
      '<option value="ONLINE">Online (₹0)</option>' +
      '</select>' +
      '<select class="gpn-select" id="fStClass" style="max-width:132px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
      '<select class="gpn-select" id="fStMode" style="max-width:120px"><option value="ALL">All Modes</option><option value="OFFLINE">Offline</option><option value="ONLINE">Online</option><option value="BOTH">Both</option></select>' +
      '<select class="gpn-select" id="fStBatch" style="max-width:150px"><option value="ALL">All Batches</option>' +
      lookups.batches.map((b) => '<option value="' + esc(b.Batch_Name || b.batch_name) + '">' + esc(b.Batch_Name || b.batch_name) + '</option>').join('') +
      '</select>' +
      '<select class="gpn-select" id="fStTeacher" style="max-width:150px"><option value="ALL">All Faculty</option>' +
      lookups.admins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
      '</select>' +
      '<select class="gpn-select" id="fStPageSize" style="max-width:108px"><option value="10">10 / pg</option><option value="20" selected>20 / pg</option><option value="50">50 / pg</option><option value="100">100 / pg</option></select>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnStSearch">Filter</button>' +
      '</div>' +

      '<div id="stCardsWrap">' + skeletonCards(3) + '</div>' +
      '</div>';

    const wrap = el.querySelector('#stCardsWrap');
    const teacherMap = {};
    lookups.admins.forEach((a) => { teacherMap[a.Admin_ID] = a.Display_Name; });

    function updateBulkBar() {
      const btn = el.querySelector('#btnBulkHardDel');
      if (!btn) return;
      const cnt = el.querySelector('#bulkSelCnt');
      if (cnt) cnt.textContent = String(selectedIds.size);
      btn.classList.toggle('gpn-hidden', selectedIds.size === 0);
    }

    function buildMatchFromStudentRow(s) {
      return {
        entityType: 'STUDENT',
        accountType: 'STUDENT_ONLINE',
        accountId: s.Student_ID,
        studentId: s.Student_ID,
        customerId: '',
        displayName: s.Student_Name || s.Student_ID,
        fatherName: s.Father_Name || '',
        className: s.Class || '',
        board: s.Board || 'CBSE',
        schoolName: s.School_Name || '',
        location: s.Location || '',
        phone: cleanPhone10(s.Parent_Phone || s.Parent_WhatsApp || ''),
        whatsapp: cleanPhone10(s.Parent_WhatsApp || s.Parent_Phone || ''),
        studentEmail: s.Student_Email || '',
        parentEmail: s.Parent_Email || '',
        mode: String(s.Mode || 'ONLINE').toUpperCase(),
        status: String(s.Student_Status || 'ACTIVE').toUpperCase(),
        batchName: s.Batch_Name || '',
        teacherId: s.Teacher_ID || 'T0001',
        monthlyFee: Number(s.Monthly_Fee || 0),
        doj: s.DOJ || '',
        canUpgradeToOffline: true,
        alreadyOffline: false,
        badgeLabel: s.Student_ID + ' • Online'
      };
    }

    /* ---- Quick Full-Fee Payment Modal (Zero Partial Payment) ---- */
    function openQuickPayModal(s) {
      const feeMeta = getStudentFeeMeta(s);
      const amt = Number(s.Fee_Amount != null ? s.Fee_Amount : (s.Monthly_Fee || 0));
      if (amt <= 0) {
        toast('Monthly fee is ₹0. Edit the student fee first.', 'warn');
        return;
      }
      openModal('💰 Collect Full GPN Center Fee — ' + s.Student_ID,
        '<div class="gpn-alert gpn-alert-info" style="margin-top:0">' +
        '<strong>' + esc(s.Student_Name) + '</strong> (' + esc(s.Class) + ')<br>' +
        'Cycle: <strong>' + esc(s.Fee_Month || 'Current DOJ Cycle') + '</strong> • Full Fee: <strong>' + formatINR(amt) + '</strong>' +
        (feeMeta.key === 'OVERDUE' ? ' • <strong style="color:#FCA5A5">Late by ' + Number(s.Days_Late || 0) + ' day(s)</strong>' : '') +
        '</div>' +
        '<form id="frmQuickPay">' +
        '<div class="gpn-field"><label>Payment Channel *</label>' +
        '<select class="gpn-select" id="qpMode">' +
        '<option value="UPI">UPI (Direct Office UPI)</option>' +
        '<option value="CASH">Cash (At Center Desk)</option>' +
        '<option value="BANK">Bank Transfer / NEFT</option>' +
        '</select></div>' +
        '<p class="gpn-muted" style="font-size:0.78rem;margin:8px 0 0">Full cycle payment only (no partial installments). Marks cycle PAID and generates an official receipt number.</p>' +
        '<div class="gpn-flex gpn-mt">' +
        '<button type="submit" class="gpn-btn gpn-btn-ok" id="btnQpConfirm">✓ Confirm Full Payment (' + formatINR(amt) + ')</button>' +
        '</div></form>',
        { size: 'sm' }
      );

      document.getElementById('frmQuickPay').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btnQpConfirm');
        btn.disabled = true;
        btn.textContent = 'Recording payment...';
        const r = await GPN.api('fees.cycles.markPaid', {
          feeCycleId: s.Fee_Cycle_ID || '',
          studentId: s.Student_ID,
          paymentMode: document.getElementById('qpMode').value,
          sendNotify: false
        });
        btn.disabled = false;
        if (!r.ok) {
          btn.textContent = '✓ Confirm Full Payment (' + formatINR(amt) + ')';
          toast(r.error || 'Could not record payment.', 'err');
          return;
        }
        closeModal(true);
        toast(s.Student_ID + ' marked PAID (' + formatINR(amt) + ')!', 'ok');
        fetchStudents();
      });
    }

    /* ---- Tap-to-Open Student Detail & Quick Actions Popup ---- */
    function openStudentDetailModal(s) {
      const feeMeta = getStudentFeeMeta(s);
      const isOnlineOnly = String(s.Mode || '').toUpperCase() === 'ONLINE';
      const wa = waHref(s.Parent_WhatsApp || s.Parent_Phone);
      const batchOpts = '<option value="">-- Unassigned --</option>' +
        lookups.batches.map((b) => {
          const bId = b.Batch_ID || b.batch_id || '';
          const bName = b.Batch_Name || b.batch_name || '';
          const bCls = b.Class || b.class_name || '';
          return '<option value="' + esc(bId) + '"' + (bName === s.Batch_Name ? ' selected' : '') + '>' + esc(bName) + (bCls ? ' (' + esc(bCls) + ')' : '') + '</option>';
        }).join('');

      openModal('🎓 ' + s.Student_Name + ' (' + s.Student_ID + ')',
        '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap">' +
        '<div class="gpn-flex" style="gap:6px;flex-wrap:wrap">' +
        '<span class="gpn-stu-id">' + esc(s.Student_ID) + '</span>' +
        statusBadge(s.Student_Status) +
        '<span class="gpn-badge gpn-badge-info">' + esc(s.Class) + ' (' + esc(s.Board || 'CBSE') + ')</span>' +
        '<span class="gpn-badge gpn-badge-info">' + esc(s.Mode) + '</span>' +
        '</div>' +
        '<div>' + feeMeta.statusHtml + '</div>' +
        '</div>' +

        '<div class="gpn-stu-detail-grid">' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Father / Guardian</div><div class="gpn-stu-kv-v">' + esc(s.Father_Name || '-') + (s.Parent_ID ? ' <span class="gpn-muted" style="font-size:0.75rem">(' + esc(s.Parent_ID) + ')</span>' : '') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Parent Mobile / WhatsApp</div><div class="gpn-stu-kv-v">' + esc(s.Parent_Phone || '-') + (wa ? ' <a class="gpn-stu-wa" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA ↗</a>' : '') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">DOJ &amp; Assigned Faculty</div><div class="gpn-stu-kv-v">' + esc(s.DOJ || '-') + ' • ' + esc(teacherMap[s.Teacher_ID] || s.Teacher_ID || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">GPN Center Fees</div><div class="gpn-stu-kv-v">' + (isOnlineOnly ? 'Online Mode (₹0)' : (formatINR(s.Monthly_Fee) + '/mo • ' + esc(feeMeta.metaText))) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">School</div><div class="gpn-stu-kv-v">' + esc(s.School_Name || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Emails</div><div class="gpn-stu-kv-v" style="font-size:0.78rem">' + esc(s.Parent_Email || s.Student_Email || '-') + '</div></div>' +
        '</div>' +

        (!isOnlineOnly
          ? '<div class="gpn-field gpn-mb"><label>Quick Batch Assignment</label>' +
            '<select class="gpn-select" id="detQuickBatch">' + batchOpts + '</select></div>'
          : '') +

        (s.Notes ? '<div class="gpn-muted gpn-mb" style="font-size:0.8rem"><strong>Notes:</strong> ' + esc(s.Notes) + '</div>' : '') +

        '<div class="gpn-stu-detail-actions">' +
        (!isOnlineOnly && !feeMeta.isPaid
          ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="detBtnPay">💰 Mark Paid</button>'
          : '') +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="detBtn360">👁 360° Full History</button>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="detBtnWk">📄 Welcome Kit PDF</button>' +
        (isOnlineOnly
          ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="detBtnUpg">+ Add to Offline (BOTH)</button>'
          : '') +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="detBtnEdit">✏ Edit Details</button>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="detBtnPw">🔑 Reset Password</button>' +
        (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="detBtnDel">🗑 Delete</button>' : '') +
        '</div>',
        { size: 'md' }
      );

      const qb = document.getElementById('detQuickBatch');
      if (qb) {
        qb.addEventListener('change', async () => {
          const r = await GPN.api('offline.batches.switchStudent', { studentId: s.Student_ID, batchId: qb.value });
          if (r.ok) {
            toast(s.Student_ID + ' batch → ' + ((r.data && r.data.Batch_Name) || 'Updated'), 'ok');
            fetchStudents();
          } else {
            toast(r.error || 'Batch switch failed.', 'err');
          }
        });
      }

      const bPay = document.getElementById('detBtnPay');
      if (bPay) bPay.addEventListener('click', () => { closeModal(true); openQuickPayModal(s); });
      document.getElementById('detBtn360').addEventListener('click', () => { closeModal(true); openStudent360Modal(s.Student_ID); });
      document.getElementById('detBtnWk').addEventListener('click', () => { closeModal(true); openWelcomeKitLocal(s.Student_ID, s.Student_Name); });
      const bUpg = document.getElementById('detBtnUpg');
      if (bUpg) bUpg.addEventListener('click', () => { closeModal(true); openStudentFormModal(null, lookups, fetchStudents, buildMatchFromStudentRow(s)); });
      document.getElementById('detBtnEdit').addEventListener('click', () => { closeModal(true); openStudentFormModal(s, lookups, fetchStudents); });
      document.getElementById('detBtnPw').addEventListener('click', () => { closeModal(true); resetAccountPassword('STUDENT', s.Student_ID); });
      const bDel = document.getElementById('detBtnDel');
      if (bDel) bDel.addEventListener('click', () => { closeModal(true); openHardDeleteModal(s.Student_ID, fetchStudents); });
    }

    function applyLocalFiltersAndRender() {
      const feeFilter = el.querySelector('#fStFeeStatus').value;
      const q = el.querySelector('#fStSearch').value.trim().toLowerCase();

      filteredList = rawList.filter((s) => {
        const fm = getStudentFeeMeta(s);
        if (feeFilter !== 'ALL') {
          if (feeFilter === 'UNPAID' && fm.key !== 'UNPAID' && fm.key !== 'OVERDUE') return false;
          if (feeFilter !== 'UNPAID' && fm.key !== feeFilter) return false;
        }
        if (q) {
          const hay = [
            s.Student_ID, s.Student_Name, s.Father_Name, s.Parent_Phone,
            s.Parent_WhatsApp, s.Parent_Email, s.Student_Email, s.School_Name,
            s.Class, s.Batch_Name
          ].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      renderPage();
    }

    function renderPage() {
      if (!filteredList.length) {
        wrap.innerHTML = empty('No students match the selected filters.');
        return;
      }

      let overdueCnt = 0, unpaidCnt = 0, paidCnt = 0;
      filteredList.forEach((s) => {
        const k = getStudentFeeMeta(s).key;
        if (k === 'OVERDUE') overdueCnt++;
        else if (k === 'UNPAID') unpaidCnt++;
        else if (k === 'PAID') paidCnt++;
      });

      const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;
      const start = (currentPage - 1) * pageSize;
      const slice = filteredList.slice(start, start + pageSize);

      wrap.innerHTML =
        '<div class="gpn-stu-summary-bar">' +
        '<div class="gpn-stu-pills">' +
        '<span class="gpn-muted">Showing <strong>' + (start + 1) + '–' + Math.min(start + slice.length, filteredList.length) + '</strong> of <strong>' + filteredList.length + '</strong></span>' +
        (overdueCnt ? '<span class="gpn-badge gpn-badge-err">Late: ' + overdueCnt + '</span>' : '') +
        (unpaidCnt ? '<span class="gpn-badge gpn-badge-warn">Due: ' + unpaidCnt + '</span>' : '') +
        (paidCnt ? '<span class="gpn-badge gpn-badge-ok">Paid: ' + paidCnt + '</span>' : '') +
        '</div>' +
        '<div class="gpn-flex" style="gap:6px">' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="pgPrev"' + (currentPage <= 1 ? ' disabled' : '') + '>← Prev</button>' +
        '<span class="gpn-badge gpn-badge-info">' + currentPage + ' / ' + totalPages + '</span>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="pgNext"' + (currentPage >= totalPages ? ' disabled' : '') + '>Next →</button>' +
        '</div></div>' +

        '<div class="gpn-stu-list">' +
        '<div class="gpn-stu-head' + (isSuper ? '' : ' no-chk') + '">' +
        (isSuper ? '<span></span>' : '') +
        '<span>ID</span>' +
        '<span>Student &amp; Class</span>' +
        '<span>Mobile</span>' +
        '<span>DOJ</span>' +
        '<span>Fee Status</span>' +
        '<span style="text-align:right">Payment</span>' +
        '</div>' +

        slice.map((s) => {
          const fm = getStudentFeeMeta(s);
          const wa = waHref(s.Parent_WhatsApp || s.Parent_Phone);
          const subBits = [s.Class, s.Mode, s.Batch_Name || (teacherMap[s.Teacher_ID] || s.Teacher_ID)].filter(Boolean).join(' • ');
          const actionBtnHtml = fm.isOnline
            ? '<span class="gpn-badge gpn-badge-info">Online</span>'
            : (fm.isPaid
              ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-stu-paybtn btnRowPaid" data-id="' + esc(s.Student_ID) + '">✓ Paid</button>'
              : '<button type="button" class="gpn-btn gpn-btn-primary gpn-stu-paybtn btnRowUnpaid" data-id="' + esc(s.Student_ID) + '">Mark Paid</button>');

          return (
            '<div class="gpn-stu-row ' + fm.rowClass + (isSuper ? '' : ' no-chk') + '" data-sid="' + esc(s.Student_ID) + '" role="button" tabindex="0">' +
            (isSuper ? '<input type="checkbox" class="stSelChk" data-id="' + esc(s.Student_ID) + '"' + (selectedIds.has(s.Student_ID) ? ' checked' : '') + ' aria-label="Select ' + esc(s.Student_ID) + '">' : '') +
            '<span class="gpn-stu-id">' + esc(s.Student_ID) + '</span>' +
            '<div class="gpn-stu-name-col">' +
            '<div class="gpn-stu-name">' + esc(s.Student_Name) + '</div>' +
            '<div class="gpn-stu-sub">' + esc(subBits) + '</div>' +
            '</div>' +
            '<div class="gpn-stu-phone">' +
            '<span>' + esc(s.Parent_Phone || '-') + '</span>' +
            (wa ? '<a class="gpn-stu-wa" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer" title="WhatsApp Parent">WA</a>' : '') +
            '</div>' +
            '<div class="gpn-stu-doj">' + esc(s.DOJ || '-') + '</div>' +
            '<div class="gpn-stu-fee">' +
            '<div>' + fm.statusHtml + '</div>' +
            '<div class="gpn-stu-due-meta">' + esc(fm.metaText) + '</div>' +
            '</div>' +
            '<div class="gpn-stu-act">' + actionBtnHtml + '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>' +
        '<div class="gpn-muted" style="font-size:0.75rem;margin-top:8px">Tap any student row to open full details, 360° profile, Welcome Kit PDF, batch switcher, edit, or password reset.</div>';

      wrap.querySelector('#pgPrev').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderPage(); } });
      wrap.querySelector('#pgNext').addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderPage(); } });

      wrap.querySelectorAll('.stSelChk').forEach((chk) => {
        chk.addEventListener('click', (e) => e.stopPropagation());
        chk.addEventListener('change', () => {
          if (chk.checked) selectedIds.add(chk.dataset.id);
          else selectedIds.delete(chk.dataset.id);
          updateBulkBar();
        });
      });

      wrap.querySelectorAll('.gpn-stu-wa').forEach((a) => {
        a.addEventListener('click', (e) => e.stopPropagation());
      });

      wrap.querySelectorAll('.btnRowUnpaid').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const st = filteredList.find((x) => x.Student_ID === btn.dataset.id);
          if (st) openQuickPayModal(st);
        });
      });

      wrap.querySelectorAll('.btnRowPaid').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const st = filteredList.find((x) => x.Student_ID === btn.dataset.id);
          if (st) openStudentDetailModal(st);
        });
      });

      wrap.querySelectorAll('.gpn-stu-row').forEach((row) => {
        const openRow = () => {
          const st = filteredList.find((x) => x.Student_ID === row.dataset.sid);
          if (st) openStudentDetailModal(st);
        };
        row.addEventListener('click', openRow);
        row.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRow(); }
        });
      });
    }

    async function fetchStudents() {
      wrap.innerHTML = skeletonCards(3);
      selectedIds.clear();
      updateBulkBar();
      const res = await GPN.api('master.students.list', {
        search: el.querySelector('#fStSearch').value.trim(),
        status: el.querySelector('#fStStatus').value,
        className: el.querySelector('#fStClass').value,
        mode: el.querySelector('#fStMode').value,
        batch: el.querySelector('#fStBatch').value,
        teacherId: el.querySelector('#fStTeacher').value
      });
      if (!res.ok) {
        wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>';
        return;
      }
      rawList = (res.data && res.data.students) || [];
      currentPage = 1;
      applyLocalFiltersAndRender();
    }

    let searchDebounce = null;
    el.querySelector('#btnAddStudent').addEventListener('click', () => openStudentFormModal(null, lookups, fetchStudents));
    el.querySelector('#btnStSearch').addEventListener('click', fetchStudents);
    el.querySelector('#fStSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') fetchStudents(); });
    el.querySelector('#fStSearch').addEventListener('input', () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => { currentPage = 1; applyLocalFiltersAndRender(); }, 180);
    });
    el.querySelector('#fStFeeStatus').addEventListener('change', () => { currentPage = 1; applyLocalFiltersAndRender(); });
    ['fStStatus', 'fStClass', 'fStMode', 'fStBatch', 'fStTeacher'].forEach((id) => el.querySelector('#' + id).addEventListener('change', fetchStudents));
    el.querySelector('#fStPageSize').addEventListener('change', (e) => { pageSize = Number(e.target.value) || 20; currentPage = 1; renderPage(); });

    const bulkBtn = el.querySelector('#btnBulkHardDel');
    if (bulkBtn) {
      bulkBtn.addEventListener('click', async () => {
        const ids = Array.from(selectedIds);
        if (!ids.length) return;
        if (ids.length > 20) { toast('Select up to 20 students at a time for bulk hard delete.', 'warn'); return; }
        const ok = await confirmDialog('Bulk Hard Delete ' + ids.length + ' Students?', 'Archives JSON snapshots first, then removes all student records across operational tables (preserving E-Store Orders & archiving Contact Directory).', { requireText: 'DELETE', danger: true, okText: 'Hard Delete All' });
        if (!ok) return;
        const r = await GPN.api('maintenance.hardDelete.bulk', { studentIds: ids, confirmText: 'DELETE' });
        if (r.ok) {
          toast('Deleted ' + (r.data && r.data.deletedCount || ids.length) + ' student(s).', 'ok');
          fetchStudents();
        } else {
          toast(r.error || 'Bulk delete failed.', 'err');
        }
      });
    }

    fetchStudents();
  }

  /* ---- Helper: Open Welcome Kit (delegates to overview builder or standalone) ---- */
  async function openWelcomeKitLocal(studentId, studentName) {
    if (window.GPN_ADMIN_PDF && typeof window.GPN_ADMIN_PDF.openWelcomeKitModal === 'function') {
      return window.GPN_ADMIN_PDF.openWelcomeKitModal(studentId, studentName);
    }
    const res = await GPN.api('reports.welcomeKit', { studentId });
    if (!res.ok) { toast(res.error || 'Could not load Welcome Kit.', 'err'); return; }
    const d = res.data || {};
    const st = d.student || {};
    const lg = d.loginGuide || {};
    const pr = d.parent || null;
    const html =
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN"><div><h2>Guided Path Noida — Welcome Kit</h2><div class="meta">' + esc(st.Student_ID) + ' • ' + esc(st.Student_Name) + ' (' + esc(st.Class) + ')</div></div></div></div>' +
      '<div class="box"><strong>Student ID:</strong> ' + esc(st.Student_ID) + ' | <strong>One-Time Code:</strong> ' + esc(lg.studentTempPassword || 'Already changed') + '<br>' +
      (pr ? '<strong>Parent ID:</strong> ' + esc(pr.Parent_ID) + ' | <strong>One-Time Code:</strong> ' + esc(lg.parentTempPassword || 'Already changed') : '') + '</div>' +
      '<div class="box">Portal: <a href="' + esc(GPN.URLS.PORTAL) + '">' + esc(GPN.URLS.PORTAL) + '</a> • YouTube: <a href="' + esc(GPN.URLS.YOUTUBE) + '">@GPNPathshala</a></div>';
    printPureWhitePdf('Welcome Kit — ' + studentId, html);
  }

  /* ---- Helper: Reset Password (Student / Parent / Customer) ---- */
  async function resetAccountPassword(userType, userId) {
    const ok = await confirmDialog('Reset ' + userType + ' Password?', 'Generates a fresh one-time code for ' + userId + ' and enforces password change on next login.');
    if (!ok) return;
    const r = await GPN.api('master.users.resetPassword', { userType, userId });
    if (!r.ok) { toast(r.error || 'Password reset failed.', 'err'); return; }
    openModal('🔑 New One-Time Password — ' + userId,
      '<p>Share this one-time code securely with <strong>' + esc(userId) + '</strong>:</p>' +
      '<div class="gpn-alert gpn-alert-ok" style="font-size:1.25rem;font-weight:800;text-align:center">' + esc(r.data.temporaryPassword) + '</div>' +
      '<p class="gpn-muted">This code is automatically erased as soon as the user sets their personal 8+ character password.</p>',
      { size: 'sm' }
    );
  }

  /* ==========================================================================
   * HELPER: ADD / EDIT STUDENT MODAL + SINGLE-ID ELEVATION FLOW 3
   * ========================================================================== */
  function openStudentFormModal(student, lookups, onSaved, preselectedUpgradeMatch) {
    const isEdit = Boolean(student);
    const s = student || {};
    let activeUpgradeTarget = (!isEdit && preselectedUpgradeMatch && preselectedUpgradeMatch.canUpgradeToOffline)
      ? preselectedUpgradeMatch
      : null;

    const batchOpts = '<option value="">-- Decoupled / Assign Later --</option>' +
      lookups.batches.map((b) => {
        const bId = b.Batch_ID || b.batch_id || '';
        const bName = b.Batch_Name || b.batch_name || '';
        const bCls = b.Class || b.class_name || '';
        return '<option value="' + esc(bName) + '" data-bid="' + esc(bId) + '"' + (bName === s.Batch_Name ? ' selected' : '') + '>' + esc(bName) + (bCls ? ' (' + esc(bCls) + ')' : '') + '</option>';
      }).join('');
    const teacherOpts = lookups.admins.map((a) =>
      '<option value="' + esc(a.Admin_ID) + '"' + ((s.Teacher_ID || 'T0001') === a.Admin_ID ? ' selected' : '') + '>' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>'
    ).join('');

    const modalTitle = isEdit
      ? ('Edit Student — ' + s.Student_ID)
      : (activeUpgradeTarget ? ('Upgrade to Offline — ' + activeUpgradeTarget.badgeLabel) : 'Register New Student');

    openModal(modalTitle,
      '<form id="frmStudent">' +
      (!isEdit
        ? '<div id="msLookupStatus" class="gpn-muted" style="font-size:0.78rem;margin-bottom:6px;display:none"></div>' +
          '<div id="msUpgradeModeBanner" class="gpn-hidden" style="margin-bottom:10px"></div>' +
          '<div id="msLookupBannerWrap" class="gpn-hidden" style="margin-bottom:12px"></div>'
        : '') +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Student Full Name *</label><input class="gpn-input" id="msName" value="' + esc(s.Student_Name || '') + '" required autocomplete="off"></div>' +
      '<div class="gpn-field"><label>Father / Guardian Name *</label><input class="gpn-input" id="msFather" value="' + esc(s.Father_Name || '') + '" required></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Parent 10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="msPhone" value="' + esc(s.Parent_Phone || '') + '" required placeholder="9876543210" autocomplete="off"></div>' +
      '<div class="gpn-field"><label>Parent WhatsApp (10-Digit)</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="msWa" value="' + esc(s.Parent_WhatsApp || '') + '" placeholder="Same as mobile if blank"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="msClass" required>' + classOptionsHtml(s.Class || 'Class 10', { placeholder: 'Select Class' }) + '</select></div>' +
      '<div class="gpn-field"><label>Board</label><select class="gpn-select" id="msBoard">' +
      ['CBSE', 'ICSE', 'UP Board', 'IB', 'IGCSE', 'Other'].map((bd) => '<option value="' + bd + '"' + ((s.Board || 'CBSE') === bd ? ' selected' : '') + '>' + bd + '</option>').join('') +
      '</select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Coaching Mode *</label><select class="gpn-select" id="msMode">' +
      ['OFFLINE', 'ONLINE', 'BOTH'].map((m) => '<option value="' + m + '"' + ((s.Mode || 'OFFLINE') === m ? ' selected' : '') + '>' + m + '</option>').join('') +
      '</select></div>' +
      '<div class="gpn-field"><label>Monthly GPN Center Fee (₹)</label><input class="gpn-input" type="number" min="0" id="msFee" value="' + esc(s.Monthly_Fee || 0) + '"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Assigned Faculty *</label><select class="gpn-select" id="msTeacher">' + teacherOpts + '</select></div>' +
      '<div class="gpn-field"><label>Date of Joining (dd-MMM-yyyy)</label><input class="gpn-input" id="msDoj" value="' + esc(s.DOJ || todayISTStr()) + '" required></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Batch (Optional / Decoupled)</label><select class="gpn-select" id="msBatch">' + batchOpts + '</select></div>' +
      '<div class="gpn-field"><label>School Name</label><input class="gpn-input" id="msSchool" value="' + esc(s.School_Name || '') + '" placeholder="School name"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Parent Email</label><input class="gpn-input" type="email" id="msPEmail" value="' + esc(s.Parent_Email || '') + '" autocomplete="off"></div>' +
      '<div class="gpn-field"><label>Student Email</label><input class="gpn-input" type="email" id="msSEmail" value="' + esc(s.Student_Email || '') + '" autocomplete="off"></div>' +
      '</div>' +
      (isEdit
        ? '<div class="gpn-form-row gpn-mt-sm"><div class="gpn-field"><label>Status</label><select class="gpn-select" id="msStatus">' +
          ['ACTIVE', 'INACTIVE', 'ALUMNI', 'PENDING_APPROVAL'].map((st) => '<option value="' + st + '"' + (s.Student_Status === st ? ' selected' : '') + '>' + st + '</option>').join('') +
          '</select></div><div class="gpn-field"><label>Notes</label><input class="gpn-input" id="msNotes" value="' + esc(s.Notes || '') + '"></div></div>'
        : '<div class="gpn-form-row gpn-mt-sm"><div class="gpn-field"><label>Paid Till Month (Optional Migration)</label><input class="gpn-input" id="msPaidTill" placeholder="e.g. 30-Nov-2026"></div>' +
          '<div class="gpn-field"><label>Or Keep Unpaid Months</label><input class="gpn-input" type="number" min="0" id="msUnpaidM" placeholder="e.g. 1"></div></div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Notes</label><input class="gpn-input" id="msNotes" placeholder="Optional admission notes"></div>') +
      '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary" id="btnMsSave">' + (isEdit ? 'Save Changes' : 'Register Student') + '</button></div>' +
      '</form>',
      { size: 'lg' }
    );

    const modeSel = document.getElementById('msMode');
    const feeInp = document.getElementById('msFee');
    const saveBtn = document.getElementById('btnMsSave');
    const upgBanner = document.getElementById('msUpgradeModeBanner');
    const lookupWrap = document.getElementById('msLookupBannerWrap');
    const lookupStatus = document.getElementById('msLookupStatus');

    function syncFeeLock() {
      const isOn = modeSel.value === 'ONLINE';
      if (isOn) feeInp.value = '0';
      feeInp.readOnly = isOn;
    }
    modeSel.addEventListener('change', syncFeeLock);

    function enterUpgradeMode(match) {
      if (!match || !match.canUpgradeToOffline) return;
      activeUpgradeTarget = match;

      const setIfVal = (id, val) => {
        const el = document.getElementById(id);
        if (el && val) el.value = val;
      };
      setIfVal('msName', match.displayName);
      if (match.fatherName) setIfVal('msFather', match.fatherName);
      if (match.phone) setIfVal('msPhone', match.phone);
      if (match.whatsapp || match.phone) setIfVal('msWa', match.whatsapp || match.phone);
      if (match.className && GPN.CLASSES.includes(match.className)) setIfVal('msClass', match.className);
      if (match.board) setIfVal('msBoard', match.board);
      if (match.schoolName) setIfVal('msSchool', match.schoolName);
      if (match.parentEmail) setIfVal('msPEmail', match.parentEmail);
      if (match.studentEmail) setIfVal('msSEmail', match.studentEmail);
      if (match.teacherId) setIfVal('msTeacher', match.teacherId);

      modeSel.value = 'BOTH';
      Array.from(modeSel.options).forEach((opt) => {
        if (match.entityType === 'STUDENT') {
          opt.disabled = (opt.value !== 'BOTH');
        } else {
          opt.disabled = (opt.value === 'ONLINE');
        }
      });
      syncFeeLock();

      if (lookupWrap) {
        lookupWrap.classList.add('gpn-hidden');
        lookupWrap.innerHTML = '';
      }

      if (upgBanner) {
        const isStu = match.entityType === 'STUDENT';
        upgBanner.className = 'gpn-alert gpn-alert-ok';
        upgBanner.innerHTML =
          '<div class="gpn-between" style="gap:8px;flex-wrap:wrap">' +
          '<div>' +
          '<strong>⚡ Upgrading Existing Account: ' + esc(match.badgeLabel || match.accountId) + ' → Unified Offline + Online (BOTH)</strong>' +
          '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">' +
          (isStu
            ? ('Updating exact ID <strong>' + esc(match.studentId) + '</strong> to <strong>BOTH</strong>. Fill Offline fields (Father Name, Monthly Fee, Batch, DOJ) — all Online Tests, Wallet &amp; E-Store Orders stay intact.')
            : ('Elevating E-Store buyer <strong>' + esc(match.customerId) + '</strong> to one unified <strong>Sxxxx</strong> ID (linking past orders &amp; creating Parent login). Fill Offline fields below.')) +
          '</div></div>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnCancelUpgradeMode">Cancel Upgrade</button>' +
          '</div>';
        const cancelBtn = document.getElementById('btnCancelUpgradeMode');
        if (cancelBtn) cancelBtn.addEventListener('click', exitUpgradeMode);
      }

      if (saveBtn) saveBtn.textContent = '+ Add to Offline (Upgrade to BOTH)';

      const fInp = document.getElementById('msFather');
      const mFeeInp = document.getElementById('msFee');
      if (fInp && !fInp.value.trim()) fInp.focus();
      else if (mFeeInp) { mFeeInp.focus(); mFeeInp.select(); }
    }

    function exitUpgradeMode() {
      activeUpgradeTarget = null;
      Array.from(modeSel.options).forEach((opt) => { opt.disabled = false; });
      modeSel.value = 'OFFLINE';
      syncFeeLock();
      if (upgBanner) {
        upgBanner.className = 'gpn-hidden';
        upgBanner.innerHTML = '';
      }
      if (saveBtn) saveBtn.textContent = 'Register Student';
      scheduleLiveLookup(true);
    }

    let lookupTimer = null;
    let lookupSeq = 0;
    let lastLookupSig = '';

    function renderLookupMatches(matches) {
      if (!lookupWrap || activeUpgradeTarget) return;
      if (!matches || !matches.length) {
        lookupWrap.classList.add('gpn-hidden');
        lookupWrap.innerHTML = '';
        return;
      }

      const shown = matches.slice(0, 3);
      lookupWrap.className = '';
      lookupWrap.innerHTML =
        '<div style="padding:12px;border-radius:4px;background:rgba(8,24,48,0.92);border:1px solid rgba(56,189,248,0.55)">' +
        '<div style="font-weight:800;color:#7DD3FC;font-size:0.88rem;margin-bottom:8px">🔍 Existing Account Found (' + matches.length + ' match' + (matches.length > 1 ? 'es' : '') + ') — Avoid Duplicates</div>' +
        shown.map((m, idx) => {
          const matchedTags = (m.matchedBy || []).map((t) => '<span class="gpn-badge gpn-badge-info" style="font-size:0.7rem">' + esc(t) + '</span>').join(' ');
          const metaLine = [m.className || m.rawClassName || '', m.phone ? ('📞 ' + m.phone) : '', m.studentEmail || m.parentEmail || ''].filter(Boolean).join(' • ');
          return (
            '<div class="gpn-between" style="gap:8px;flex-wrap:wrap;padding:9px 10px;border-radius:4px;background:rgba(15,34,64,0.85);border:1px solid rgba(148,184,230,0.22);margin-top:' + (idx > 0 ? '8px' : '0') + '">' +
            '<div style="flex:1 1 220px">' +
            '<div style="font-weight:800;color:#FFF;font-size:0.88rem">' +
            esc(m.displayName) + ' <span class="gpn-stu-id">' + esc(m.badgeLabel || m.accountId) + '</span> ' + matchedTags +
            '</div>' +
            '<div class="gpn-muted" style="font-size:0.77rem;margin-top:2px">' + esc(metaLine || 'Registered account') + '</div>' +
            '</div>' +
            '<div class="gpn-flex" style="gap:6px">' +
            (m.canUpgradeToOffline
              ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnPickUpgradeMatch" data-idx="' + idx + '">+ Add to Offline (Upgrade to BOTH)</button>'
              : '<span class="gpn-badge gpn-badge-warn">Already ' + esc(m.mode) + '</span>' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnOpenMatch360" data-sid="' + esc(m.studentId) + '">👁 360°</button>') +
            '</div></div>'
          );
        }).join('') +
        '</div>';

      lookupWrap.querySelectorAll('.btnPickUpgradeMatch').forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = shown[Number(btn.dataset.idx)];
          if (m) enterUpgradeMode(m);
        });
      });
      lookupWrap.querySelectorAll('.btnOpenMatch360').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.sid) openStudent360Modal(btn.dataset.sid);
        });
      });
    }

    async function runLiveLookup(force) {
      if (isEdit || activeUpgradeTarget) return;
      const nameEl = document.getElementById('msName');
      const phEl = document.getElementById('msPhone');
      const waEl = document.getElementById('msWa');
      const seEl = document.getElementById('msSEmail');
      const peEl = document.getElementById('msPEmail');
      if (!nameEl || !phEl) return;

      const rawName = nameEl.value.trim();
      const rawPh = phEl.value.trim();
      const rawWa = waEl ? waEl.value.trim() : '';
      const rawSe = seEl ? seEl.value.trim() : '';
      const rawPe = peEl ? peEl.value.trim() : '';

      const phone10 = isValidPhone10(rawPh) ? cleanPhone10(rawPh) : (isValidPhone10(rawWa) ? cleanPhone10(rawWa) : '');
      const email = isLikelyEmail(rawSe) ? rawSe.toLowerCase() : '';
      const parentEmail = isLikelyEmail(rawPe) ? rawPe.toLowerCase() : '';
      const nameQuery = rawName.length >= 3 ? rawName : '';

      if (!phone10 && !email && !parentEmail && !nameQuery) {
        lastLookupSig = '';
        if (lookupStatus) lookupStatus.style.display = 'none';
        renderLookupMatches([]);
        return;
      }

      const sig = phone10 + '|' + email + '|' + parentEmail + '|' + nameQuery.toLowerCase();
      if (!force && sig === lastLookupSig) return;
      lastLookupSig = sig;

      const seq = ++lookupSeq;
      if (lookupStatus) {
        lookupStatus.style.display = 'block';
        lookupStatus.textContent = 'Checking existing Online / E-Store accounts...';
      }

      const res = await GPN.api('master.students.lookupExisting', {
        phone: phone10,
        email: email,
        parentEmail: parentEmail,
        name: nameQuery
      }, { silentAuthRedirect: true });

      if (seq !== lookupSeq || activeUpgradeTarget) return;
      if (lookupStatus) lookupStatus.style.display = 'none';

      if (res.ok && res.data) {
        renderLookupMatches(res.data.matches || []);
      }
    }

    function scheduleLiveLookup(force) {
      if (isEdit || activeUpgradeTarget) return;
      clearTimeout(lookupTimer);
      lookupTimer = setTimeout(() => runLiveLookup(force), force ? 50 : 380);
    }

    if (!isEdit) {
      ['msPhone', 'msWa', 'msSEmail', 'msPEmail', 'msName'].forEach((id) => {
        const inp = document.getElementById(id);
        if (inp) inp.addEventListener('input', () => scheduleLiveLookup(false));
      });
    }

    if (activeUpgradeTarget) {
      enterUpgradeMode(activeUpgradeTarget);
    } else {
      syncFeeLock();
    }

    document.getElementById('frmStudent').addEventListener('submit', async (e) => {
      e.preventDefault();
      const phone = document.getElementById('msPhone').value.trim();
      if (!isValidPhone10(phone)) { toast('Enter a valid 10-digit Indian mobile number (starts with 6–9).', 'err'); return; }
      const btn = document.getElementById('btnMsSave');
      btn.disabled = true;

      const batchSel = document.getElementById('msBatch');
      const selectedBatchOpt = batchSel && batchSel.options[batchSel.selectedIndex];
      const selectedBatchId = selectedBatchOpt ? String(selectedBatchOpt.getAttribute('data-bid') || '') : '';

      const payload = {
        Student_Name: document.getElementById('msName').value.trim(),
        Father_Name: document.getElementById('msFather').value.trim(),
        Parent_Phone: cleanPhone10(phone),
        Parent_WhatsApp: document.getElementById('msWa').value.trim() ? cleanPhone10(document.getElementById('msWa').value.trim()) : cleanPhone10(phone),
        Class: document.getElementById('msClass').value,
        Board: document.getElementById('msBoard').value,
        Mode: modeSel.value,
        Monthly_Fee: modeSel.value === 'ONLINE' ? 0 : Number(feeInp.value || 0),
        Teacher_ID: document.getElementById('msTeacher').value,
        DOJ: document.getElementById('msDoj').value.trim(),
        Batch_Name: batchSel ? batchSel.value : '',
        Batch_ID: selectedBatchId,
        School_Name: document.getElementById('msSchool').value.trim(),
        Parent_Email: document.getElementById('msPEmail').value.trim(),
        Student_Email: document.getElementById('msSEmail').value.trim(),
        Notes: document.getElementById('msNotes').value.trim()
      };

      if (isEdit) {
        payload.Student_Status = document.getElementById('msStatus').value;
        const r = await GPN.api('master.students.update', { studentId: s.Student_ID, patch: payload });
        btn.disabled = false;
        if (!r.ok) { toast(r.error || 'Update failed.', 'err'); return; }
        closeModal(true);
        toast('Student ' + s.Student_ID + ' updated.', 'ok');
        if (onSaved) onSaved();
        return;
      }

      const pt = document.getElementById('msPaidTill').value.trim();
      const um = document.getElementById('msUnpaidM').value.trim();
      if (pt) payload.Paid_Till_Month = pt;
      if (um !== '') payload.Unpaid_Months = Number(um);

      if (activeUpgradeTarget) {
        const upgPayload = Object.assign({}, payload, {
          studentId: activeUpgradeTarget.studentId || '',
          customerId: activeUpgradeTarget.customerId || '',
          batchId: selectedBatchId,
          Batch_ID: selectedBatchId
        });
        btn.textContent = 'Upgrading Account...';
        const ur = await GPN.api('master.students.upgradeToOffline', upgPayload);
        btn.disabled = false;
        btn.textContent = '+ Add to Offline (Upgrade to BOTH)';
        if (!ur.ok) { toast(ur.error || 'Offline upgrade failed.', 'err'); return; }

        const d = ur.data || {};
        closeModal(true);
        if (onSaved) onSaved();
        toast(d.message || ('Upgraded ' + d.Student_ID + ' to ' + d.Mode + '!'), 'ok');

        openModal('✅ Account Upgraded to Offline — ' + d.Student_ID,
          '<div class="gpn-alert gpn-alert-ok">' + esc(d.message || (payload.Student_Name + ' is now unified on one Student ID!')) + '</div>' +
          '<div class="gpn-table-wrap"><table class="gpn-table"><tbody>' +
          '<tr><th>Unified Student ID</th><td><strong>' + esc(d.Student_ID) + '</strong> <span class="gpn-badge gpn-badge-info">' + esc(d.Mode || 'BOTH') + '</span></td></tr>' +
          (d.Customer_ID ? '<tr><th>Linked E-Store ID</th><td><code>' + esc(d.Customer_ID) + '</code>' + (d.inheritedOrdersCount ? (' (' + d.inheritedOrdersCount + ' past order(s) linked)') : ' (orders inherited)') + '</td></tr>' : '') +
          (d.Batch_Name ? '<tr><th>Offline Batch</th><td>' + esc(d.Batch_Name) + '</td></tr>' : '') +
          '<tr><th>Student Password</th><td>' + (d.Onboarding_Temp_PW ? ('<strong>' + esc(d.Onboarding_Temp_PW) + '</strong> (One-Time Code)') : '<span class="gpn-muted">Preserved existing login password</span>') + '</td></tr>' +
          (d.Parent ? '<tr><th>Parent ID</th><td><strong>' + esc(d.Parent.parentId) + '</strong>' + (d.Parent.created ? ' (New)' : ' (Linked Existing)') + '</td></tr>' : '') +
          (d.Parent && d.Parent.tempPassword ? '<tr><th>Parent One-Time Code</th><td><strong>' + esc(d.Parent.tempPassword) + '</strong></td></tr>' : '') +
          '</tbody></table></div>' +
          '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnUpgStWk">📄 Print 3-Way Welcome Kit PDF</button>' +
          '</div>',
          { size: 'sm' }
        );
        document.getElementById('btnUpgStWk').addEventListener('click', () => openWelcomeKitLocal(d.Student_ID, payload.Student_Name));
        return;
      }

      const r = await GPN.api('master.students.create', payload);
      btn.disabled = false;
      if (!r.ok) { toast(r.error || 'Registration failed.', 'err'); return; }
      const cr = r.data || {};
      closeModal(true);
      if (onSaved) onSaved();

      openModal('✅ Student Registered — ' + cr.Student_ID,
        '<div class="gpn-alert gpn-alert-ok"><strong>' + esc(payload.Student_Name) + '</strong> registered cleanly!</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><tbody>' +
        '<tr><th>Student ID</th><td><strong>' + esc(cr.Student_ID) + '</strong></td></tr>' +
        '<tr><th>Student One-Time Code</th><td><strong>' + esc(cr.Onboarding_Temp_PW || cr.Default_Password) + '</strong></td></tr>' +
        (cr.Parent ? '<tr><th>Parent ID</th><td><strong>' + esc(cr.Parent.parentId) + '</strong>' + (cr.Parent.created ? ' (New)' : ' (Linked Existing)') + '</td></tr>' : '') +
        (cr.Parent && cr.Parent.tempPassword ? '<tr><th>Parent One-Time Code</th><td><strong>' + esc(cr.Parent.tempPassword) + '</strong></td></tr>' : '') +
        '</tbody></table></div>' +
        '<div class="gpn-flex gpn-mt">' +
        '<button type="button" class="gpn-btn gpn-btn-primary" id="btnNewStWk">📄 Print 3-Way Welcome Kit PDF</button>' +
        '</div>',
        { size: 'sm' }
      );
      document.getElementById('btnNewStWk').addEventListener('click', () => openWelcomeKitLocal(cr.Student_ID, payload.Student_Name));
    });
  }

  /* ---- Helper: Student 360° Popup + Pure-White PDF (Multi-Year Session Filter) ---- */
  async function openStudent360Modal(studentId, sessionLabel) {
    openModal('👁 Student 360° Profile — ' + studentId, loading('Loading complete 360° history...'), { size: 'lg' });
    const res = await GPN.api('master.students.summary360', { studentId, sessionLabel: sessionLabel || 'ALL' });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!res.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }

    const d = res.data || {};
    const s = d.student || {};
    const pr = d.parent || null;
    const sessions = d.availableSessions || [];
    const att = d.attendance || { percentage: 0, presentDays: 0, totalDays: 0 };
    const fees = d.fees || { paidTotal: 0, pendingTotal: 0, cycles: [] };
    const wal = d.wallet || { balance: 0, status: 'ACTIVE' };

    body.innerHTML =
      '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap">' +
      '<div><strong style="font-size:1.08rem;color:#7DD3FC">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</strong>' +
      (d.linkedCustomerId ? ' <span class="gpn-badge gpn-badge-info">Linked E-Store: ' + esc(d.linkedCustomerId) + '</span>' : '') +
      '<div class="gpn-muted">' + esc(s.Class) + ' • ' + esc(s.Mode) + ' • DOJ: ' + esc(s.DOJ || '-') + ' • Parent: ' + esc(pr ? (pr.Parent_Name + ' (' + pr.Parent_ID + ')') : (s.Father_Name || '-')) + '</div></div>' +
      '<div class="gpn-flex">' +
      '<select class="gpn-select" id="s360Sess" style="max-width:130px"><option value="ALL">All Sessions</option>' +
      sessions.map((ss) => '<option value="' + esc(ss) + '"' + (d.sessionFilter === ss ? ' selected' : '') + '>' + esc(ss) + '</option>').join('') +
      '</select>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btn360Print">🖨️ Print 360° PDF</button>' +
      '</div></div>' +

      '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
      '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(att.percentage) + '%</div><div class="gpn-kpi-sub">' + att.presentDays + '/' + att.totalDays + ' days</div></div>' +
      '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees</div><div class="gpn-kpi-value">' + formatINR(fees.paidTotal) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(fees.pendingTotal) + '</div></div>' +
      '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value">' + formatINR(wal.balance) + '</div><div class="gpn-kpi-sub">' + esc(wal.status) + '</div></div>' +
      '<div class="gpn-kpi"><div class="gpn-kpi-label">Tests &amp; Orders</div><div class="gpn-kpi-value">' + ((d.offlineScores || []).length + (d.onlineResults || []).length) + '</div><div class="gpn-kpi-sub">E-Store Orders: ' + (d.orders || []).length + '</div></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mb" style="padding:12px"><strong>Offline Tests (' + (d.offlineScores || []).length + ') &amp; Online Exams (' + (d.onlineResults || []).length + ')</strong>' +
      '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Mode</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
      (d.offlineScores || []).map((x) => '<tr><td>Offline</td><td>' + esc(x.Test_Title || x.title) + '</td><td>' + esc(x.Test_Type || x.slot_type || 'MINOR') + '</td><td>' + esc(x.Marks_Obtained ?? x.marks_obtained) + '/' + esc(x.Max_Marks ?? x.max_marks) + '</td><td><strong>' + esc(x.Percentage ?? '') + '%</strong></td></tr>').join('') +
      (d.onlineResults || []).map((x) => '<tr><td>Online</td><td>' + esc(x.Test_Title || x.title) + '</td><td>' + esc(x.Test_Type || x.test_type || 'ONLINE') + '</td><td>' + esc(x.Marks_Obtained ?? x.marks_obtained) + '/' + esc(x.Max_Marks ?? x.max_marks) + '</td><td><strong>' + esc(x.Percentage ?? '') + '%</strong></td></tr>').join('') +
      '</tbody></table></div></div>' +

      '<div class="gpn-card" style="padding:12px"><strong>Fee Cycles (' + (fees.cycles || []).length + ')</strong>' +
      '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Cycle</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' +
      (fees.cycles || []).map((c) => '<tr><td>' + esc(c.Cycle_Label || c.month_label) + '</td><td>' + esc(c.Due_Date || c.due_date) + '</td><td>' + formatINR(c.Cycle_Fee ?? c.amount ?? 0) + '</td><td>' + statusBadge(c.Payment_Status || c.status) + '</td><td>' + esc(c.Receipt_No || c.receipt_id || '-') + '</td></tr>').join('') +
      '</tbody></table></div></div>';

    body.querySelector('#s360Sess').addEventListener('change', (e) => openStudent360Modal(studentId, e.target.value));
    body.querySelector('#btn360Print').addEventListener('click', () => {
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN"><div><h2>Guided Path Noida — Student 360° Summary</h2><div class="meta">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ') • ' + esc(s.Class) + ' • Session: ' + esc(d.sessionFilter || 'ALL') + ' • ' + esc(d.generatedAt || todayISTStr()) + '</div></div></div></div>' +
        '<div class="box"><strong>Attendance:</strong> ' + att.presentDays + '/' + att.totalDays + ' (' + att.percentage + '%) &nbsp;|&nbsp; <strong>Fees Paid:</strong> ' + formatINR(fees.paidTotal) + ' (Pending: ' + formatINR(fees.pendingTotal) + ') &nbsp;|&nbsp; <strong>Wallet:</strong> ' + formatINR(wal.balance) + '</div>' +
        '<div class="box"><h3>Academic Scores</h3><table><thead><tr><th>Mode</th><th>Test</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
        (d.offlineScores || []).map((x) => '<tr><td>Offline</td><td>' + esc(x.Test_Title || x.title) + '</td><td>' + esc(x.Marks_Obtained ?? x.marks_obtained) + '/' + esc(x.Max_Marks ?? x.max_marks) + '</td><td>' + esc(x.Percentage ?? '') + '%</td></tr>').join('') +
        (d.onlineResults || []).map((x) => '<tr><td>Online</td><td>' + esc(x.Test_Title || x.title) + '</td><td>' + esc(x.Marks_Obtained ?? x.marks_obtained) + '/' + esc(x.Max_Marks ?? x.max_marks) + '</td><td>' + esc(x.Percentage ?? '') + '%</td></tr>').join('') +
        '</tbody></table></div>';
      printPureWhitePdf('Student 360 — ' + s.Student_ID, html);
    });
  }

  /* ---- Helper: Unified Sibling-Aware Hard Delete (T0001) ---- */
  async function openHardDeleteModal(studentId, onDeleted) {
    openModal('🗑 Hard Delete Preview — ' + studentId, loading('Calculating impact across database tables...'), { size: 'sm' });
    const prev = await GPN.api('maintenance.hardDelete.preview', { studentId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!prev.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(prev.error) + '</div>'; return; }

    const p = prev.data || {};
    const wd = p.willDelete || {};
    body.innerHTML =
      '<div class="gpn-alert gpn-alert-warn">' + esc(p.notice || 'A JSON archive is saved before permanent deletion.') + '</div>' +
      '<div style="font-size:0.82rem;max-height:180px;overflow:auto;padding:8px;background:rgba(0,0,0,0.25);border-radius:4px">' +
      Object.keys(wd).map((k) => '<div class="gpn-between"><span>' + esc(k) + '</span><strong>' + esc(wd[k]) + '</strong></div>').join('') +
      '</div>' +
      '<div class="gpn-field gpn-mt"><label>Type <strong>DELETE</strong> to confirm permanent removal:</label><input class="gpn-input" id="hdConfirmInp" placeholder="DELETE" autocomplete="off"></div>' +
      '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-block gpn-mt" id="btnExecHd" disabled>🗑 Permanently Delete ' + esc(studentId) + '</button>';

    const inp = body.querySelector('#hdConfirmInp');
    const btn = body.querySelector('#btnExecHd');
    inp.addEventListener('input', () => {
      const v = inp.value.trim().toUpperCase();
      btn.disabled = !(v === 'DELETE' || v === ('DELETE-' + studentId).toUpperCase());
    });
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Archiving & Deleting...';
      const r = await GPN.api('maintenance.hardDelete.execute', { studentId, confirmText: inp.value.trim().toUpperCase() });
      if (r.ok) {
        closeModal(true);
        toast('Deleted ' + studentId + (r.data && r.data.archiveFile ? ' (Archive: ' + r.data.archiveFile + ')' : ''), 'ok');
        if (onDeleted) onDeleted();
      } else {
        btn.disabled = false;
        btn.textContent = '🗑 Permanently Delete ' + studentId;
        toast(r.error || 'Hard delete failed.', 'err');
      }
    });
  }

  /* ==========================================================================
   * TAB 2: 3-LAYER BULK REGISTER (20 ROWS/CALL + UNDO THIS BATCH)
   * ========================================================================== */
  function renderBulkTab(el, isSuper, lookups) {
    let lastCreatedBatch = [];

    el.innerHTML =
      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">📥 3-Layer Bulk Student Registration</h3><span class="gpn-badge gpn-badge-info">20 rows / call chunked</span></div>' +
      '<p class="gpn-muted" style="margin-top:0">Paste comma or tab-separated rows from Excel/CSV. Columns: <code>Student_Name, Father_Name, Parent_Phone, Class, Monthly_Fee, DOJ, Parent_Email, Paid_Till_Month, Unpaid_Months</code>.</p>' +

      '<div class="gpn-form-row gpn-mb">' +
      '<div class="gpn-field"><label>Default Mode</label><select class="gpn-select" id="bkMode"><option value="OFFLINE">OFFLINE</option><option value="ONLINE">ONLINE (Fee forced ₹0)</option><option value="BOTH">BOTH</option></select></div>' +
      '<div class="gpn-field"><label>Default Faculty</label><select class="gpn-select" id="bkTeacher">' +
      lookups.admins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
      '</select></div>' +
      '<div class="gpn-field"><label>Default Batch (Optional)</label><select class="gpn-select" id="bkBatch"><option value="">-- Assign Later --</option>' +
      lookups.batches.map((b) => '<option value="' + esc(b.Batch_Name || b.batch_name) + '">' + esc(b.Batch_Name || b.batch_name) + '</option>').join('') +
      '</select></div>' +
      '</div>' +

      '<div class="gpn-field"><label>Paste Student Rows (1 student per line)</label>' +
      '<textarea class="gpn-textarea" id="bkRaw" rows="7" placeholder="Aarav Sharma, Rajesh Sharma, 9876543210, Class 10, 2500, 01-Apr-2026, rajesh@example.com, 30-Nov-2026, 0"></textarea></div>' +

      '<div class="gpn-flex gpn-mt">' +
      '<button type="button" class="gpn-btn gpn-btn-outline" id="btnBkValidate">1. Validate Preview</button>' +
      '<button type="button" class="gpn-btn gpn-btn-primary" id="btnBkRun" disabled>2. Run Chunked Register</button>' +
      '</div>' +
      '<div id="bkOut" class="gpn-mt"></div>' +
      '</div>';

    let validatedRows = [];
    const out = el.querySelector('#bkOut');
    const runBtn = el.querySelector('#btnBkRun');

    el.querySelector('#btnBkValidate').addEventListener('click', () => {
      const raw = parseDelimitedRows(el.querySelector('#bkRaw').value);
      if (!raw.length) { toast('Paste at least one row.', 'warn'); return; }
      const defMode = el.querySelector('#bkMode').value;
      const valid = [];
      const errs = [];

      raw.forEach((cols, idx) => {
        const name = cols[0] || '';
        const father = cols[1] || '';
        const phone = cols[2] || '';
        const cls = cols[3] || '';
        const fee = defMode === 'ONLINE' ? 0 : Number(cols[4] || 0);
        const doj = cols[5] || todayISTStr();
        const email = cols[6] || '';
        const paidTill = cols[7] || '';
        const unpaidM = cols[8] !== undefined && cols[8] !== '' ? Number(cols[8]) : '';

        if (idx === 0 && name.toLowerCase().includes('student_name')) return;
        if (!name) { errs.push('Row ' + (idx + 1) + ': Missing Student Name'); return; }
        if (!isValidPhone10(phone)) { errs.push('Row ' + (idx + 1) + ' (' + name + '): Invalid 10-digit Indian mobile "' + phone + '"'); return; }
        if (!GPN.CLASSES.includes(cls)) { errs.push('Row ' + (idx + 1) + ' (' + name + '): Class "' + cls + '" not in locked Nursery–Class 12 list'); return; }

        valid.push({
          Student_Name: name, Father_Name: father, Parent_Phone: cleanPhone10(phone),
          Class: cls, Monthly_Fee: fee, DOJ: doj, Parent_Email: email,
          Paid_Till_Month: paidTill, Unpaid_Months: unpaidM
        });
      });

      validatedRows = valid;
      runBtn.disabled = !valid.length;

      out.innerHTML =
        '<div class="gpn-alert ' + (errs.length ? 'gpn-alert-warn' : 'gpn-alert-ok') + '">' +
        'Validated: <strong>' + valid.length + ' ready</strong>' + (errs.length ? ' • <strong>' + errs.length + ' skipped/invalid</strong>' : '') +
        '</div>' +
        (errs.length ? '<ul style="font-size:0.8rem;color:#FCA5A5">' + errs.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
    });

    runBtn.addEventListener('click', async () => {
      if (!validatedRows.length) return;
      runBtn.disabled = true;
      lastCreatedBatch = [];
      const allErrors = [];
      const CHUNK = 20;

      for (let i = 0; i < validatedRows.length; i += CHUNK) {
        const chunk = validatedRows.slice(i, i + CHUNK);
        out.innerHTML = loading('Registering chunk ' + (Math.floor(i / CHUNK) + 1) + ' of ' + Math.ceil(validatedRows.length / CHUNK) + ' (' + chunk.length + ' students)...');
        const r = await GPN.api('master.students.bulkRegister', {
          students: chunk,
          defaultMode: el.querySelector('#bkMode').value,
          defaultTeacher: el.querySelector('#bkTeacher').value,
          defaultBatch: el.querySelector('#bkBatch').value,
          sendWelcomeWebhook: false
        });
        if (r.ok && r.data) {
          lastCreatedBatch = lastCreatedBatch.concat(r.data.created || []);
          (r.data.errors || []).forEach((er) => allErrors.push(er));
        } else {
          allErrors.push({ row: i + 1, error: r.error || 'Chunk failed' });
        }
      }

      out.innerHTML =
        '<div class="gpn-alert gpn-alert-ok gpn-between">' +
        '<span>✅ Registered <strong>' + lastCreatedBatch.length + '</strong> student(s)' + (allErrors.length ? ' (' + allErrors.length + ' failed)' : '') + '.</span>' +
        '<div class="gpn-flex">' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnBkCsv">⬇ Credentials CSV</button>' +
        (isSuper && lastCreatedBatch.length ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnBkUndo">↩ Undo This Batch</button>' : '') +
        '</div></div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Student ID</th><th>Name</th><th>Student Code</th><th>Parent ID</th><th>Parent Code</th></tr></thead><tbody>' +
        lastCreatedBatch.map((c) => '<tr><td><strong>' + esc(c.Student_ID) + '</strong></td><td>' + esc(c.Student_Name) + '</td><td><code>' + esc(c.Onboarding_Temp_PW) + '</code></td><td>' + esc(c.Parent_ID || '-') + '</td><td><code>' + esc(c.Parent_Temp_PW || '-') + '</code></td></tr>').join('') +
        '</tbody></table></div>';

      out.querySelector('#btnBkCsv').addEventListener('click', () => {
        downloadCsv('GPN_Bulk_Onboarding_' + todayISTStr() + '.csv',
          ['Student_ID', 'Student_Name', 'Student_Temp_PW', 'Parent_ID', 'Parent_Temp_PW'],
          lastCreatedBatch.map((c) => [c.Student_ID, c.Student_Name, c.Onboarding_Temp_PW, c.Parent_ID, c.Parent_Temp_PW])
        );
      });

      const undoBtn = out.querySelector('#btnBkUndo');
      if (undoBtn) {
        undoBtn.addEventListener('click', async () => {
          const ok = await confirmDialog('Undo This Bulk Batch?', 'Hard-deletes all ' + lastCreatedBatch.length + ' newly created students from this batch.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const ids = lastCreatedBatch.map((x) => x.Student_ID);
          for (let j = 0; j < ids.length; j += 20) {
            await GPN.api('maintenance.hardDelete.bulk', { studentIds: ids.slice(j, j + 20), confirmText: 'DELETE' });
          }
          toast('Batch undone (' + ids.length + ' removed).', 'ok');
          out.innerHTML = empty('Batch undone cleanly.');
        });
      }
    });
  }

  /* ==========================================================================
   * TAB 3: PARENTS & BILINGUAL PARENT NOTE PRESETS (NPxxxx)
   * ========================================================================== */
  async function renderParentsAndPresetsTab(el) {
    el.innerHTML = skeletonCards(2);
    const [pRes, npRes] = await Promise.all([
      GPN.api('master.parents.list'),
      GPN.api('master.notePresets.list', { includeInactive: true })
    ]);

    const parents = (pRes.ok && pRes.data && pRes.data.parents) || [];
    const presets = (npRes.ok && npRes.data && npRes.data.presets) || [];

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">👪 Linked Parents Directory (' + parents.length + ')</h3>' +
      '<input class="gpn-input" id="fParSearch" placeholder="Filter parent name, mobile, ID..." style="max-width:240px"></div>' +
      '<div id="parTblWrap"></div>' +
      '</div>' +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">💌 Bilingual Parent-to-Child Note Presets (' + presets.length + ')</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddPreset">+ Add Preset</button></div>' +
      '<p class="gpn-muted" style="margin-top:0">Parents tap these curated bilingual encouragement notes in the Parent Portal to cheer on their children.</p>' +
      '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>ID</th><th>Category</th><th>English / हिन्दी Message</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      (presets.length
        ? presets.map((n) =>
            '<tr><td><strong>' + esc(n.Preset_ID) + '</strong></td>' +
            '<td>' + esc(n.Emoji || '🌟') + ' ' + esc(n.Category) + '</td>' +
            '<td><div>' + esc(n.Text_EN) + '</div><div class="gpn-muted" style="font-size:0.8rem">' + esc(n.Text_HI || '') + '</div></td>' +
            '<td>' + statusBadge(n.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdNp" data-id="' + esc(n.Preset_ID) + '">Edit</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelNp" data-id="' + esc(n.Preset_ID) + '">Delete</button>' +
            '</div></td></tr>'
          ).join('')
        : '<tr><td colspan="5">' + empty('No presets configured.') + '</td></tr>') +
      '</tbody></table></div></div>';

    function drawParents(q) {
      const term = String(q || '').toLowerCase().trim();
      const filtered = term ? parents.filter((p) => (p.Parent_ID + ' ' + p.Parent_Name + ' ' + p.Parent_Phone + ' ' + p.Linked_Student_IDs).toLowerCase().includes(term)) : parents;
      el.querySelector('#parTblWrap').innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Parent ID</th><th>Name</th><th>Mobile / WhatsApp</th><th>Linked Students</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
        (filtered.length
          ? filtered.map((p) => {
              const wa = waHref(p.Parent_WhatsApp || p.Parent_Phone);
              return (
                '<tr><td><strong>' + esc(p.Parent_ID) + '</strong></td>' +
                '<td>' + esc(p.Parent_Name) + '<div class="gpn-muted" style="font-size:0.76rem">' + esc(p.Parent_Email || '') + '</div></td>' +
                '<td>' + esc(p.Parent_Phone) + (wa ? ' <a class="gpn-stu-wa" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</td>' +
                '<td><code>' + esc(p.Linked_Student_IDs || '-') + '</code></td>' +
                '<td>' + statusBadge(p.Parent_Status) + '</td>' +
                '<td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnRstPar" data-id="' + esc(p.Parent_ID) + '">🔑 Reset PW</button></td></tr>'
              );
            }).join('')
          : '<tr><td colspan="6">' + empty('No parent accounts match.') + '</td></tr>') +
        '</tbody></table></div>';

      el.querySelectorAll('.btnRstPar').forEach((b) => b.addEventListener('click', () => resetAccountPassword('PARENT', b.dataset.id)));
    }

    drawParents('');
    el.querySelector('#fParSearch').addEventListener('input', (e) => drawParents(e.target.value));

    el.querySelector('#btnAddPreset').addEventListener('click', () => openPresetModal(null, () => renderParentsAndPresetsTab(el)));
    el.querySelectorAll('.btnEdNp').forEach((b) => {
      b.addEventListener('click', () => {
        const np = presets.find((x) => x.Preset_ID === b.dataset.id);
        if (np) openPresetModal(np, () => renderParentsAndPresetsTab(el));
      });
    });
    el.querySelectorAll('.btnDelNp').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Note Preset?', 'Remove preset ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('master.notePresets.delete', { presetId: b.dataset.id });
        if (r.ok) { toast('Preset deleted.', 'ok'); renderParentsAndPresetsTab(el); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
  }

  function openPresetModal(preset, onSaved) {
    const isEdit = Boolean(preset);
    const n = preset || {};
    openModal(isEdit ? 'Edit Note Preset — ' + n.Preset_ID : 'Add Bilingual Note Preset',
      '<form id="frmNp">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Category</label><input class="gpn-input" id="npCat" value="' + esc(n.Category || 'Encouragement') + '"></div>' +
      '<div class="gpn-field"><label>Emoji</label><input class="gpn-input" id="npEmoji" value="' + esc(n.Emoji || '🌟') + '"></div>' +
      '<div class="gpn-field"><label>Order</label><input class="gpn-input" type="number" id="npOrd" value="' + esc(n.Display_Order || 10) + '"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>English Message *</label><textarea class="gpn-textarea" id="npEn" rows="2" required>' + esc(n.Text_EN || '') + '</textarea></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>हिन्दी Message</label><textarea class="gpn-textarea" id="npHi" rows="2">' + esc(n.Text_HI || '') + '</textarea></div>' +
      (isEdit ? '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="npSt"><option value="ACTIVE"' + (n.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (n.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
      '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Preset</button>' +
      '</form>',
      { size: 'sm' }
    );
    document.getElementById('frmNp').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('master.notePresets.save', {
        Preset_ID: isEdit ? n.Preset_ID : '',
        Category: document.getElementById('npCat').value.trim(),
        Emoji: document.getElementById('npEmoji').value.trim(),
        Display_Order: Number(document.getElementById('npOrd').value || 10),
        Text_EN: document.getElementById('npEn').value.trim(),
        Text_HI: document.getElementById('npHi').value.trim(),
        Status: isEdit ? document.getElementById('npSt').value : 'ACTIVE'
      });
      if (r.ok) { closeModal(true); toast('Preset saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 4: E-STORE CUSTOMERS (U0001+) CRUD (Incl. Flow 3 Elevation)
   * ========================================================================== */
  async function renderCustomersTab(el, lookups) {
    el.innerHTML =
      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🛒 E-Store Customers (U0001+)</h3>' +
      '<div class="gpn-flex"><input class="gpn-input" id="fCustSearch" placeholder="Search U-ID, name, email, phone..." style="max-width:240px">' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCustLoad">Search</button></div></div>' +
      '<div id="custWrap">' + skeletonCards(2) + '</div>' +
      '</div>';

    async function loadCust() {
      const wrap = el.querySelector('#custWrap');
      const r = await GPN.api('master.customers.list', { search: el.querySelector('#fCustSearch').value.trim() });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.customers) || [];
      if (!list.length) { wrap.innerHTML = empty('No E-Store customers registered yet.'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Customer ID</th><th>Name &amp; Class</th><th>Email / Mobile</th><th>Profile &amp; Welcome Perk</th><th>Linked S-ID</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        list.map((c) => {
          const isUnlinked = !String(c.Linked_Student_ID || '').trim();
          return (
            '<tr><td><strong>' + esc(c.Customer_ID) + '</strong></td>' +
            '<td><strong>' + esc(c.Full_Name) + '</strong><div class="gpn-muted" style="font-size:0.76rem">' + esc(c.Class || '-') + '</div></td>' +
            '<td><div>' + esc(c.Email || '-') + (String(c.Email_Verified).toUpperCase() === 'TRUE' ? ' ✅' : '') + '</div>' +
            '<div class="gpn-muted" style="font-size:0.76rem">' + esc(c.Phone || 'Not verified') + (String(c.Phone_Verified).toUpperCase() === 'TRUE' ? ' ✅' : '') + '</div></td>' +
            '<td><span class="gpn-badge gpn-badge-info">' + esc(c.Profile_Pct || 25) + '%</span> ' + statusBadge(c.Welcome_Reward_Status || 'NONE') +
            (c.Welcome_Coupon_Code ? '<div class="gpn-muted" style="font-size:0.75rem"><code>' + esc(c.Welcome_Coupon_Code) + '</code></div>' : '') + '</td>' +
            '<td><code>' + esc(c.Linked_Student_ID || '-') + '</code></td>' +
            '<td>' + statusBadge(c.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            (isUnlinked ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnUpgCustOff" data-id="' + esc(c.Customer_ID) + '">+ Offline</button>' : '') +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdCust" data-id="' + esc(c.Customer_ID) + '">Edit</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnPwCust" data-id="' + esc(c.Customer_ID) + '">🔑</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelCust" data-id="' + esc(c.Customer_ID) + '">Delete</button>' +
            '</div></td></tr>'
          );
        }).join('') +
        '</tbody></table></div>';

      wrap.querySelectorAll('.btnUpgCustOff').forEach((b) => {
        b.addEventListener('click', () => {
          const c = list.find((x) => x.Customer_ID === b.dataset.id);
          if (!c) return;
          const validCls = GPN.CLASSES.includes(String(c.Class || '').trim()) ? String(c.Class).trim() : '';
          openStudentFormModal(null, lookups, loadCust, {
            entityType: 'CUSTOMER',
            accountType: 'CUSTOMER_ESTORE',
            accountId: c.Customer_ID,
            studentId: '',
            customerId: c.Customer_ID,
            displayName: c.Full_Name || c.Customer_ID,
            fatherName: '',
            className: validCls,
            board: 'CBSE',
            schoolName: '',
            phone: cleanPhone10(c.Phone || ''),
            whatsapp: cleanPhone10(c.Phone || ''),
            studentEmail: c.Email || '',
            parentEmail: '',
            mode: 'ESTORE',
            canUpgradeToOffline: true,
            alreadyOffline: false,
            badgeLabel: c.Customer_ID + ' • E-Store'
          });
        });
      });

      wrap.querySelectorAll('.btnEdCust').forEach((b) => {
        b.addEventListener('click', () => {
          const c = list.find((x) => x.Customer_ID === b.dataset.id);
          if (!c) return;
          openModal('Edit Customer — ' + c.Customer_ID,
            '<form id="frmCust">' +
            '<div class="gpn-field"><label>Full Name *</label><input class="gpn-input" id="cuName" value="' + esc(c.Full_Name || '') + '" required></div>' +
            '<div class="gpn-field gpn-mt-sm"><label>Email *</label><input class="gpn-input" type="email" id="cuEmail" value="' + esc(c.Email || '') + '" required></div>' +
            '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>10-Digit Mobile</label><input class="gpn-input" maxlength="10" id="cuPhone" value="' + esc(c.Phone || '') + '"></div>' +
            '<div class="gpn-field"><label>Linked Student ID</label><input class="gpn-input" id="cuLink" value="' + esc(c.Linked_Student_ID || '') + '" placeholder="S0001"></div>' +
            '</div>' +
            '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="cuSt"><option value="ACTIVE"' + (c.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' +
            '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Customer</button>' +
            '</form>',
            { size: 'sm' }
          );
          document.getElementById('frmCust').addEventListener('submit', async (e) => {
            e.preventDefault();
            const ur = await GPN.api('master.customers.update', {
              customerId: c.Customer_ID,
              patch: {
                Full_Name: document.getElementById('cuName').value.trim(),
                Email: document.getElementById('cuEmail').value.trim(),
                Phone: document.getElementById('cuPhone').value.trim(),
                Linked_Student_ID: document.getElementById('cuLink').value.trim(),
                Status: document.getElementById('cuSt').value
              }
            });
            if (ur.ok) { closeModal(true); toast('Customer updated.', 'ok'); loadCust(); }
            else toast(ur.error || 'Update failed.', 'err');
          });
        });
      });

      wrap.querySelectorAll('.btnPwCust').forEach((b) => b.addEventListener('click', () => resetAccountPassword('CUSTOMER', b.dataset.id)));
      wrap.querySelectorAll('.btnDelCust').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Customer ' + b.dataset.id + '?', 'Removes this E-Store customer login (orders remain archived for tax audit).', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          let dr = await GPN.api('master.customers.delete', { customerId: b.dataset.id, confirmText: 'DELETE', forceUnlink: false });
          if (!dr.ok && dr.code === 'LINKED_STUDENT_EXISTS') {
            const ok2 = await confirmDialog('Unlink & Delete Customer?', dr.error, { danger: true, okText: 'Unlink & Delete' });
            if (!ok2) return;
            dr = await GPN.api('master.customers.delete', { customerId: b.dataset.id, confirmText: 'DELETE', forceUnlink: true });
          }
          if (dr.ok) { toast('Customer deleted.', 'ok'); loadCust(); }
          else toast(dr.error || 'Delete failed.', 'err');
        });
      });
    }

    el.querySelector('#btnCustLoad').addEventListener('click', loadCust);
    el.querySelector('#fCustSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadCust(); });
    loadCust();
  }

  /* ==========================================================================
   * TAB 5: FOREVER-PROTECTED CONTACT DIRECTORY (C0001+) + ALUMNI BULK IMPORT
   * ========================================================================== */
  async function renderContactsTab(el, isSuper) {
    let lastContacts = [];

    el.innerHTML =
      '<div class="gpn-card">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">📇 Forever-Protected Contact Directory</h3>' +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnCtCsv">⬇ CSV</button>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnCtImport">📥 Alumni Bulk Import</button>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCtAdd">+ Add Contact</button>' +
      '</div></div>' +
      '<div class="gpn-filter-bar gpn-mb">' +
      '<input class="gpn-input" id="fCtSearch" placeholder="Search C-ID, name, phone, school..." style="max-width:240px">' +
      '<select class="gpn-select" id="fCtClass" style="max-width:140px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
      '<select class="gpn-select" id="fCtStatus" style="max-width:135px"><option value="ALL">All Status</option><option value="ACTIVE">ACTIVE</option><option value="LEAD">LEAD</option><option value="ALUMNI">ALUMNI</option><option value="ARCHIVED">ARCHIVED</option></select>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCtFilter">Filter</button>' +
      '</div>' +
      '<div id="ctWrap">' + skeletonCards(2) + '</div>' +
      '</div>';

    async function loadContacts() {
      const wrap = el.querySelector('#ctWrap');
      const r = await GPN.api('master.contacts.list', {
        search: el.querySelector('#fCtSearch').value.trim(),
        className: el.querySelector('#fCtClass').value,
        status: el.querySelector('#fCtStatus').value
      });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      lastContacts = (r.data && r.data.contacts) || [];
      if (!lastContacts.length) { wrap.innerHTML = empty('No contacts match.'); return; }

      wrap.innerHTML =
        '<div class="gpn-muted gpn-mb">Showing ' + lastContacts.length + ' permanent contact record(s)</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Contact ID</th><th>Name &amp; Guardian</th><th>Phone / WhatsApp</th><th>Class / School</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        lastContacts.slice(0, 200).map((c) => {
          const wa = waHref(c.WhatsApp || c.Phone);
          return (
            '<tr><td><strong>' + esc(c.Contact_ID) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(c.Student_ID || c.Source || '') + '</div></td>' +
            '<td><strong>' + esc(c.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.76rem">' + esc(c.Father_Name || '') + '</div></td>' +
            '<td>' + esc(c.Phone || '-') + (wa ? ' <a class="gpn-stu-wa" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</td>' +
            '<td>' + esc(c.Class || '-') + '<div class="gpn-muted" style="font-size:0.76rem">' + esc(c.School_Name || '') + '</div></td>' +
            '<td>' + statusBadge(c.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdCt" data-id="' + esc(c.Contact_ID) + '">Edit</button>' +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelCt" data-id="' + esc(c.Contact_ID) + '">🗑</button>' : '') +
            '</div></td></tr>'
          );
        }).join('') +
        '</tbody></table></div>';

      wrap.querySelectorAll('.btnEdCt').forEach((b) => {
        b.addEventListener('click', () => {
          const c = lastContacts.find((x) => x.Contact_ID === b.dataset.id);
          if (c) openContactModal(c, loadContacts);
        });
      });

      wrap.querySelectorAll('.btnDelCt').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Permanently Remove Contact ' + b.dataset.id + '?', 'Isolated Super-Admin (T0001) removal from Forever-Protected Contact Directory.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const dr = await GPN.api('master.contacts.hardDelete', { contactId: b.dataset.id, confirmText: 'DELETE' });
          if (dr.ok) { toast('Contact ' + b.dataset.id + ' deleted.', 'ok'); loadContacts(); }
          else toast(dr.error || 'Delete failed.', 'err');
        });
      });
    }

    el.querySelector('#btnCtAdd').addEventListener('click', () => openContactModal(null, loadContacts));
    el.querySelector('#btnCtFilter').addEventListener('click', loadContacts);
    el.querySelector('#fCtSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadContacts(); });
    el.querySelector('#btnCtCsv').addEventListener('click', () => {
      downloadCsv('GPN_Contact_Directory_' + todayISTStr() + '.csv',
        ['Contact_ID', 'Student_ID', 'Student_Name', 'Father_Name', 'Phone', 'WhatsApp', 'Email', 'Class', 'School_Name', 'Status'],
        lastContacts.map((c) => [c.Contact_ID, c.Student_ID, c.Student_Name, c.Father_Name, c.Phone, c.WhatsApp, c.Email, c.Class, c.School_Name, c.Status])
      );
    });

    el.querySelector('#btnCtImport').addEventListener('click', () => {
      openModal('📥 Alumni / Inquiry Bulk Import (Up to 300 Rows)',
        '<p class="gpn-muted" style="margin-top:0">Paste lines: <code>Student_Name, Father_Name, Phone, Class, School_Name, Email</code></p>' +
        '<div class="gpn-form-row gpn-mb">' +
        '<div class="gpn-field"><label>Default Status</label><select class="gpn-select" id="impSt"><option value="ALUMNI">ALUMNI</option><option value="LEAD">LEAD</option></select></div>' +
        '<div class="gpn-field"><label>Source Label</label><input class="gpn-input" id="impSrc" value="ALUMNI_BULK_IMPORT"></div>' +
        '</div>' +
        '<textarea class="gpn-textarea" id="impRaw" rows="6" placeholder="Riya Verma, Sunil Verma, 9811223344, Class 12, DPS Noida, riya@example.com"></textarea>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnRunImp">Import Contacts</button>',
        { size: 'md' }
      );
      document.getElementById('btnRunImp').addEventListener('click', async () => {
        const rows = parseDelimitedRows(document.getElementById('impRaw').value).map((c) => ({
          Student_Name: c[0] || '', Father_Name: c[1] || '', Phone: c[2] || '',
          Class: c[3] || '', School_Name: c[4] || '', Email: c[5] || ''
        }));
        if (!rows.length) { toast('Paste at least one contact line.', 'warn'); return; }
        const r = await GPN.api('master.contacts.bulkImport', {
          contacts: rows,
          defaultStatus: document.getElementById('impSt').value,
          source: document.getElementById('impSrc').value.trim()
        });
        if (r.ok) {
          closeModal(true);
          toast('Imported ' + r.data.importedCount + ' contact(s) (' + r.data.failedCount + ' skipped).', 'ok');
          loadContacts();
        } else {
          toast(r.error || 'Import failed.', 'err');
        }
      });
    });

    loadContacts();
  }

  function openContactModal(contact, onSaved) {
    const isEdit = Boolean(contact);
    const c = contact || {};
    openModal(isEdit ? 'Edit Contact — ' + c.Contact_ID : 'Add Manual Contact / Lead',
      '<form id="frmCt">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Student / Lead Name *</label><input class="gpn-input" id="ctName" value="' + esc(c.Student_Name || '') + '" required></div>' +
      '<div class="gpn-field"><label>Father / Guardian</label><input class="gpn-input" id="ctFather" value="' + esc(c.Father_Name || '') + '"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>10-Digit Mobile *</label><input class="gpn-input" maxlength="10" id="ctPhone" value="' + esc(c.Phone || '') + '" required></div>' +
      '<div class="gpn-field"><label>WhatsApp (10-Digit)</label><input class="gpn-input" maxlength="10" id="ctWa" value="' + esc(c.WhatsApp || '') + '"></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Class</label><select class="gpn-select" id="ctClass">' + classOptionsHtml(c.Class || '', { placeholder: 'Optional Class' }) + '</select></div>' +
      '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="ctSt">' +
      ['LEAD', 'ACTIVE', 'ALUMNI', 'ARCHIVED'].map((st) => '<option value="' + st + '"' + ((c.Status || 'LEAD') === st ? ' selected' : '') + '>' + st + '</option>').join('') +
      '</select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>School</label><input class="gpn-input" id="ctSchool" value="' + esc(c.School_Name || '') + '"></div>' +
      '<div class="gpn-field"><label>Email</label><input class="gpn-input" type="email" id="ctEmail" value="' + esc(c.Email || '') + '"></div>' +
      '</div>' +
      '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Contact</button>' +
      '</form>',
      { size: 'sm' }
    );
    document.getElementById('frmCt').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Student_Name: document.getElementById('ctName').value.trim(),
        Father_Name: document.getElementById('ctFather').value.trim(),
        Phone: document.getElementById('ctPhone').value.trim(),
        WhatsApp: document.getElementById('ctWa').value.trim(),
        Class: document.getElementById('ctClass').value,
        Status: document.getElementById('ctSt').value,
        School_Name: document.getElementById('ctSchool').value.trim(),
        Email: document.getElementById('ctEmail').value.trim()
      };
      const r = isEdit
        ? await GPN.api('master.contacts.update', { contactId: c.Contact_ID, patch: data })
        : await GPN.api('master.contacts.add', data);
      if (r.ok) { closeModal(true); toast('Contact saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 6: ANNUAL PROMOTION ROSTER
   * ========================================================================== */
  function renderPromoteTab(el) {
    el.innerHTML =
      '<div class="gpn-card">' +
      '<h3 class="gpn-card-title" style="margin-bottom:8px">🚀 Annual Student Promotion Roster</h3>' +
      '<p class="gpn-muted" style="margin-top:0">Promote selected students cleanly to the next class (Class 12 automatically moves to ALUMNI while keeping Contact Directory forever).</p>' +
      '<div class="gpn-filter-bar gpn-mb">' +
      '<select class="gpn-select" id="prFromCls" style="max-width:160px">' + classOptionsHtml('Class 10') + '</select>' +
      '<input class="gpn-input" id="prTargetSess" value="2027-28" placeholder="Target Session" style="max-width:140px">' +
      '<label class="gpn-flex" style="font-size:0.84rem"><input type="checkbox" id="prClearBat" checked> Clear old batches</label>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrLoad">Load Class Roster</button>' +
      '</div>' +
      '<div id="prWrap">' + empty('Select a class and click "Load Class Roster".') + '</div>' +
      '</div>';

    el.querySelector('#btnPrLoad').addEventListener('click', async () => {
      const fromCls = el.querySelector('#prFromCls').value;
      const wrap = el.querySelector('#prWrap');
      wrap.innerHTML = loading('Loading ' + fromCls + ' students...');
      const r = await GPN.api('master.students.list', { status: 'ACTIVE', className: fromCls });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.students) || [];
      if (!list.length) { wrap.innerHTML = empty('No active students found in ' + fromCls + '.'); return; }

      const idx = GPN.CLASSES.indexOf(fromCls);
      const nextLabel = (idx >= 0 && idx < GPN.CLASSES.length - 1) ? GPN.CLASSES[idx + 1] : 'ALUMNI';

      wrap.innerHTML =
        '<div class="gpn-between gpn-mb">' +
        '<label><input type="checkbox" id="prAllChk" checked> Select All (' + list.length + ')</label>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnRunPromote">🚀 Promote Selected → ' + esc(nextLabel) + '</button>' +
        '</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Pick</th><th>Student ID</th><th>Name</th><th>Current Batch</th><th>Mode</th></tr></thead><tbody>' +
        list.map((s) => '<tr><td><input type="checkbox" class="prChk" value="' + esc(s.Student_ID) + '" checked></td><td><strong>' + esc(s.Student_ID) + '</strong></td><td>' + esc(s.Student_Name) + '</td><td>' + esc(s.Batch_Name || '-') + '</td><td>' + esc(s.Mode) + '</td></tr>').join('') +
        '</tbody></table></div>';

      wrap.querySelector('#prAllChk').addEventListener('change', (e) => {
        wrap.querySelectorAll('.prChk').forEach((c) => { c.checked = e.target.checked; });
      });

      wrap.querySelector('#btnRunPromote').addEventListener('click', async () => {
        const ids = Array.from(wrap.querySelectorAll('.prChk:checked')).map((c) => c.value);
        if (!ids.length) { toast('Select at least one student.', 'warn'); return; }
        const ok = await confirmDialog('Promote ' + ids.length + ' Students?', 'Promote selected students from ' + fromCls + ' to ' + nextLabel + ' for session ' + el.querySelector('#prTargetSess').value.trim() + '?');
        if (!ok) return;
        const pr = await GPN.api('master.students.promote', {
          studentIds: ids,
          targetSession: el.querySelector('#prTargetSess').value.trim(),
          clearBatches: el.querySelector('#prClearBat').checked
        });
        if (pr.ok) {
          toast('Promoted ' + pr.data.promotedCount + ' student(s) to ' + nextLabel + '!', 'ok');
          wrap.innerHTML = empty('Promotion completed for ' + pr.data.promotedCount + ' student(s).');
        } else {
          toast(pr.error || 'Promotion failed.', 'err');
        }
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-students'] = { render };
})();
