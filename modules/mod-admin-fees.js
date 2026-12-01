/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — DOJ-Anchored Fee Ledger (Full-Fee Only),
 * Razorpay Primary + Manual Cash/UPI Fallback Badges (#7), Receipts (R0001+),
 * Automation Logs (WhatsApp / Email / Sync / Razorpay Webhooks) & Kill-Switch.
 * Single-Letter 4-Digit IDs (#41 — F0001, R0001, LM, LN, LS, LW).
 * ============================================================================ */

(function () {
  'use strict';

  const { esc, formatINR, statusBadge, toast, openModal, closeModal, printHtml, loading, empty } = GPN.ui;

  async function render(container, user) {
    const isSuper = user && user.role === 'SUPER_ADMIN';
    let activeTab = 'ledger';

    container.innerHTML =
      '<div class="gpn-subtabs">' +
        '<button type="button" class="gpn-subtab active" data-tab="ledger">Fee Cycles &amp; Payments</button>' +
        '<button type="button" class="gpn-subtab" data-tab="auto">Automation &amp; Kill-Switch</button>' +
      '</div>' +
      '<div id="feeContent">' + loading('Loading...') + '</div>';

    const contentEl = container.querySelector('#feeContent');

    container.querySelectorAll('.gpn-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-subtab').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'ledger') return renderLedger(contentEl);
      if (activeTab === 'auto') return renderAutomation(contentEl, isSuper);
    }

    loadTab();
  }

  /* ---- 1. DOJ-ANCHORED FEE LEDGER ---- */
  function renderLedger(el) {
    el.innerHTML =
      '<div class="gpn-alert">' +
        '<div><strong>Primary Flow (#7):</strong> Students &amp; Parents pay exact DOJ cycles via <strong>Razorpay Online Checkout</strong> (auto-settled &amp; receipted with <code>AUTO_RAZORPAY</code> badge).</div>' +
        '<div class="gpn-muted"><strong>Admin Fallback:</strong> Use <strong>Mark Paid (Manual)</strong> strictly for office Cash / direct UPI / Bank payments. Partial payments are blocked system-wide.</div>' +
      '</div>' +
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">DOJ-Anchored Fee Ledger (F0001+ • Full-Fee Only)</h3>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnPrintFeeSum">🖨 Print Summary</button>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnSyncCycles">↻ Sync DOJ Cycles</button>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-toolbar">' +
          '<input class="gpn-input" id="fFeeSearch" placeholder="Search S0001, F0001, R0001, name..." style="max-width:250px">' +
          '<select class="gpn-select" id="fFeeStatus" style="max-width:140px"><option value="UNPAID">UNPAID</option><option value="OVERDUE">OVERDUE</option><option value="PAID">PAID</option><option value="ALL">ALL</option></select>' +
          '<select class="gpn-select" id="fFeeTeacher" style="max-width:130px"><option value="ALL">All Teachers</option><option value="T0001">T0001</option><option value="T0002">T0002</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnFeeLoad">Filter</button>' +
        '</div>' +
        '<div id="feeTableWrap">' + loading('Loading fee cycles...') + '</div>' +
      '</div>';

    async function fetchCycles() {
      const wrap = el.querySelector('#feeTableWrap');
      wrap.innerHTML = loading('Fetching fee cycles...');
      const res = await GPN.api('fees.cycles.list', {
        search: el.querySelector('#fFeeSearch').value.trim(),
        status: el.querySelector('#fFeeStatus').value,
        teacherId: el.querySelector('#fFeeTeacher').value
      });
      if (!res.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
      const list = (res.data && res.data.cycles) || [];
      if (!list.length) { wrap.innerHTML = empty('No fee cycles match your filter.'); return; }

      wrap.innerHTML =
        '<div class="gpn-muted" style="margin-bottom:8px">Showing ' + list.length + ' cycle(s)</div>' +
        '<div class="gpn-scroll-frame">' +
          '<table class="gpn-table"><thead><tr>' +
            '<th>Cycle (Fxxxx)</th><th>Student</th><th>Period &amp; Due (IST)</th><th>Fee / Source</th><th>Status</th><th>Action</th>' +
          '</tr></thead><tbody>' +
          list.map((c) => {
            const paid = String(c.Payment_Status).toUpperCase() === 'PAID';
            const srcBadge = paid ? (' ' + statusBadge(c.Payment_Source || (String(c.Payment_Method).toUpperCase() === 'RAZORPAY' ? 'AUTO_RAZORPAY' : 'MANUAL_ADMIN'))) : '';
            return (
              '<tr>' +
                '<td><strong>' + esc(c.Cycle_ID) + '</strong><div class="gpn-muted">' + esc(c.Cycle_Label) + '</div></td>' +
                '<td><strong>' + esc(c.Student_Name) + '</strong><div class="gpn-muted">' + esc(c.Student_ID) + ' • ' + esc(c.Teacher_ID || 'T0001') + '</div></td>' +
                '<td style="white-space:nowrap"><div>' + esc(c.Cycle_Start) + ' → ' + esc(c.Cycle_End) + '</div><div class="gpn-muted">Due: ' + esc(c.Due_Date) + (c.Days_Overdue > 0 ? ' • <strong style="color:var(--gpn-err)">' + c.Days_Overdue + 'd late</strong>' : '') + '</div></td>' +
                '<td>' +
                  '<div><strong>' + formatINR(c.Cycle_Fee) + '</strong>' + srcBadge + '</div>' +
                  (paid ? '<div class="gpn-muted">' + esc(c.Payment_Method) + ' • ' + esc(c.Receipt_No || '') + ' • ' + esc(c.Paid_At) + '</div>' : '') +
                '</td>' +
                '<td>' + statusBadge(c.Bucket) + '</td>' +
                '<td><div class="gpn-flex" style="flex-wrap:nowrap">' +
                  (!paid
                    ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnMarkPaid" data-id="' + esc(c.Cycle_ID) + '" data-fee="' + esc(c.Cycle_Fee) + '" data-name="' + esc(c.Student_Name) + '" data-label="' + esc(c.Cycle_Label) + '">Mark Paid (Manual)</button>'
                    : '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnReceipt" data-rcp="' + esc(c.Receipt_No) + '">Receipt</button>' +
                      '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnRevPay" data-id="' + esc(c.Cycle_ID) + '">Reverse</button>') +
                '</div></td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table>' +
        '</div>';

      wrap.querySelectorAll('.btnMarkPaid').forEach((b) => {
        b.addEventListener('click', () => openPayModal(b.dataset.id, Number(b.dataset.fee), b.dataset.name, b.dataset.label, fetchCycles));
      });
      wrap.querySelectorAll('.btnReceipt').forEach((b) => {
        b.addEventListener('click', () => printReceipt(b.dataset.rcp));
      });
      wrap.querySelectorAll('.btnRevPay').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!confirm('Reverse payment for ' + b.dataset.id + ' and void its receipt?')) return;
          const r = await GPN.api('fees.cycles.toggle', { cycleId: b.dataset.id, mode: 'REVERSE' });
          if (r.ok) { toast('Payment reversed.', 'warn'); fetchCycles(); }
          else toast(r.error, 'err');
        });
      });
    }

    el.querySelector('#btnFeeLoad').addEventListener('click', fetchCycles);
    el.querySelector('#fFeeStatus').addEventListener('change', fetchCycles);
    el.querySelector('#fFeeTeacher').addEventListener('change', fetchCycles);
    el.querySelector('#fFeeSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') fetchCycles(); });

    el.querySelector('#btnSyncCycles').addEventListener('click', async (e) => {
      const btn = e.target;
      btn.disabled = true;
      btn.textContent = 'Syncing...';
      const r = await GPN.api('fees.cycles.sync');
      btn.disabled = false;
      btn.textContent = '↻ Sync DOJ Cycles';
      if (r.ok) { toast('Checked ' + r.data.studentsChecked + ' students • Created ' + r.data.cyclesCreated + ' cycle(s).', 'ok'); fetchCycles(); }
      else toast(r.error, 'err');
    });

    el.querySelector('#btnPrintFeeSum').addEventListener('click', async () => {
      const r = await GPN.api('reports.feeSummary', {
        teacherId: el.querySelector('#fFeeTeacher').value,
        status: el.querySelector('#fFeeStatus').value
      });
      if (!r.ok) { toast(r.error, 'err'); return; }
      const d = r.data;
      const rows = (d.cycles || []).map((c) =>
        '<tr><td>' + esc(c.Cycle_ID) + '</td><td>' + esc(c.Student_ID) + ' — ' + esc(c.Student_Name) + '</td><td>' + esc(c.Cycle_Label) + '</td><td>' + esc(c.Due_Date) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + esc(c.Payment_Status) + '</td><td>' + esc(c.Receipt_No || '-') + '</td></tr>'
      ).join('') || '<tr><td colspan="7">No cycles matching filter.</td></tr>';
      printHtml('GPN Fee Summary',
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '"><div><h2>Guided Path Noida — Fee Summary Report</h2><div class="meta">Session: ' + esc(d.session) + ' • Generated: ' + esc(d.generatedAt) + '</div></div></div></div>' +
        '<table><tr><th>Paid Total</th><td>' + formatINR(d.totals.paidSum) + ' (' + d.totals.paidCount + ' cycles)</td><th>Pending Total</th><td>' + formatINR(d.totals.unpaidSum) + ' (' + d.totals.unpaidCount + ' cycles)</td></tr></table>' +
        '<table><thead><tr><th>Cycle ID</th><th>Student</th><th>Cycle</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' + rows + '</tbody></table>'
      );
    });

    fetchCycles();
  }

  function openPayModal(cycleId, fullFee, studentName, label, onDone) {
    openModal('Manual Fallback Payment — ' + cycleId,
      '<div class="gpn-alert gpn-alert-warn"><strong>Strict No Partial Payment Rule:</strong> Only the exact full cycle fee (' + formatINR(fullFee) + ') is accepted.</div>' +
      '<p><strong>' + esc(studentName) + '</strong> — ' + esc(label) + '</p>' +
      '<form id="frmPay">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="payAmt">Exact Full Amount (₹)</label><input class="gpn-input" id="payAmt" value="' + esc(fullFee) + '" readonly></div>' +
          '<div class="gpn-field"><label for="payMeth">Payment Mode (Manual Fallback)</label><select class="gpn-select" id="payMeth"><option value="UPI">UPI (Direct Office)</option><option value="CASH">CASH (Coaching Desk)</option><option value="BANK">BANK TRANSFER</option></select></div>' +
        '</div>' +
        '<div class="gpn-field"><label for="payRef">Transaction Reference / Note</label><input class="gpn-input" id="payRef" placeholder="UPI UTR / Cash desk note"></div>' +
        '<label class="gpn-check-inline gpn-mt"><input type="checkbox" id="payNotify" checked> Trigger WhatsApp Receipt via n8n (fires only when Kill-Switch is ON)</label>' +
        '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-ok">Confirm Paid &amp; Issue Receipt (Rxxxx)</button></div>' +
      '</form>'
    );

    document.getElementById('frmPay').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('fees.cycles.toggle', {
        cycleId,
        mode: 'MARK_PAID',
        amount: fullFee,
        method: document.getElementById('payMeth').value,
        reference: document.getElementById('payRef').value.trim(),
        sendReceiptNotify: document.getElementById('payNotify').checked
      });
      if (r.ok) {
        closeModal(true);
        toast('Paid! Receipt ' + r.data.Receipt_No + ' issued.', 'ok');
        onDone();
      } else toast(r.error, 'err');
    });
  }

  async function printReceipt(receiptNo) {
    const r = await GPN.api('reports.feeReceipt', { receiptNo });
    if (!r.ok) { toast(r.error, 'err'); return; }
    const d = r.data;
    const rc = d.receipt;
    const st = d.student;
    printHtml('Fee Receipt ' + rc.Receipt_No,
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(d.brand.logo) + '"><div><h2>' + esc(d.brand.name) + ' — Official Fee Receipt</h2><div class="meta">' + esc(d.brand.address) + ' • ' + esc(d.brand.website) + '</div></div></div></div>' +
      '<table>' +
        '<tr><th>Receipt No</th><td><strong>' + esc(rc.Receipt_No) + '</strong></td><th>Paid At (IST)</th><td>' + esc(rc.Paid_At) + '</td></tr>' +
        '<tr><th>Student</th><td>' + esc(st.Student_Name) + ' (' + esc(st.Student_ID) + ')</td><th>Class / Batch</th><td>' + esc(st.Class) + ' / ' + esc(st.Batch_Name || '-') + '</td></tr>' +
        '<tr><th>Parent</th><td>' + esc(st.Father_Name || '-') + ' (' + esc(st.Phone || '') + ')</td><th>Fee Cycle</th><td>' + esc(rc.Cycle_Label) + ' (' + esc(rc.Cycle_ID) + ')</td></tr>' +
        '<tr><th>Amount Paid</th><td><strong>' + formatINR(rc.Amount) + '</strong></td><th>Method / Source</th><td>' + esc(rc.Method) + (rc.Source ? (' • ' + esc(rc.Source)) : '') + (rc.Reference ? (' • ' + esc(rc.Reference)) : '') + '</td></tr>' +
      '</table>' +
      '<p class="meta">Computer-generated receipt. Full Refund Policy: ' + esc(d.brand.refundsUrl) + '</p>'
    );
  }

  /* ---- 2. AUTOMATION LOGS (LM/LN/LS/LW) & MASTER KILL-SWITCH ---- */
  async function renderAutomation(el, isSuper) {
    el.innerHTML = loading('Loading automation dashboard...');
    const res = await GPN.api('auto.dashboard');
    if (!res.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const d = res.data || {};

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<div>' +
            '<h3 class="gpn-card-title">Master Automation Kill-Switch (SYSTEM_LAUNCH_ENABLED)</h3>' +
            '<div class="gpn-muted">Zoho Digest: ' + esc(d.adminEmailTo) + ' • Test Admin WhatsApp: ' + esc(d.testAdminWhatsApp || '-') + '</div>' +
          '</div>' +
          '<div class="gpn-flex">' +
            statusBadge(d.launchEnabled ? 'ACTIVE' : 'INACTIVE') +
            (isSuper
              ? '<button type="button" class="gpn-btn ' + (d.launchEnabled ? 'gpn-btn-danger' : 'gpn-btn-ok') + ' gpn-btn-sm" id="btnToggleKill">' + (d.launchEnabled ? 'Turn OFF Live Automation' : 'Turn ON Live Automation') + '</button>'
              : '<span class="gpn-muted">Super Admin (T0001) only</span>') +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">Razorpay &amp; n8n Webhook Fulfillment Log (LW0001+ • Latest 40)</h3>' +
        '<div class="gpn-scroll-frame compact gpn-mt">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Time (IST)</th><th>Flow</th><th>External Ref (Razorpay ID)</th><th>Status</th><th>Summary</th></tr></thead><tbody>' +
          ((d.webhookLogs || []).length
            ? d.webhookLogs.map((w) =>
                '<tr><td><strong>' + esc(w.Hook_ID) + '</strong></td><td style="white-space:nowrap">' + esc(w.Received_At) + '</td><td>' + statusBadge(w.Event_Type) + '</td><td><code>' + esc(w.External_Ref) + '</code></td><td>' + statusBadge(w.Status) + '</td><td class="gpn-muted" style="max-width:260px;word-break:break-word">' + esc(w.Summary) + '</td></tr>'
              ).join('')
            : '<tr><td colspan="6">' + empty('No Razorpay webhooks received yet (wired in Phase 6).') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title">WhatsApp Reminder Log (LM0001+ • Latest 80)</h3>' +
        '<div class="gpn-scroll-frame compact gpn-mt">' +
          '<table class="gpn-table"><thead><tr><th>ID</th><th>Sent At</th><th>Student / Cycle</th><th>Day / Template</th><th>Recipient</th><th>Status</th></tr></thead><tbody>' +
          ((d.messageLogs || []).length
            ? d.messageLogs.map((m) => '<tr><td>' + esc(m.Log_ID) + '</td><td>' + esc(m.Sent_At) + '</td><td>' + esc(m.Student_ID) + ' / ' + esc(m.Cycle_ID) + '</td><td>Day ' + esc(m.Reminder_Day) + ' (' + esc(m.Template_Name) + ')</td><td>' + esc(m.Recipient) + '</td><td>' + statusBadge(m.Delivery_Status || m.API_Status) + '</td></tr>').join('')
            : '<tr><td colspan="6">' + empty('No WhatsApp logs yet (waiting for n8n Phase 6).') + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-grid gpn-grid-2">' +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">Zoho Admin Email Digests (LN0001+)</h3>' +
          '<div class="gpn-scroll-frame compact gpn-mt">' +
            '<table class="gpn-table"><thead><tr><th>Sent At</th><th>Day</th><th>Overdue</th><th>Status</th></tr></thead><tbody>' +
            ((d.emailLogs || []).length
              ? d.emailLogs.map((em) => '<tr><td>' + esc(em.Sent_At) + '</td><td>Day ' + esc(em.Reminder_Day) + '</td><td>' + esc(em.Overdue_Count) + '</td><td>' + statusBadge(em.Status) + '</td></tr>').join('')
              : '<tr><td colspan="4">' + empty('No email logs yet.') + '</td></tr>') +
            '</tbody></table>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title">DOJ Cycle Sync Runs (LS0001+)</h3>' +
          '<div class="gpn-scroll-frame compact gpn-mt">' +
            '<table class="gpn-table"><thead><tr><th>Time</th><th>Actor</th><th>Details</th></tr></thead><tbody>' +
            ((d.syncLogs || []).length
              ? d.syncLogs.map((sy) => '<tr><td>' + esc(sy.Run_At) + '</td><td>' + esc(sy.Actor) + '</td><td>Checked: ' + esc(sy.Students_Checked) + ', Created: ' + esc(sy.Cycles_Created) + '</td></tr>').join('')
              : '<tr><td colspan="3">' + empty('No sync runs logged yet.') + '</td></tr>') +
            '</tbody></table>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (isSuper) {
      el.querySelector('#btnToggleKill').addEventListener('click', async () => {
        const next = !d.launchEnabled;
        if (!confirm((next ? 'ENABLE' : 'DISABLE') + ' live n8n WhatsApp & Email automation?')) return;
        const r = await GPN.api('auto.killSwitch', { enabled: next });
        if (r.ok) { toast('Automation is now ' + (next ? 'ON' : 'OFF'), next ? 'ok' : 'warn'); renderAutomation(el, true); }
        else toast(r.error, 'err');
      });
    }
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-fees'] = { render };
})();
