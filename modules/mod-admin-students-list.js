/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-students-list.js
 * Sub-Module of admin-students:
 * - Tab 1: All Students Compact Cards (Paginated 20/50/100 for 10,000+ load),
 *   Monthly Institute Income KPI, Active/Inactive/Total strip, Search &
 *   Collapsible Filters, Bulk Hard Delete (T0001)
 * - Unified 360° Command Popup (strict ONLINE vs OFFLINE vs BOTH isolation,
 *   Batch Tier display, Fee Ledger with Paid (Prior) handling, IST Receipt &
 *   Reverse, Pure-White 360° PDF with gpn-logo1.jpg & Live Office Hours,
 *   3-Way Welcome Kit PDF)
 * - Multi-Cycle & Single-Cycle Full-Fee Collector + Combined Receipt PDF
 *   with remaining pending cycles & balance summary
 * - Backup Payment Reversal Modal (Audit Logged)
 * - Add / Edit Student Modal with Batch Tier (Standard | Premium), NIOS Board,
 *   Live Session Fee Matrix Auto-Fill + Manual Concession Override,
 *   Single-ID Elevation Flow 3, and IST Calendar DOJ Picker
 * ============================================================================ */

(function (global) {
  'use strict';

  const NS = global.GPN_ADMIN_STUDENTS = global.GPN_ADMIN_STUDENTS || {};
  NS.tabs = NS.tabs || {};
  NS.modals = NS.modals || {};

  const {
    esc, formatINR, formatDateIST, todayISTStr, isValidPhone10, cleanPhone10,
    classOptionsHtml, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, printPureWhitePdf, loading, empty, skeletonCards
  } = GPN.ui;

  const BOARD_OPTIONS = ['CBSE', 'UP Board', 'ICSE', 'NIOS', 'IB', 'IGCSE', 'Other'];

  function sweep(node) {
    if (node && typeof GPN.ui.sweepBrokenImages === 'function') {
      GPN.ui.sweepBrokenImages(node);
    }
  }

  function fmtDateSafe(val) {
    if (!val || val === '-') return '-';
    if (typeof NS.fmtIstStrict === 'function') return NS.fmtIstStrict(val);
    if (typeof formatDateIST === 'function') return formatDateIST(val) || String(val);
    return String(val);
  }

  function getPrintLogo() {
    if (typeof NS.getPrintLogo === 'function') return NS.getPrintLogo();
    return (GPN.URLS && GPN.URLS.INSTITUTE_LOGO) || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
  }

  function getLiveOfficeHours() {
    if (typeof NS.getLiveOfficeHours === 'function') return NS.getLiveOfficeHours('en');
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') return GPN.ui.getOfficeHours('en');
    return GPN.OFFICE_HOURS || 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  }

  function normTier(raw) {
    if (typeof NS.normalizeBatchTier === 'function') return NS.normalizeBatchTier(raw);
    const val = (raw && typeof raw === 'object') ? (raw.Batch_Tier || raw.batch_tier || raw.batchTier || 'STANDARD') : (raw || 'STANDARD');
    return String(val).trim().toUpperCase() === 'PREMIUM' ? 'PREMIUM' : 'STANDARD';
  }

  function tierLabel(raw) {
    if (typeof NS.batchTierLabel === 'function') return NS.batchTierLabel(raw);
    return normTier(raw) === 'PREMIUM' ? 'Premium Batch (Max 12)' : 'Standard Batch (20–25)';
  }

  function isSyntheticRcp(rcpNo, payMode) {
    if (typeof NS.isSyntheticReceipt === 'function') return NS.isSyntheticReceipt(rcpNo, payMode);
    const r = String(rcpNo || '').trim();
    return !r || /^(prior|migrated|pre[-_ ]?app|legacy|none|n\/a|-+)$/i.test(r);
  }

  /* ==========================================================================
   * TAB 1: UNIFIED STUDENTS (CLEAN COMPACT CARDS + UNIFIED 360° DETAIL POPUP)
   * ========================================================================== */
  async function renderStudentsTab(el, ctx) {
    const isSuper = Boolean(ctx && ctx.isSuper);
    const lookups = (ctx && ctx.lookups) || { admins: [], batches: [] };
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');

    let rawList = [];
    let filteredList = [];
    let currentPage = 1;
    let pageSize = 20;
    let selectMode = false;
    const selectedIds = new Set();

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO.students, 'student-portal', 'gpn-r2-ico-sm') + '<span>All Students</span></h3>' +
          '<div class="gpn-flex gpn-gap-sm">' +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-xs" id="btnToggleSelect">Select</button>' : '') +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs gpn-hidden" id="btnBulkHardDel">Delete (<span id="bulkSelCnt">0</span>)</button>' : '') +
          '</div></div>' +

        '<div class="gpn-sc-income">' +
          '<div class="gpn-sc-income-lbl">' + iconHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>Monthly Institute Income</span></div>' +
          '<div class="gpn-sc-income-val" id="scIncomeVal">₹0/month</div>' +
        '</div>' +

        '<div class="gpn-sc-stats">' +
          '<div id="scCountLine">Loading students...</div>' +
          '<div class="gpn-sc-stats-right" id="scFeePills"></div>' +
        '</div>' +

        '<div class="gpn-sc-search-row">' +
          '<input class="gpn-input" id="fStSearch" placeholder="Search name, ID, class, mobile...">' +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnToggleFilters">Filters <span id="fActiveCnt"></span></button>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddStudent">+ Add</button>' +
        '</div>' +

        '<div class="gpn-sc-filters gpn-hidden" id="stFilterDrawer">' +
          '<select class="gpn-select" id="fStStatus">' +
            '<option value="ALL">All Status</option><option value="ACTIVE" selected>Active</option>' +
            '<option value="PENDING_APPROVAL">Pending Approval</option>' +
            '<option value="AUTO_INACTIVE_90D_NO_TEST">Inactive 90d</option>' +
            '<option value="INACTIVE">Inactive</option><option value="ALUMNI">Alumni</option></select>' +
          '<select class="gpn-select" id="fStFeeStatus">' +
            '<option value="ALL">All Fee Status</option><option value="OVERDUE">Late / Overdue</option>' +
            '<option value="UNPAID">Due / Unpaid</option><option value="PAID">Paid</option>' +
            '<option value="ONLINE">Online (₹0)</option></select>' +
          '<select class="gpn-select" id="fStClass">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="fStMode"><option value="ALL">All Modes</option><option value="OFFLINE">Offline</option><option value="ONLINE">Online</option><option value="BOTH">Both</option></select>' +
          '<select class="gpn-select" id="fStBatch"><option value="ALL">All Batches</option>' +
            lookups.batches.map((b) => '<option value="' + esc(b.Batch_Name || b.batch_name) + '">' + esc(b.Batch_Name || b.batch_name) + '</option>').join('') +
          '</select>' +
          '<select class="gpn-select" id="fStTeacher"><option value="ALL">All Faculty</option>' +
            lookups.admins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
          '</select>' +
          '<select class="gpn-select" id="fStPageSize"><option value="20" selected>20 / pg</option><option value="50">50 / pg</option><option value="100">100 / pg</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnResetFilters">Reset Filters</button>' +
        '</div>' +

        '<div id="stCardsWrap">' + skeletonCards(3) + '</div>' +
      '</div>';

    sweep(el);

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

    function updateFilterBadge() {
      let active = 0;
      if (el.querySelector('#fStStatus').value !== 'ACTIVE') active++;
      if (el.querySelector('#fStFeeStatus').value !== 'ALL') active++;
      if (el.querySelector('#fStClass').value !== 'ALL') active++;
      if (el.querySelector('#fStMode').value !== 'ALL') active++;
      if (el.querySelector('#fStBatch').value !== 'ALL') active++;
      if (el.querySelector('#fStTeacher').value !== 'ALL') active++;
      const sp = el.querySelector('#fActiveCnt');
      if (sp) sp.textContent = active ? '(' + active + ')' : '';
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
        batchTier: normTier(s),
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

    /* ---- Multi-Cycle & Single-Cycle Full-Fee Collector Modal (Zero Partial Months) ---- */
    async function openQuickPayModal(s, cycleOverride, knownUnpaidCycles, reopenPopupTab) {
      const feeMeta = NS.getStudentFeeMeta(s);

      let allUnpaidPool = Array.isArray(knownUnpaidCycles) && knownUnpaidCycles.length
        ? NS.sortUnpaidCyclesAsc(knownUnpaidCycles)
        : [];
      let unpaidList = [];

      if (cycleOverride && cycleOverride.Fee_Cycle_ID) {
        unpaidList = [{
          Fee_Cycle_ID: cycleOverride.Fee_Cycle_ID,
          Cycle_Label: cycleOverride.Cycle_Label || s.Fee_Month || 'Current Cycle',
          Due_Date: fmtDateSafe(cycleOverride.Due_Date || s.Fee_Due_Date || '-'),
          Cycle_Fee: Number(cycleOverride.Cycle_Fee != null ? cycleOverride.Cycle_Fee : feeMeta.amount),
          Payment_Status: String(cycleOverride.Payment_Status || 'UNPAID').toUpperCase()
        }];
        if (!allUnpaidPool.length) {
          const lr = await GPN.api('fees.cycles.list', { studentId: s.Student_ID, status: 'UNPAID' });
          if (lr.ok && lr.data && Array.isArray(lr.data.cycles)) {
            allUnpaidPool = NS.sortUnpaidCyclesAsc(lr.data.cycles);
          }
        }
      } else if (allUnpaidPool.length) {
        unpaidList = allUnpaidPool.slice();
      } else {
        openModal('Collect GPN Center Fee — ' + s.Student_ID, loading('Checking all pending monthly fee cycles...'), { size: 'sm' });
        const lr = await GPN.api('fees.cycles.list', { studentId: s.Student_ID, status: 'UNPAID' });
        if (lr.ok && lr.data && Array.isArray(lr.data.cycles)) {
          unpaidList = NS.sortUnpaidCyclesAsc(lr.data.cycles);
          allUnpaidPool = unpaidList.slice();
        }
        if (!unpaidList.length && s.Fee_Cycle_ID && feeMeta.amount > 0) {
          unpaidList = [{
            Fee_Cycle_ID: s.Fee_Cycle_ID,
            Cycle_Label: s.Fee_Month || 'Current DOJ Cycle',
            Due_Date: fmtDateSafe(s.Fee_Due_Date || '-'),
            Cycle_Fee: feeMeta.amount,
            Payment_Status: 'UNPAID'
          }];
          allUnpaidPool = unpaidList.slice();
        }
      }

      if (!unpaidList.length) {
        if (feeMeta.amount <= 0) {
          closeModal(true);
          toast('Monthly fee is ₹0. Edit the student fee first.', 'warn');
          return;
        }
        unpaidList = [{
          Fee_Cycle_ID: s.Fee_Cycle_ID || '',
          Cycle_Label: s.Fee_Month || 'Current DOJ Cycle',
          Due_Date: fmtDateSafe(s.Fee_Due_Date || '-'),
          Cycle_Fee: feeMeta.amount,
          Payment_Status: 'UNPAID'
        }];
        allUnpaidPool = unpaidList.slice();
      }

      const isMulti = unpaidList.length > 1;
      const allSum = unpaidList.reduce((acc, c) => acc + Number(c.Cycle_Fee || 0), 0);
      if (allSum <= 0) {
        closeModal(true);
        toast('Monthly fee is ₹0. Edit the student fee first.', 'warn');
        return;
      }

      const title = isMulti
        ? ('Collect Pending Fees (' + unpaidList.length + ' Months) — ' + s.Student_ID)
        : ('Collect Full GPN Center Fee — ' + s.Student_ID);

      const itemsHtml = isMulti
        ? ('<div class="gpn-muted gpn-text-xs gpn-mb-xs">All ' + unpaidList.length + ' unpaid full cycles are selected by default. Uncheck newer month(s) if paying fewer cycles today:</div>' +
           '<div class="gpn-mc-list" id="mcCycleList">' +
           unpaidList.map((c, idx) =>
             '<label class="gpn-mc-row">' +
               '<span class="gpn-mc-left">' +
                 '<input type="checkbox" class="mcCycChk" data-idx="' + idx + '" value="' + esc(c.Fee_Cycle_ID) + '" checked>' +
                 '<span><strong class="gpn-text-strong">' + esc(c.Cycle_Label) + '</strong>' +
                 '<div class="gpn-muted gpn-text-xs">Due ' + esc(fmtDateSafe(c.Due_Date)) + '</div></span>' +
               '</span>' +
               '<span class="gpn-mc-amt">' + formatINR(c.Cycle_Fee) + '</span>' +
             '</label>'
           ).join('') +
           '</div>' +
           '<div class="gpn-mc-total">' +
             '<span id="mcSelSummary">Pay All (' + unpaidList.length + ' full cycles)</span>' +
             '<span class="gpn-mc-total-val" id="mcSelTotal">' + formatINR(allSum) + '</span>' +
           '</div>')
        : ('<div class="gpn-alert gpn-mt-0">' +
           '<strong>' + esc(s.Student_Name) + '</strong> (' + esc(s.Class) + ')<br>' +
           'Cycle: <strong>' + esc(unpaidList[0].Cycle_Label) + '</strong> • Full Fee: <strong>' + formatINR(unpaidList[0].Cycle_Fee) + '</strong>' +
           (feeMeta.key === 'OVERDUE' ? ' • <strong class="gpn-text-err">Late by ' + Number(s.Days_Late || 0) + ' day(s)</strong>' : '') +
           '</div>');

      openModal(title,
        (isMulti ? ('<div class="gpn-alert gpn-mt-0 gpn-mb-sm"><strong>' + esc(s.Student_Name) + '</strong> (' + esc(s.Class) + ') • Total Pending: <strong>' + formatINR(allSum) + '</strong></div>') : '') +
        '<form id="frmQuickPay">' +
          itemsHtml +
          '<div class="gpn-field gpn-mt-sm"><label for="qpMode">Payment Channel *</label>' +
            '<select class="gpn-select" id="qpMode">' +
              '<option value="UPI">UPI (Direct Office UPI)</option>' +
              '<option value="CASH">Cash (At Center Desk)</option>' +
              '<option value="BANK">Bank Transfer / NEFT</option>' +
            '</select></div>' +
          '<p class="gpn-muted gpn-text-xs gpn-mt-sm gpn-mb-0">Full cycle payment only (no partial installments). App-only discount codes are reserved for Student/Parent Portal online checkout.</p>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="submit" class="gpn-btn gpn-btn-ok" id="btnQpConfirm">' +
              (isMulti ? ('✓ Pay All (' + formatINR(allSum) + ')') : ('✓ Confirm Full Payment (' + formatINR(unpaidList[0].Cycle_Fee) + ')')) +
            '</button>' +
          '</div></form>',
        { size: 'sm' }
      );

      const confirmBtn = document.getElementById('btnQpConfirm');
      const getSelectedCycles = () => {
        if (!isMulti) return unpaidList;
        const chks = Array.from(document.querySelectorAll('#mcCycleList .mcCycChk:checked'));
        return chks.map((c) => unpaidList[Number(c.dataset.idx)]).filter(Boolean);
      };

      if (isMulti) {
        const updateMultiSummary = () => {
          const sel = getSelectedCycles();
          const sum = sel.reduce((a, c) => a + Number(c.Cycle_Fee || 0), 0);
          const remAmt = Math.max(0, allSum - sum);
          const sumLbl = document.getElementById('mcSelSummary');
          const totEl = document.getElementById('mcSelTotal');
          if (sumLbl) sumLbl.textContent = sel.length === unpaidList.length
            ? ('Pay All (' + sel.length + ' full cycles)')
            : ('Selected (' + sel.length + ' of ' + unpaidList.length + ' · Rem: ' + formatINR(remAmt) + ')');
          if (totEl) totEl.textContent = formatINR(sum);
          if (confirmBtn) {
            confirmBtn.disabled = sel.length === 0;
            confirmBtn.textContent = sel.length === unpaidList.length
              ? ('✓ Pay All (' + formatINR(sum) + ')')
              : ('✓ Confirm ' + sel.length + ' Cycle' + (sel.length === 1 ? '' : 's') + ' (' + formatINR(sum) + ')');
          }
        };
        document.querySelectorAll('#mcCycleList .mcCycChk').forEach((chk) => chk.addEventListener('change', updateMultiSummary));
      }

      document.getElementById('frmQuickPay').addEventListener('submit', async (e) => {
        e.preventDefault();
        const sel = getSelectedCycles();
        if (!sel.length) { toast('Select at least one fee cycle.', 'warn'); return; }
        const payMode = document.getElementById('qpMode').value;
        const selTotal = sel.reduce((a, c) => a + Number(c.Cycle_Fee || 0), 0);
        confirmBtn.disabled = true;
        confirmBtn.textContent = sel.length > 1 ? ('Recording ' + sel.length + ' cycles...') : 'Recording payment...';

        let r;
        let settledItems = [];
        let receiptSummary = '';
        const paidDateStr = todayISTStr();

        if (sel.length > 1) {
          r = await GPN.api('fees.cycles.markPaidBulk', {
            studentId: s.Student_ID,
            feeCycleIds: sel.map((x) => x.Fee_Cycle_ID),
            paymentMode: payMode
          });
          if (r.ok && r.data) {
            settledItems = (r.data.items || []).map((it) => Object.assign({}, it, {
              Due_Date: fmtDateSafe(it.Due_Date || it.due_date || '-'),
              Paid_At: fmtDateSafe(it.Paid_At || paidDateStr),
              Payment_Mode: it.Payment_Mode || payMode
            }));
            receiptSummary = (r.data.receiptIds || []).join(', ') || 'PAID';
          }
        } else {
          const one = sel[0];
          r = await GPN.api('fees.cycles.markPaid', {
            feeCycleId: one.Fee_Cycle_ID,
            studentId: s.Student_ID,
            paymentMode: payMode,
            sendNotify: false
          });
          if (r.ok) {
            const rd = r.data || {};
            const rid = rd.receiptId || rd.receipt_id || rd.Receipt_No || 'PAID';
            receiptSummary = rid;
            settledItems = [{
              Fee_Cycle_ID: one.Fee_Cycle_ID,
              Receipt_No: rid,
              Cycle_Label: one.Cycle_Label,
              Due_Date: fmtDateSafe(one.Due_Date),
              Cycle_Fee: one.Cycle_Fee,
              Paid_At: paidDateStr,
              Payment_Mode: payMode
            }];
          }
        }

        confirmBtn.disabled = false;
        if (!r.ok) {
          confirmBtn.textContent = '✓ Confirm Payment (' + formatINR(selTotal) + ')';
          toast(r.error || 'Could not record payment.', 'err');
          return;
        }

        const settledIdSet = new Set(settledItems.map((x) => String(x.Fee_Cycle_ID || '').toUpperCase()));
        const remainingCycles = allUnpaidPool
          .filter((x) => !settledIdSet.has(String(x.Fee_Cycle_ID || '').toUpperCase()))
          .map((x) => Object.assign({}, x, { Due_Date: fmtDateSafe(x.Due_Date) }));
        const remainingBalance = remainingCycles.reduce((acc, x) => acc + Number(x.Cycle_Fee || 0), 0);

        closeModal(true);
        toast(s.Student_ID + ' marked PAID (' + settledItems.length + ' cycle' + (settledItems.length > 1 ? 's' : '') + ' • ' + formatINR(selTotal) + ')!', 'ok');
        await fetchStudents();

        openModal('Payment Recorded — ' + (settledItems.length > 1 ? (settledItems.length + ' Cycles') : receiptSummary),
          '<div class="gpn-alert gpn-alert-ok gpn-mt-0">' +
            '<strong>' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</strong><br>' +
            (settledItems.length > 1
              ? (settledItems.length + ' cycles settled atomically: <strong>' + formatINR(selTotal) + '</strong> via <strong>' + esc(payMode) + '</strong>.<br>' +
                 '<span class="gpn-text-xs">Months: ' + settledItems.map((x) => esc(x.Cycle_Label) + ' (<code>' + esc(x.Receipt_No) + '</code>)').join(' · ') + '</span>')
              : (esc(settledItems[0].Cycle_Label) + ' settled in full: <strong>' + formatINR(selTotal) + '</strong> via <strong>' + esc(payMode) + '</strong> (<code>' + esc(receiptSummary) + '</code>).')) +
            (remainingCycles.length
              ? '<div class="gpn-mt-xs gpn-text-xs gpn-text-gold"><strong>Remaining Pending Balance:</strong> ' + formatINR(remainingBalance) + ' (' + remainingCycles.length + ' unpaid cycle' + (remainingCycles.length > 1 ? 's' : '') + ': ' + remainingCycles.map((rc) => esc(rc.Cycle_Label)).join(', ') + ')</div>'
              : '<div class="gpn-mt-xs gpn-text-xs gpn-text-ok"><strong>Remaining Pending Balance:</strong> ₹0 (All cycles settled)</div>') +
          '</div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="button" class="gpn-btn gpn-btn-primary" id="btnPrintNewRcpt">' + iconHtml(ICO.print, 'icon-print') + '<span>' + (settledItems.length > 1 ? 'Print Combined Receipt PDF' : 'Print / Save Receipt PDF') + '</span></button>' +
            '<button type="button" class="gpn-btn" id="btnDoneNewRcpt">Done</button>' +
          '</div>',
          { size: 'sm' }
        );
        sweep(document.getElementById('gpnModalBody'));
        document.getElementById('btnPrintNewRcpt').addEventListener('click', () => {
          NS.printCombinedFeeReceiptPdf(s, settledItems, selTotal, payMode, paidDateStr, { remainingCycles, remainingBalance });
        });
        document.getElementById('btnDoneNewRcpt').addEventListener('click', () => {
          closeModal(true);
          if (reopenPopupTab) {
            const fresh = rawList.find((x) => x.Student_ID === s.Student_ID) || s;
            openUnifiedStudentPopup(fresh, reopenPopupTab);
          }
        });
      });
    }

    /* ---- Backup Reverse Payment Modal (Click ✓ Paid or Reverse -> UNPAID) ---- */
    function openReversePayModal(s, cycleOverride, reopenPopupTab) {
      const cycleId = (cycleOverride && cycleOverride.Fee_Cycle_ID) || s.Fee_Cycle_ID || '';
      const cycleLbl = (cycleOverride && cycleOverride.Cycle_Label) || s.Fee_Month || 'Current Cycle';
      const receiptId = (cycleOverride && cycleOverride.Receipt_No) || s.Fee_Receipt_ID || '';
      const amt = Number((cycleOverride && cycleOverride.Cycle_Fee) != null ? cycleOverride.Cycle_Fee : (s.Fee_Amount || s.Monthly_Fee || 0));
      const payMode = String((cycleOverride && cycleOverride.Payment_Mode) || s.Fee_Payment_Mode || '').toUpperCase();

      if (!cycleId) {
        toast('Fee cycle ID missing. Open Fee Ledger to reverse.', 'warn');
        return;
      }

      openModal('Reverse Payment — ' + s.Student_ID + (receiptId ? ' (' + receiptId + ')' : ''),
        '<div class="gpn-alert gpn-alert-warn gpn-mt-0">' +
          '<strong>' + esc(s.Student_Name) + '</strong> • ' + esc(cycleLbl) + ' • <strong>' + formatINR(amt) + '</strong>' +
          (receiptId ? ' • Receipt <code>' + esc(receiptId) + '</code>' : '') + '<br>' +
          '<span class="gpn-text-xs">Use this backup option if a manual payment was entered by mistake. Marks any issued receipt <strong>REVERSED</strong> in the audit log and switches the cycle back to <strong>UNPAID</strong>.</span>' +
        '</div>' +
        (payMode === 'RAZORPAY'
          ? '<div class="gpn-alert gpn-alert-err gpn-text-xs"><strong>Online Razorpay Payment:</strong> Reversing here only resets the GPN ledger to UNPAID — it does not issue an automatic Razorpay refund.</div>'
          : '') +
        '<form id="frmReversePay">' +
          '<div class="gpn-field">' +
            '<label for="revReason">Reversal Reason (Logged in Audit Trail) *</label>' +
            '<input class="gpn-input" id="revReason" required minlength="3" placeholder="e.g. Entered by mistake / Wrong student">' +
            '<div class="gpn-reason-chips">' +
              '<button type="button" class="gpn-reason-chip" data-r="Entered by mistake">Entered by mistake</button>' +
              '<button type="button" class="gpn-reason-chip" data-r="Wrong student selected">Wrong student selected</button>' +
              '<button type="button" class="gpn-reason-chip" data-r="UPI transaction failed / bounced">UPI failed</button>' +
            '</div></div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="submit" class="gpn-btn gpn-btn-danger" id="btnRevConfirm">Confirm Reverse to UNPAID</button>' +
            '<button type="button" class="gpn-btn" id="btnRevCancel">Cancel</button>' +
          '</div></form>',
        { size: 'sm' }
      );

      const reasonInp = document.getElementById('revReason');
      document.querySelectorAll('#frmReversePay .gpn-reason-chip').forEach((chip) => {
        chip.addEventListener('click', () => { reasonInp.value = chip.dataset.r; reasonInp.focus(); });
      });
      document.getElementById('btnRevCancel').addEventListener('click', () => closeModal(true));

      document.getElementById('frmReversePay').addEventListener('submit', async (e) => {
        e.preventDefault();
        const reason = reasonInp.value.trim();
        if (reason.length < 3) {
          toast('Enter a short reversal reason (min 3 characters).', 'warn');
          return;
        }
        const btn = document.getElementById('btnRevConfirm');
        btn.disabled = true;
        btn.textContent = 'Reversing...';
        const r = await GPN.api('fees.cycles.reverse', {
          feeCycleId: cycleId,
          reason: reason
        });
        btn.disabled = false;
        if (!r.ok) {
          btn.textContent = 'Confirm Reverse to UNPAID';
          toast(r.error || 'Could not reverse payment.', 'err');
          return;
        }
        closeModal(true);
        toast((receiptId ? receiptId + ' reversed — ' : '') + cycleLbl + ' is UNPAID again.', 'ok');
        await fetchStudents();
        if (reopenPopupTab) {
          const fresh = rawList.find((x) => x.Student_ID === s.Student_ID) || s;
          openUnifiedStudentPopup(fresh, reopenPopupTab);
        }
      });
    }

    /* ---- Unified All-in-One Student 360° Popup (Strict ONLINE / OFFLINE / BOTH Isolation) ---- */
    async function openUnifiedStudentPopup(studentObj, initialTab, sessionLabel) {
      const sid = typeof studentObj === 'string' ? studentObj : studentObj.Student_ID;
      const baseStudent = typeof studentObj === 'object' && studentObj
        ? studentObj
        : (rawList.find((x) => x.Student_ID === sid) || { Student_ID: sid, Student_Name: sid });
      let activePopupTab = initialTab || 'profile';

      openModal((baseStudent.Student_Name || sid) + ' (' + sid + ')', loading('Loading complete student profile, academics, fees & purchases...'), {
        titleHtml: iconHtml(ICO.students, 'student-portal', 'gpn-r2-ico-sm') + '<span>' + esc(baseStudent.Student_Name || sid) + ' (' + esc(sid) + ')</span>',
        size: 'lg'
      });

      const res = await GPN.api('master.students.summary360', { studentId: sid, sessionLabel: sessionLabel || 'ALL' });
      const body = document.getElementById('gpnModalBody');
      if (!body) return;

      const d = NS.normalizeSummary360(res.ok ? res.data : {}, baseStudent);
      const s = d.student;
      const feeMeta = NS.getStudentFeeMeta(s);
      const modeUp = String(s.Mode || 'OFFLINE').toUpperCase();
      const isOnlineOnly = modeUp === 'ONLINE';
      const isOfflineOnly = modeUp === 'OFFLINE';
      const hasOffline = !isOnlineOnly;
      const hasOnline = !isOfflineOnly;

      if (isOnlineOnly && activePopupTab === 'fees') {
        activePopupTab = 'profile';
      }

      const wa = NS.waHref(s.Parent_WhatsApp || s.Parent_Phone);
      const totalTests = d.offlineScores.length + d.onlineResults.length;

      const onlineDone = d.onlineResults.length;
      const onlineTotal = Number(d.onlineTestsTotal || (res.ok && res.data && (res.data.onlineTestsAssigned || res.data.onlineTotalTests)) || onlineDone);
      const onlineAttPct = onlineTotal > 0 ? Math.round((onlineDone / onlineTotal) * 100) : 0;

      const offNumScores = d.offlineScores.filter((x) => !isNaN(Number(x.Percentage)));
      const offAvgPct = offNumScores.length
        ? Math.round(offNumScores.reduce((acc, x) => acc + Number(x.Percentage || 0), 0) / offNumScores.length)
        : 0;

      const batchOpts = '<option value="">-- Unassigned --</option>' +
        lookups.batches.map((b) => {
          const bId = b.Batch_ID || b.batch_id || '';
          const bName = b.Batch_Name || b.batch_name || '';
          const bCls = b.Class || b.class_name || '';
          return '<option value="' + esc(bId) + '"' + (bName === s.Batch_Name ? ' selected' : '') + '>' + esc(bName) + (bCls ? ' (' + esc(bCls) + ')' : '') + '</option>';
        }).join('');

      const emailLines = [];
      if (s.Parent_Email) emailLines.push('Parent: ' + s.Parent_Email);
      if (s.Student_Email && s.Student_Email !== s.Parent_Email) emailLines.push('Student: ' + s.Student_Email);
      const emailDisplay = emailLines.length ? emailLines.join(' • ') : '-';

      let kpiGridHtml = '';
      if (isOnlineOnly) {
        kpiGridHtml =
          '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Test Attendance</div><div class="gpn-kpi-value">' + esc(onlineDone) + '/' + esc(onlineTotal) + '</div><div class="gpn-kpi-sub">' + (onlineTotal > 0 ? (onlineAttPct + '% online tests') : '0 tests taken yet') + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value">' + formatINR(d.wallet.balance) + '</div><div class="gpn-kpi-sub">' + esc(d.wallet.status) + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Online Tests &amp; Orders</div><div class="gpn-kpi-value">' + esc(onlineDone) + '</div><div class="gpn-kpi-sub">E-Store Orders: ' + d.orders.length + '</div></div>' +
          '</div>';
      } else if (isOfflineOnly) {
        kpiGridHtml =
          '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(d.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' days</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees</div><div class="gpn-kpi-value">' + formatINR(d.fees.paidTotal) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(d.fees.pendingTotal) + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Monthly 5-Tests</div><div class="gpn-kpi-value">' + esc(d.offlineScores.length) + '</div><div class="gpn-kpi-sub">' + (offNumScores.length ? ('Avg: ' + offAvgPct + '%') : 'No scores yet') + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">3D Badges &amp; Orders</div><div class="gpn-kpi-value">' + esc(d.badges.length) + '</div><div class="gpn-kpi-sub">E-Store Orders: ' + d.orders.length + '</div></div>' +
          '</div>';
      } else {
        kpiGridHtml =
          '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(d.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' days</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees</div><div class="gpn-kpi-value">' + formatINR(d.fees.paidTotal) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(d.fees.pendingTotal) + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value">' + formatINR(d.wallet.balance) + '</div><div class="gpn-kpi-sub">' + esc(d.wallet.status) + '</div></div>' +
            '<div class="gpn-kpi"><div class="gpn-kpi-label">Tests &amp; Purchases</div><div class="gpn-kpi-value">' + totalTests + '</div><div class="gpn-kpi-sub">Badges: ' + d.badges.length + ' • Orders: ' + d.orders.length + '</div></div>' +
          '</div>';
      }

      const acadTabLabel = isOnlineOnly
        ? ('Online Exams (' + d.onlineResults.length + ')')
        : ('Academics &amp; Badges (' + (totalTests + d.badges.length) + ')');
      const purTabLabel = isOfflineOnly
        ? ('E-Store Purchases (' + d.orders.length + ')')
        : ('Purchases &amp; Wallet (' + d.orders.length + ')');

      body.innerHTML =
        (!res.ok ? '<div class="gpn-alert gpn-alert-warn gpn-mt-0">Live 360° metrics partially unavailable (' + esc(res.error || 'network') + '). Showing cached student record.</div>' : '') +

        '<div class="gpn-between gpn-mb gpn-gap-sm">' +
          '<div class="gpn-flex gpn-gap-sm">' +
            statusBadge(s.Student_Status) +
            '<span class="gpn-badge gpn-badge-info">' + esc(s.Class) + ' (' + esc(s.Board || 'CBSE') + ')</span>' +
            '<span class="gpn-badge gpn-badge-info">' + esc(s.Mode) + '</span>' +
            (hasOffline ? '<span class="gpn-badge ' + (normTier(s) === 'PREMIUM' ? 'gpn-badge-gold' : 'gpn-badge-info') + '">' + esc(tierLabel(s)) + '</span>' : '') +
            (d.linkedCustomerId ? '<span class="gpn-badge gpn-badge-info">E-Store: ' + esc(d.linkedCustomerId) + '</span>' : '') +
            (!isOnlineOnly ? '<span class="gpn-sc-pill ' + feeMeta.pillClass + '">' + esc(feeMeta.pillText) + '</span>' : '') +
          '</div>' +
          '<div class="gpn-flex gpn-gap-sm">' +
            '<select class="gpn-select" id="s360Sess"><option value="ALL">All Sessions</option>' +
              d.availableSessions.map((ss) => '<option value="' + esc(ss) + '"' + (d.sessionFilter === ss ? ' selected' : '') + '>' + esc(ss) + '</option>').join('') +
            '</select>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btn360Print">' + iconHtml(ICO.print, 'icon-print') + '<span>360° PDF</span></button>' +
          '</div></div>' +

        kpiGridHtml +

        '<div class="gpn-s360-tabs">' +
          '<button type="button" class="gpn-s360-tab' + (activePopupTab === 'profile' ? ' active' : '') + '" data-ptab="profile">Profile &amp; Actions</button>' +
          '<button type="button" class="gpn-s360-tab' + (activePopupTab === 'academics' ? ' active' : '') + '" data-ptab="academics">' + acadTabLabel + '</button>' +
          (hasOffline
            ? '<button type="button" class="gpn-s360-tab' + (activePopupTab === 'fees' ? ' active' : '') + '" data-ptab="fees">Fee Ledger (' + d.fees.cycles.length + ')</button>'
            : '') +
          '<button type="button" class="gpn-s360-tab' + (activePopupTab === 'purchases' ? ' active' : '') + '" data-ptab="purchases">' + purTabLabel + '</button>' +
        '</div>' +

        '<div id="s360Pane"></div>';

      function renderPopupPane() {
        const pane = body.querySelector('#s360Pane');
        if (!pane) return;
        const unpaidCycles = NS.sortUnpaidCyclesAsc(d.fees.cycles);
        const unpaidSum = unpaidCycles.reduce((acc, x) => acc + Number(x.Cycle_Fee || 0), 0);

        if (activePopupTab === 'profile') {
          const latestRealPaidCycle = d.fees.cycles.find((c) => c.Payment_Status === 'PAID' && !isSyntheticRcp(c.Receipt_No, c.Payment_Mode));
          pane.innerHTML =
            '<div class="gpn-stu-detail-grid">' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Father / Guardian</div><div class="gpn-stu-kv-v">' + esc(s.Father_Name || '-') + (s.Parent_ID ? ' <span class="gpn-muted gpn-text-xs">(' + esc(s.Parent_ID) + ')</span>' : '') + '</div></div>' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Parent Mobile / WhatsApp</div><div class="gpn-stu-kv-v">' + esc(s.Parent_Phone || '-') + (wa ? ' <a class="gpn-sc-pill gpn-sc-pill-wa" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</div></div>' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">DOJ &amp; Assigned Faculty</div><div class="gpn-stu-kv-v">' + esc(fmtDateSafe(s.DOJ)) + ' • ' + esc(teacherMap[s.Teacher_ID] || s.Teacher_ID || '-') + '</div></div>' +
              (hasOffline
                ? '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">GPN Center Fees &amp; Tier</div><div class="gpn-stu-kv-v">' + formatINR(s.Monthly_Fee) + ' / month &middot; ' + esc(tierLabel(s)) + '</div><div class="gpn-stu-kv-sub">' + esc(feeMeta.cycleNote) + '</div></div>'
                : '') +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">School</div><div class="gpn-stu-kv-v">' + esc(s.School_Name || '-') + '</div></div>' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Emails</div><div class="gpn-stu-kv-v gpn-text-xs">' + esc(emailDisplay) + '</div></div>' +
              (s.Mother_Name || s.Father_Occupation
                ? '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Mother &amp; Father Occupation</div><div class="gpn-stu-kv-v">' + esc(s.Mother_Name || '-') + (s.Father_Occupation ? (' · ' + esc(s.Father_Occupation)) : '') + '</div></div>'
                : '') +
              (s.Gender || s.DOB || s.Language_Pref || s.Admission_App_ID
                ? '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Personal / Admission Ref</div><div class="gpn-stu-kv-v">' +
                    [s.Gender, s.DOB ? ('DOB ' + fmtDateSafe(s.DOB)) : '', s.Language_Pref, s.Admission_App_ID].filter(Boolean).map(esc).join(' · ') +
                  '</div></div>'
                : '') +
              (s.Address
                ? '<div class="gpn-stu-kv gpn-col-full"><div class="gpn-stu-kv-k">Residential Address</div><div class="gpn-stu-kv-v gpn-text-sm">' + esc(s.Address) + '</div></div>'
                : '') +
            '</div>' +

            (hasOffline
              ? '<div class="gpn-field gpn-mb"><label for="detQuickBatch">Quick Batch Assignment</label>' +
                  '<select class="gpn-select" id="detQuickBatch">' + batchOpts + '</select></div>'
              : '') +

            (s.Notes ? '<div class="gpn-muted gpn-mb gpn-text-sm"><strong>Notes:</strong> ' + esc(s.Notes) + '</div>' : '') +

            '<div class="gpn-stu-detail-actions">' +
              (hasOffline && unpaidCycles.length
                ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="detBtnPay">' + iconHtml(ICO.finance, 'icon-finance') + '<span>' + (unpaidCycles.length > 1 ? ('Collect Pending (' + unpaidCycles.length + ' mo · ' + formatINR(unpaidSum) + ')') : ('Mark Paid (' + formatINR(unpaidSum) + ')')) + '</span></button>'
                : (hasOffline && !feeMeta.isPaid ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="detBtnPay">' + iconHtml(ICO.finance, 'icon-finance') + '<span>Mark Paid</span></button>' : '')) +
              (hasOffline && latestRealPaidCycle
                ? '<button type="button" class="gpn-btn gpn-btn-sm" id="detBtnRcpt">' + iconHtml(ICO.print, 'icon-print') + '<span>Receipt (' + esc(latestRealPaidCycle.Receipt_No) + ')</span></button>'
                : '') +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="detBtnWk">' + iconHtml(ICO.print, 'icon-print') + '<span>Welcome Kit PDF</span></button>' +
              (isOnlineOnly
                ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="detBtnUpg">+ Add to Offline (BOTH)</button>'
                : '') +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="detBtnEdit">Edit Details</button>' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="detBtnPw">Reset Password</button>' +
              (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="detBtnDel">Delete</button>' : '') +
            '</div>';

          sweep(pane);

          const qb = pane.querySelector('#detQuickBatch');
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
          const bPay = pane.querySelector('#detBtnPay');
          if (bPay) bPay.addEventListener('click', () => { closeModal(true); openQuickPayModal(s, null, unpaidCycles, 'profile'); });
          const bRcpt = pane.querySelector('#detBtnRcpt');
          if (bRcpt && latestRealPaidCycle) bRcpt.addEventListener('click', () => NS.printFeeReceiptPdf(s, latestRealPaidCycle, { remainingCycles: unpaidCycles, remainingBalance: unpaidSum }));
          pane.querySelector('#detBtnWk').addEventListener('click', () => { closeModal(true); NS.openWelcomeKitLocal(s.Student_ID, s.Student_Name); });
          const bUpg = pane.querySelector('#detBtnUpg');
          if (bUpg) bUpg.addEventListener('click', () => { closeModal(true); openStudentFormModal(null, lookups, fetchStudents, buildMatchFromStudentRow(s)); });
          pane.querySelector('#detBtnEdit').addEventListener('click', () => { closeModal(true); openStudentFormModal(s, lookups, fetchStudents); });
          pane.querySelector('#detBtnPw').addEventListener('click', () => { closeModal(true); NS.resetAccountPassword('STUDENT', s.Student_ID); });
          const bDel = pane.querySelector('#detBtnDel');
          if (bDel) bDel.addEventListener('click', () => { closeModal(true); NS.openHardDeleteModal(s.Student_ID, fetchStudents); });
          return;
        }

        if (activePopupTab === 'academics') {
          const allScores = isOnlineOnly ? d.onlineResults : (isOfflineOnly ? d.offlineScores : d.offlineScores.concat(d.onlineResults));
          const acadHeading = isOnlineOnly
            ? ('Online Exam Results (' + d.onlineResults.length + ')')
            : (isOfflineOnly
              ? ('Offline Monthly 5-Test Performance (' + d.offlineScores.length + ')')
              : ('Academic Performance — Offline (' + d.offlineScores.length + ') &amp; Online (' + d.onlineResults.length + ')'));

          pane.innerHTML =
            '<div class="gpn-card gpn-mb">' +
              '<strong>' + acadHeading + '</strong>' +
              (allScores.length
                ? '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Mode</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
                  allScores.map((x) =>
                    '<tr><td>' + esc(x.Mode) + '</td>' +
                    '<td><strong>' + esc(x.Test_Title) + '</strong>' + (x.Date ? '<div class="gpn-muted gpn-text-xs">' + esc(fmtDateSafe(x.Date)) + '</div>' : '') + '</td>' +
                    '<td>' + esc(x.Test_Type) + '</td>' +
                    '<td>' + esc(x.Marks_Obtained) + '/' + esc(x.Max_Marks) + '</td>' +
                    '<td><strong>' + esc(x.Percentage) + '%</strong></td></tr>'
                  ).join('') +
                  '</tbody></table></div>'
                : '<div class="gpn-mt-sm">' + empty(isOnlineOnly ? 'No online exam results recorded yet.' : 'No test scores recorded yet.') + '</div>') +
            '</div>' +

            (hasOffline
              ? '<div class="gpn-card">' +
                  '<strong>Offline Badges &amp; Faculty Remarks (' + d.badges.length + ')</strong>' +
                  (d.badges.length
                    ? '<div class="gpn-mt-sm">' + d.badges.map((b) =>
                        '<div class="gpn-badge-row">' +
                          '<div class="gpn-between gpn-gap-sm"><strong>' + esc(b.Title) + '</strong><span class="gpn-badge gpn-badge-info">' + esc(b.Type) + '</span></div>' +
                          (b.Message ? '<div class="gpn-text-sm gpn-mt-xs">' + esc(b.Message) + '</div>' : '') +
                          (b.Date || b.Awarded_By ? '<div class="gpn-muted gpn-text-xs gpn-mt-xs">' + [b.Awarded_By, b.Date ? fmtDateSafe(b.Date) : ''].filter(Boolean).map(esc).join(' • ') + '</div>' : '') +
                        '</div>'
                      ).join('') + '</div>'
                    : '<div class="gpn-mt-sm">' + empty('No badges or faculty remarks awarded yet.') + '</div>') +
                '</div>'
              : '');
          return;
        }

        if (activePopupTab === 'fees' && hasOffline) {
          pane.innerHTML =
            '<div class="gpn-card">' +
              '<div class="gpn-between gpn-mb gpn-gap-sm"><strong>GPN Center Fee Cycles (' + d.fees.cycles.length + ')</strong>' +
                (unpaidCycles.length
                  ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs" id="btnLedgerQuickPay">' + (unpaidCycles.length > 1 ? ('Collect Pending (' + unpaidCycles.length + ' mo · ' + formatINR(unpaidSum) + ')') : ('Collect Fee (' + formatINR(unpaidSum) + ')')) + '</button>'
                  : (!feeMeta.isPaid ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs" id="btnLedgerQuickPay">Collect Fee</button>' : '')) +
              '</div>' +
              (d.fees.cycles.length
                ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Cycle</th><th>Due Date (IST)</th><th>Fee</th><th>Status</th><th>Receipt / Action</th></tr></thead><tbody>' +
                  d.fees.cycles.map((c, idx) => {
                    const isUnpaidRow = (c.Payment_Status === 'UNPAID' || c.Payment_Status === 'OVERDUE');
                    const isPaidRow = (c.Payment_Status === 'PAID');
                    const hasRealRcp = isPaidRow && !isSyntheticRcp(c.Receipt_No, c.Payment_Mode);
                    let actionCell = '-';
                    if (isUnpaidRow) {
                      actionCell = '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnPayCycRow" data-cidx="' + idx + '">Mark Paid</button>';
                    } else if (isPaidRow) {
                      actionCell =
                        '<div class="gpn-flex">' +
                          (hasRealRcp
                            ? '<code>' + esc(c.Receipt_No) + '</code><button type="button" class="gpn-btn gpn-btn-xs btnPrintCycRcpt" data-cidx="' + idx + '">Receipt</button>'
                            : '<span class="gpn-badge gpn-badge-ok">Paid (Prior)</span>') +
                          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnRevCycRow" data-cidx="' + idx + '">Reverse</button>' +
                        '</div>';
                    }
                    return (
                      '<tr><td><strong>' + esc(c.Cycle_Label) + '</strong>' + (c.Paid_At && hasRealRcp ? '<div class="gpn-muted gpn-text-xs">Paid ' + esc(fmtDateSafe(c.Paid_At)) + (c.Payment_Mode ? ' (' + esc(c.Payment_Mode) + ')' : '') + '</div>' : '') + '</td>' +
                      '<td>' + esc(fmtDateSafe(c.Due_Date)) + '</td>' +
                      '<td>' + formatINR(c.Cycle_Fee) + '</td>' +
                      '<td>' + statusBadge(c.Payment_Status) + '</td>' +
                      '<td>' + actionCell + '</td></tr>'
                    );
                  }).join('') +
                  '</tbody></table></div>'
                : empty('No fee cycles generated yet. Click "Collect Fee" to record payment.')) +
            '</div>';

          const lqp = pane.querySelector('#btnLedgerQuickPay');
          if (lqp) lqp.addEventListener('click', () => { closeModal(true); openQuickPayModal(s, null, unpaidCycles, 'fees'); });
          pane.querySelectorAll('.btnPayCycRow').forEach((btn) => {
            btn.addEventListener('click', () => {
              const cyc = d.fees.cycles[Number(btn.dataset.cidx)];
              closeModal(true);
              openQuickPayModal(s, cyc, unpaidCycles, 'fees');
            });
          });
          pane.querySelectorAll('.btnPrintCycRcpt').forEach((btn) => {
            btn.addEventListener('click', () => {
              const cyc = d.fees.cycles[Number(btn.dataset.cidx)];
              if (cyc) NS.printFeeReceiptPdf(s, cyc, { remainingCycles: unpaidCycles, remainingBalance: unpaidSum });
            });
          });
          pane.querySelectorAll('.btnRevCycRow').forEach((btn) => {
            btn.addEventListener('click', () => {
              const cyc = d.fees.cycles[Number(btn.dataset.cidx)];
              if (cyc) openReversePayModal(s, cyc, 'fees');
            });
          });
          return;
        }

        if (activePopupTab === 'purchases') {
          pane.innerHTML =
            '<div class="gpn-card gpn-mb">' +
              '<div class="gpn-between"><strong>E-Store Purchases (' + d.orders.length + ')</strong>' +
                (d.linkedCustomerId ? '<span class="gpn-badge gpn-badge-info">Linked ' + esc(d.linkedCustomerId) + '</span>' : '') + '</div>' +
              (d.orders.length
                ? '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Order ID</th><th>Date</th><th>Item(s)</th><th>Paid</th><th>Status</th></tr></thead><tbody>' +
                  d.orders.map((o) =>
                    '<tr><td><code>' + esc(o.Order_ID) + '</code></td>' +
                    '<td>' + esc(fmtDateSafe(o.Order_Date)) + '</td>' +
                    '<td>' + esc(o.Product_Name) + '</td>' +
                    '<td><strong>' + formatINR(o.Amount_Paid) + '</strong></td>' +
                    '<td>' + statusBadge(o.Status) + '</td></tr>'
                  ).join('') +
                  '</tbody></table></div>'
                : '<div class="gpn-mt-sm">' + empty('No E-Store purchases recorded for this student yet.') + '</div>') +
            '</div>' +

            (hasOnline
              ? '<div class="gpn-card">' +
                  '<div class="gpn-between"><strong>Online Exam Wallet</strong><span class="gpn-badge gpn-badge-info">' + formatINR(d.wallet.balance) + ' • ' + esc(d.wallet.status) + '</span></div>' +
                  (d.wallet.ledger.length
                    ? '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Balance</th><th>Reason</th></tr></thead><tbody>' +
                      d.wallet.ledger.slice(0, 15).map((w) =>
                        '<tr><td>' + esc(fmtDateSafe(w.Date || w.created_at)) + '</td>' +
                        '<td>' + esc(w.Type || w.txn_type || '-') + '</td>' +
                        '<td><strong>' + formatINR(w.Amount ?? w.amount ?? 0) + '</strong></td>' +
                        '<td>' + formatINR(w.After_Balance ?? w.balance_after ?? 0) + '</td>' +
                        '<td>' + esc(w.Reason || w.reason || '-') + '</td></tr>'
                      ).join('') +
                      '</tbody></table></div>'
                    : '<div class="gpn-muted gpn-mt-sm gpn-text-sm">No wallet transactions recorded yet.</div>') +
                '</div>'
              : '');
        }
      }

      sweep(body);

      body.querySelectorAll('.gpn-s360-tab').forEach((tb) => {
        tb.addEventListener('click', () => {
          activePopupTab = tb.dataset.ptab;
          body.querySelectorAll('.gpn-s360-tab').forEach((x) => x.classList.toggle('active', x === tb));
          renderPopupPane();
        });
      });

      body.querySelector('#s360Sess').addEventListener('change', (e) => openUnifiedStudentPopup(s, activePopupTab, e.target.value));
      body.querySelector('#btn360Print').addEventListener('click', () => {
        const pdfSummaryParts = [];
        if (isOnlineOnly) {
          pdfSummaryParts.push('<strong>Test Attendance:</strong> ' + onlineDone + '/' + onlineTotal);
          pdfSummaryParts.push('<strong>Exam Wallet:</strong> ' + formatINR(d.wallet.balance));
        } else if (isOfflineOnly) {
          pdfSummaryParts.push('<strong>Attendance:</strong> ' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' (' + d.attendance.percentage + '%)');
          pdfSummaryParts.push('<strong>GPN Center Fees Paid:</strong> ' + formatINR(d.fees.paidTotal) + ' (Pending: ' + formatINR(d.fees.pendingTotal) + ')');
        } else {
          pdfSummaryParts.push('<strong>Attendance:</strong> ' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' (' + d.attendance.percentage + '%)');
          pdfSummaryParts.push('<strong>GPN Center Fees Paid:</strong> ' + formatINR(d.fees.paidTotal) + ' (Pending: ' + formatINR(d.fees.pendingTotal) + ')');
          pdfSummaryParts.push('<strong>Exam Wallet:</strong> ' + formatINR(d.wallet.balance));
        }
        const pdfScores = isOnlineOnly ? d.onlineResults : (isOfflineOnly ? d.offlineScores : d.offlineScores.concat(d.onlineResults));

        const html =
          '<div class="hdr"><div class="hdr-left"><img src="' + esc(getPrintLogo()) + '" alt="Guided Path Noida"><div><h2>Guided Path Noida — Student 360° Summary</h2><div class="meta">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ') • ' + esc(s.Class) + ' • ' + esc(s.Mode) + (hasOffline ? (' • ' + esc(tierLabel(s))) : '') + ' • Session: ' + esc(d.sessionFilter) + ' • ' + esc(fmtDateSafe(d.generatedAt)) + '</div></div></div></div>' +
          '<div class="box">' + pdfSummaryParts.join(' &nbsp;|&nbsp; ') + '</div>' +
          '<div class="box"><h3>Academic Scores</h3><table><thead><tr><th>Mode</th><th>Test</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
            (pdfScores.length
              ? pdfScores.map((x) => '<tr><td>' + esc(x.Mode) + '</td><td>' + esc(x.Test_Title) + '</td><td>' + esc(x.Marks_Obtained) + '/' + esc(x.Max_Marks) + '</td><td>' + esc(x.Percentage) + '%</td></tr>').join('')
              : '<tr><td colspan="4">No scores recorded yet.</td></tr>') +
          '</tbody></table></div>' +
          (hasOffline && d.badges.length ? '<div class="box"><h3>Badges &amp; Remarks</h3><ul>' + d.badges.map((b) => '<li><strong>' + esc(b.Title) + '</strong>: ' + esc(b.Message) + '</li>').join('') + '</ul></div>' : '') +
          (d.orders.length ? '<div class="box"><h3>E-Store Purchases</h3><table><thead><tr><th>Order</th><th>Date</th><th>Item</th><th>Paid</th></tr></thead><tbody>' + d.orders.map((o) => '<tr><td>' + esc(o.Order_ID) + '</td><td>' + esc(fmtDateSafe(o.Order_Date)) + '</td><td>' + esc(o.Product_Name) + '</td><td>' + formatINR(o.Amount_Paid) + '</td></tr>').join('') + '</tbody></table></div>' : '') +
          '<div class="box"><div class="meta"><strong>Office Hours:</strong> ' + esc(getLiveOfficeHours()) + ' &middot; www.GuidedPathNoida.in</div></div>';
        printPureWhitePdf('Student 360 — ' + s.Student_ID, html);
      });

      renderPopupPane();
    }

    function applyLocalFiltersAndRender() {
      updateFilterBadge();
      const feeFilter = el.querySelector('#fStFeeStatus').value;
      const q = el.querySelector('#fStSearch').value.trim().toLowerCase();

      let monthlyIncome = 0, activeCnt = 0, inactiveCnt = 0;
      rawList.forEach((s) => {
        const st = String(s.Student_Status || 'ACTIVE').toUpperCase();
        if (st === 'ACTIVE') {
          activeCnt++;
          if (String(s.Mode || '').toUpperCase() !== 'ONLINE') {
            monthlyIncome += Number(s.Monthly_Fee || 0);
          }
        } else {
          inactiveCnt++;
        }
      });
      const incEl = el.querySelector('#scIncomeVal');
      if (incEl) incEl.textContent = formatINR(monthlyIncome) + '/month';
      const cntEl = el.querySelector('#scCountLine');
      if (cntEl) cntEl.textContent = activeCnt + ' Active · ' + inactiveCnt + ' Inactive · ' + rawList.length + ' Total';

      filteredList = rawList.filter((s) => {
        const fm = NS.getStudentFeeMeta(s);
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

      let lateCnt = 0, dueCnt = 0, paidCnt = 0;
      filteredList.forEach((s) => {
        const k = NS.getStudentFeeMeta(s).key;
        if (k === 'OVERDUE') lateCnt++;
        else if (k === 'UNPAID') dueCnt++;
        else if (k === 'PAID') paidCnt++;
      });
      const pillsEl = el.querySelector('#scFeePills');
      if (pillsEl) {
        pillsEl.innerHTML =
          (lateCnt ? '<span class="gpn-badge gpn-badge-err">Late: ' + lateCnt + '</span>' : '') +
          (dueCnt ? '<span class="gpn-badge gpn-badge-warn">Due: ' + dueCnt + '</span>' : '') +
          (paidCnt ? '<span class="gpn-badge gpn-badge-ok">Paid: ' + paidCnt + '</span>' : '');
      }

      renderPage();
    }

    function renderPage() {
      if (!filteredList.length) {
        wrap.innerHTML = empty('No students match the selected filters.');
        return;
      }

      const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;
      const start = (currentPage - 1) * pageSize;
      const slice = filteredList.slice(start, start + pageSize);

      wrap.innerHTML =
        '<div class="gpn-sc-list">' +
        slice.map((s, idx) => {
          const fm = NS.getStudentFeeMeta(s);
          const serialNo = start + idx + 1;
          const isOnlineOnly = fm.isOnline;
          const phone = s.Parent_Phone || s.Parent_WhatsApp || '-';
          const feeChip = isOnlineOnly ? 'Online' : (formatINR(s.Monthly_Fee) + '/mo');
          const hasRealRcp = fm.isPaid && !fm.isWaived && !isSyntheticRcp(s.Fee_Receipt_ID, s.Fee_Payment_Mode);

          const statusPillHtml = (!isOnlineOnly && fm.isPaid && !fm.isWaived && s.Fee_Cycle_ID)
            ? '<button type="button" class="gpn-sc-pill ' + fm.pillClass + ' btnRowReverse" data-id="' + esc(s.Student_ID) + '" title="Tap to reverse payment if entered by mistake">' + esc(fm.pillText) + '</button>'
            : '<span class="gpn-sc-pill ' + fm.pillClass + '">' + esc(fm.pillText) + '</span>';

          return (
            '<div class="gpn-sc-card ' + fm.rowClass + '" data-sid="' + esc(s.Student_ID) + '" role="button" tabindex="0">' +
              '<div class="gpn-sc-top">' +
                '<div class="gpn-sc-title">' +
                  (isSuper && selectMode
                    ? '<input type="checkbox" class="stSelChk" data-id="' + esc(s.Student_ID) + '"' + (selectedIds.has(s.Student_ID) ? ' checked' : '') + ' aria-label="Select ' + esc(s.Student_ID) + '">'
                    : '') +
                  '<span class="gpn-sc-id">' + esc(s.Student_ID) + '</span>' +
                  '<span class="gpn-sc-name">' + esc(s.Student_Name) + '</span>' +
                '</div>' +
                '<div class="gpn-sc-right">' +
                  '<span class="gpn-sc-idx">#' + serialNo + '</span>' +
                '</div></div>' +

              '<div class="gpn-sc-meta">' +
                '<span>' + esc(s.Class || '-') + '</span>' +
                '<span class="sep">·</span>' +
                '<span>Joined: ' + esc(fmtDateSafe(s.DOJ)) + '</span>' +
                '<span class="sep">·</span>' +
                '<span class="phone-num">' + esc(phone) + '</span>' +
                '<span class="sep">·</span>' +
                '<span>' + esc(feeChip) + (!isOnlineOnly && normTier(s) === 'PREMIUM' ? ' · Premium' : '') + (s.Batch_Name ? ' · ' + esc(s.Batch_Name) : '') + '</span>' +
              '</div>' +

              '<div class="gpn-sc-actions">' +
                statusPillHtml +
                (!isOnlineOnly && !fm.isPaid
                  ? '<button type="button" class="gpn-sc-pill gpn-sc-pill-pay btnRowPay" data-id="' + esc(s.Student_ID) + '">Mark Paid</button>'
                  : '') +
                (!isOnlineOnly && hasRealRcp
                  ? '<button type="button" class="gpn-sc-pill gpn-sc-pill-pay btnRowReceipt" data-id="' + esc(s.Student_ID) + '">Receipt</button>'
                  : '') +
                (!isOnlineOnly && fm.isPaid
                  ? '<button type="button" class="gpn-sc-pill gpn-sc-pill-pay btnRowLedger" data-id="' + esc(s.Student_ID) + '">Fee Ledger</button>'
                  : '') +
                (isSuper
                  ? '<button type="button" class="gpn-sc-pill gpn-sc-pill-del btnRowRemove" data-id="' + esc(s.Student_ID) + '">Remove</button>'
                  : '') +
              '</div></div>'
          );
        }).join('') +
        '</div>' +

        '<div class="gpn-sc-pager">' +
          '<span class="gpn-muted gpn-text-xs">Showing ' + (start + 1) + '–' + Math.min(start + slice.length, filteredList.length) + ' of ' + filteredList.length + ' • Tap any card for 360° profile • Tap ✓ Paid to undo a wrong entry</span>' +
          '<div class="gpn-flex gpn-gap-sm">' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="pgPrev"' + (currentPage <= 1 ? ' disabled' : '') + '>Prev</button>' +
            '<span class="gpn-badge gpn-badge-info">' + currentPage + ' / ' + totalPages + '</span>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="pgNext"' + (currentPage >= totalPages ? ' disabled' : '') + '>Next</button>' +
          '</div></div>';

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

      wrap.querySelectorAll('.btnRowPay').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const st = filteredList.find((x) => x.Student_ID === btn.dataset.id);
          if (st) openQuickPayModal(st);
        });
      });

      wrap.querySelectorAll('.btnRowReverse').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const st = filteredList.find((x) => x.Student_ID === btn.dataset.id);
          if (st) openReversePayModal(st, null, '');
        });
      });

      wrap.querySelectorAll('.btnRowReceipt').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const st = filteredList.find((x) => x.Student_ID === btn.dataset.id);
          if (st) NS.printFeeReceiptPdf(st, null);
        });
      });

      wrap.querySelectorAll('.btnRowLedger').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const st = filteredList.find((x) => x.Student_ID === btn.dataset.id);
          if (st) openUnifiedStudentPopup(st, 'fees');
        });
      });

      wrap.querySelectorAll('.btnRowRemove').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          NS.openHardDeleteModal(btn.dataset.id, fetchStudents);
        });
      });

      wrap.querySelectorAll('.gpn-sc-card').forEach((card) => {
        const openCard = () => {
          const st = filteredList.find((x) => x.Student_ID === card.dataset.sid);
          if (st) openUnifiedStudentPopup(st, 'profile');
        };
        card.addEventListener('click', openCard);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(); }
        });
      });
    }

    async function fetchStudents() {
      wrap.innerHTML = skeletonCards(3);
      selectedIds.clear();
      updateBulkBar();
      const res = await GPN.api('master.students.list', {
        search: '',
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
    el.querySelector('#btnToggleFilters').addEventListener('click', () => {
      el.querySelector('#stFilterDrawer').classList.toggle('gpn-hidden');
    });
    el.querySelector('#btnResetFilters').addEventListener('click', () => {
      el.querySelector('#fStSearch').value = '';
      el.querySelector('#fStStatus').value = 'ACTIVE';
      el.querySelector('#fStFeeStatus').value = 'ALL';
      el.querySelector('#fStClass').value = 'ALL';
      el.querySelector('#fStMode').value = 'ALL';
      el.querySelector('#fStBatch').value = 'ALL';
      el.querySelector('#fStTeacher').value = 'ALL';
      fetchStudents();
    });

    const selToggle = el.querySelector('#btnToggleSelect');
    if (selToggle) {
      selToggle.addEventListener('click', () => {
        selectMode = !selectMode;
        if (!selectMode) { selectedIds.clear(); updateBulkBar(); }
        selToggle.textContent = selectMode ? 'Cancel Select' : 'Select';
        renderPage();
      });
    }

    el.querySelector('#fStSearch').addEventListener('input', () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => { currentPage = 1; applyLocalFiltersAndRender(); }, 150);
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
          selectMode = false;
          if (selToggle) selToggle.textContent = 'Select';
          fetchStudents();
        } else {
          toast(r.error || 'Bulk delete failed.', 'err');
        }
      });
    }

    fetchStudents();
  }

  /* ==========================================================================
   * SHARED MODAL: ADD / EDIT STUDENT + SESSION FEE MATRIX AUTO-FILL + FLOW 3
   * Exported on NS.modals.openStudentFormModal (also used by Customers tab)
   * ========================================================================== */
  function openStudentFormModal(student, lookups, onSaved, preselectedUpgradeMatch) {
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');
    const isEdit = Boolean(student);
    const s = student || {};
    const initTier = normTier(s);
    const initBoard = String(s.Board || 'CBSE').trim() || 'CBSE';
    let activeUpgradeTarget = (!isEdit && preselectedUpgradeMatch && preselectedUpgradeMatch.canUpgradeToOffline)
      ? preselectedUpgradeMatch
      : null;

    const boardList = BOARD_OPTIONS.includes(initBoard) ? BOARD_OPTIONS : [initBoard].concat(BOARD_OPTIONS);

    const batchOpts = '<option value="">-- Decoupled / Assign Later --</option>' +
      (lookups.batches || []).map((b) => {
        const bId = b.Batch_ID || b.batch_id || '';
        const bName = b.Batch_Name || b.batch_name || '';
        const bCls = b.Class || b.class_name || '';
        return '<option value="' + esc(bName) + '" data-bid="' + esc(bId) + '"' + (bName === s.Batch_Name ? ' selected' : '') + '>' + esc(bName) + (bCls ? ' (' + esc(bCls) + ')' : '') + '</option>';
      }).join('');
    const teacherOpts = (lookups.admins || []).map((a) =>
      '<option value="' + esc(a.Admin_ID) + '"' + ((s.Teacher_ID || 'T0001') === a.Admin_ID ? ' selected' : '') + '>' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>'
    ).join('');

    const modalTitle = isEdit
      ? ('Edit Student — ' + s.Student_ID)
      : (activeUpgradeTarget ? ('Upgrade to Offline — ' + activeUpgradeTarget.badgeLabel) : 'Register New Student');

    openModal(modalTitle,
      '<form id="frmStudent">' +
        (!isEdit
          ? '<div id="msLookupStatus" class="gpn-muted gpn-text-xs gpn-mb-xs gpn-hidden"></div>' +
            '<div id="msUpgradeModeBanner" class="gpn-hidden gpn-mb-sm"></div>' +
            '<div id="msLookupBannerWrap" class="gpn-hidden gpn-mb"></div>'
          : '') +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="msName">Student Full Name *</label><input class="gpn-input" id="msName" value="' + esc(s.Student_Name || '') + '" required autocomplete="off"></div>' +
          '<div class="gpn-field"><label for="msFather">Father / Guardian Name *</label><input class="gpn-input" id="msFather" value="' + esc(s.Father_Name || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="msPhone">Parent 10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="msPhone" value="' + esc(s.Parent_Phone || '') + '" required placeholder="9876543210" autocomplete="off"></div>' +
          '<div class="gpn-field"><label for="msWa">Parent WhatsApp (10-Digit)</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="msWa" value="' + esc(s.Parent_WhatsApp || '') + '" placeholder="Same as mobile if blank"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="msClass">Class (Locked) *</label><select class="gpn-select" id="msClass" required>' + classOptionsHtml(s.Class || 'Class 10', { placeholder: 'Select Class' }) + '</select></div>' +
          '<div class="gpn-field"><label for="msBoard">Board</label><select class="gpn-select" id="msBoard">' +
            boardList.map((bd) => '<option value="' + esc(bd) + '"' + (initBoard === bd ? ' selected' : '') + '>' + esc(bd) + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label for="msTier">Batch Tier</label><select class="gpn-select" id="msTier">' +
            '<option value="STANDARD"' + (initTier === 'STANDARD' ? ' selected' : '') + '>Standard Batch (20–25)</option>' +
            '<option value="PREMIUM"' + (initTier === 'PREMIUM' ? ' selected' : '') + '>Premium Batch (Max 12)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="msMode">Coaching Mode *</label><select class="gpn-select" id="msMode">' +
            ['OFFLINE', 'ONLINE', 'BOTH'].map((m) => '<option value="' + m + '"' + ((s.Mode || 'OFFLINE') === m ? ' selected' : '') + '>' + m + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field">' +
            '<label for="msFee">Monthly GPN Center Fee (₹)</label>' +
            '<input class="gpn-input" type="number" min="0" id="msFee" value="' + esc(s.Monthly_Fee || 0) + '">' +
            '<div id="msMatrixHint" class="gpn-muted gpn-text-xs gpn-mt-xs"></div>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="msTeacher">Assigned Faculty *</label><select class="gpn-select" id="msTeacher">' + teacherOpts + '</select></div>' +
          '<div class="gpn-field"><label for="msDoj">Date of Joining (dd-MMM-yyyy)</label><input class="gpn-input" id="msDoj" data-gpn-date="1" placeholder="dd-MMM-yyyy" value="' + esc(fmtDateSafe(s.DOJ || todayISTStr())) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="msBatch">Batch (Optional / Decoupled)</label><select class="gpn-select" id="msBatch">' + batchOpts + '</select></div>' +
          '<div class="gpn-field"><label for="msSchool">School Name</label><input class="gpn-input" id="msSchool" value="' + esc(s.School_Name || '') + '" placeholder="School name"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="msPEmail">Parent Email</label><input class="gpn-input" type="email" id="msPEmail" value="' + esc(s.Parent_Email || '') + '" autocomplete="off"></div>' +
          '<div class="gpn-field"><label for="msSEmail">Student Email</label><input class="gpn-input" type="email" id="msSEmail" value="' + esc(s.Student_Email || '') + '" autocomplete="off"></div>' +
        '</div>' +
        (isEdit
          ? '<div class="gpn-form-row gpn-mt-sm"><div class="gpn-field"><label for="msStatus">Status</label><select class="gpn-select" id="msStatus">' +
              ['ACTIVE', 'INACTIVE', 'ALUMNI', 'PENDING_APPROVAL'].map((st) => '<option value="' + st + '"' + (s.Student_Status === st ? ' selected' : '') + '>' + st + '</option>').join('') +
            '</select></div><div class="gpn-field"><label for="msNotes">Notes</label><input class="gpn-input" id="msNotes" value="' + esc(s.Notes || '') + '"></div></div>'
          : '<div class="gpn-form-row gpn-mt-sm"><div class="gpn-field"><label for="msPaidTill">Paid Till Month (Optional Migration)</label><input class="gpn-input" id="msPaidTill" placeholder="e.g. Oct-2026"></div>' +
            '<div class="gpn-field"><label for="msUnpaidM">Or Keep Unpaid Months</label><input class="gpn-input" id="msUnpaidM" placeholder="e.g. 1 or Nov-2026"></div></div>' +
            '<div class="gpn-field gpn-mt-sm"><label for="msNotes">Notes</label><input class="gpn-input" id="msNotes" placeholder="Optional admission notes"></div>') +
        '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary" id="btnMsSave">' + (isEdit ? 'Save Changes' : 'Register Student') + '</button></div>' +
      '</form>',
      { size: 'lg' }
    );

    if (typeof GPN.initDatePickers === 'function') {
      GPN.initDatePickers(document.getElementById('gpnModalBody'));
    }

    const clsSel = document.getElementById('msClass');
    const brdSel = document.getElementById('msBoard');
    const tierSel = document.getElementById('msTier');
    const modeSel = document.getElementById('msMode');
    const feeInp = document.getElementById('msFee');
    const matrixHint = document.getElementById('msMatrixHint');
    const saveBtn = document.getElementById('btnMsSave');
    const upgBanner = document.getElementById('msUpgradeModeBanner');
    const lookupWrap = document.getElementById('msLookupBannerWrap');
    const lookupStatus = document.getElementById('msLookupStatus');

    /* Session Fee Matrix Auto-Fill with Manual Concession Override */
    let matrixRows = [];
    let matrixLoaded = false;
    let userManualFeeOverride = isEdit && Number(s.Monthly_Fee || 0) > 0;

    function syncMatrixRate(forceApply) {
      const isOnline = modeSel.value === 'ONLINE';
      if (isOnline) {
        feeInp.value = '0';
        feeInp.readOnly = true;
        if (matrixHint) matrixHint.textContent = 'Online-only students pay ₹0 monthly GPN Center Fee.';
        return;
      }
      feeInp.readOnly = false;
      if (!matrixLoaded) {
        if (matrixHint) matrixHint.textContent = 'Checking Session Fee Matrix...';
        return;
      }
      const rate = typeof NS.lookupMatrixFee === 'function'
        ? NS.lookupMatrixFee(matrixRows, brdSel.value, clsSel.value, tierSel.value)
        : 0;

      if (rate > 0) {
        const curVal = Number(feeInp.value || 0);
        if (forceApply || !userManualFeeOverride || (!isEdit && curVal === 0)) {
          feeInp.value = String(rate);
          userManualFeeOverride = false;
        }
        const nowVal = Number(feeInp.value || 0);
        if (matrixHint) {
          if (nowVal === rate) {
            matrixHint.innerHTML = 'Session Matrix Rate: <strong class="gpn-text-cyan">' + formatINR(rate) + '/mo</strong> (auto-filled — edit freely for concessions).';
          } else {
            matrixHint.innerHTML =
              'Session Matrix Rate: <strong class="gpn-text-cyan">' + formatINR(rate) + '/mo</strong> ' +
              '(Concession / Custom: <strong>' + formatINR(nowVal) + '/mo</strong>) ' +
              '<button type="button" class="gpn-btn gpn-btn-xs" id="btnMsUseMatrix">Reset to ' + formatINR(rate) + '</button>';
            const resetBtn = document.getElementById('btnMsUseMatrix');
            if (resetBtn) {
              resetBtn.addEventListener('click', () => {
                userManualFeeOverride = false;
                syncMatrixRate(true);
              });
            }
          }
        }
      } else if (matrixHint) {
        matrixHint.textContent = 'No Session Fee Matrix rate configured for ' + brdSel.value + ' · ' + clsSel.value + ' · ' + tierLabel(tierSel.value) + '. Enter monthly fee manually.';
      }
    }

    feeInp.addEventListener('input', () => {
      if (modeSel.value !== 'ONLINE') {
        userManualFeeOverride = true;
        syncMatrixRate(false);
      }
    });

    [clsSel, brdSel, tierSel].forEach((sel) => {
      if (sel) sel.addEventListener('change', () => syncMatrixRate(!isEdit));
    });
    modeSel.addEventListener('change', () => syncMatrixRate(!isEdit));

    if (typeof NS.loadFeeMatrixCached === 'function') {
      NS.loadFeeMatrixCached(false).then((rows) => {
        matrixRows = Array.isArray(rows) ? rows : [];
        matrixLoaded = true;
        syncMatrixRate(!isEdit);
      }).catch(() => {
        matrixLoaded = true;
        syncMatrixRate(false);
      });
    } else {
      matrixLoaded = true;
    }

    function enterUpgradeMode(match) {
      if (!match || !match.canUpgradeToOffline) return;
      activeUpgradeTarget = match;

      const setIfVal = (id, val) => {
        const node = document.getElementById(id);
        if (node && val) node.value = val;
      };
      setIfVal('msName', match.displayName);
      if (match.fatherName) setIfVal('msFather', match.fatherName);
      if (match.phone) setIfVal('msPhone', match.phone);
      if (match.whatsapp || match.phone) setIfVal('msWa', match.whatsapp || match.phone);
      if (match.className && GPN.CLASSES.includes(match.className)) setIfVal('msClass', match.className);
      if (match.board) setIfVal('msBoard', match.board);
      if (match.batchTier) setIfVal('msTier', normTier(match.batchTier));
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
      userManualFeeOverride = false;
      syncMatrixRate(true);

      if (lookupWrap) {
        lookupWrap.classList.add('gpn-hidden');
        lookupWrap.innerHTML = '';
      }

      if (upgBanner) {
        const isStu = match.entityType === 'STUDENT';
        upgBanner.className = 'gpn-alert gpn-alert-ok gpn-mb-sm';
        upgBanner.innerHTML =
          '<div class="gpn-between gpn-gap-sm">' +
            '<div>' +
              '<strong>Upgrading Existing Account: ' + esc(match.badgeLabel || match.accountId) + ' → Unified Offline + Online (BOTH)</strong>' +
              '<div class="gpn-muted gpn-text-xs gpn-mt-xs">' +
                (isStu
                  ? ('Updating exact ID <strong>' + esc(match.studentId) + '</strong> to <strong>BOTH</strong>. Fill Offline fields (Father Name, Monthly Fee, Batch, DOJ) — all Online Tests, Wallet &amp; E-Store Orders stay intact.')
                  : ('Elevating E-Store buyer <strong>' + esc(match.customerId) + '</strong> to one unified <strong>Sxxxx</strong> ID (linking past orders &amp; creating Parent login). Fill Offline fields below.')) +
              '</div></div>' +
            '<button type="button" class="gpn-btn gpn-btn-xs" id="btnCancelUpgradeMode">Cancel Upgrade</button>' +
          '</div>';
        const cancelBtn = document.getElementById('btnCancelUpgradeMode');
        if (cancelBtn) cancelBtn.addEventListener('click', exitUpgradeMode);
      }

      if (saveBtn) saveBtn.textContent = '+ Add to Offline (Upgrade to BOTH)';

      const fInp = document.getElementById('msFather');
      if (fInp && !fInp.value.trim()) fInp.focus();
      else if (feeInp) { feeInp.focus(); feeInp.select(); }
    }

    function exitUpgradeMode() {
      activeUpgradeTarget = null;
      Array.from(modeSel.options).forEach((opt) => { opt.disabled = false; });
      modeSel.value = 'OFFLINE';
      userManualFeeOverride = false;
      syncMatrixRate(true);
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
      lookupWrap.className = 'gpn-mb';
      lookupWrap.innerHTML =
        '<div class="gpn-card is-spotlight gpn-mb-0">' +
          '<div class="gpn-fw-700 gpn-text-cyan gpn-text-sm gpn-mb-sm">Existing Account Found (' + matches.length + ' match' + (matches.length > 1 ? 'es' : '') + ') — Avoid Duplicates</div>' +
          '<div class="gpn-row-list">' +
          shown.map((m, idx) => {
            const matchedTags = (m.matchedBy || []).map((t) => '<span class="gpn-badge gpn-badge-info">' + esc(t) + '</span>').join(' ');
            const metaLine = [m.className || m.rawClassName || '', m.phone ? m.phone : '', m.studentEmail || m.parentEmail || ''].filter(Boolean).join(' • ');
            return (
              '<div class="gpn-row is-cyan">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-row-title">' + esc(m.displayName) + '</span>' +
                      '<span class="gpn-sc-id">' + esc(m.badgeLabel || m.accountId) + '</span> ' + matchedTags +
                    '</div>' +
                    '<div class="gpn-row-meta">' + esc(metaLine || 'Registered account') + '</div>' +
                  '</div>' +
                  '<div class="gpn-row-right">' +
                    (m.canUpgradeToOffline
                      ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnPickUpgradeMatch" data-idx="' + idx + '">+ Add to Offline (BOTH)</button>'
                      : '<span class="gpn-badge gpn-badge-warn">Already ' + esc(m.mode) + '</span>' +
                        '<button type="button" class="gpn-btn gpn-btn-xs btnOpenMatch360" data-sid="' + esc(m.studentId) + '">360°</button>') +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
          '</div>' +
        '</div>';

      lookupWrap.querySelectorAll('.btnPickUpgradeMatch').forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = shown[Number(btn.dataset.idx)];
          if (m) enterUpgradeMode(m);
        });
      });
      lookupWrap.querySelectorAll('.btnOpenMatch360').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.sid) NS.openStudent360Modal(btn.dataset.sid);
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
      const email = NS.isLikelyEmail(rawSe) ? rawSe.toLowerCase() : '';
      const parentEmail = NS.isLikelyEmail(rawPe) ? rawPe.toLowerCase() : '';
      const nameQuery = rawName.length >= 3 ? rawName : '';

      if (!phone10 && !email && !parentEmail && !nameQuery) {
        lastLookupSig = '';
        if (lookupStatus) lookupStatus.classList.add('gpn-hidden');
        renderLookupMatches([]);
        return;
      }

      const sig = phone10 + '|' + email + '|' + parentEmail + '|' + nameQuery.toLowerCase();
      if (!force && sig === lastLookupSig) return;
      lastLookupSig = sig;

      const seq = ++lookupSeq;
      if (lookupStatus) {
        lookupStatus.classList.remove('gpn-hidden');
        lookupStatus.textContent = 'Checking existing Online / E-Store accounts...';
      }

      const res = await GPN.api('master.students.lookupExisting', {
        phone: phone10,
        email: email,
        parentEmail: parentEmail,
        name: nameQuery
      }, { silentAuthRedirect: true });

      if (seq !== lookupSeq || activeUpgradeTarget) return;
      if (lookupStatus) lookupStatus.classList.add('gpn-hidden');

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
      syncMatrixRate(false);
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
      const chosenTier = normTier(tierSel ? tierSel.value : 'STANDARD');

      const payload = {
        Student_Name: document.getElementById('msName').value.trim(),
        Father_Name: document.getElementById('msFather').value.trim(),
        Parent_Phone: cleanPhone10(phone),
        Parent_WhatsApp: document.getElementById('msWa').value.trim() ? cleanPhone10(document.getElementById('msWa').value.trim()) : cleanPhone10(phone),
        Class: clsSel.value,
        Board: brdSel.value,
        Batch_Tier: chosenTier,
        batchTier: chosenTier,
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

      const pt = NS.normalizePaidTillMonth(document.getElementById('msPaidTill').value);
      const um = document.getElementById('msUnpaidM').value.trim();
      if (pt) payload.Paid_Till_Month = pt;
      if (um !== '') payload.Unpaid_Months = /^\d+$/.test(um) ? Number(um) : um;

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

        openModal('Account Upgraded to Offline — ' + d.Student_ID,
          '<div class="gpn-alert gpn-alert-ok">' + esc(d.message || (payload.Student_Name + ' is now unified on one Student ID!')) + '</div>' +
          '<div class="gpn-table-wrap"><table class="gpn-table"><tbody>' +
            '<tr><th>Unified Student ID</th><td><strong>' + esc(d.Student_ID) + '</strong> <span class="gpn-badge gpn-badge-info">' + esc(d.Mode || 'BOTH') + '</span></td></tr>' +
            '<tr><th>Batch Tier &amp; Fee</th><td>' + esc(tierLabel(chosenTier)) + ' &middot; <strong>' + formatINR(payload.Monthly_Fee) + '/mo</strong></td></tr>' +
            (d.Customer_ID ? '<tr><th>Linked E-Store ID</th><td><code>' + esc(d.Customer_ID) + '</code>' + (d.inheritedOrdersCount ? (' (' + d.inheritedOrdersCount + ' past order(s) linked)') : ' (orders inherited)') + '</td></tr>' : '') +
            (d.Batch_Name ? '<tr><th>Offline Batch</th><td>' + esc(d.Batch_Name) + '</td></tr>' : '') +
            '<tr><th>Student Password</th><td>' + (d.Onboarding_Temp_PW ? ('<strong>' + esc(d.Onboarding_Temp_PW) + '</strong> (One-Time Code)') : '<span class="gpn-muted">Preserved existing login password</span>') + '</td></tr>' +
            (d.Parent ? '<tr><th>Parent ID</th><td><strong>' + esc(d.Parent.parentId) + '</strong>' + (d.Parent.created ? ' (New)' : ' (Linked Existing)') + '</td></tr>' : '') +
            (d.Parent && d.Parent.tempPassword ? '<tr><th>Parent One-Time Code</th><td><strong>' + esc(d.Parent.tempPassword) + '</strong></td></tr>' : '') +
          '</tbody></table></div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="button" class="gpn-btn gpn-btn-primary" id="btnUpgStWk">' + iconHtml(ICO.print, 'icon-print') + '<span>Print 3-Way Welcome Kit PDF</span></button>' +
          '</div>',
          { size: 'sm' }
        );
        sweep(document.getElementById('gpnModalBody'));
        document.getElementById('btnUpgStWk').addEventListener('click', () => NS.openWelcomeKitLocal(d.Student_ID, payload.Student_Name));
        return;
      }

      const r = await GPN.api('master.students.create', payload);
      btn.disabled = false;
      if (!r.ok) { toast(r.error || 'Registration failed.', 'err'); return; }
      const cr = r.data || {};
      const bf = cr.migrationBackfill && cr.migrationBackfill.migrated ? cr.migrationBackfill : null;
      closeModal(true);
      if (onSaved) onSaved();

      openModal('Student Registered — ' + cr.Student_ID,
        '<div class="gpn-alert gpn-alert-ok"><strong>' + esc(payload.Student_Name) + '</strong> registered cleanly!</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><tbody>' +
          '<tr><th>Student ID</th><td><strong>' + esc(cr.Student_ID) + '</strong></td></tr>' +
          (payload.Mode !== 'ONLINE' ? '<tr><th>Batch Tier &amp; Fee</th><td>' + esc(tierLabel(chosenTier)) + ' &middot; <strong>' + formatINR(payload.Monthly_Fee) + '/mo</strong></td></tr>' : '') +
          '<tr><th>Student One-Time Code</th><td><strong>' + esc(cr.Onboarding_Temp_PW || cr.Default_Password) + '</strong></td></tr>' +
          (cr.Parent ? '<tr><th>Parent ID</th><td><strong>' + esc(cr.Parent.parentId) + '</strong>' + (cr.Parent.created ? ' (New)' : ' (Linked Existing)') + '</td></tr>' : '') +
          (cr.Parent && cr.Parent.tempPassword ? '<tr><th>Parent One-Time Code</th><td><strong>' + esc(cr.Parent.tempPassword) + '</strong></td></tr>' : '') +
          (bf ? '<tr><th>Mid-Season Backfill</th><td>' + esc(bf.paidCount || 0) + ' PAID (MIGRATED) • ' + esc(bf.unpaidCount || 0) + ' UNPAID</td></tr>' : '') +
        '</tbody></table></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnNewStWk">' + iconHtml(ICO.print, 'icon-print') + '<span>Print 3-Way Welcome Kit PDF</span></button>' +
        '</div>',
        { size: 'sm' }
      );
      sweep(document.getElementById('gpnModalBody'));
      document.getElementById('btnNewStWk').addEventListener('click', () => NS.openWelcomeKitLocal(cr.Student_ID, payload.Student_Name));
    });
  }

  NS.tabs.students = renderStudentsTab;
  NS.modals.openStudentFormModal = openStudentFormModal;
})(window);
