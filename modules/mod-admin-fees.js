/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 4)
 * Module: admin-fees (mod-admin-fees.js)
 * DOJ-Anchored GPN Center Fee Ledger (Full-Fee Only, 3D Cards, Mark Paid,
 * Pure-White Receipt PDF, Reverse, Edit/Waive, T0001 Delete Unpaid Cycle)
 * + Automation Dashboard (Kill-Switch, 90-Day Log Archival, Message/Email/Sync/Webhook Logs).
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog,
    printPureWhitePdf, loading, empty, skeletonCards
  } = GPN.ui;

  function buildFeeReceiptHtml(d) {
    const b = d.brand || {};
    const r = d.receipt || {};
    const s = d.student || {};
    const isAuto = String(r.Source || '').toUpperCase().includes('RAZORPAY') || String(r.Method || '').toUpperCase() === 'RAZORPAY';

    return (
      '<div class="hdr">' +
      '<div class="hdr-left">' +
      '<img src="' + esc(b.logo || GPN.URLS.LOGO) + '" alt="Guided Path Noida">' +
      '<div><h2>' + esc(b.name || 'Guided Path Noida') + '</h2>' +
      '<div class="meta">' + esc(b.address || 'Sector 62, Noida, Uttar Pradesh') + ' • Official GPN Center Fee Receipt</div>' +
      '</div></div>' +
      '<div style="text-align:right;font-size:12px">' +
      '<div><strong>Receipt No:</strong> ' + esc(r.Receipt_No) + '</div>' +
      '<div><strong>Paid At:</strong> ' + esc(r.Paid_At || todayISTStr()) + '</div>' +
      '<div><strong>Status:</strong> ' + esc(r.Status || 'VALID') + '</div>' +
      '</div></div>' +

      '<div class="box">' +
      '<table><tbody>' +
      '<tr><th style="width:24%">Student Name</th><td><strong>' + esc(s.Student_Name || r.Student_Name) + '</strong></td><th style="width:24%">Student ID</th><td><strong>' + esc(s.Student_ID || r.Student_ID) + '</strong></td></tr>' +
      '<tr><th>Father / Guardian</th><td>' + esc(s.Father_Name || r.Father_Name || '-') + '</td><th>Class / Batch</th><td>' + esc(s.Class || r.Class || '-') + (s.Batch_Name ? ' • ' + esc(s.Batch_Name) : '') + '</td></tr>' +
      '<tr><th>Fee Cycle</th><td><strong>' + esc(r.Cycle_Label) + '</strong> (' + esc(r.Cycle_ID) + ')</td><th>Payment Channel</th><td>' + esc(r.Method || '-') + ' (' + (isAuto ? 'Online Auto' : 'Office Manual') + ')</td></tr>' +
      '<tr><th>Reference ID</th><td>' + esc(r.Reference || '-') + '</td><th>Amount Paid</th><td><strong style="font-size:15px">' + formatINR(r.Amount) + '</strong> (Full Cycle Paid)</td></tr>' +
      '</tbody></table></div>' +

      '<div class="box">' +
      '<div class="meta"><strong>Policy Note:</strong> Monthly GPN Center Fees are anchored to the student Date of Joining (DOJ). Full cycle payment only. ' +
      'Official Refund &amp; Cancellation Policy: <a href="' + esc(b.refundsUrl || GPN.URLS.REFUNDS) + '">' + esc(b.refundsUrl || GPN.URLS.REFUNDS) + '</a></div>' +
      '<div class="meta" style="margin-top:6px">Computer-generated official receipt from Guided Path Noida (' + esc(b.portalUrl || GPN.URLS.PORTAL) + '). Generated: ' + esc(d.generatedAt || todayISTStr()) + '.</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const isSuper = user && user.role === 'SUPER_ADMIN';
    let activeTab = 'ledger';

    container.innerHTML =
      '<div class="gpn-tabs">' +
      '<button type="button" class="gpn-tab-btn active" data-tab="ledger">💰 GPN Center Fee Cycles</button>' +
      '<button type="button" class="gpn-tab-btn" data-tab="auto">⚙️ Automation &amp; Kill-Switch</button>' +
      '</div>' +
      '<div id="feeBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#feeBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'ledger') return renderFeeLedgerTab(bodyEl, isSuper);
      if (activeTab === 'auto') return renderAutomationTab(bodyEl, isSuper);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: DOJ-ANCHORED GPN CENTER FEE CYCLES (3D CARDS + FULL CRUD)
   * ========================================================================== */
  async function renderFeeLedgerTab(el, isSuper) {
    const admRes = await GPN.api('master.admins.list');
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || [])
      .filter((a) => String(a.Admin_Status).toUpperCase() === 'ACTIVE');
    const tMap = {};
    admins.forEach((a) => { tMap[a.Admin_ID] = a.Display_Name; });

    el.innerHTML =
      '<div class="gpn-card">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">💰 DOJ-Anchored GPN Center Fees (Full-Fee Only)</h3>' +
      '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnPrintFeeSum">🖨️ Print Summary</button>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnSyncCycles">↻ Sync DOJ Cycles</button>' +
      '</div></div>' +
      '<p class="gpn-muted" style="margin-top:0">ONLINE-only students are automatically excluded. Online payments settle via Razorpay; office cash/UPI payments record as manual fallback.</p>' +

      '<div class="gpn-filter-bar gpn-mb">' +
      '<input class="gpn-input" id="fFeeSearch" placeholder="Search student, ID, cycle, receipt..." style="max-width:240px">' +
      '<select class="gpn-select" id="fFeeStatus" style="max-width:140px">' +
      '<option value="UNPAID">UNPAID</option><option value="OVERDUE">OVERDUE</option>' +
      '<option value="PAID">PAID</option><option value="WAIVED">WAIVED</option><option value="ALL">ALL</option></select>' +
      '<select class="gpn-select" id="fFeeTeacher" style="max-width:165px"><option value="ALL">All Faculty</option>' +
      admins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
      '</select>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnFeeLoad">Filter</button>' +
      '</div>' +

      '<div id="feeCardsWrap">' + skeletonCards(3) + '</div>' +
      '</div>';

    async function fetchCycles() {
      const wrap = el.querySelector('#feeCardsWrap');
      wrap.innerHTML = skeletonCards(3);
      const r = await GPN.api('fees.cycles.list', {
        search: el.querySelector('#fFeeSearch').value.trim(),
        status: el.querySelector('#fFeeStatus').value,
        teacherId: el.querySelector('#fFeeTeacher').value
      });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.cycles) || [];
      if (!list.length) { wrap.innerHTML = empty('No fee cycles match your filter.'); return; }

      const totalAmt = list.reduce((s, c) => s + Number(c.Cycle_Fee || 0), 0);

      wrap.innerHTML =
        '<div class="gpn-between gpn-mb">' +
        '<span class="gpn-muted">Showing <strong>' + list.length + '</strong> cycle(s) • Sum: <strong style="color:var(--gpn-gold)">' + formatINR(totalAmt) + '</strong></span>' +
        '</div>' +
        '<div class="gpn-grid gpn-grid-2">' +
        list.slice(0, 120).map((c) => {
          const st = String(c.Payment_Status || 'UNPAID').toUpperCase();
          const isPaid = st === 'PAID';
          const isWaived = st === 'WAIVED';
          const isAuto = String(c.Payment_Source || '').toUpperCase().includes('RAZORPAY');

          return (
            '<div class="gpn-card" style="padding:13px;margin:0">' +
            '<div class="gpn-between" style="align-items:flex-start">' +
            '<div>' +
            '<div style="font-weight:800;color:#FFF">' + esc(c.Student_Name) + ' <span class="gpn-badge gpn-badge-gold">' + esc(c.Student_ID) + '</span></div>' +
            '<div class="gpn-muted" style="font-size:0.78rem">' + esc(c.Cycle_Label) + ' • ' + esc(c.Cycle_ID) + ' • ' + esc(tMap[c.Teacher_ID] || c.Teacher_ID) + '</div>' +
            '</div>' +
            '<div style="text-align:right">' + statusBadge(c.Bucket || st) +
            (isPaid ? '<div style="margin-top:4px"><span class="gpn-badge ' + (isAuto ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' + (isAuto ? 'RAZORPAY AUTO' : 'MANUAL FALLBACK') + '</span></div>' : '') +
            '</div></div>' +

            '<div style="margin:8px 0;font-size:0.84rem;display:grid;gap:3px">' +
            '<div>💰 Fee: <strong style="color:var(--gpn-gold);font-size:0.98rem">' + formatINR(c.Cycle_Fee) + '</strong>' +
            (isPaid ? ' • Paid via <strong>' + esc(c.Payment_Method) + '</strong> on ' + esc(c.Paid_At) : '') + '</div>' +
            '<div class="gpn-muted" style="font-size:0.78rem">🗓 ' + esc(c.Cycle_Start) + ' → ' + esc(c.Cycle_End) + ' • Due: <strong>' + esc(c.Due_Date) + '</strong>' +
            (c.Days_Overdue > 0 ? ' • <strong style="color:#FCA5A5">' + esc(c.Days_Overdue) + 'd overdue</strong>' : '') + '</div>' +
            (c.Receipt_No ? '<div class="gpn-muted" style="font-size:0.76rem">Receipt: <code>' + esc(c.Receipt_No) + '</code>' + (c.Payment_Ref ? ' • Ref: ' + esc(c.Payment_Ref) : '') + '</div>' : '') +
            '</div>' +

            '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            (!isPaid && !isWaived ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnMarkPaid" data-id="' + esc(c.Cycle_ID) + '">✓ Mark Paid</button>' : '') +
            (isPaid && c.Receipt_No ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnPrintRcp" data-rcp="' + esc(c.Receipt_No) + '">🖨️ Receipt</button>' : '') +
            (isPaid ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnRevCycle" data-id="' + esc(c.Cycle_ID) + '">↩ Reverse</button>' : '') +
            (!isPaid ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdWaive" data-id="' + esc(c.Cycle_ID) + '">✏ Edit / Waive</button>' : '') +
            (isSuper && !isPaid ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelCyc" data-id="' + esc(c.Cycle_ID) + '">🗑</button>' : '') +
            '</div></div>'
          );
        }).join('') +
        '</div>';

      wrap.querySelectorAll('.btnMarkPaid').forEach((b) => {
        b.addEventListener('click', () => {
          const cyc = list.find((x) => x.Cycle_ID === b.dataset.id);
          if (cyc) openMarkPaidModal(cyc, fetchCycles);
        });
      });

      wrap.querySelectorAll('.btnPrintRcp').forEach((b) => {
        b.addEventListener('click', async () => {
          const rr = await GPN.api('reports.feeReceipt', { receiptNo: b.dataset.rcp });
          if (!rr.ok) { toast(rr.error || 'Receipt not found.', 'err'); return; }
          printPureWhitePdf('Receipt ' + b.dataset.rcp, buildFeeReceiptHtml(rr.data));
        });
      });

      wrap.querySelectorAll('.btnRevCycle').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Reverse Paid Cycle ' + b.dataset.id + '?', 'Marks this cycle UNPAID and flags its receipt REVERSED for audit.', { danger: true, okText: 'Reverse Payment' });
          if (!ok) return;
          const rr = await GPN.api('fees.cycles.toggle', { cycleId: b.dataset.id, mode: 'REVERSE' });
          if (rr.ok) { toast('Payment reversed.', 'ok'); fetchCycles(); }
          else toast(rr.error || 'Reversal failed.', 'err');
        });
      });

      wrap.querySelectorAll('.btnEdWaive').forEach((b) => {
        b.addEventListener('click', () => {
          const cyc = list.find((x) => x.Cycle_ID === b.dataset.id);
          if (cyc) openEditWaiveModal(cyc, fetchCycles);
        });
      });

      wrap.querySelectorAll('.btnDelCyc').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Unpaid Cycle ' + b.dataset.id + '?', 'Permanently removes this unpaid fee cycle (Super Admin only).', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const dr = await GPN.api('fees.cycles.deleteUnpaid', { cycleId: b.dataset.id, confirmText: 'DELETE' });
          if (dr.ok) { toast('Cycle deleted.', 'ok'); fetchCycles(); }
          else toast(dr.error || 'Delete failed.', 'err');
        });
      });
    }

    el.querySelector('#btnFeeLoad').addEventListener('click', fetchCycles);
    el.querySelector('#fFeeSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') fetchCycles(); });
    ['fFeeStatus', 'fFeeTeacher'].forEach((id) => el.querySelector('#' + id).addEventListener('change', fetchCycles));

    el.querySelector('#btnSyncCycles').addEventListener('click', async () => {
      const btn = el.querySelector('#btnSyncCycles');
      btn.disabled = true;
      btn.textContent = 'Syncing...';
      const r = await GPN.api('fees.cycles.sync');
      btn.disabled = false;
      btn.textContent = '↻ Sync DOJ Cycles';
      if (r.ok) { toast('Checked ' + r.data.studentsChecked + ' students, created ' + r.data.cyclesCreated + ' new cycle(s).', 'ok'); fetchCycles(); }
      else toast(r.error || 'Sync failed.', 'err');
    });

    el.querySelector('#btnPrintFeeSum').addEventListener('click', async () => {
      const r = await GPN.api('reports.feeSummary', {
        status: el.querySelector('#fFeeStatus').value,
        teacherId: el.querySelector('#fFeeTeacher').value
      });
      if (!r.ok) { toast(r.error || 'Failed to build summary.', 'err'); return; }
      const d = r.data || {};
      const tot = d.totals || {};
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN">' +
        '<div><h2>Guided Path Noida — GPN Center Fee Summary</h2>' +
        '<div class="meta">Session ' + esc(d.session || '2026-27') + ' • Generated: ' + esc(d.generatedAt || todayISTStr()) + '</div></div></div></div>' +
        '<div class="box"><strong>Paid:</strong> ' + formatINR(tot.paidSum) + ' (' + (tot.paidCount || 0) + ') &nbsp;|&nbsp; <strong>Unpaid:</strong> ' + formatINR(tot.unpaidSum) + ' (' + (tot.unpaidCount || 0) + ')<div class="meta">Refund Policy: <a href="' + esc(d.refundsUrl || GPN.URLS.REFUNDS) + '">' + esc(d.refundsUrl || GPN.URLS.REFUNDS) + '</a></div></div>' +
        '<table><thead><tr><th>Cycle</th><th>Student</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' +
        (d.cycles || []).map((c) => '<tr><td>' + esc(c.Cycle_Label) + '</td><td><strong>' + esc(c.Student_Name) + '</strong> (' + esc(c.Student_ID) + ')</td><td>' + esc(c.Due_Date) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + esc(c.Payment_Status) + '</td><td>' + esc(c.Receipt_No || '-') + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN Center Fee Summary', html);
    });

    fetchCycles();
  }

  function openMarkPaidModal(cycle, onSaved) {
    openModal('✓ Record Manual Payment — ' + cycle.Cycle_ID,
      '<div class="gpn-alert"><strong>' + esc(cycle.Student_Name) + '</strong> (' + esc(cycle.Student_ID) + ') • ' + esc(cycle.Cycle_Label) + '<br>Full Cycle Amount (No Partial Payments): <strong style="color:var(--gpn-gold)">' + formatINR(cycle.Cycle_Fee) + '</strong></div>' +
      '<form id="frmMp">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Payment Method *</label><select class="gpn-select" id="mpMethod">' +
      '<option value="UPI">UPI (Direct Office)</option><option value="CASH">CASH (Office Desk)</option><option value="BANK_TRANSFER">BANK_TRANSFER</option><option value="CHEQUE">CHEQUE</option>' +
      '</select></div>' +
      '<div class="gpn-field"><label>Reference / UTR (Optional)</label><input class="gpn-input" id="mpRef" placeholder="UTR / Receipt Ref"></div>' +
      '</div>' +
      '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer"><input type="checkbox" id="mpNotify" checked> Trigger WhatsApp Receipt Notification (respects Launch Kill-Switch)</label>' +
      '<button type="submit" class="gpn-btn gpn-btn-ok gpn-btn-block gpn-mt" id="btnMpGo">Confirm Full Payment (' + formatINR(cycle.Cycle_Fee) + ')</button>' +
      '</form>',
      { size: 'sm' }
    );

    document.getElementById('frmMp').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnMpGo');
      btn.disabled = true;
      const r = await GPN.api('fees.cycles.toggle', {
        cycleId: cycle.Cycle_ID,
        mode: 'MARK_PAID',
        amount: Number(cycle.Cycle_Fee),
        method: document.getElementById('mpMethod').value,
        reference: document.getElementById('mpRef').value.trim(),
        sendReceiptNotify: document.getElementById('mpNotify').checked
      });
      btn.disabled = false;
      if (!r.ok) { toast(r.error || 'Payment failed.', 'err'); return; }
      closeModal(true);
      toast('Paid! Receipt ' + r.data.Receipt_No + ' issued.', 'ok');
      if (onSaved) onSaved();
    });
  }

  function openEditWaiveModal(cycle, onSaved) {
    const isWaived = String(cycle.Payment_Status).toUpperCase() === 'WAIVED';
    openModal('✏ Edit / Waive Cycle — ' + cycle.Cycle_ID,
      '<form id="frmEw">' +
      '<div class="gpn-field"><label>Cycle Label</label><input class="gpn-input" id="ewLbl" value="' + esc(cycle.Cycle_Label || '') + '"></div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Cycle Fee (₹)</label><input class="gpn-input" type="number" min="0" id="ewFee" value="' + esc(cycle.Cycle_Fee || 0) + '"></div>' +
      '<div class="gpn-field"><label>Due Date (dd-MMM-yyyy)</label><input class="gpn-input" id="ewDue" value="' + esc(cycle.Due_Date || '') + '"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="ewSt">' +
      '<option value="UNPAID"' + (!isWaived ? ' selected' : '') + '>UNPAID</option>' +
      '<option value="WAIVED"' + (isWaived ? ' selected' : '') + '>WAIVED (Zero Fee Waiver)</option>' +
      '</select></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Waiver / Edit Reason</label><input class="gpn-input" id="ewRea" placeholder="e.g. Scholarship waiver / DOJ adjustment"></div>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Changes</button>' +
      '</form>',
      { size: 'sm' }
    );

    document.getElementById('frmEw').addEventListener('submit', async (e) => {
      e.preventDefault();
      const st = document.getElementById('ewSt').value;
      const r = await GPN.api('fees.cycles.editWaive', {
        cycleId: cycle.Cycle_ID,
        Cycle_Label: document.getElementById('ewLbl').value.trim(),
        Cycle_Fee: Number(document.getElementById('ewFee').value),
        Due_Date: document.getElementById('ewDue').value.trim(),
        Payment_Status: st,
        waive: st === 'WAIVED',
        reason: document.getElementById('ewRea').value.trim()
      });
      if (r.ok) { closeModal(true); toast('Cycle updated (' + r.data.Payment_Status + ').', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Update failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 2: AUTOMATION DASHBOARD, MASTER KILL-SWITCH & 90-DAY LOG ARCHIVAL
   * ========================================================================== */
  async function renderAutomationTab(el, isSuper) {
    el.innerHTML = skeletonCards(3);
    const r = await GPN.api('auto.dashboard');
    if (!r.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
    const d = r.data || {};
    const live = Boolean(d.launchEnabled);

    el.innerHTML =
      '<div class="gpn-card ' + (live ? '' : 'gpn-card-gold') + ' gpn-mb">' +
      '<div class="gpn-card-header">' +
      '<h3 class="gpn-card-title">🚦 Master Automation Kill-Switch</h3>' +
      '<div class="gpn-flex">' +
      (isSuper ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAutoArch90">📦 Archive &gt;90d Logs</button>' : '') +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAutoRef">↻ Refresh</button>' +
      '</div></div>' +
      '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
      '<div>' +
      '<div>Status: ' + (live ? '<span class="gpn-badge gpn-badge-ok">LIVE — REAL MESSAGES ACTIVE</span>' : '<span class="gpn-badge gpn-badge-warn">STAGING DRY-RUN (₹0 META SPEND)</span>') + '</div>' +
      '<div class="gpn-muted" style="font-size:0.8rem;margin-top:4px">Digest Inbox: <code>' + esc(d.adminEmailTo) + '</code> • Staging Test Mobile: <code>' + esc(d.testAdminWhatsApp) + '</code></div>' +
      '</div>' +
      (isSuper
        ? '<button type="button" class="gpn-btn ' + (live ? 'gpn-btn-danger' : 'gpn-btn-ok') + '" id="btnFlipKs">' + (live ? '⏸ Pause to Staging (FALSE)' : '🚀 Activate Live Mode (TRUE)') + '</button>'
        : '<span class="gpn-badge gpn-badge-info">Super Admin Controlled</span>') +
      '</div></div>' +

      '<div class="gpn-grid gpn-grid-2">' +

      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">💬 WhatsApp Message Log (' + (d.messageLogs || []).length + ')</h4>' +
      '<div class="gpn-table-wrap" style="max-height:300px">' +
      ((d.messageLogs || []).length
        ? '<table class="gpn-table"><thead><tr><th>Sent</th><th>Student / Day</th><th>Template</th><th>Status</th></tr></thead><tbody>' +
          d.messageLogs.slice(0, 40).map((m) =>
            '<tr><td style="font-size:0.75rem;white-space:nowrap">' + esc(m.Sent_At) + '</td><td>' + esc(m.Student_ID) + ' (D' + esc(m.Reminder_Day) + ')</td><td><code style="font-size:0.75rem">' + esc(m.Template_Name) + '</code></td><td>' + statusBadge(m.Delivery_Status || m.API_Status) + '</td></tr>'
          ).join('') + '</tbody></table>'
        : empty('No WhatsApp dispatch logs yet.')) +
      '</div></div>' +

      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">🔔 Razorpay &amp; Webhook Log (' + (d.webhookLogs || []).length + ')</h4>' +
      '<div class="gpn-table-wrap" style="max-height:300px">' +
      ((d.webhookLogs || []).length
        ? '<table class="gpn-table"><thead><tr><th>Received</th><th>Source / Event</th><th>External Ref</th><th>Status</th></tr></thead><tbody>' +
          d.webhookLogs.slice(0, 40).map((w) =>
            '<tr><td style="font-size:0.75rem;white-space:nowrap">' + esc(w.Received_At) + '</td><td>' + esc(w.Source) + ' • ' + esc(w.Event_Type) + '</td><td><code style="font-size:0.74rem">' + esc(w.External_Ref) + '</code></td><td>' + statusBadge(w.Status) + '</td></tr>'
          ).join('') + '</tbody></table>'
        : empty('No webhook events recorded yet.')) +
      '</div></div>' +

      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">✉️ Admin Digest Email Log (' + (d.emailLogs || []).length + ')</h4>' +
      '<div class="gpn-table-wrap" style="max-height:260px">' +
      ((d.emailLogs || []).length
        ? '<table class="gpn-table"><thead><tr><th>Sent</th><th>Subject</th><th>Overdue</th><th>Status</th></tr></thead><tbody>' +
          d.emailLogs.slice(0, 30).map((em) =>
            '<tr><td style="font-size:0.75rem;white-space:nowrap">' + esc(em.Sent_At) + '</td><td style="font-size:0.8rem">' + esc(em.Subject) + '</td><td>' + esc(em.Overdue_Count) + '</td><td>' + statusBadge(em.Status) + '</td></tr>'
          ).join('') + '</tbody></table>'
        : empty('No admin digest emails logged yet.')) +
      '</div></div>' +

      '<div class="gpn-card">' +
      '<h4 class="gpn-card-title" style="margin-bottom:8px">🔄 DOJ Fee Sync Log (' + (d.syncLogs || []).length + ')</h4>' +
      '<div class="gpn-table-wrap" style="max-height:260px">' +
      ((d.syncLogs || []).length
        ? '<table class="gpn-table"><thead><tr><th>Run At</th><th>Actor</th><th>Checked</th><th>Created</th></tr></thead><tbody>' +
          d.syncLogs.slice(0, 20).map((s) =>
            '<tr><td style="font-size:0.75rem;white-space:nowrap">' + esc(s.Run_At) + '</td><td>' + esc(s.Actor) + '</td><td>' + esc(s.Students_Checked) + '</td><td><strong>' + esc(s.Cycles_Created) + '</strong></td></tr>'
          ).join('') + '</tbody></table>'
        : empty('No DOJ sync runs logged yet.')) +
      '</div></div>' +

      '</div>';

    el.querySelector('#btnAutoRef').addEventListener('click', () => renderAutomationTab(el, isSuper));

    const archBtn = el.querySelector('#btnAutoArch90');
    if (archBtn) {
      archBtn.addEventListener('click', async () => {
        const ok = await confirmDialog('Archive Logs Older Than 90 Days?', 'Archives 90+ day old Automation, Activity, and Resolved Error rows to Drive Backups.');
        if (!ok) return;
        const ar = await GPN.api('maintenance.logs.archiveNow');
        if (ar.ok) { toast('Archived ' + (ar.data.totalArchived || 0) + ' old log row(s).', 'ok'); renderAutomationTab(el, isSuper); }
        else toast(ar.error || 'Archive failed.', 'err');
      });
    }

    const ksBtn = el.querySelector('#btnFlipKs');
    if (ksBtn) {
      ksBtn.addEventListener('click', async () => {
        const target = !live;
        const ok = await confirmDialog(
          target ? 'Activate Live Production Automation?' : 'Pause to Staging Dry-Run?',
          target
            ? 'Enables real Meta WhatsApp reminders, receipts, and blocks Pre-Launch Factory Reset. Type GO-LIVE to confirm.'
            : 'Pauses live outbound WhatsApp messages safely back to staging dry-run mode.',
          target ? { requireText: 'GO-LIVE', danger: true, okText: 'Activate Live' } : { okText: 'Pause to Staging' }
        );
        if (!ok) return;
        const kr = await GPN.api('auto.killSwitch', { enabled: target });
        if (kr.ok) { toast('SYSTEM_LAUNCH_ENABLED = ' + (target ? 'TRUE' : 'FALSE'), 'ok'); renderAutomationTab(el, isSuper); }
        else toast(kr.error || 'Failed.', 'err');
      });
    }
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-fees'] = { render };
})();
