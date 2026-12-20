/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.10 — Offline Admissions Full Edit & Parent Link Sync)
 * Module: admin-students (mod-admin-students.js)
 * Clean Compact Student Cards (built for 200+ students: Monthly Income KPI +
 * Active/Inactive/Total strip + Search/+Add + Collapsible Filters + crisp
 * 3-line cards: ID & Name | Class · Joined · Mobile | Due:Xd/Late:Xd or Paid
 * + Mark Paid / Receipt PDF / Click-Paid-to-Reverse + Remove), Tap-to-Open
 * Unified 360° Command Popup (Profile & Actions, Academic Performance & Badges,
 * Fee Ledger with Print Receipt PDF & Reverse, E-Store Purchases & Wallet +
 * Pure-White 360° PDF), Single-ID Elevation Flow 3, 3-Layer Bulk Register
 * (20 rows/call + optional 10th Teacher_ID column + Mid-Season Migration +
 * Undo Batch), Parents & Bilingual Note Presets (NPxxxx), E-Store Customers
 * (U0001+) CRUD, Forever-Protected Contact Directory (C0001+) + Alumni Import,
 * Annual Promotion Roster.
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, isValidPhone10, cleanPhone10,
    classOptionsHtml, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, printPureWhitePdf, loading, empty, skeletonCards
  } = GPN.ui;

  /* ==========================================================================
   * SCOPED CLEAN STUDENT CARD & UNIFIED 360° POPUP CSS (Injected Once)
   * Obsidian-Navy + Glowing Cyan 4px Brick System • Mobile, Tablet & Desktop
   * ========================================================================== */
  function injectStudentsStyles() {
    if (document.getElementById('gpnAdminStudentsCss')) return;
    const style = document.createElement('style');
    style.id = 'gpnAdminStudentsCss';
    style.textContent = [
      '.gpn-sc-income{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 15px;margin-bottom:10px;border-radius:4px;background:linear-gradient(180deg,#0E2344 0%,#08162C 100%);border:1px solid rgba(56,189,248,0.38);box-shadow:0 4px 0 #040B16;}',
      '.gpn-sc-income-lbl{display:flex;align-items:center;gap:8px;font-size:0.78rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#B8CBE3;}',
      '.gpn-sc-income-val{font-family:var(--gpn-font-display,inherit);font-size:1.25rem;font-weight:800;color:#22D3EE;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-sc-stats{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 14px;margin-bottom:10px;border-radius:4px;background:rgba(7,18,36,0.88);border:1px solid rgba(56,189,248,0.26);font-size:0.84rem;font-weight:700;color:#38BDF8;}',
      '.gpn-sc-stats-right{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
      '.gpn-sc-search-row{display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:nowrap;}',
      '.gpn-sc-search-row .gpn-input{flex:1 1 auto;min-width:0;}',
      '.gpn-sc-search-row .gpn-btn{flex-shrink:0;white-space:nowrap;}',
      '.gpn-sc-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;padding:10px;margin-bottom:12px;border-radius:4px;background:rgba(6,16,33,0.85);border:1px solid rgba(56,189,248,0.24);}',
      '.gpn-sc-list{display:flex;flex-direction:column;gap:9px;}',
      '.gpn-sc-card{position:relative;padding:12px 14px;border-radius:4px;background:linear-gradient(180deg,#0E203C 0%,#081428 100%);border:1px solid rgba(56,189,248,0.28);box-shadow:0 3px 0 #040B16;cursor:pointer;transition:border-color 0.15s ease,transform 0.12s ease,background 0.15s ease;}',
      '@media (hover:hover){.gpn-sc-card:hover{border-color:rgba(56,189,248,0.72);background:linear-gradient(180deg,#12294D 0%,#0A1931 100%);transform:translateY(-1px);}}',
      '.gpn-sc-card:active{transform:translateY(1px);}',
      '.gpn-sc-card.is-overdue{border-left:3px solid #EF4444;}',
      '.gpn-sc-card.is-unpaid{border-left:3px solid #F59E0B;}',
      '.gpn-sc-card.is-paid{border-left:3px solid #10B981;}',
      '.gpn-sc-card.is-online{border-left:3px solid #38BDF8;}',
      '.gpn-sc-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px;}',
      '.gpn-sc-title{display:flex;align-items:baseline;gap:8px;min-width:0;flex:1 1 auto;flex-wrap:wrap;}',
      '.gpn-sc-id{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.86rem;font-weight:700;color:#22D3EE;white-space:nowrap;}',
      '.gpn-sc-name{font-size:0.98rem;font-weight:800;color:#F8FAFC;line-height:1.25;overflow-wrap:anywhere;}',
      '.gpn-sc-right{display:flex;align-items:center;gap:8px;flex-shrink:0;}',
      '.gpn-sc-idx{font-size:0.82rem;font-weight:800;color:#F59E0B;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-sc-meta{margin-top:5px;font-size:0.81rem;color:#94A3B8;line-height:1.4;display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;}',
      '.gpn-sc-meta .sep{opacity:0.55;}',
      '.gpn-sc-meta .phone-num{color:#CBD5E1;font-variant-numeric:tabular-nums;}',
      '.gpn-sc-actions{margin-top:9px;display:flex;align-items:center;flex-wrap:wrap;gap:7px;}',
      '.gpn-sc-pill{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;min-height:30px;border-radius:4px;font-size:0.78rem;font-weight:700;line-height:1;white-space:nowrap;border:1px solid transparent;background:transparent;cursor:default;}',
      'button.gpn-sc-pill,a.gpn-sc-pill{cursor:pointer;text-decoration:none;transition:transform 0.12s ease,filter 0.15s ease;}',
      'button.gpn-sc-pill:active,a.gpn-sc-pill:active{transform:translateY(1px);}',
      '.gpn-sc-pill-due{background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.52);color:#FBBF24;}',
      '.gpn-sc-pill-late{background:rgba(239,68,68,0.16);border-color:rgba(239,68,68,0.58);color:#FCA5A5;}',
      '.gpn-sc-pill-paid{background:rgba(16,185,129,0.15);border-color:rgba(16,185,129,0.52);color:#6EE7B7;}',
      '.gpn-sc-pill-online{background:rgba(56,189,248,0.14);border-color:rgba(56,189,248,0.48);color:#7DD3FC;}',
      '.gpn-sc-pill-pay{background:rgba(14,116,144,0.22);border-color:rgba(56,189,248,0.62);color:#38BDF8;}',
      '.gpn-sc-pill-wa{background:rgba(16,185,129,0.12);border-color:rgba(16,185,129,0.44);color:#6EE7B7;}',
      '.gpn-sc-pill-del{background:rgba(153,27,27,0.2);border-color:rgba(239,68,68,0.46);color:#F87171;}',
      '.gpn-sc-pager{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid rgba(56,189,248,0.2);}',
      '.gpn-s360-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;}',
      '.gpn-s360-tab{padding:7px 11px;border-radius:4px;border:1px solid rgba(56,189,248,0.34);background:rgba(8,21,41,0.9);color:#CBD5E1;font-size:0.8rem;font-weight:700;cursor:pointer;white-space:nowrap;}',
      '.gpn-s360-tab.active{border-color:#38BDF8;background:rgba(14,116,144,0.28);color:#7DD3FC;box-shadow:0 0 10px rgba(56,189,248,0.22);}',
      '.gpn-stu-detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px;}',
      '.gpn-stu-kv{padding:9px 11px;border-radius:4px;background:rgba(7,19,36,0.78);border:1px solid rgba(56,189,248,0.22);}',
      '.gpn-stu-kv-k{font-size:0.69rem;text-transform:uppercase;letter-spacing:0.05em;color:#7DD3FC;font-weight:700;}',
      '.gpn-stu-kv-v{font-size:0.86rem;color:#F8FAFC;font-weight:700;margin-top:2px;overflow-wrap:anywhere;}',
      '.gpn-stu-kv-sub{font-size:0.74rem;color:#94A3B8;margin-top:2px;}',
      '.gpn-stu-detail-actions{display:flex;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid rgba(56,189,248,0.22);}',
      '.gpn-stu-detail-actions .gpn-btn{white-space:nowrap;}',
      '.gpn-badge-row{padding:9px 11px;border-radius:4px;background:rgba(8,22,42,0.82);border:1px solid rgba(56,189,248,0.24);margin-bottom:7px;}',
      '.gpn-reason-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;}',
      '.gpn-reason-chip{padding:4px 9px;border-radius:4px;border:1px solid rgba(56,189,248,0.34);background:rgba(14,35,68,0.8);color:#CBD5E1;font-size:0.74rem;cursor:pointer;}',
      '.gpn-reason-chip:hover{border-color:#38BDF8;color:#7DD3FC;}',
      '.gpn-mc-list{display:flex;flex-direction:column;gap:7px;margin:10px 0;}',
      '.gpn-mc-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:4px;background:rgba(7,19,36,0.86);border:1px solid rgba(56,189,248,0.28);cursor:pointer;transition:border-color 0.15s ease,background 0.15s ease;}',
      '.gpn-mc-row:hover{border-color:rgba(56,189,248,0.65);background:rgba(12,30,58,0.92);}',
      '.gpn-mc-row input[type=checkbox]{width:17px;height:17px;accent-color:#22D3EE;flex-shrink:0;}',
      '.gpn-mc-left{display:flex;align-items:center;gap:9px;min-width:0;flex:1 1 auto;}',
      '.gpn-mc-amt{font-weight:800;color:#22D3EE;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-mc-total{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;margin-top:8px;border-radius:4px;background:linear-gradient(180deg,#0E2344 0%,#08162C 100%);border:1px solid rgba(34,211,238,0.52);font-weight:800;color:#F8FAFC;}',
      '.gpn-mc-total-val{font-size:1.08rem;color:#22D3EE;font-variant-numeric:tabular-nums;white-space:nowrap;}',
      '.gpn-adm-card{padding:13px 14px;border-radius:4px;background:linear-gradient(180deg,#0E203C 0%,#081428 100%);border:1px solid rgba(56,189,248,0.34);box-shadow:0 3px 0 #040B16;margin-bottom:10px;}',
      '.gpn-adm-card.st-pending{border-left:3px solid #F59E0B;}',
      '.gpn-adm-card.st-enrolled{border-left:3px solid #10B981;}',
      '.gpn-adm-card.st-rejected{border-left:3px solid #EF4444;}',
      '.gpn-adm-flags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
      '.gpn-adm-flag{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:4px;font-size:0.75rem;font-weight:700;line-height:1.3;}',
      '.gpn-adm-flag.is-sib{background:rgba(16,185,129,0.14);border:1px solid rgba(52,211,153,0.48);color:#6EE7B7;}',
      '.gpn-adm-flag.is-warn{background:rgba(245,158,11,0.14);border:1px solid rgba(251,191,36,0.52);color:#FDE68A;}',
      '.gpn-adm-flag.is-dup{background:rgba(239,68,68,0.16);border:1px solid rgba(248,113,113,0.55);color:#FCA5A5;}',
      '.gpn-adm-flag.is-info{background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.46);color:#7DD3FC;}',
      '.gpn-adm-subbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px;}',
      '.gpn-adm-pills{display:flex;align-items:center;flex-wrap:wrap;gap:6px;}',
      '.gpn-adm-pillbtn{padding:6px 11px;border-radius:4px;border:1px solid rgba(56,189,248,0.34);background:rgba(7,19,36,0.88);color:#CBD5E1;font-size:0.79rem;font-weight:700;cursor:pointer;white-space:nowrap;}',
      '.gpn-adm-pillbtn.active{border-color:#38BDF8;background:rgba(14,116,144,0.3);color:#67E8F9;box-shadow:0 0 10px rgba(56,189,248,0.22);}',
      '#stModBody .gpn-table td .gpn-btn,#gpnModalBody .gpn-table td .gpn-btn{white-space:nowrap;flex-shrink:0;}',
      '#stModBody .gpn-table td .gpn-flex,#gpnModalBody .gpn-table td .gpn-flex{flex-wrap:nowrap;gap:6px;align-items:center;}',
      '@media (max-width:600px){',
      '  .gpn-sc-search-row{flex-wrap:wrap;}',
      '  .gpn-sc-search-row .gpn-input{flex:1 1 180px;}',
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

  function normalizePaidTillMonth(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    // Accept full dd-MMM-yyyy (e.g. 30-Nov-2026) and convert cleanly to Nov-2026 for Step A backfill
    const full = s.match(/^\d{1,2}[\s\-\/]+([A-Za-z]{3,9})[\s\-\/]+(\d{2,4})$/);
    if (full) {
      const mon = full[1].slice(0, 3);
      const capMon = mon.charAt(0).toUpperCase() + mon.slice(1).toLowerCase();
      let yr = full[2];
      if (yr.length === 2) yr = '20' + yr;
      return capMon + '-' + yr;
    }
    return s;
  }

  function getStudentFeeMeta(s) {
    const mode = String(s.Mode || 'OFFLINE').toUpperCase();
    const monthlyAmt = Number(s.Monthly_Fee || 0);
    if (mode === 'ONLINE') {
      return {
        key: 'ONLINE',
        rowClass: 'is-online',
        pillClass: 'gpn-sc-pill-online',
        pillText: '🌐 Online',
        cycleNote: 'Online Mode (Per-Test / Bundle)',
        isPaid: false,
        isWaived: false,
        isOnline: true,
        amount: 0,
        daysElapsed: 0,
        daysLate: 0
      };
    }
    const st = String(s.Fee_Status || 'UNPAID').toUpperCase();
    const daysElapsed = Math.max(0, Number(s.Days_Elapsed || 0));
    const daysLate = Math.max(0, Number(s.Days_Late || 0));
    const amt = Number(s.Fee_Amount != null && s.Fee_Amount > 0 ? s.Fee_Amount : monthlyAmt);
    const dueStr = s.Fee_Due_Date || '';
    const monthStr = s.Fee_Month || '';

    if (st === 'PAID') {
      const note = [
        monthStr || 'Current cycle',
        s.Fee_Receipt_ID ? ('Receipt ' + s.Fee_Receipt_ID) : 'Paid',
        s.Fee_Payment_Mode ? s.Fee_Payment_Mode : ''
      ].filter(Boolean).join(' • ');
      return {
        key: 'PAID',
        rowClass: 'is-paid',
        pillClass: 'gpn-sc-pill-paid',
        pillText: '✓ Paid',
        cycleNote: note,
        isPaid: true,
        isWaived: false,
        isOnline: false,
        amount: amt,
        daysElapsed: 0,
        daysLate: 0
      };
    }
    if (st === 'WAIVED') {
      return {
        key: 'PAID',
        rowClass: 'is-paid',
        pillClass: 'gpn-sc-pill-paid',
        pillText: '✓ Waived',
        cycleNote: (monthStr ? monthStr + ' • ' : '') + 'Waived by Admin',
        isPaid: true,
        isWaived: true,
        isOnline: false,
        amount: amt,
        daysElapsed: 0,
        daysLate: 0
      };
    }
    if (st === 'OVERDUE' || daysLate > 0) {
      const note = 'Late by ' + daysLate + ' day' + (daysLate === 1 ? '' : 's') + (dueStr ? (' • Due ' + dueStr) : '');
      return {
        key: 'OVERDUE',
        rowClass: 'is-overdue',
        pillClass: 'gpn-sc-pill-late',
        pillText: '⚠ Late: ' + daysLate + 'd',
        cycleNote: note,
        isPaid: false,
        isWaived: false,
        isOnline: false,
        amount: amt,
        daysElapsed: daysElapsed,
        daysLate: daysLate
      };
    }
    const note = dueStr
      ? ((monthStr ? monthStr + ' • ' : '') + 'Due ' + dueStr)
      : (monthStr ? (monthStr + ' • Unpaid') : 'Current cycle unpaid');
    return {
      key: 'UNPAID',
      rowClass: 'is-unpaid',
      pillClass: 'gpn-sc-pill-due',
      pillText: '⏳ Due: ' + daysElapsed + 'd',
      cycleNote: note,
      isPaid: false,
      isWaived: false,
      isOnline: false,
      amount: amt,
      daysElapsed: daysElapsed,
      daysLate: 0
    };
  }

  /* ==========================================================================
   * PURE-WHITE A4 OFFICIAL GPN CENTER FEE RECEIPT PDF
   * ========================================================================== */
  function printFeeReceiptPdf(student, cycle) {
    const s = student || {};
    const c = cycle || {};
    const receiptId = c.Receipt_No || c.receipt_id || s.Fee_Receipt_ID || 'RECEIPT';
    const cycleLabel = c.Cycle_Label || c.month_label || s.Fee_Month || 'Current Cycle';
    const dueDate = c.Due_Date || s.Fee_Due_Date || '-';
    const paidAt = c.Paid_At || s.Fee_Paid_At || todayISTStr();
    const payMode = String(c.Payment_Mode || c.payment_mode || s.Fee_Payment_Mode || 'OFFICE').toUpperCase();
    const amount = Number(c.Cycle_Fee ?? c.amount ?? s.Fee_Amount ?? s.Monthly_Fee ?? 0);
    const refundUrl = (GPN.URLS && GPN.URLS.REFUNDS) || 'https://my.guidedpathnoida.in/digital/#refunds';
    const portalUrl = (GPN.URLS && GPN.URLS.PORTAL) || 'https://my.guidedpathnoida.in/';
    const logoUrl = (GPN.URLS && GPN.URLS.LOGO) || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';

    const html =
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(logoUrl) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>Guided Path Noida</h2>' +
            '<div class="meta">Sector 62, Noida, Uttar Pradesh • Official GPN Center Fee Receipt</div>' +
            '<div class="meta">Receipt No: <strong>' + esc(receiptId) + '</strong> &nbsp;•&nbsp; Date: <strong>' + esc(paidAt) + '</strong></div>' +
          '</div></div>' +
        '<div style="text-align:right;font-size:12px">' +
          '<div><strong>Status:</strong> <span style="color:#047857;font-weight:800">PAID</span></div>' +
          '<div><strong>Portal:</strong> ' + esc(portalUrl) + '</div>' +
        '</div></div>' +

      '<div class="box">' +
        '<h3>Student &amp; Admission Details</h3>' +
        '<table><tbody>' +
          '<tr><th>Student ID</th><td><strong>' + esc(s.Student_ID || '-') + '</strong></td><th>Student Name</th><td><strong>' + esc(s.Student_Name || '-') + '</strong></td></tr>' +
          '<tr><th>Class / Board</th><td>' + esc(s.Class || '-') + ' (' + esc(s.Board || 'CBSE') + ')</td><th>Coaching Mode</th><td>' + esc(s.Mode || 'OFFLINE') + '</td></tr>' +
          '<tr><th>Father / Guardian</th><td>' + esc(s.Father_Name || '-') + (s.Parent_ID ? ' (' + esc(s.Parent_ID) + ')' : '') + '</td><th>Parent Mobile</th><td>' + esc(s.Parent_Phone || '-') + '</td></tr>' +
          '<tr><th>Date of Joining</th><td>' + esc(s.DOJ || '-') + '</td><th>School</th><td>' + esc(s.School_Name || '-') + '</td></tr>' +
        '</tbody></table></div>' +

      '<div class="box">' +
        '<h3>GPN Center Fee Payment Summary</h3>' +
        '<table><thead><tr><th>Receipt No.</th><th>Billing Cycle</th><th>Due Date (IST)</th><th>Payment Mode</th><th style="text-align:right">Amount Paid</th></tr></thead><tbody>' +
          '<tr><td><strong>' + esc(receiptId) + '</strong></td><td>' + esc(cycleLabel) + '</td><td>' + esc(dueDate) + '</td><td>' + esc(payMode) + '</td><td style="text-align:right"><strong>' + formatINR(amount) + '</strong></td></tr>' +
        '</tbody></table>' +
        '<div style="margin-top:10px;font-size:12px;color:#334155">' +
          '<strong>Settlement Type:</strong> Full monthly GPN Center Fee cycle settlement (no partial installments).' +
        '</div></div>' +

      '<div class="box" style="font-size:11.5px;color:#475569">' +
        '<div><strong>Office Hours:</strong> Mon–Sat: 8:00 AM – 10:00 PM &nbsp;|&nbsp; Sun: 10:00 AM – 8:00 PM</div>' +
        '<div style="margin-top:4px"><strong>Fee &amp; Refund Policy:</strong> <a href="' + esc(refundUrl) + '">' + esc(refundUrl) + '</a></div>' +
        '<div style="margin-top:6px;font-style:italic">This is a computer-generated official receipt from Guided Path Noida Central System 2026 and does not require a physical signature.</div>' +
      '</div>';

    printPureWhitePdf('GPN Fee Receipt — ' + receiptId + ' (' + (s.Student_ID || '') + ')', html);
  }

  /* ==========================================================================
   * PURE-WHITE A4 COMBINED MULTI-CYCLE GPN CENTER FEE RECEIPT PDF
   * ========================================================================== */
  function printCombinedFeeReceiptPdf(student, items, totalAmount, paymentMode, paidAt) {
    const s = student || {};
    const list = Array.isArray(items) ? items : [];
    if (!list.length) return;
    if (list.length === 1) {
      return printFeeReceiptPdf(s, Object.assign({}, list[0], {
        Paid_At: paidAt || todayISTStr(),
        Payment_Mode: paymentMode || list[0].Payment_Mode || 'OFFICE'
      }));
    }
    const payMode = String(paymentMode || list[0].Payment_Mode || 'OFFICE').toUpperCase();
    const paidStr = paidAt || todayISTStr();
    const receiptListStr = list.map((x) => x.Receipt_No || x.receipt_id || '').filter(Boolean).join(', ') || 'COMBINED';
    const sumAmt = Number(totalAmount != null ? totalAmount : list.reduce((a, x) => a + Number(x.Cycle_Fee ?? x.amount ?? 0), 0));
    const refundUrl = (GPN.URLS && GPN.URLS.REFUNDS) || 'https://my.guidedpathnoida.in/digital/#refunds';
    const portalUrl = (GPN.URLS && GPN.URLS.PORTAL) || 'https://my.guidedpathnoida.in/';
    const logoUrl = (GPN.URLS && GPN.URLS.LOGO) || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';

    const html =
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(logoUrl) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>Guided Path Noida</h2>' +
            '<div class="meta">Sector 62, Noida, Uttar Pradesh • Official Combined GPN Center Fee Receipt</div>' +
            '<div class="meta">Receipts: <strong>' + esc(receiptListStr) + '</strong> &nbsp;•&nbsp; Date: <strong>' + esc(paidStr) + '</strong></div>' +
          '</div></div>' +
        '<div style="text-align:right;font-size:12px">' +
          '<div><strong>Status:</strong> <span style="color:#047857;font-weight:800">PAID (' + list.length + ' CYCLES)</span></div>' +
          '<div><strong>Portal:</strong> ' + esc(portalUrl) + '</div>' +
        '</div></div>' +

      '<div class="box">' +
        '<h3>Student &amp; Admission Details</h3>' +
        '<table><tbody>' +
          '<tr><th>Student ID</th><td><strong>' + esc(s.Student_ID || '-') + '</strong></td><th>Student Name</th><td><strong>' + esc(s.Student_Name || '-') + '</strong></td></tr>' +
          '<tr><th>Class / Board</th><td>' + esc(s.Class || '-') + ' (' + esc(s.Board || 'CBSE') + ')</td><th>Coaching Mode</th><td>' + esc(s.Mode || 'OFFLINE') + '</td></tr>' +
          '<tr><th>Father / Guardian</th><td>' + esc(s.Father_Name || '-') + (s.Parent_ID ? ' (' + esc(s.Parent_ID) + ')' : '') + '</td><th>Parent Mobile</th><td>' + esc(s.Parent_Phone || '-') + '</td></tr>' +
          '<tr><th>Date of Joining</th><td>' + esc(s.DOJ || '-') + '</td><th>School</th><td>' + esc(s.School_Name || '-') + '</td></tr>' +
        '</tbody></table></div>' +

      '<div class="box">' +
        '<h3>Combined GPN Center Fee Payment Summary (' + list.length + ' Full Cycles)</h3>' +
        '<table><thead><tr><th>Receipt No.</th><th>Billing Cycle</th><th>Due Date (IST)</th><th>Payment Mode</th><th style="text-align:right">Amount Paid</th></tr></thead><tbody>' +
          list.map((c) =>
            '<tr><td><strong>' + esc(c.Receipt_No || '-') + '</strong></td>' +
            '<td>' + esc(c.Cycle_Label || '-') + '</td>' +
            '<td>' + esc(c.Due_Date || '-') + '</td>' +
            '<td>' + esc(payMode) + '</td>' +
            '<td style="text-align:right"><strong>' + formatINR(c.Cycle_Fee ?? c.amount ?? 0) + '</strong></td></tr>'
          ).join('') +
          '<tr><th colspan="4" style="text-align:right">Total Paid (' + list.length + ' Full Cycles)</th><th style="text-align:right;font-size:14px">' + formatINR(sumAmt) + '</th></tr>' +
        '</tbody></table>' +
        '<div style="margin-top:10px;font-size:12px;color:#334155">' +
          '<strong>Settlement Type:</strong> Full monthly GPN Center Fee cycle settlement (no partial installments).' +
        '</div></div>' +

      '<div class="box" style="font-size:11.5px;color:#475569">' +
        '<div><strong>Office Hours:</strong> Mon–Sat: 8:00 AM – 10:00 PM &nbsp;|&nbsp; Sun: 10:00 AM – 8:00 PM</div>' +
        '<div style="margin-top:4px"><strong>Fee &amp; Refund Policy:</strong> <a href="' + esc(refundUrl) + '">' + esc(refundUrl) + '</a></div>' +
        '<div style="margin-top:6px;font-style:italic">This is a computer-generated official receipt from Guided Path Noida Central System 2026 and does not require a physical signature.</div>' +
      '</div>';

    printPureWhitePdf('GPN Combined Fee Receipt — ' + (s.Student_ID || '') + ' (' + list.length + ' Cycles)', html);
  }

  function normalizeSummary360(raw, fallbackStudent) {
    const d = raw || {};
    const sRaw = d.student || fallbackStudent || {};
    const prRaw = d.parent || null;

    const student = Object.assign({}, fallbackStudent || {}, sRaw, {
      Student_ID: sRaw.Student_ID || sRaw.student_id || (fallbackStudent && fallbackStudent.Student_ID) || '',
      Student_Name: sRaw.Student_Name || sRaw.full_name || (fallbackStudent && fallbackStudent.Student_Name) || '',
      Father_Name: sRaw.Father_Name || (prRaw && (prRaw.Parent_Name || prRaw.full_name)) || (fallbackStudent && fallbackStudent.Father_Name) || '',
      Parent_ID: sRaw.Parent_ID || sRaw.parent_id || (prRaw && (prRaw.Parent_ID || prRaw.parent_id)) || (fallbackStudent && fallbackStudent.Parent_ID) || '',
      Parent_Phone: sRaw.Parent_Phone || (prRaw && (prRaw.Parent_Phone || prRaw.parent_phone)) || (fallbackStudent && fallbackStudent.Parent_Phone) || '',
      Parent_WhatsApp: sRaw.Parent_WhatsApp || (prRaw && (prRaw.Parent_WhatsApp || prRaw.parent_whatsapp || prRaw.parent_phone)) || (fallbackStudent && fallbackStudent.Parent_WhatsApp) || '',
      Parent_Email: sRaw.Parent_Email || (prRaw && (prRaw.Parent_Email || prRaw.email)) || (fallbackStudent && fallbackStudent.Parent_Email) || '',
      Student_Email: sRaw.Student_Email || sRaw.student_email || (fallbackStudent && fallbackStudent.Student_Email) || '',
      Class: sRaw.Class || sRaw.class_name || (fallbackStudent && fallbackStudent.Class) || '',
      Board: sRaw.Board || sRaw.board || (fallbackStudent && fallbackStudent.Board) || 'CBSE',
      Mode: sRaw.Mode || sRaw.mode || (fallbackStudent && fallbackStudent.Mode) || 'OFFLINE',
      Monthly_Fee: Number(sRaw.Monthly_Fee ?? sRaw.monthly_fee ?? (fallbackStudent && fallbackStudent.Monthly_Fee) ?? 0),
      Teacher_ID: sRaw.Teacher_ID || sRaw.assigned_teacher_id || (fallbackStudent && fallbackStudent.Teacher_ID) || 'T0001',
      DOJ: sRaw.DOJ || (fallbackStudent && fallbackStudent.DOJ) || '',
      Batch_Name: sRaw.Batch_Name || (fallbackStudent && fallbackStudent.Batch_Name) || '',
      School_Name: sRaw.School_Name || sRaw.school_name || (fallbackStudent && fallbackStudent.School_Name) || '',
      Notes: sRaw.Notes || sRaw.notes || (fallbackStudent && fallbackStudent.Notes) || '',
      Mother_Name: sRaw.Mother_Name || sRaw.mother_name || (fallbackStudent && fallbackStudent.Mother_Name) || '',
      Father_Occupation: sRaw.Father_Occupation || sRaw.father_occupation || (fallbackStudent && fallbackStudent.Father_Occupation) || '',
      Gender: sRaw.Gender || sRaw.gender || (fallbackStudent && fallbackStudent.Gender) || '',
      DOB: sRaw.DOB || (sRaw.dob ? String(sRaw.dob).slice(0, 10) : '') || (fallbackStudent && fallbackStudent.DOB) || '',
      Language_Pref: sRaw.Language_Pref || sRaw.language_pref || (fallbackStudent && fallbackStudent.Language_Pref) || '',
      Address: sRaw.Address || sRaw.address || (fallbackStudent && fallbackStudent.Address) || '',
      Admission_App_ID: sRaw.Admission_App_ID || sRaw.admission_app_id || (fallbackStudent && fallbackStudent.Admission_App_ID) || '',
      Student_Status: sRaw.Student_Status || sRaw.status || (fallbackStudent && fallbackStudent.Student_Status) || 'ACTIVE'
    });

    const parent = prRaw ? Object.assign({}, prRaw, {
      Parent_ID: prRaw.Parent_ID || prRaw.parent_id || '',
      Parent_Name: prRaw.Parent_Name || prRaw.full_name || '',
      Parent_Phone: prRaw.Parent_Phone || prRaw.parent_phone || '',
      Parent_Email: prRaw.Parent_Email || prRaw.email || ''
    }) : null;

    let attObj = { presentDays: 0, totalDays: 0, absentDays: 0, lateDays: 0, leaveDays: 0, percentage: 0 };
    if (Array.isArray(d.attendance)) {
      d.attendance.forEach((row) => {
        const st = String(row.status || row.Status || '').toUpperCase();
        const cnt = Number(row.cnt ?? row.count ?? 1);
        attObj.totalDays += cnt;
        if (st === 'PRESENT' || st === 'P') attObj.presentDays += cnt;
        else if (st === 'LATE' || st === 'L') { attObj.presentDays += cnt; attObj.lateDays += cnt; }
        else if (st === 'ABSENT' || st === 'A') attObj.absentDays += cnt;
        else if (st === 'LEAVE') attObj.leaveDays += cnt;
      });
      attObj.percentage = attObj.totalDays > 0 ? Math.round((attObj.presentDays / attObj.totalDays) * 100) : 0;
    } else if (d.attendance && typeof d.attendance === 'object') {
      const a = d.attendance;
      attObj.presentDays = Number(a.presentDays ?? a.present ?? 0);
      attObj.totalDays = Number(a.totalDays ?? a.total ?? 0);
      attObj.absentDays = Number(a.absentDays ?? a.absent ?? 0);
      attObj.lateDays = Number(a.lateDays ?? a.late ?? 0);
      attObj.leaveDays = Number(a.leaveDays ?? a.leave ?? 0);
      attObj.percentage = Number(a.percentage ?? a.pct ?? (attObj.totalDays > 0 ? Math.round((attObj.presentDays / attObj.totalDays) * 100) : 0));
    }

    const rawCycles = (d.fees && Array.isArray(d.fees.cycles))
      ? d.fees.cycles
      : (Array.isArray(d.feeCycles) ? d.feeCycles : (Array.isArray(d.fees) ? d.fees : []));
    const cycles = rawCycles.map((c) => ({
      Fee_Cycle_ID: c.Fee_Cycle_ID || c.fee_cycle_id || c.Cycle_ID || '',
      Cycle_Label: c.Cycle_Label || c.month_label || '-',
      Cycle_Start: c.Cycle_Start || '',
      Due_Date: c.Due_Date || (c.due_date ? String(c.due_date).slice(0, 10) : '-'),
      Cycle_Fee: Number(c.Cycle_Fee ?? c.amount ?? 0),
      Payment_Status: String(c.Payment_Status || c.status || 'UNPAID').toUpperCase(),
      Receipt_No: c.Receipt_No || c.receipt_id || '',
      Paid_At: c.Paid_At || '',
      Payment_Mode: c.Payment_Mode || c.payment_mode || ''
    }));
    let paidTotal = Number((d.fees && d.fees.paidTotal) || 0);
    let pendingTotal = Number((d.fees && d.fees.pendingTotal) || 0);
    if (!paidTotal && !pendingTotal && cycles.length) {
      cycles.forEach((c) => {
        if (c.Payment_Status === 'PAID') paidTotal += c.Cycle_Fee;
        else if (c.Payment_Status === 'UNPAID' || c.Payment_Status === 'OVERDUE') pendingTotal += c.Cycle_Fee;
      });
    }

    const normScore = (x, modeLabel) => {
      const marks = x.Marks_Obtained ?? x.marks_obtained ?? x.marks ?? (x.is_absent ? 'AB' : 0);
      const max = Number(x.Max_Marks ?? x.max_marks ?? x.max ?? 0);
      const pct = x.Percentage ?? x.pct ?? (max > 0 && !isNaN(Number(marks)) ? Math.round((Number(marks) / max) * 100) : 0);
      return {
        Mode: modeLabel,
        Test_Title: x.Test_Title || x.title || x.Title || 'Test',
        Subject: x.Subject || x.subject || '',
        Test_Type: x.Test_Type || x.slot_type || x.test_type || (modeLabel === 'Offline' ? 'MINOR' : 'ONLINE'),
        Date: x.Date || (x.test_date ? String(x.test_date).slice(0, 10) : (x.created_at ? String(x.created_at).slice(0, 10) : '')),
        Marks_Obtained: marks,
        Max_Marks: max,
        Percentage: pct,
        Remarks: x.Remarks || x.remarks || ''
      };
    };
    const offlineScores = (d.offlineScores || d.offline_scores || []).map((x) => normScore(x, 'Offline'));
    const onlineResults = (d.onlineResults || d.onlineScores || d.online_results || []).map((x) => normScore(x, 'Online'));

    const rawBadges = d.badges || d.remarks || d.badgesRemarks || d.badges_remarks || [];
    const badges = (Array.isArray(rawBadges) ? rawBadges : []).map((b) => ({
      Title: b.Title || b.title || b.badge_name || 'Badge',
      Type: b.Type || b.type || b.entry_type || 'BADGE',
      Message: b.Message || b.message || b.remarks || '',
      Date: b.Date || (b.awarded_at ? String(b.awarded_at).slice(0, 10) : (b.created_at ? String(b.created_at).slice(0, 10) : '')),
      Awarded_By: b.Awarded_By || b.awarded_by || ''
    }));

    const rawOrders = d.orders || d.estoreOrders || d.estore_orders || [];
    const orders = (Array.isArray(rawOrders) ? rawOrders : []).map((o) => ({
      Order_ID: o.Order_ID || o.order_id || '',
      Order_Date: o.Order_Date || (o.created_at ? String(o.created_at).slice(0, 10) : '-'),
      Product_Name: o.Product_Name || o.product_name || o.items_summary || 'E-Store Order',
      Amount_Paid: Number(o.Amount_Paid ?? o.final_amount ?? o.amount_paid ?? o.total_amount ?? 0),
      Status: String(o.Status || o.payment_status || o.status || 'PAID').toUpperCase(),
      Method: o.Method || o.payment_mode || o.order_source || ''
    }));

    const wRaw = d.wallet || {};
    const wallet = {
      balance: Number(wRaw.balance ?? sRaw.wallet_balance ?? 0),
      status: String(wRaw.status || sRaw.wallet_status || 'ACTIVE').toUpperCase(),
      ledger: Array.isArray(d.walletLedger || wRaw.ledger) ? (d.walletLedger || wRaw.ledger) : []
    };

    return {
      student,
      parent,
      linkedCustomerId: d.linkedCustomerId || d.linked_customer_id || '',
      availableSessions: Array.isArray(d.availableSessions) ? d.availableSessions : [],
      sessionFilter: d.sessionFilter || 'ALL',
      generatedAt: d.generatedAt || todayISTStr(),
      attendance: attObj,
      fees: { paidTotal, pendingTotal, cycles },
      offlineScores,
      onlineResults,
      badges,
      orders,
      wallet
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
        '<button type="button" class="gpn-tab-btn" data-tab="admissions">📝 Admissions <span id="admTabBadge" class="gpn-badge gpn-badge-warn gpn-hidden" style="margin-left:4px;font-size:0.7rem;padding:1px 6px"></span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="bulk">📥 Bulk Register</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="parents">👪 Parents &amp; Presets</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="customers">🛒 Customers (U)</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="contacts">📇 Contact Directory</button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="promote">🚀 Promotion Roster</button>' +
      '</div>' +
      '<div id="stModBody">' + skeletonCards(3) + '</div>';

    function updateAdmTabBadge(pendingCnt) {
      const b = container.querySelector('#admTabBadge');
      if (!b) return;
      const n = Number(pendingCnt || 0);
      b.textContent = n > 0 ? String(n) : '';
      b.classList.toggle('gpn-hidden', n <= 0);
    }

    // Background pending admissions count fetch for instant Admin visibility
    GPN.api('admissions.list', { status: 'PENDING', search: '' }, { silentAuthRedirect: true })
      .then((r) => { if (r && r.ok && r.data && r.data.counts) updateAdmTabBadge(r.data.counts.pending); })
      .catch(() => {});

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
      if (activeTab === 'admissions') return renderAdmissionsTab(bodyEl, isSuper, lookups, updateAdmTabBadge);
      if (activeTab === 'bulk') return renderBulkTab(bodyEl, isSuper, lookups);
      if (activeTab === 'parents') return renderParentsAndPresetsTab(bodyEl, isSuper);
      if (activeTab === 'customers') return renderCustomersTab(bodyEl, lookups);
      if (activeTab === 'contacts') return renderContactsTab(bodyEl, isSuper);
      if (activeTab === 'promote') return renderPromoteTab(bodyEl);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: UNIFIED STUDENTS (CLEAN COMPACT CARDS + UNIFIED 360° DETAIL POPUP)
   * ========================================================================== */
  async function renderStudentsTab(el, isSuper, lookups) {
    let rawList = [];
    let filteredList = [];
    let currentPage = 1;
    let pageSize = 20;
    let selectMode = false;
    const selectedIds = new Set();

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header" style="margin-bottom:10px">' +
          '<h3 class="gpn-card-title">👥 All Students</h3>' +
          '<div class="gpn-flex" style="gap:6px">' +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnToggleSelect">☑ Select</button>' : '') +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs gpn-hidden" id="btnBulkHardDel">🗑 Delete (<span id="bulkSelCnt">0</span>)</button>' : '') +
          '</div></div>' +

        '<div class="gpn-sc-income">' +
          '<div class="gpn-sc-income-lbl"><span>📊</span><span>Monthly Institute Income</span></div>' +
          '<div class="gpn-sc-income-val" id="scIncomeVal">₹0/month</div>' +
        '</div>' +

        '<div class="gpn-sc-stats">' +
          '<div id="scCountLine">Loading students...</div>' +
          '<div class="gpn-sc-stats-right" id="scFeePills"></div>' +
        '</div>' +

        '<div class="gpn-sc-search-row">' +
          '<input class="gpn-input" id="fStSearch" placeholder="Search name, ID, class, mobile...">' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnToggleFilters">⚙ Filters <span id="fActiveCnt"></span></button>' +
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
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnResetFilters">Reset Filters</button>' +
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

    /* ---- Helper: Normalize & Sort Unpaid Cycles Oldest-First ---- */
    function sortUnpaidCyclesAsc(list) {
      const MON_IDX = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
      const score = (c) => {
        const lbl = String(c.Cycle_Label || c.month_label || '').trim();
        const m = lbl.match(/^([A-Za-z]{3})-(\d{4})$/);
        if (m && MON_IDX[m[1].toLowerCase()] !== undefined) return Number(m[2]) * 12 + MON_IDX[m[1].toLowerCase()];
        const dt = String(c.Cycle_Start || c.Due_Date || c.due_date || '');
        const dm = dt.match(/^(\d{4})-(\d{2})/);
        if (dm) return Number(dm[1]) * 12 + Number(dm[2]);
        return 999999;
      };
      return (Array.isArray(list) ? list : [])
        .map((c) => ({
          Fee_Cycle_ID: c.Fee_Cycle_ID || c.fee_cycle_id || c.Cycle_ID || '',
          Cycle_Label: c.Cycle_Label || c.month_label || '-',
          Cycle_Start: c.Cycle_Start || (c.cycle_start ? String(c.cycle_start).slice(0, 10) : ''),
          Due_Date: c.Due_Date || (c.due_date ? String(c.due_date).slice(0, 10) : '-'),
          Cycle_Fee: Number(c.Cycle_Fee ?? c.amount ?? sFallbackFee(c)),
          Payment_Status: String(c.Payment_Status || c.status || 'UNPAID').toUpperCase()
        }))
        .filter((c) => c.Fee_Cycle_ID && (c.Payment_Status === 'UNPAID' || c.Payment_Status === 'OVERDUE'))
        .sort((a, b) => score(a) - score(b));
    }
    function sFallbackFee(c) { return Number(c && (c.Monthly_Fee || c.monthly_fee) || 0); }

    /* ---- Multi-Cycle & Single-Cycle Full-Fee Collector Modal (Zero Partial Months) ---- */
    async function openQuickPayModal(s, cycleOverride, knownUnpaidCycles, reopenPopupTab) {
      const feeMeta = getStudentFeeMeta(s);

      // If caller did NOT pin a specific single cycle and did not pass knownUnpaidCycles, check all unpaid cycles for this student
      let unpaidList = [];
      if (cycleOverride && cycleOverride.Fee_Cycle_ID) {
        unpaidList = [{
          Fee_Cycle_ID: cycleOverride.Fee_Cycle_ID,
          Cycle_Label: cycleOverride.Cycle_Label || s.Fee_Month || 'Current Cycle',
          Due_Date: cycleOverride.Due_Date || s.Fee_Due_Date || '-',
          Cycle_Fee: Number(cycleOverride.Cycle_Fee != null ? cycleOverride.Cycle_Fee : feeMeta.amount),
          Payment_Status: String(cycleOverride.Payment_Status || 'UNPAID').toUpperCase()
        }];
      } else if (Array.isArray(knownUnpaidCycles) && knownUnpaidCycles.length) {
        unpaidList = sortUnpaidCyclesAsc(knownUnpaidCycles);
      } else {
        openModal('💰 Collect GPN Center Fee — ' + s.Student_ID, loading('Checking all pending monthly fee cycles...'), { size: 'sm' });
        const lr = await GPN.api('fees.cycles.list', { studentId: s.Student_ID, status: 'UNPAID' });
        if (lr.ok && lr.data && Array.isArray(lr.data.cycles)) {
          unpaidList = sortUnpaidCyclesAsc(lr.data.cycles);
        }
        if (!unpaidList.length && s.Fee_Cycle_ID && feeMeta.amount > 0) {
          unpaidList = [{
            Fee_Cycle_ID: s.Fee_Cycle_ID,
            Cycle_Label: s.Fee_Month || 'Current DOJ Cycle',
            Due_Date: s.Fee_Due_Date || '-',
            Cycle_Fee: feeMeta.amount,
            Payment_Status: 'UNPAID'
          }];
        }
      }

      if (!unpaidList.length) {
        if (feeMeta.amount <= 0) {
          closeModal(true);
          toast('Monthly fee is ₹0. Edit the student fee first.', 'warn');
          return;
        }
        // Fallback for students whose first cycle needs lazy minting via markPaid
        unpaidList = [{
          Fee_Cycle_ID: s.Fee_Cycle_ID || '',
          Cycle_Label: s.Fee_Month || 'Current DOJ Cycle',
          Due_Date: s.Fee_Due_Date || '-',
          Cycle_Fee: feeMeta.amount,
          Payment_Status: 'UNPAID'
        }];
      }

      const isMulti = unpaidList.length > 1;
      const allSum = unpaidList.reduce((acc, c) => acc + Number(c.Cycle_Fee || 0), 0);
      if (allSum <= 0) {
        closeModal(true);
        toast('Monthly fee is ₹0. Edit the student fee first.', 'warn');
        return;
      }

      const title = isMulti
        ? ('💰 Collect Pending Fees (' + unpaidList.length + ' Months) — ' + s.Student_ID)
        : ('💰 Collect Full GPN Center Fee — ' + s.Student_ID);

      const itemsHtml = isMulti
        ? ('<div class="gpn-muted" style="font-size:0.78rem;margin-bottom:6px">All ' + unpaidList.length + ' unpaid full cycles are selected by default. Uncheck newer month(s) if paying fewer cycles today:</div>' +
          '<div class="gpn-mc-list" id="mcCycleList">' +
          unpaidList.map((c, idx) =>
            '<label class="gpn-mc-row">' +
              '<span class="gpn-mc-left">' +
                '<input type="checkbox" class="mcCycChk" data-idx="' + idx + '" value="' + esc(c.Fee_Cycle_ID) + '" checked>' +
                '<span><strong style="color:#F8FAFC">' + esc(c.Cycle_Label) + '</strong>' +
                  '<div class="gpn-muted" style="font-size:0.74rem">Due ' + esc(c.Due_Date) + '</div></span>' +
              '</span>' +
              '<span class="gpn-mc-amt">' + formatINR(c.Cycle_Fee) + '</span>' +
            '</label>'
          ).join('') +
          '</div>' +
          '<div class="gpn-mc-total">' +
            '<span id="mcSelSummary">Pay All (' + unpaidList.length + ' full cycles)</span>' +
            '<span class="gpn-mc-total-val" id="mcSelTotal">' + formatINR(allSum) + '</span>' +
          '</div>')
        : ('<div class="gpn-alert gpn-alert-info" style="margin-top:0">' +
            '<strong>' + esc(s.Student_Name) + '</strong> (' + esc(s.Class) + ')<br>' +
            'Cycle: <strong>' + esc(unpaidList[0].Cycle_Label) + '</strong> • Full Fee: <strong>' + formatINR(unpaidList[0].Cycle_Fee) + '</strong>' +
            (feeMeta.key === 'OVERDUE' ? ' • <strong style="color:#FCA5A5">Late by ' + Number(s.Days_Late || 0) + ' day(s)</strong>' : '') +
          '</div>');

      openModal(title,
        (isMulti ? ('<div class="gpn-alert gpn-alert-info" style="margin-top:0;margin-bottom:8px"><strong>' + esc(s.Student_Name) + '</strong> (' + esc(s.Class) + ') • Total Pending: <strong>' + formatINR(allSum) + '</strong></div>') : '') +
        '<form id="frmQuickPay">' +
          itemsHtml +
          '<div class="gpn-field gpn-mt-sm"><label>Payment Channel *</label>' +
            '<select class="gpn-select" id="qpMode">' +
              '<option value="UPI">UPI (Direct Office UPI)</option>' +
              '<option value="CASH">Cash (At Center Desk)</option>' +
              '<option value="BANK">Bank Transfer / NEFT</option>' +
            '</select></div>' +
          '<p class="gpn-muted" style="font-size:0.77rem;margin:8px 0 0">Full cycle payment only (no partial installments). App-only discount codes are reserved for Student/Parent Portal online checkout.</p>' +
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
          const sumLbl = document.getElementById('mcSelSummary');
          const totEl = document.getElementById('mcSelTotal');
          if (sumLbl) sumLbl.textContent = sel.length === unpaidList.length
            ? ('Pay All (' + sel.length + ' full cycles)')
            : ('Selected (' + sel.length + ' of ' + unpaidList.length + ' full cycle' + (sel.length === 1 ? '' : 's') + ')');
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

        if (sel.length > 1) {
          r = await GPN.api('fees.cycles.markPaidBulk', {
            studentId: s.Student_ID,
            feeCycleIds: sel.map((x) => x.Fee_Cycle_ID),
            paymentMode: payMode
          });
          if (r.ok && r.data) {
            settledItems = r.data.items || [];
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
              Due_Date: one.Due_Date,
              Cycle_Fee: one.Cycle_Fee,
              Paid_At: todayISTStr(),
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

        closeModal(true);
        toast(s.Student_ID + ' marked PAID (' + settledItems.length + ' cycle' + (settledItems.length > 1 ? 's' : '') + ' • ' + formatINR(selTotal) + ')!', 'ok');
        await fetchStudents();

        const paidDateStr = todayISTStr();
        openModal('✅ Payment Recorded — ' + (settledItems.length > 1 ? (settledItems.length + ' Cycles') : receiptSummary),
          '<div class="gpn-alert gpn-alert-ok" style="margin-top:0">' +
            '<strong>' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</strong><br>' +
            (settledItems.length > 1
              ? (settledItems.length + ' cycles settled atomically: <strong>' + formatINR(selTotal) + '</strong> via <strong>' + esc(payMode) + '</strong>.<br>' +
                 '<span style="font-size:0.8rem">Months: ' + settledItems.map((x) => esc(x.Cycle_Label) + ' (<code>' + esc(x.Receipt_No) + '</code>)').join(' · ') + '</span>')
              : (esc(settledItems[0].Cycle_Label) + ' settled in full: <strong>' + formatINR(selTotal) + '</strong> via <strong>' + esc(payMode) + '</strong> (<code>' + esc(receiptSummary) + '</code>).')) +
          '</div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="button" class="gpn-btn gpn-btn-primary" id="btnPrintNewRcpt">🖨️ ' + (settledItems.length > 1 ? 'Print Combined Receipt PDF' : 'Print / Save Receipt PDF') + '</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline" id="btnDoneNewRcpt">Done</button>' +
          '</div>',
          { size: 'sm' }
        );
        document.getElementById('btnPrintNewRcpt').addEventListener('click', () => {
          printCombinedFeeReceiptPdf(s, settledItems, selTotal, payMode, paidDateStr);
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

      openModal('↩ Reverse Payment — ' + s.Student_ID + (receiptId ? ' (' + receiptId + ')' : ''),
        '<div class="gpn-alert gpn-alert-warn" style="margin-top:0">' +
          '<strong>' + esc(s.Student_Name) + '</strong> • ' + esc(cycleLbl) + ' • <strong>' + formatINR(amt) + '</strong>' +
          (receiptId ? ' • Receipt <code>' + esc(receiptId) + '</code>' : '') + '<br>' +
          '<span style="font-size:0.82rem">Use this backup option if a manual payment was entered by mistake. Marks the receipt <strong>REVERSED</strong> in the audit log and switches the cycle back to <strong>UNPAID</strong>.</span>' +
        '</div>' +
        (payMode === 'RAZORPAY'
          ? '<div class="gpn-alert gpn-alert-err" style="font-size:0.8rem"><strong>Online Razorpay Payment:</strong> Reversing here only resets the GPN ledger to UNPAID — it does not issue an automatic Razorpay refund.</div>'
          : '') +
        '<form id="frmReversePay">' +
          '<div class="gpn-field">' +
            '<label>Reversal Reason (Logged in Audit Trail) *</label>' +
            '<input class="gpn-input" id="revReason" required minlength="3" placeholder="e.g. Entered by mistake / Wrong student">' +
            '<div class="gpn-reason-chips">' +
              '<button type="button" class="gpn-reason-chip" data-r="Entered by mistake">Entered by mistake</button>' +
              '<button type="button" class="gpn-reason-chip" data-r="Wrong student selected">Wrong student</button>' +
              '<button type="button" class="gpn-reason-chip" data-r="UPI transaction failed / bounced">UPI failed</button>' +
            '</div></div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="submit" class="gpn-btn gpn-btn-danger" id="btnRevConfirm">↩ Confirm Reverse to UNPAID</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline" id="btnRevCancel">Cancel</button>' +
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
          btn.textContent = '↩ Confirm Reverse to UNPAID';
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

    /* ---- Unified All-in-One Student 360° Popup (Opens on Card Click) ---- */
    async function openUnifiedStudentPopup(studentObj, initialTab, sessionLabel) {
      const sid = typeof studentObj === 'string' ? studentObj : studentObj.Student_ID;
      const baseStudent = typeof studentObj === 'object' && studentObj
        ? studentObj
        : (rawList.find((x) => x.Student_ID === sid) || { Student_ID: sid, Student_Name: sid });
      let activePopupTab = initialTab || 'profile';

      openModal('🎓 ' + (baseStudent.Student_Name || sid) + ' (' + sid + ')', loading('Loading complete student profile, academics, badges, fees & purchases...'), { size: 'lg' });

      const res = await GPN.api('master.students.summary360', { studentId: sid, sessionLabel: sessionLabel || 'ALL' });
      const body = document.getElementById('gpnModalBody');
      if (!body) return;

      const d = normalizeSummary360(res.ok ? res.data : {}, baseStudent);
      const s = d.student;
      const feeMeta = getStudentFeeMeta(s);
      const isOnlineOnly = String(s.Mode || '').toUpperCase() === 'ONLINE';
      const wa = waHref(s.Parent_WhatsApp || s.Parent_Phone);
      const totalTests = d.offlineScores.length + d.onlineResults.length;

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

      body.innerHTML =
        (!res.ok ? '<div class="gpn-alert gpn-alert-warn" style="margin-top:0">Live 360° metrics partially unavailable (' + esc(res.error || 'network') + '). Showing cached student record.</div>' : '') +

        '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap">' +
          '<div class="gpn-flex" style="gap:6px;flex-wrap:wrap">' +
            statusBadge(s.Student_Status) +
            '<span class="gpn-badge gpn-badge-info">' + esc(s.Class) + ' (' + esc(s.Board || 'CBSE') + ')</span>' +
            '<span class="gpn-badge gpn-badge-info">' + esc(s.Mode) + '</span>' +
            (d.linkedCustomerId ? '<span class="gpn-badge gpn-badge-info">E-Store: ' + esc(d.linkedCustomerId) + '</span>' : '') +
            '<span class="gpn-sc-pill ' + feeMeta.pillClass + '">' + esc(feeMeta.pillText) + '</span>' +
          '</div>' +
          '<div class="gpn-flex" style="gap:6px">' +
            '<select class="gpn-select" id="s360Sess" style="max-width:128px;min-height:34px;padding:4px 8px;font-size:0.8rem"><option value="ALL">All Sessions</option>' +
              d.availableSessions.map((ss) => '<option value="' + esc(ss) + '"' + (d.sessionFilter === ss ? ' selected' : '') + '>' + esc(ss) + '</option>').join('') +
            '</select>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btn360Print">🖨️ 360° PDF</button>' +
          '</div></div>' +

        '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(d.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' days</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees</div><div class="gpn-kpi-value">' + formatINR(d.fees.paidTotal) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(d.fees.pendingTotal) + '</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value">' + formatINR(d.wallet.balance) + '</div><div class="gpn-kpi-sub">' + esc(d.wallet.status) + '</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Tests &amp; Purchases</div><div class="gpn-kpi-value">' + totalTests + '</div><div class="gpn-kpi-sub">Badges: ' + d.badges.length + ' • Orders: ' + d.orders.length + '</div></div>' +
        '</div>' +

        '<div class="gpn-s360-tabs">' +
          '<button type="button" class="gpn-s360-tab' + (activePopupTab === 'profile' ? ' active' : '') + '" data-ptab="profile">📋 Profile &amp; Actions</button>' +
          '<button type="button" class="gpn-s360-tab' + (activePopupTab === 'academics' ? ' active' : '') + '" data-ptab="academics">📊 Academics &amp; Badges (' + (totalTests + d.badges.length) + ')</button>' +
          '<button type="button" class="gpn-s360-tab' + (activePopupTab === 'fees' ? ' active' : '') + '" data-ptab="fees">💰 Fee Ledger (' + d.fees.cycles.length + ')</button>' +
          '<button type="button" class="gpn-s360-tab' + (activePopupTab === 'purchases' ? ' active' : '') + '" data-ptab="purchases">🛒 Purchases &amp; Wallet (' + d.orders.length + ')</button>' +
        '</div>' +

        '<div id="s360Pane"></div>';

      function renderPopupPane() {
        const pane = body.querySelector('#s360Pane');
        if (!pane) return;
        const unpaidCycles = sortUnpaidCyclesAsc(d.fees.cycles);
        const unpaidSum = unpaidCycles.reduce((acc, x) => acc + Number(x.Cycle_Fee || 0), 0);

        if (activePopupTab === 'profile') {
          const latestPaidCycle = d.fees.cycles.find((c) => c.Payment_Status === 'PAID');
          pane.innerHTML =
            '<div class="gpn-stu-detail-grid">' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Father / Guardian</div><div class="gpn-stu-kv-v">' + esc(s.Father_Name || '-') + (s.Parent_ID ? ' <span class="gpn-muted" style="font-size:0.75rem">(' + esc(s.Parent_ID) + ')</span>' : '') + '</div></div>' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Parent Mobile / WhatsApp</div><div class="gpn-stu-kv-v">' + esc(s.Parent_Phone || '-') + (wa ? ' <a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 7px;min-height:22px;font-size:0.72rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</div></div>' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">DOJ &amp; Assigned Faculty</div><div class="gpn-stu-kv-v">' + esc(s.DOJ || '-') + ' • ' + esc(teacherMap[s.Teacher_ID] || s.Teacher_ID || '-') + '</div></div>' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">GPN Center Fees</div><div class="gpn-stu-kv-v">' + (isOnlineOnly ? 'Online Mode (₹0)' : (formatINR(s.Monthly_Fee) + ' / month')) + '</div><div class="gpn-stu-kv-sub">' + esc(feeMeta.cycleNote) + '</div></div>' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">School</div><div class="gpn-stu-kv-v">' + esc(s.School_Name || '-') + '</div></div>' +
              '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Emails</div><div class="gpn-stu-kv-v" style="font-size:0.78rem">' + esc(emailDisplay) + '</div></div>' +
              (s.Mother_Name || s.Father_Occupation
                ? '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Mother &amp; Father Occupation</div><div class="gpn-stu-kv-v">' + esc(s.Mother_Name || '-') + (s.Father_Occupation ? (' · ' + esc(s.Father_Occupation)) : '') + '</div></div>'
                : '') +
              (s.Gender || s.DOB || s.Language_Pref || s.Admission_App_ID
                ? '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">Personal / Admission Ref</div><div class="gpn-stu-kv-v">' +
                    [s.Gender, s.DOB ? ('DOB ' + s.DOB) : '', s.Language_Pref, s.Admission_App_ID].filter(Boolean).map(esc).join(' · ') +
                  '</div></div>'
                : '') +
              (s.Address
                ? '<div class="gpn-stu-kv" style="grid-column:1/-1"><div class="gpn-stu-kv-k">Residential Address</div><div class="gpn-stu-kv-v" style="font-size:0.82rem">' + esc(s.Address) + '</div></div>'
                : '') +
            '</div>' +

            (!isOnlineOnly
              ? '<div class="gpn-field gpn-mb"><label>Quick Batch Assignment</label>' +
                  '<select class="gpn-select" id="detQuickBatch">' + batchOpts + '</select></div>'
              : '') +

            (s.Notes ? '<div class="gpn-muted gpn-mb" style="font-size:0.8rem"><strong>Notes:</strong> ' + esc(s.Notes) + '</div>' : '') +

            '<div class="gpn-stu-detail-actions">' +
              (!isOnlineOnly && unpaidCycles.length
                ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="detBtnPay">💰 ' + (unpaidCycles.length > 1 ? ('Collect Pending (' + unpaidCycles.length + ' mo · ' + formatINR(unpaidSum) + ')') : ('Mark Paid (' + formatINR(unpaidSum) + ')')) + '</button>'
                : (!isOnlineOnly && !feeMeta.isPaid ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="detBtnPay">💰 Mark Paid</button>' : '')) +
              (!isOnlineOnly && latestPaidCycle
                ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="detBtnRcpt">🖨️ Receipt (' + esc(latestPaidCycle.Receipt_No || 'PDF') + ')</button>'
                : '') +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="detBtnWk">📄 Welcome Kit PDF</button>' +
              (isOnlineOnly
                ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="detBtnUpg">+ Add to Offline (BOTH)</button>'
                : '') +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="detBtnEdit">✏ Edit Details</button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="detBtnPw">🔑 Reset Password</button>' +
              (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="detBtnDel">🗑 Delete</button>' : '') +
            '</div>';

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
          if (bRcpt && latestPaidCycle) bRcpt.addEventListener('click', () => printFeeReceiptPdf(s, latestPaidCycle));
          pane.querySelector('#detBtnWk').addEventListener('click', () => { closeModal(true); openWelcomeKitLocal(s.Student_ID, s.Student_Name); });
          const bUpg = pane.querySelector('#detBtnUpg');
          if (bUpg) bUpg.addEventListener('click', () => { closeModal(true); openStudentFormModal(null, lookups, fetchStudents, buildMatchFromStudentRow(s)); });
          pane.querySelector('#detBtnEdit').addEventListener('click', () => { closeModal(true); openStudentFormModal(s, lookups, fetchStudents); });
          pane.querySelector('#detBtnPw').addEventListener('click', () => { closeModal(true); resetAccountPassword('STUDENT', s.Student_ID); });
          const bDel = pane.querySelector('#detBtnDel');
          if (bDel) bDel.addEventListener('click', () => { closeModal(true); openHardDeleteModal(s.Student_ID, fetchStudents); });
          return;
        }

        if (activePopupTab === 'academics') {
          const allScores = d.offlineScores.concat(d.onlineResults);
          pane.innerHTML =
            '<div class="gpn-card gpn-mb" style="padding:12px">' +
              '<strong>Academic Performance — Offline (' + d.offlineScores.length + ') &amp; Online (' + d.onlineResults.length + ')</strong>' +
              (allScores.length
                ? '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Mode</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
                  allScores.map((x) =>
                    '<tr><td>' + esc(x.Mode) + '</td>' +
                    '<td><strong>' + esc(x.Test_Title) + '</strong>' + (x.Date ? '<div class="gpn-muted" style="font-size:0.73rem">' + esc(x.Date) + '</div>' : '') + '</td>' +
                    '<td>' + esc(x.Test_Type) + '</td>' +
                    '<td>' + esc(x.Marks_Obtained) + '/' + esc(x.Max_Marks) + '</td>' +
                    '<td><strong>' + esc(x.Percentage) + '%</strong></td></tr>'
                  ).join('') +
                  '</tbody></table></div>'
                : '<div class="gpn-mt-sm">' + empty('No offline or online test scores recorded yet.') + '</div>') +
            '</div>' +

            '<div class="gpn-card" style="padding:12px">' +
              '<strong>🏆 Badges &amp; Faculty Remarks (' + d.badges.length + ')</strong>' +
              (d.badges.length
                ? '<div class="gpn-mt-sm">' + d.badges.map((b) =>
                    '<div class="gpn-badge-row">' +
                      '<div class="gpn-between" style="gap:8px"><strong>🏅 ' + esc(b.Title) + '</strong><span class="gpn-badge gpn-badge-info">' + esc(b.Type) + '</span></div>' +
                      (b.Message ? '<div style="font-size:0.82rem;color:#DCE7F7;margin-top:4px">' + esc(b.Message) + '</div>' : '') +
                      (b.Date || b.Awarded_By ? '<div class="gpn-muted" style="font-size:0.73rem;margin-top:3px">' + [b.Awarded_By, b.Date].filter(Boolean).map(esc).join(' • ') + '</div>' : '') +
                    '</div>'
                  ).join('') + '</div>'
                : '<div class="gpn-mt-sm">' + empty('No badges or faculty remarks awarded yet.') + '</div>') +
            '</div>';
          return;
        }

        if (activePopupTab === 'fees') {
          pane.innerHTML =
            '<div class="gpn-card" style="padding:12px">' +
              '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap"><strong>GPN Center Fee Cycles (' + d.fees.cycles.length + ')</strong>' +
              (!isOnlineOnly && unpaidCycles.length
                ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs" id="btnLedgerQuickPay">💰 ' + (unpaidCycles.length > 1 ? ('Collect Pending (' + unpaidCycles.length + ' mo · ' + formatINR(unpaidSum) + ')') : ('Collect Fee (' + formatINR(unpaidSum) + ')')) + '</button>'
                : (!isOnlineOnly && !feeMeta.isPaid ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs" id="btnLedgerQuickPay">💰 Collect Fee</button>' : '')) +
              '</div>' +
              (d.fees.cycles.length
                ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Cycle</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt / Action</th></tr></thead><tbody>' +
                  d.fees.cycles.map((c, idx) => {
                    const isUnpaidRow = (c.Payment_Status === 'UNPAID' || c.Payment_Status === 'OVERDUE');
                    const isPaidRow = (c.Payment_Status === 'PAID');
                    let actionCell = '-';
                    if (isUnpaidRow) {
                      actionCell = '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnPayCycRow" data-cidx="' + idx + '">Mark Paid</button>';
                    } else if (isPaidRow) {
                      actionCell =
                        '<div class="gpn-flex">' +
                          '<code>' + esc(c.Receipt_No || 'PAID') + '</code>' +
                          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnPrintCycRcpt" data-cidx="' + idx + '">🖨️ Receipt</button>' +
                          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnRevCycRow" data-cidx="' + idx + '">↩ Reverse</button>' +
                        '</div>';
                    }
                    return (
                      '<tr><td><strong>' + esc(c.Cycle_Label) + '</strong>' + (c.Paid_At ? '<div class="gpn-muted" style="font-size:0.72rem">Paid ' + esc(c.Paid_At) + (c.Payment_Mode ? ' (' + esc(c.Payment_Mode) + ')' : '') + '</div>' : '') + '</td>' +
                      '<td>' + esc(c.Due_Date) + '</td>' +
                      '<td>' + formatINR(c.Cycle_Fee) + '</td>' +
                      '<td>' + statusBadge(c.Payment_Status) + '</td>' +
                      '<td>' + actionCell + '</td></tr>'
                    );
                  }).join('') +
                  '</tbody></table></div>'
                : empty(isOnlineOnly ? 'Online-only student (₹0 GPN Center Fee).' : 'No fee cycles generated yet. Click "Collect Current Cycle" to record payment.')) +
            '</div>';

          const lqp = pane.querySelector('#btnLedgerQuickPay');
          if (lqp) lqp.addEventListener('click', () => { closeModal(true); openQuickPayModal(s, null, unpaidCycles, 'fees'); });
          pane.querySelectorAll('.btnPayCycRow').forEach((btn) => {
            btn.addEventListener('click', () => {
              const cyc = d.fees.cycles[Number(btn.dataset.cidx)];
              closeModal(true);
              openQuickPayModal(s, cyc, null, 'fees');
            });
          });
          pane.querySelectorAll('.btnPrintCycRcpt').forEach((btn) => {
            btn.addEventListener('click', () => {
              const cyc = d.fees.cycles[Number(btn.dataset.cidx)];
              if (cyc) printFeeReceiptPdf(s, cyc);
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
            '<div class="gpn-card gpn-mb" style="padding:12px">' +
              '<div class="gpn-between"><strong>🛒 E-Store Purchases (' + d.orders.length + ')</strong>' +
              (d.linkedCustomerId ? '<span class="gpn-badge gpn-badge-info">Linked ' + esc(d.linkedCustomerId) + '</span>' : '') + '</div>' +
              (d.orders.length
                ? '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Order ID</th><th>Date</th><th>Item(s)</th><th>Paid</th><th>Status</th></tr></thead><tbody>' +
                  d.orders.map((o) =>
                    '<tr><td><code>' + esc(o.Order_ID) + '</code></td>' +
                    '<td>' + esc(o.Order_Date) + '</td>' +
                    '<td>' + esc(o.Product_Name) + '</td>' +
                    '<td><strong>' + formatINR(o.Amount_Paid) + '</strong></td>' +
                    '<td>' + statusBadge(o.Status) + '</td></tr>'
                  ).join('') +
                  '</tbody></table></div>'
                : '<div class="gpn-mt-sm">' + empty('No E-Store purchases recorded for this student yet.') + '</div>') +
            '</div>' +

            '<div class="gpn-card" style="padding:12px">' +
              '<div class="gpn-between"><strong>💳 Online Exam Wallet</strong><span class="gpn-badge gpn-badge-info">' + formatINR(d.wallet.balance) + ' • ' + esc(d.wallet.status) + '</span></div>' +
              (d.wallet.ledger.length
                ? '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Balance</th><th>Reason</th></tr></thead><tbody>' +
                  d.wallet.ledger.slice(0, 15).map((w) =>
                    '<tr><td>' + esc(w.Date || (w.created_at ? String(w.created_at).slice(0, 10) : '-')) + '</td>' +
                    '<td>' + esc(w.Type || w.txn_type || '-') + '</td>' +
                    '<td><strong>' + formatINR(w.Amount ?? w.amount ?? 0) + '</strong></td>' +
                    '<td>' + formatINR(w.After_Balance ?? w.balance_after ?? 0) + '</td>' +
                    '<td>' + esc(w.Reason || w.reason || '-') + '</td></tr>'
                  ).join('') +
                  '</tbody></table></div>'
                : '<div class="gpn-muted gpn-mt-sm" style="font-size:0.8rem">No wallet transactions recorded yet.</div>') +
            '</div>';
        }
      }

      body.querySelectorAll('.gpn-s360-tab').forEach((tb) => {
        tb.addEventListener('click', () => {
          activePopupTab = tb.dataset.ptab;
          body.querySelectorAll('.gpn-s360-tab').forEach((x) => x.classList.toggle('active', x === tb));
          renderPopupPane();
        });
      });

      body.querySelector('#s360Sess').addEventListener('change', (e) => openUnifiedStudentPopup(s, activePopupTab, e.target.value));
      body.querySelector('#btn360Print').addEventListener('click', () => {
        const html =
          '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN"><div><h2>Guided Path Noida — Student 360° Summary</h2><div class="meta">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ') • ' + esc(s.Class) + ' • Session: ' + esc(d.sessionFilter) + ' • ' + esc(d.generatedAt) + '</div></div></div></div>' +
          '<div class="box"><strong>Attendance:</strong> ' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' (' + d.attendance.percentage + '%) &nbsp;|&nbsp; <strong>GPN Center Fees Paid:</strong> ' + formatINR(d.fees.paidTotal) + ' (Pending: ' + formatINR(d.fees.pendingTotal) + ') &nbsp;|&nbsp; <strong>Wallet:</strong> ' + formatINR(d.wallet.balance) + '</div>' +
          '<div class="box"><h3>Academic Scores</h3><table><thead><tr><th>Mode</th><th>Test</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          d.offlineScores.concat(d.onlineResults).map((x) => '<tr><td>' + esc(x.Mode) + '</td><td>' + esc(x.Test_Title) + '</td><td>' + esc(x.Marks_Obtained) + '/' + esc(x.Max_Marks) + '</td><td>' + esc(x.Percentage) + '%</td></tr>').join('') +
          '</tbody></table></div>' +
          (d.badges.length ? '<div class="box"><h3>Badges &amp; Remarks</h3><ul>' + d.badges.map((b) => '<li><strong>' + esc(b.Title) + '</strong>: ' + esc(b.Message) + '</li>').join('') + '</ul></div>' : '') +
          (d.orders.length ? '<div class="box"><h3>E-Store Purchases</h3><table><thead><tr><th>Order</th><th>Date</th><th>Item</th><th>Paid</th></tr></thead><tbody>' + d.orders.map((o) => '<tr><td>' + esc(o.Order_ID) + '</td><td>' + esc(o.Order_Date) + '</td><td>' + esc(o.Product_Name) + '</td><td>' + formatINR(o.Amount_Paid) + '</td></tr>').join('') + '</tbody></table></div>' : '');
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

      let lateCnt = 0, dueCnt = 0, paidCnt = 0;
      filteredList.forEach((s) => {
        const k = getStudentFeeMeta(s).key;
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
          const fm = getStudentFeeMeta(s);
          const serialNo = start + idx + 1;
          const isOnlineOnly = fm.isOnline;
          const phone = s.Parent_Phone || s.Parent_WhatsApp || '-';
          const feeChip = isOnlineOnly ? 'Online' : (formatINR(s.Monthly_Fee) + '/mo');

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
                '<span>Joined: ' + esc(s.DOJ || '-') + '</span>' +
                '<span class="sep">·</span>' +
                '<span class="phone-num">📞 ' + esc(phone) + '</span>' +
                '<span class="sep">·</span>' +
                '<span>' + esc(feeChip) + (s.Batch_Name ? ' · ' + esc(s.Batch_Name) : '') + '</span>' +
              '</div>' +

              '<div class="gpn-sc-actions">' +
                statusPillHtml +
                (!isOnlineOnly && !fm.isPaid
                  ? '<button type="button" class="gpn-sc-pill gpn-sc-pill-pay btnRowPay" data-id="' + esc(s.Student_ID) + '">Mark Paid</button>'
                  : '') +
                (!isOnlineOnly && fm.isPaid && !fm.isWaived && s.Fee_Receipt_ID
                  ? '<button type="button" class="gpn-sc-pill gpn-sc-pill-pay btnRowReceipt" data-id="' + esc(s.Student_ID) + '">🖨️ Receipt</button>'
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
          '<span class="gpn-muted" style="font-size:0.78rem">Showing ' + (start + 1) + '–' + Math.min(start + slice.length, filteredList.length) + ' of ' + filteredList.length + ' • Tap any card for 360° profile • Tap ✓ Paid to undo a wrong entry</span>' +
          '<div class="gpn-flex" style="gap:6px">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="pgPrev"' + (currentPage <= 1 ? ' disabled' : '') + '>← Prev</button>' +
            '<span class="gpn-badge gpn-badge-info">' + currentPage + ' / ' + totalPages + '</span>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="pgNext"' + (currentPage >= totalPages ? ' disabled' : '') + '>Next →</button>' +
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
          if (st) printFeeReceiptPdf(st, null);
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
          openHardDeleteModal(btn.dataset.id, fetchStudents);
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
        selToggle.textContent = selectMode ? '✕ Cancel Select' : '☑ Select';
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
          if (selToggle) selToggle.textContent = '☑ Select';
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
          : '<div class="gpn-form-row gpn-mt-sm"><div class="gpn-field"><label>Paid Till Month (Optional Migration)</label><input class="gpn-input" id="msPaidTill" placeholder="e.g. Oct-2026"></div>' +
            '<div class="gpn-field"><label>Or Keep Unpaid Months</label><input class="gpn-input" id="msUnpaidM" placeholder="e.g. 1 or Nov-2026"></div></div>' +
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
                    esc(m.displayName) + ' <span class="gpn-sc-id">' + esc(m.badgeLabel || m.accountId) + '</span> ' + matchedTags +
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

      const pt = normalizePaidTillMonth(document.getElementById('msPaidTill').value);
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
      const bf = cr.migrationBackfill && cr.migrationBackfill.migrated ? cr.migrationBackfill : null;
      closeModal(true);
      if (onSaved) onSaved();

      openModal('✅ Student Registered — ' + cr.Student_ID,
        '<div class="gpn-alert gpn-alert-ok"><strong>' + esc(payload.Student_Name) + '</strong> registered cleanly!</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><tbody>' +
          '<tr><th>Student ID</th><td><strong>' + esc(cr.Student_ID) + '</strong></td></tr>' +
          '<tr><th>Student One-Time Code</th><td><strong>' + esc(cr.Onboarding_Temp_PW || cr.Default_Password) + '</strong></td></tr>' +
          (cr.Parent ? '<tr><th>Parent ID</th><td><strong>' + esc(cr.Parent.parentId) + '</strong>' + (cr.Parent.created ? ' (New)' : ' (Linked Existing)') + '</td></tr>' : '') +
          (cr.Parent && cr.Parent.tempPassword ? '<tr><th>Parent One-Time Code</th><td><strong>' + esc(cr.Parent.tempPassword) + '</strong></td></tr>' : '') +
          (bf ? '<tr><th>Mid-Season Backfill</th><td>' + esc(bf.paidCount || 0) + ' PAID (MIGRATED) • ' + esc(bf.unpaidCount || 0) + ' UNPAID</td></tr>' : '') +
        '</tbody></table></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnNewStWk">📄 Print 3-Way Welcome Kit PDF</button>' +
        '</div>',
        { size: 'sm' }
      );
      document.getElementById('btnNewStWk').addEventListener('click', () => openWelcomeKitLocal(cr.Student_ID, payload.Student_Name));
    });
  }

  /* ---- Standalone 360° Helper (used by Flow 3 Lookup match button) ---- */
  async function openStudent360Modal(studentId, sessionLabel) {
    openModal('👁 Student 360° Profile — ' + studentId, loading('Loading complete 360° history...'), { size: 'lg' });
    const res = await GPN.api('master.students.summary360', { studentId, sessionLabel: sessionLabel || 'ALL' });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!res.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }

    const d = normalizeSummary360(res.data, { Student_ID: studentId });
    const s = d.student;
    const pr = d.parent;

    body.innerHTML =
      '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap">' +
        '<div><strong style="font-size:1.08rem;color:#7DD3FC">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ')</strong>' +
        (d.linkedCustomerId ? ' <span class="gpn-badge gpn-badge-info">Linked E-Store: ' + esc(d.linkedCustomerId) + '</span>' : '') +
        '<div class="gpn-muted">' + esc(s.Class) + ' • ' + esc(s.Mode) + ' • DOJ: ' + esc(s.DOJ || '-') + ' • Parent: ' + esc(pr ? (pr.Parent_Name + ' (' + pr.Parent_ID + ')') : (s.Father_Name || '-')) + '</div></div>' +
        '<div class="gpn-flex">' +
          '<select class="gpn-select" id="s360Sess" style="max-width:130px"><option value="ALL">All Sessions</option>' +
            d.availableSessions.map((ss) => '<option value="' + esc(ss) + '"' + (d.sessionFilter === ss ? ' selected' : '') + '>' + esc(ss) + '</option>').join('') +
          '</select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btn360Print">🖨️ Print 360° PDF</button>' +
        '</div></div>' +

      '<div class="gpn-grid gpn-grid-4 gpn-mb">' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(d.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' days</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">GPN Center Fees</div><div class="gpn-kpi-value">' + formatINR(d.fees.paidTotal) + '</div><div class="gpn-kpi-sub">Pending: ' + formatINR(d.fees.pendingTotal) + '</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value">' + formatINR(d.wallet.balance) + '</div><div class="gpn-kpi-sub">' + esc(d.wallet.status) + '</div></div>' +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Tests &amp; Orders</div><div class="gpn-kpi-value">' + (d.offlineScores.length + d.onlineResults.length) + '</div><div class="gpn-kpi-sub">Badges: ' + d.badges.length + ' • Orders: ' + d.orders.length + '</div></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mb" style="padding:12px"><strong>Offline Tests (' + d.offlineScores.length + ') &amp; Online Exams (' + d.onlineResults.length + ')</strong>' +
      '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Mode</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
      d.offlineScores.concat(d.onlineResults).map((x) => '<tr><td>' + esc(x.Mode) + '</td><td>' + esc(x.Test_Title) + '</td><td>' + esc(x.Test_Type) + '</td><td>' + esc(x.Marks_Obtained) + '/' + esc(x.Max_Marks) + '</td><td><strong>' + esc(x.Percentage) + '%</strong></td></tr>').join('') +
      '</tbody></table></div></div>' +

      '<div class="gpn-card" style="padding:12px"><strong>Fee Cycles (' + d.fees.cycles.length + ')</strong>' +
      '<div class="gpn-table-wrap gpn-mt-sm"><table class="gpn-table"><thead><tr><th>Cycle</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' +
      d.fees.cycles.map((c, idx) => '<tr><td>' + esc(c.Cycle_Label) + '</td><td>' + esc(c.Due_Date) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + statusBadge(c.Payment_Status) + '</td><td>' + (c.Payment_Status === 'PAID' ? '<div class="gpn-flex"><code>' + esc(c.Receipt_No || 'PAID') + '</code><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnSt360Rcpt" data-cidx="' + idx + '">🖨️ Receipt</button></div>' : esc(c.Receipt_No || '-')) + '</td></tr>').join('') +
      '</tbody></table></div></div>';

    body.querySelectorAll('.btnSt360Rcpt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cyc = d.fees.cycles[Number(btn.dataset.cidx)];
        if (cyc) printFeeReceiptPdf(s, cyc);
      });
    });
    body.querySelector('#s360Sess').addEventListener('change', (e) => openStudent360Modal(studentId, e.target.value));
    body.querySelector('#btn360Print').addEventListener('click', () => {
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN"><div><h2>Guided Path Noida — Student 360° Summary</h2><div class="meta">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ') • ' + esc(s.Class) + ' • Session: ' + esc(d.sessionFilter) + ' • ' + esc(d.generatedAt) + '</div></div></div></div>' +
        '<div class="box"><strong>Attendance:</strong> ' + d.attendance.presentDays + '/' + d.attendance.totalDays + ' (' + d.attendance.percentage + '%) &nbsp;|&nbsp; <strong>Fees Paid:</strong> ' + formatINR(d.fees.paidTotal) + ' (Pending: ' + formatINR(d.fees.pendingTotal) + ') &nbsp;|&nbsp; <strong>Wallet:</strong> ' + formatINR(d.wallet.balance) + '</div>' +
        '<div class="box"><h3>Academic Scores</h3><table><thead><tr><th>Mode</th><th>Test</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
        d.offlineScores.concat(d.onlineResults).map((x) => '<tr><td>' + esc(x.Mode) + '</td><td>' + esc(x.Test_Title) + '</td><td>' + esc(x.Marks_Obtained) + '/' + esc(x.Max_Marks) + '</td><td>' + esc(x.Percentage) + '%</td></tr>').join('') +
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
   * TAB 1B: OFFLINE ADMISSION APPLICATIONS (FULL EDIT + PARENT SYNC + APPROVAL)
   * ========================================================================== */
  async function loadParentsCacheForAdmissions() {
    const res = await GPN.api('master.parents.list', {}, { silentAuthRedirect: true });
    const rows = (res && res.ok && res.data && Array.isArray(res.data.parents)) ? res.data.parents : [];
    return rows.map((p) => ({
      parentId: p.Parent_ID || p.parent_id || '',
      fullName: p.Parent_Name || p.full_name || '',
      phone: cleanPhone10(p.Parent_Phone || p.parent_phone || ''),
      whatsapp: cleanPhone10(p.Parent_WhatsApp || p.parent_whatsapp || p.Parent_Phone || p.parent_phone || ''),
      email: String(p.Parent_Email || p.email || '').trim().toLowerCase(),
      linkedStudents: p.Linked_Student_IDs || '',
      status: String(p.Parent_Status || p.status || 'ACTIVE').toUpperCase()
    })).filter((p) => p.parentId);
  }

  async function renderAdmissionsTab(el, isSuper, lookups, onCountUpdated) {
    let statusFilter = 'PENDING';
    let lastApps = [];
    let lastCounts = { pending: 0, enrolled: 0, rejected: 0, total: 0 };
    const FORM_PUBLIC_URL = 'https://my.guidedpathnoida.in/admission.html';

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header" style="margin-bottom:10px">' +
          '<h3 class="gpn-card-title">📝 Offline Admission Applications</h3>' +
          '<div class="gpn-flex" style="gap:6px;flex-wrap:wrap">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnAdmConfig">⚙️ Form Settings</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnAdmCopyUrl">🔗 Copy Form Link</button>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./admission.html" target="_blank" rel="noopener noreferrer">👁 Open Form</a>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnAdmRefresh">↻ Refresh</button>' +
          '</div></div>' +

        '<div class="gpn-adm-subbar">' +
          '<div class="gpn-adm-pills" id="admStatusPills">' +
            '<button type="button" class="gpn-adm-pillbtn active" data-st="PENDING">⏳ Pending (<span id="admCntPend">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="ENROLLED">✅ Enrolled (<span id="admCntEnr">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="REJECTED">✕ Rejected (<span id="admCntRej">0</span>)</button>' +
            '<button type="button" class="gpn-adm-pillbtn" data-st="ALL">All (<span id="admCntAll">0</span>)</button>' +
          '</div>' +
          '<input class="gpn-input" id="fAdmSearch" placeholder="Search AD-ID, student, father, phone, school..." style="max-width:270px">' +
        '</div>' +

        '<div id="admListWrap">' + skeletonCards(2) + '</div>' +
      '</div>';

    const wrap = el.querySelector('#admListWrap');

    function updateCountsUI(c) {
      lastCounts = c || { pending: 0, enrolled: 0, rejected: 0, total: 0 };
      const setTxt = (id, v) => { const n = el.querySelector('#' + id); if (n) n.textContent = String(Number(v || 0)); };
      setTxt('admCntPend', lastCounts.pending);
      setTxt('admCntEnr', lastCounts.enrolled);
      setTxt('admCntRej', lastCounts.rejected);
      setTxt('admCntAll', lastCounts.total);
      if (typeof onCountUpdated === 'function') onCountUpdated(lastCounts.pending);
    }

    async function loadAdmissions() {
      wrap.innerHTML = skeletonCards(2);
      const q = el.querySelector('#fAdmSearch').value.trim();
      const r = await GPN.api('admissions.list', { status: statusFilter, search: q });
      if (!r.ok) {
        wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not load admission applications.') + '</div>';
        return;
      }
      const d = r.data || {};
      lastApps = Array.isArray(d.applications) ? d.applications : [];
      if (d.counts) updateCountsUI(d.counts);

      if (!lastApps.length) {
        wrap.innerHTML = empty(
          statusFilter === 'PENDING'
            ? 'No pending offline admission applications right now.'
            : 'No admission applications match the selected filter.'
        );
        return;
      }

      wrap.innerHTML = lastApps.map((a) => {
        const st = String(a.status || 'PENDING').toUpperCase();
        const stCls = st === 'ENROLLED' ? 'st-enrolled' : (st === 'REJECTED' ? 'st-rejected' : 'st-pending');
        const wa = waHref(a.parent_whatsapp || a.parent_phone);
        const flags = [];

        if (st === 'PENDING' && a.matchedParent) {
          flags.push(
            '<span class="gpn-adm-flag is-sib">👪 Sibling Match: ' + esc(a.matchedParent.parentId) + ' (' + esc(a.matchedParent.fullName) + ')' +
            (a.matchedParent.linkedList ? (' · Linked: ' + esc(a.matchedParent.linkedList)) : '') + '</span>'
          );
        }
        if (st === 'PENDING' && a.is_sibling_claim) {
          flags.push('<span class="gpn-adm-flag is-info">✓ Parent Marked Sibling</span>');
        }
        if (st === 'PENDING' && a.emailMismatch && a.matchedParent) {
          flags.push(
            '<span class="gpn-adm-flag is-warn">⚠ Email Differs: Form (' + esc(a.parent_email) + ') vs ' + esc(a.matchedParent.parentId) + ' (' + esc(a.matchedParent.email) + ')</span>'
          );
        }
        if (st === 'PENDING' && a.duplicateStudent) {
          flags.push(
            '<span class="gpn-adm-flag is-dup">🚨 Possible Duplicate: ' + esc(a.duplicateStudent.studentId) + ' (' + esc(a.duplicateStudent.className) + ' · ' + esc(a.duplicateStudent.mode) + ')</span>'
          );
        }
        if (st === 'PENDING' && a.matchedCustomer) {
          flags.push(
            '<span class="gpn-adm-flag is-info">🛒 E-Store Customer: ' + esc(a.matchedCustomer.customerId) + '</span>'
          );
        }
        if (st === 'ENROLLED' && a.enrolled_student_id) {
          flags.push(
            '<span class="gpn-adm-flag is-sib">✅ Enrolled → ' + esc(a.enrolled_student_id) + (a.enrolled_parent_id ? (' · Parent ' + esc(a.enrolled_parent_id)) : '') + '</span>'
          );
        }
        if (st === 'REJECTED' && a.rejection_reason) {
          flags.push(
            '<span class="gpn-adm-flag is-dup">✕ Rejected: ' + esc(a.rejection_reason) + '</span>'
          );
        }

        return (
          '<div class="gpn-adm-card ' + stCls + '">' +
            '<div class="gpn-sc-top">' +
              '<div class="gpn-sc-title">' +
                '<span class="gpn-sc-id">' + esc(a.application_id) + '</span>' +
                '<span class="gpn-sc-name">' + esc(a.student_name) + '</span>' +
                statusBadge(st) +
              '</div>' +
              '<div class="gpn-sc-right">' +
                '<span class="gpn-muted" style="font-size:0.75rem;white-space:nowrap">' + esc(a.session_label || '') + ' · ' + esc(a.submitted_display || '') + '</span>' +
              '</div>' +
            '</div>' +

            '<div class="gpn-sc-meta">' +
              '<span><strong>' + esc(a.class_name) + '</strong> (' + esc(a.board) + ')</span>' +
              '<span class="sep">·</span>' +
              '<span>' + esc(a.gender) + ' · DOB: ' + esc(a.dob_display || '-') + '</span>' +
              '<span class="sep">·</span>' +
              '<span>' + esc(a.language_pref || 'English') + '</span>' +
              '<span class="sep">·</span>' +
              '<span>🏫 ' + esc(a.school_name) + '</span>' +
            '</div>' +

            '<div class="gpn-sc-meta" style="margin-top:4px">' +
              '<span>Father: <strong style="color:#E2E8F0">' + esc(a.father_name) + '</strong> · Mother: ' + esc(a.mother_name) + '</span>' +
              '<span class="sep">·</span>' +
              '<span class="phone-num">📞 ' + esc(a.parent_phone) + '</span>' +
              (wa ? '<a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 7px;min-height:22px;font-size:0.71rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') +
              (a.parent_email ? '<span class="sep">·</span><span>✉ ' + esc(a.parent_email) + '</span>' : '') +
            '</div>' +

            (a.queries
              ? '<div class="gpn-muted" style="font-size:0.78rem;margin-top:6px;padding:6px 9px;border-radius:4px;background:rgba(5,15,32,0.72);border-left:2px solid #38BDF8"><strong>Parent Query:</strong> ' + esc(a.queries) + '</div>'
              : '') +

            (flags.length ? '<div class="gpn-adm-flags">' + flags.join('') + '</div>' : '') +

            '<div class="gpn-sc-actions">' +
              (st === 'PENDING'
                ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnAdmApprove" data-id="' + esc(a.application_id) + '">✓ Approve &amp; Enroll</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnAdmEdit" data-id="' + esc(a.application_id) + '">✏ Edit Form</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">👁 Full Details</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnAdmReject" data-id="' + esc(a.application_id) + '">✕ Reject</button>'
                : '') +
              (st === 'ENROLLED'
                ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnAdmWk" data-sid="' + esc(a.enrolled_student_id) + '" data-name="' + esc(a.student_name) + '">📄 Welcome Kit PDF</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnAdm360" data-sid="' + esc(a.enrolled_student_id) + '">👁 360° Profile</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">📋 Application Slip</button>'
                : '') +
              (st === 'REJECTED'
                ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnAdmView" data-id="' + esc(a.application_id) + '">👁 Full Details</button>'
                : '') +
              (isSuper && st !== 'ENROLLED'
                ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnAdmDel" data-id="' + esc(a.application_id) + '" title="Delete spam/test entry">🗑</button>'
                : '') +
            '</div>' +
          '</div>'
        );
      }).join('');

      wrap.querySelectorAll('.btnAdmApprove').forEach((b) => {
        b.addEventListener('click', () => {
          const app = lastApps.find((x) => x.application_id === b.dataset.id);
          if (app) openApproveAdmissionModal(app, lookups, loadAdmissions);
        });
      });

      wrap.querySelectorAll('.btnAdmEdit').forEach((b) => {
        b.addEventListener('click', () => {
          const app = lastApps.find((x) => x.application_id === b.dataset.id);
          if (app) openEditAdmissionModal(app, loadAdmissions);
        });
      });

      wrap.querySelectorAll('.btnAdmView').forEach((b) => {
        b.addEventListener('click', () => {
          const app = lastApps.find((x) => x.application_id === b.dataset.id);
          if (app) openAdmissionDetailsModal(app, loadAdmissions);
        });
      });

      wrap.querySelectorAll('.btnAdmReject').forEach((b) => {
        b.addEventListener('click', () => {
          const app = lastApps.find((x) => x.application_id === b.dataset.id);
          if (app) openRejectAdmissionModal(app, loadAdmissions);
        });
      });

      wrap.querySelectorAll('.btnAdmWk').forEach((b) => {
        b.addEventListener('click', () => {
          if (b.dataset.sid) openWelcomeKitLocal(b.dataset.sid, b.dataset.name || b.dataset.sid);
        });
      });

      wrap.querySelectorAll('.btnAdm360').forEach((b) => {
        b.addEventListener('click', () => {
          if (b.dataset.sid) openStudent360Modal(b.dataset.sid);
        });
      });

      wrap.querySelectorAll('.btnAdmDel').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Application ' + b.dataset.id + '?', 'Permanently removes this non-enrolled admission entry (spam/test cleanup).', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const dr = await GPN.api('admissions.delete', { applicationId: b.dataset.id, confirmText: 'DELETE' });
          if (dr.ok) { toast('Application ' + b.dataset.id + ' deleted.', 'ok'); loadAdmissions(); }
          else toast(dr.error || 'Delete failed.', 'err');
        });
      });
    }

    el.querySelectorAll('#admStatusPills .gpn-adm-pillbtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.st;
        el.querySelectorAll('#admStatusPills .gpn-adm-pillbtn').forEach((b) => b.classList.toggle('active', b === btn));
        loadAdmissions();
      });
    });

    let admSearchT = null;
    el.querySelector('#fAdmSearch').addEventListener('input', () => {
      clearTimeout(admSearchT);
      admSearchT = setTimeout(loadAdmissions, 220);
    });
    el.querySelector('#btnAdmRefresh').addEventListener('click', loadAdmissions);
    el.querySelector('#btnAdmConfig').addEventListener('click', openAdmissionConfigModal);
    el.querySelector('#btnAdmCopyUrl').addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(FORM_PUBLIC_URL);
          toast('Copied: ' + FORM_PUBLIC_URL, 'ok');
          return;
        }
      } catch (e) {}
      window.prompt('Copy Admission Form URL:', FORM_PUBLIC_URL);
    });

    loadAdmissions();
  }

  function openAdmissionDetailsModal(app, onUpdated) {
    const a = app || {};
    const wa = waHref(a.parent_whatsapp || a.parent_phone);
    const isPending = String(a.status || '').toUpperCase() === 'PENDING';
    openModal('📋 Admission Application — ' + a.application_id,
      '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap">' +
        '<div class="gpn-flex" style="gap:6px;flex-wrap:wrap">' +
          statusBadge(a.status) +
          '<span class="gpn-badge gpn-badge-info">Session ' + esc(a.session_label || '-') + '</span>' +
          '<span class="gpn-badge gpn-badge-info">Submitted ' + esc(a.submitted_display || '-') + '</span>' +
          (a.enrolled_student_id ? '<span class="gpn-badge gpn-badge-ok">Student ' + esc(a.enrolled_student_id) + '</span>' : '') +
        '</div>' +
        '<div class="gpn-flex" style="gap:6px">' +
          (isPending ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnDetEditAdm">✏ Edit Fields</button>' : '') +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnPrintAdmDetailPdf">🖨️ Print Slip PDF</button>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-stu-detail-grid">' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">1. Student Name</div><div class="gpn-stu-kv-v">' + esc(a.student_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">5 &amp; 6. Sex &amp; DOB</div><div class="gpn-stu-kv-v">' + esc(a.gender) + ' · ' + esc(a.dob_display || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">2. Father / Guardian</div><div class="gpn-stu-kv-v">' + esc(a.father_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">3. Mother Name</div><div class="gpn-stu-kv-v">' + esc(a.mother_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">4. Father Occupation</div><div class="gpn-stu-kv-v">' + esc(a.father_occupation || '-') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">7. School Name</div><div class="gpn-stu-kv-v">' + esc(a.school_name) + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">8 &amp; 9. Class &amp; Board</div><div class="gpn-stu-kv-v">' + esc(a.class_name) + ' (' + esc(a.board) + ')</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">10. Language Preference</div><div class="gpn-stu-kv-v">' + esc(a.language_pref || 'English') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">11. Mobile / WhatsApp</div><div class="gpn-stu-kv-v">' + esc(a.parent_phone) + (a.parent_whatsapp && a.parent_whatsapp !== a.parent_phone ? (' · WA: ' + esc(a.parent_whatsapp)) : '') + (wa ? ' <a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 6px;min-height:20px;font-size:0.7rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</div></div>' +
        '<div class="gpn-stu-kv"><div class="gpn-stu-kv-k">12. Email</div><div class="gpn-stu-kv-v" style="font-size:0.8rem">' + esc(a.parent_email || '-') + '</div></div>' +
        '<div class="gpn-stu-kv" style="grid-column:1/-1"><div class="gpn-stu-kv-k">13. Current Address</div><div class="gpn-stu-kv-v" style="font-size:0.84rem">' + esc(a.current_address || '-') + '</div></div>' +
        '<div class="gpn-stu-kv" style="grid-column:1/-1"><div class="gpn-stu-kv-k">14. Other Queries</div><div class="gpn-stu-kv-v" style="font-size:0.84rem">' + esc(a.queries || 'None') + '</div></div>' +
      '</div>' +
      (a.admin_notes ? '<div class="gpn-muted" style="font-size:0.8rem"><strong>Admin Notes:</strong> ' + esc(a.admin_notes) + '</div>' : '') +
      (a.rejection_reason ? '<div class="gpn-alert gpn-alert-err" style="font-size:0.8rem"><strong>Rejection Reason:</strong> ' + esc(a.rejection_reason) + ' (' + esc(a.reviewed_by || '') + ' · ' + esc(a.reviewed_display || '') + ')</div>' : ''),
      { size: 'lg' }
    );

    const btnEd = document.getElementById('btnDetEditAdm');
    if (btnEd) {
      btnEd.addEventListener('click', () => {
        closeModal(true);
        openEditAdmissionModal(a, onUpdated);
      });
    }

    const btnPdf = document.getElementById('btnPrintAdmDetailPdf');
    if (btnPdf) {
      btnPdf.addEventListener('click', () => {
        const html =
          '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN"><div><h2>Guided Path Noida — Admission Application Record</h2>' +
          '<div class="meta">Application ID: <strong>' + esc(a.application_id) + '</strong> • Session ' + esc(a.session_label || '') + ' • Submitted: ' + esc(a.submitted_display || '') + ' • Status: ' + esc(a.status) + '</div></div></div></div>' +
          '<div class="box"><h3>Personal &amp; Academic Details</h3><table><tbody>' +
            '<tr><th>Student Name</th><td><strong>' + esc(a.student_name) + '</strong></td><th>Sex / DOB</th><td>' + esc(a.gender) + ' · ' + esc(a.dob_display || '-') + '</td></tr>' +
            '<tr><th>Father / Guardian</th><td>' + esc(a.father_name) + '</td><th>Mother Name</th><td>' + esc(a.mother_name) + '</td></tr>' +
            '<tr><th>Father Occupation</th><td>' + esc(a.father_occupation || '-') + '</td><th>School</th><td>' + esc(a.school_name) + '</td></tr>' +
            '<tr><th>Class / Board</th><td>' + esc(a.class_name) + ' (' + esc(a.board) + ')</td><th>Language</th><td>' + esc(a.language_pref || 'English') + '</td></tr>' +
            '<tr><th>Mobile / WhatsApp</th><td>' + esc(a.parent_phone) + (a.parent_whatsapp && a.parent_whatsapp !== a.parent_phone ? (' / WA ' + esc(a.parent_whatsapp)) : '') + '</td><th>Email</th><td>' + esc(a.parent_email || '-') + '</td></tr>' +
            '<tr><th>Address</th><td colspan="3">' + esc(a.current_address || '-') + '</td></tr>' +
            (a.queries ? '<tr><th>Queries</th><td colspan="3">' + esc(a.queries) + '</td></tr>' : '') +
          '</tbody></table></div>';
        printPureWhitePdf('Admission Application — ' + a.application_id, html);
      });
    }
  }

  /* ---- Full 14-Field Admin Edit Modal for Pending Admission Applications ---- */
  async function openEditAdmissionModal(app, onSaved) {
    const a = app || {};
    openModal('✏ Edit Admission Form — ' + a.application_id, loading('Loading application editor & existing parents...'), { size: 'lg' });
    const parentsList = await loadParentsCacheForAdmissions();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const dobIso = String(a.dob_iso || (a.dob ? String(a.dob).slice(0, 10) : '')).slice(0, 10);
    const matchedPid = (a.matchedParent && a.matchedParent.parentId) ? a.matchedParent.parentId : '';
    const parentOpts = '<option value="">-- Do Not Sync / Keep Typed Contact Details --</option>' +
      parentsList.map((pr) =>
        '<option value="' + esc(pr.parentId) + '"' + (pr.parentId === matchedPid ? ' selected' : '') + '>' +
          esc(pr.parentId) + ' — ' + esc(pr.fullName) + ' (' + esc(pr.phone) + (pr.email ? (' · ' + esc(pr.email)) : '') + ')' +
        '</option>'
      ).join('');

    body.innerHTML =
      '<div class="gpn-alert gpn-alert-info" style="margin-top:0;font-size:0.82rem">' +
        'Fix typos (e.g. missing spaces in names, wrong Date of Birth, or alternate parent email) before approving. Selecting an existing Parent ID below automatically syncs their permanent Mobile, WhatsApp &amp; Email.' +
      '</div>' +

      '<form id="frmAdmEdit">' +
        '<div class="gpn-field gpn-mb">' +
          '<label>👪 Sync Permanent Contact from Existing Parent ID (Optional)</label>' +
          '<div class="gpn-flex" style="gap:8px;flex-wrap:wrap">' +
            '<select class="gpn-select" id="aeLinkParent" style="flex:1 1 260px">' + parentOpts + '</select>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAeSyncParent">↻ Sync Permanent Email &amp; Phone</button>' +
          '</div>' +
          '<div id="aeSyncNote" class="gpn-muted" style="font-size:0.75rem;margin-top:4px"></div>' +
        '</div>' +

        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>1. Student Full Name *</label><input class="gpn-input" id="aeName" value="' + esc(a.student_name || '') + '" required></div>' +
          '<div class="gpn-field"><label>2. Father / Guardian Name *</label><input class="gpn-input" id="aeFather" value="' + esc(a.father_name || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>3. Mother Name *</label><input class="gpn-input" id="aeMother" value="' + esc(a.mother_name || '') + '" required></div>' +
          '<div class="gpn-field"><label>4. Father Occupation</label><input class="gpn-input" id="aeOcc" value="' + esc(a.father_occupation || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>5. Sex *</label><select class="gpn-select" id="aeGender" required>' +
            ['Boy', 'Girl'].map((g) => '<option value="' + g + '"' + (a.gender === g ? ' selected' : '') + '>' + g + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>6. Date of Birth *</label><input class="gpn-input" type="date" id="aeDob" min="1995-01-01" max="2025-12-31" value="' + esc(dobIso) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>7. School Name *</label><input class="gpn-input" id="aeSchool" value="' + esc(a.school_name || '') + '" required></div>' +
          '<div class="gpn-field"><label>8. Class (Locked) *</label><select class="gpn-select" id="aeClass" required>' + classOptionsHtml(a.class_name || 'Class 10') + '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>9. Board *</label><select class="gpn-select" id="aeBoard" required>' +
            ['CBSE', 'UP Board', 'ICSE', 'NIOS'].map((bd) => '<option value="' + bd + '"' + ((a.board || 'CBSE') === bd ? ' selected' : '') + '>' + bd + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>10. Language Preference *</label><select class="gpn-select" id="aeLang" required>' +
            ['English', 'हिंदी'].map((lg) => '<option value="' + lg + '"' + ((a.language_pref || 'English') === lg ? ' selected' : '') + '>' + lg + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>11. Parent 10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aePhone" value="' + esc(a.parent_phone || '') + '" required></div>' +
          '<div class="gpn-field"><label>Alternate WhatsApp (10-Digit)</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aeWa" value="' + esc(a.parent_whatsapp || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>12. Parent Email *</label><input class="gpn-input" type="email" id="aeEmail" value="' + esc(a.parent_email || '') + '" required></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>13. Current Address *</label><textarea class="gpn-textarea" id="aeAddr" rows="2" required>' + esc(a.current_address || '') + '</textarea></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>14. Parent Queries</label><input class="gpn-input" id="aeQueries" value="' + esc(a.queries || '') + '"></div>' +
          '<div class="gpn-field"><label>Admin Notes</label><input class="gpn-input" id="aeNotes" value="' + esc(a.admin_notes || '') + '"></div>' +
        '</div>' +

        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="btnAeSave">💾 Save Corrected Form</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnAeCancel">Cancel</button>' +
        '</div>' +
      '</form>';

    const parSel = body.querySelector('#aeLinkParent');
    const syncNote = body.querySelector('#aeSyncNote');
    function applyParentContactSync(explicit) {
      const pid = parSel.value;
      const pr = parentsList.find((x) => x.parentId === pid);
      if (!pr) {
        if (syncNote) syncNote.textContent = '';
        return;
      }
      if (pr.phone) body.querySelector('#aePhone').value = pr.phone;
      if (pr.whatsapp || pr.phone) body.querySelector('#aeWa').value = pr.whatsapp || pr.phone;
      if (pr.email) body.querySelector('#aeEmail').value = pr.email;
      if (explicit && pr.fullName) body.querySelector('#aeFather').value = pr.fullName;
      if (syncNote) {
        syncNote.innerHTML = '✅ Synced permanent contact from <strong>' + esc(pr.parentId) + ' (' + esc(pr.fullName) + ')</strong>: ' +
          esc(pr.phone) + (pr.email ? (' · <code>' + esc(pr.email) + '</code>') : '') +
          (pr.linkedStudents ? (' · Linked: ' + esc(pr.linkedStudents)) : '');
      }
      if (explicit) toast('Synced permanent phone, email & father name from ' + pr.parentId, 'ok');
    }

    parSel.addEventListener('change', () => applyParentContactSync(false));
    body.querySelector('#btnAeSyncParent').addEventListener('click', () => applyParentContactSync(true));
    body.querySelector('#btnAeCancel').addEventListener('click', () => closeModal(true));

    body.querySelector('#frmAdmEdit').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ph = body.querySelector('#aePhone').value.trim();
      const wa = body.querySelector('#aeWa').value.trim();
      const em = body.querySelector('#aeEmail').value.trim().toLowerCase();
      if (!isValidPhone10(ph)) { toast('Enter a valid 10-digit Indian mobile number.', 'err'); return; }
      if (wa && !isValidPhone10(wa)) { toast('Enter a valid 10-digit WhatsApp number or leave blank.', 'err'); return; }
      if (!isLikelyEmail(em)) { toast('Enter a valid email address.', 'err'); return; }

      const btn = body.querySelector('#btnAeSave');
      btn.disabled = true;
      btn.textContent = 'Saving...';

      const r = await GPN.api('admissions.update', {
        applicationId: a.application_id,
        studentName: body.querySelector('#aeName').value.trim(),
        fatherName: body.querySelector('#aeFather').value.trim(),
        motherName: body.querySelector('#aeMother').value.trim(),
        fatherOccupation: body.querySelector('#aeOcc').value.trim(),
        gender: body.querySelector('#aeGender').value,
        dob: body.querySelector('#aeDob').value.trim(),
        schoolName: body.querySelector('#aeSchool').value.trim(),
        className: body.querySelector('#aeClass').value,
        board: body.querySelector('#aeBoard').value,
        languagePref: body.querySelector('#aeLang').value,
        parentPhone: cleanPhone10(ph),
        parentWhatsapp: wa ? cleanPhone10(wa) : cleanPhone10(ph),
        parentEmail: em,
        currentAddress: body.querySelector('#aeAddr').value.trim(),
        queries: body.querySelector('#aeQueries').value.trim(),
        adminNotes: body.querySelector('#aeNotes').value.trim()
      });

      btn.disabled = false;
      btn.textContent = '💾 Save Corrected Form';

      if (!r.ok) { toast(r.error || 'Could not save changes.', 'err'); return; }
      closeModal(true);
      toast('Application ' + a.application_id + ' updated cleanly!', 'ok');
      if (onSaved) onSaved();
    });
  }

  /* ---- Manual Approve & Enroll Modal (With Live Parent Picker + Full-Field Fix) ---- */
  async function openApproveAdmissionModal(app, lookups, onEnrolled) {
    const a = app || {};
    openModal('✓ Approve & Enroll — ' + a.application_id + ' (' + a.student_name + ')', loading('Loading enrollment form & parents directory...'), { size: 'lg' });
    const parentsList = await loadParentsCacheForAdmissions();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const dobIso = String(a.dob_iso || (a.dob ? String(a.dob).slice(0, 10) : '')).slice(0, 10);
    const matchedPid = (a.matchedParent && a.matchedParent.parentId) ? a.matchedParent.parentId : '';
    const parentOpts = '<option value="">-- New Parent / Auto-Match by Mobile --</option>' +
      parentsList.map((pr) =>
        '<option value="' + esc(pr.parentId) + '"' + (pr.parentId === matchedPid ? ' selected' : '') + '>' +
          esc(pr.parentId) + ' — ' + esc(pr.fullName) + ' (' + esc(pr.phone) + (pr.email ? (' · ' + esc(pr.email)) : '') + ')' +
        '</option>'
      ).join('');

    const batchOpts = '<option value="">-- Decoupled / Assign Later --</option>' +
      lookups.batches.map((b) => {
        const bId = b.Batch_ID || b.batch_id || '';
        const bName = b.Batch_Name || b.batch_name || '';
        const bCls = b.Class || b.class_name || '';
        return '<option value="' + esc(bName) + '" data-bid="' + esc(bId) + '">' + esc(bName) + (bCls ? ' (' + esc(bCls) + ')' : '') + '</option>';
      }).join('');
    const teacherOpts = lookups.admins.map((ad) =>
      '<option value="' + esc(ad.Admin_ID) + '"' + (ad.Admin_ID === 'T0001' ? ' selected' : '') + '>' + esc(ad.Display_Name) + ' (' + esc(ad.Admin_ID) + ')</option>'
    ).join('');

    body.innerHTML =
      '<div id="aaParentBannerWrap"></div>' +

      (a.duplicateStudent
        ? '<div class="gpn-alert gpn-alert-err" style="margin-top:0;font-size:0.83rem">' +
            '<strong>🚨 Possible Duplicate Student:</strong> <strong>' + esc(a.duplicateStudent.studentId) + '</strong> (' + esc(a.duplicateStudent.fullName) + ' · ' + esc(a.duplicateStudent.className) + ' · ' + esc(a.duplicateStudent.mode) + ' · ' + esc(a.duplicateStudent.status) + ').' +
            '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer;font-weight:700"><input type="checkbox" id="admAllowDup"> Confirm enrolling anyway (not a duplicate)</label>' +
          '</div>'
        : '') +

      '<form id="frmAdmApprove">' +
        '<div class="gpn-field gpn-mb">' +
          '<label>👪 Link to Existing Parent Account (Selecting auto-syncs permanent Phone &amp; Email)</label>' +
          '<select class="gpn-select" id="aaLinkParent">' + parentOpts + '</select>' +
        '</div>' +

        '<div id="aaEmailMismatchBox" class="gpn-hidden"></div>' +

        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Student Full Name *</label><input class="gpn-input" id="aaName" value="' + esc(a.student_name || '') + '" required></div>' +
          '<div class="gpn-field"><label>Father / Guardian Name *</label><input class="gpn-input" id="aaFather" value="' + esc(a.father_name || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Parent 10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aaPhone" value="' + esc(a.parent_phone || '') + '" required></div>' +
          '<div class="gpn-field"><label>Parent Email *</label><input class="gpn-input" type="email" id="aaEmail" value="' + esc(a.parent_email || '') + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="aaClass" required>' + classOptionsHtml(a.class_name || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label>Board *</label><select class="gpn-select" id="aaBoard">' +
            ['CBSE', 'UP Board', 'ICSE', 'NIOS'].map((bd) => '<option value="' + bd + '"' + ((a.board || 'CBSE') === bd ? ' selected' : '') + '>' + bd + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Coaching Mode *</label><select class="gpn-select" id="aaMode"><option value="OFFLINE" selected>OFFLINE</option><option value="BOTH">BOTH</option><option value="ONLINE">ONLINE (₹0)</option></select></div>' +
          '<div class="gpn-field"><label>Monthly GPN Center Fee (₹) *</label><input class="gpn-input" type="number" min="0" id="aaFee" value="0" required placeholder="e.g. 2500"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Assigned Faculty *</label><select class="gpn-select" id="aaTeacher">' + teacherOpts + '</select></div>' +
          '<div class="gpn-field"><label>Date of Joining (dd-MMM-yyyy) *</label><input class="gpn-input" id="aaDoj" value="' + esc(todayISTStr()) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Assign Batch (Optional)</label><select class="gpn-select" id="aaBatch">' + batchOpts + '</select></div>' +
          '<div class="gpn-field"><label>School Name *</label><input class="gpn-input" id="aaSchool" value="' + esc(a.school_name || '') + '" required></div>' +
        '</div>' +

        '<details class="gpn-mt-sm" style="padding:10px 12px;border-radius:4px;border:1px solid rgba(56,189,248,0.28);background:rgba(5,15,32,0.55)">' +
          '<summary style="cursor:pointer;font-weight:700;color:#7DD3FC;font-size:0.84rem">✏ Fix Personal &amp; Address Details (DOB: ' + esc(a.dob_display || dobIso || '-') + ' · ' + esc(a.gender || '-') + ' · Mother: ' + esc(a.mother_name || '-') + ')</summary>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>Date of Birth *</label><input class="gpn-input" type="date" id="aaDob" min="1995-01-01" max="2025-12-31" value="' + esc(dobIso) + '" required></div>' +
            '<div class="gpn-field"><label>Sex *</label><select class="gpn-select" id="aaGender">' +
              ['Boy', 'Girl'].map((g) => '<option value="' + g + '"' + (a.gender === g ? ' selected' : '') + '>' + g + '</option>').join('') +
            '</select></div>' +
          '</div>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>Mother Name *</label><input class="gpn-input" id="aaMother" value="' + esc(a.mother_name || '') + '" required></div>' +
            '<div class="gpn-field"><label>Father Occupation</label><input class="gpn-input" id="aaOcc" value="' + esc(a.father_occupation || '') + '"></div>' +
          '</div>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>Language Preference</label><select class="gpn-select" id="aaLang">' +
              ['English', 'हिंदी'].map((lg) => '<option value="' + lg + '"' + ((a.language_pref || 'English') === lg ? ' selected' : '') + '>' + lg + '</option>').join('') +
            '</select></div>' +
            '<div class="gpn-field"><label>Alternate WhatsApp</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="aaWa" value="' + esc(a.parent_whatsapp || a.parent_phone || '') + '"></div>' +
          '</div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Current Address *</label><textarea class="gpn-textarea" id="aaAddr" rows="2" required>' + esc(a.current_address || '') + '</textarea></div>' +
        '</details>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Paid Till Month (Optional Migration)</label><input class="gpn-input" id="aaPaidTill" placeholder="e.g. Nov-2026"></div>' +
          '<div class="gpn-field"><label>Admin Notes</label><input class="gpn-input" id="aaNotes" value="' + esc(a.admin_notes || '') + '" placeholder="Optional enrollment notes"></div>' +
        '</div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-ok" id="btnAaSubmit">✓ Confirm Approve &amp; Enroll Student</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnAaCancel">Cancel</button>' +
        '</div>' +
      '</form>';

    const parSel = body.querySelector('#aaLinkParent');
    const parBanner = body.querySelector('#aaParentBannerWrap');
    const mismatchBox = body.querySelector('#aaEmailMismatchBox');
    const phInp = body.querySelector('#aaPhone');
    const emInp = body.querySelector('#aaEmail');
    const waInp = body.querySelector('#aaWa');
    const formOriginalEmail = String(a.parent_email || '').trim().toLowerCase();

    function syncSelectedParent(userChanged) {
      const pid = parSel.value;
      const pr = parentsList.find((x) => x.parentId === pid) || null;
      if (!pr) {
        parBanner.innerHTML = '';
        mismatchBox.className = 'gpn-hidden';
        mismatchBox.innerHTML = '';
        return;
      }

      parBanner.innerHTML =
        '<div class="gpn-alert gpn-alert-ok" style="margin-top:0;font-size:0.83rem">' +
          '<strong>👪 Linked Family Account:</strong> <strong>' + esc(pr.parentId) + ' (' + esc(pr.fullName) + ')</strong> · Mobile <code>' + esc(pr.phone) + '</code>' +
          (pr.email ? (' · Permanent Email: <code>' + esc(pr.email) + '</code>') : '') +
          (pr.linkedStudents ? (' · Linked: ' + esc(pr.linkedStudents)) : '') +
        '</div>';

      // Auto-sync phone, WhatsApp & permanent email whenever Parent ID is selected
      if (pr.phone) phInp.value = pr.phone;
      if (waInp && (pr.whatsapp || pr.phone)) waInp.value = pr.whatsapp || pr.phone;
      if (pr.email) emInp.value = pr.email;

      if (pr.email && formOriginalEmail && pr.email !== formOriginalEmail) {
        mismatchBox.className = 'gpn-alert gpn-alert-warn';
        mismatchBox.style.marginTop = '0';
        mismatchBox.style.fontSize = '0.82rem';
        mismatchBox.innerHTML =
          '<strong>⚠ Email Auto-Synced to Permanent Parent Email:</strong><br>' +
          'Permanent ' + esc(pr.parentId) + ' email: <code>' + esc(pr.email) + '</code> (active in field below)<br>' +
          'Submitted form email: <code>' + esc(formOriginalEmail) + '</code>' +
          '<div class="gpn-field gpn-mt-sm" style="margin-bottom:0"><label style="font-size:0.78rem">Parent Email Action:</label>' +
            '<select class="gpn-select" id="admEmailPolicy">' +
              '<option value="KEEP_EXISTING" selected>Keep Permanent Parent Email (' + esc(pr.email) + ') — Recommended</option>' +
              '<option value="UPDATE_PARENT">Overwrite ' + esc(pr.parentId) + ' Email with Form Email (' + esc(formOriginalEmail) + ')</option>' +
            '</select></div>';
        const polSel = mismatchBox.querySelector('#admEmailPolicy');
        if (polSel) {
          polSel.addEventListener('change', () => {
            emInp.value = polSel.value === 'UPDATE_PARENT' ? formOriginalEmail : pr.email;
          });
        }
      } else {
        mismatchBox.className = 'gpn-hidden';
        mismatchBox.innerHTML = '';
      }

      if (userChanged) {
        toast('Synced permanent mobile & email from ' + pr.parentId, 'ok');
      }
    }

    parSel.addEventListener('change', () => syncSelectedParent(true));
    syncSelectedParent(false);

    const modeSel = body.querySelector('#aaMode');
    const feeInp = body.querySelector('#aaFee');
    const syncFee = () => {
      const isOn = modeSel.value === 'ONLINE';
      if (isOn) feeInp.value = '0';
      feeInp.readOnly = isOn;
    };
    modeSel.addEventListener('change', syncFee);
    syncFee();
    setTimeout(() => { feeInp.focus(); feeInp.select(); }, 80);

    body.querySelector('#btnAaCancel').addEventListener('click', () => closeModal(true));

    body.querySelector('#frmAdmApprove').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ph = phInp.value.trim();
      const em = emInp.value.trim().toLowerCase();
      if (!isValidPhone10(ph)) { toast('Enter a valid 10-digit Indian mobile number.', 'err'); return; }
      if (!isLikelyEmail(em)) { toast('Enter a valid parent email address.', 'err'); return; }
      const feeVal = modeSel.value === 'ONLINE' ? 0 : Number(feeInp.value || 0);
      if (modeSel.value !== 'ONLINE' && feeVal <= 0) {
        const okZero = await confirmDialog('Monthly Fee is ₹0?', 'You are enrolling an ' + modeSel.value + ' student with ₹0 Monthly GPN Center Fee. Continue anyway?');
        if (!okZero) { feeInp.focus(); feeInp.select(); return; }
      }
      const dupChk = body.querySelector('#admAllowDup');
      if (a.duplicateStudent && dupChk && !dupChk.checked) {
        toast('Tick the duplicate confirmation box to enroll anyway.', 'warn');
        return;
      }

      const btn = body.querySelector('#btnAaSubmit');
      btn.disabled = true;
      btn.textContent = 'Enrolling Student...';

      const batchSel = body.querySelector('#aaBatch');
      const selOpt = batchSel && batchSel.options[batchSel.selectedIndex];
      const batchId = selOpt ? String(selOpt.getAttribute('data-bid') || '') : '';
      const policySel = body.querySelector('#admEmailPolicy');

      const payload = {
        applicationId: a.application_id,
        linkedParentId: parSel.value || '',
        Student_Name: body.querySelector('#aaName').value.trim(),
        Father_Name: body.querySelector('#aaFather').value.trim(),
        Mother_Name: body.querySelector('#aaMother').value.trim(),
        Father_Occupation: body.querySelector('#aaOcc').value.trim(),
        Gender: body.querySelector('#aaGender').value,
        DOB: body.querySelector('#aaDob').value.trim(),
        Language_Pref: body.querySelector('#aaLang').value,
        Address: body.querySelector('#aaAddr').value.trim(),
        Parent_Phone: cleanPhone10(ph),
        Parent_WhatsApp: waInp.value.trim() ? cleanPhone10(waInp.value.trim()) : cleanPhone10(ph),
        Parent_Email: em,
        Class: body.querySelector('#aaClass').value,
        Board: body.querySelector('#aaBoard').value,
        School_Name: body.querySelector('#aaSchool').value.trim(),
        Mode: modeSel.value,
        Monthly_Fee: feeVal,
        Teacher_ID: body.querySelector('#aaTeacher').value,
        DOJ: body.querySelector('#aaDoj').value.trim(),
        Batch_Name: batchSel ? batchSel.value : '',
        Batch_ID: batchId,
        Notes: body.querySelector('#aaNotes').value.trim(),
        adminNotes: body.querySelector('#aaNotes').value.trim(),
        emailPolicy: policySel ? policySel.value : 'KEEP_EXISTING',
        allowDuplicate: Boolean(dupChk && dupChk.checked)
      };
      const pt = normalizePaidTillMonth(body.querySelector('#aaPaidTill').value);
      if (pt) payload.Paid_Till_Month = pt;

      const r = await GPN.api('admissions.approveAndEnroll', payload);
      btn.disabled = false;
      btn.textContent = '✓ Confirm Approve & Enroll Student';

      if (!r.ok) { toast(r.error || 'Enrollment failed.', 'err'); return; }
      const cr = r.data || {};
      closeModal(true);
      toast('Approved ' + a.application_id + ' → Student ' + (cr.Student_ID || cr.enrolledStudentId) + '!', 'ok');
      if (onEnrolled) onEnrolled();

      const sid = cr.Student_ID || cr.enrolledStudentId || '';
      openModal('✅ Admission Approved & Enrolled — ' + sid,
        '<div class="gpn-alert gpn-alert-ok" style="margin-top:0"><strong>' + esc(payload.Student_Name) + '</strong> enrolled cleanly from <code>' + esc(a.application_id) + '</code>!</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><tbody>' +
          '<tr><th>Student ID</th><td><strong>' + esc(sid) + '</strong></td></tr>' +
          '<tr><th>Student One-Time Code</th><td><strong>' + esc(cr.Onboarding_Temp_PW || cr.Default_Password || '-') + '</strong></td></tr>' +
          (cr.Parent ? '<tr><th>Parent ID</th><td><strong>' + esc(cr.Parent.parentId) + '</strong>' + (cr.Parent.created ? ' (New Parent Account)' : ' (Linked Existing Parent)') + '</td></tr>' : '') +
          (cr.Parent && cr.Parent.tempPassword ? '<tr><th>Parent One-Time Code</th><td><strong>' + esc(cr.Parent.tempPassword) + '</strong></td></tr>' : '') +
          (cr.parentEmailUpdated ? '<tr><th>Parent Email Updated</th><td><code>' + esc(cr.updatedParentEmail) + '</code></td></tr>' : '') +
        '</tbody></table></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnEnrWk">📄 Print 3-Way Welcome Kit PDF</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnEnrDone">Done</button>' +
        '</div>',
        { size: 'sm' }
      );
      document.getElementById('btnEnrWk').addEventListener('click', () => openWelcomeKitLocal(sid, payload.Student_Name));
      document.getElementById('btnEnrDone').addEventListener('click', () => closeModal(true));
    });
  }

  function openRejectAdmissionModal(app, onRejected) {
    const a = app || {};
    openModal('✕ Reject Application — ' + a.application_id,
      '<div class="gpn-alert gpn-alert-warn" style="margin-top:0"><strong>' + esc(a.student_name) + '</strong> (' + esc(a.class_name) + ' · ' + esc(a.parent_phone) + ')</div>' +
      '<form id="frmAdmRej">' +
        '<div class="gpn-field"><label>Rejection Reason *</label>' +
          '<input class="gpn-input" id="arReason" required minlength="3" placeholder="e.g. Duplicate submission / Batch full / Inquiry only">' +
          '<div class="gpn-reason-chips">' +
            '<button type="button" class="gpn-reason-chip" data-r="Duplicate application">Duplicate</button>' +
            '<button type="button" class="gpn-reason-chip" data-r="Parent did not complete center verification">Not verified</button>' +
            '<button type="button" class="gpn-reason-chip" data-r="Test / Spam submission">Spam / Test</button>' +
          '</div></div>' +
        '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer;font-size:0.84rem">' +
          '<input type="checkbox" id="arSaveLead" checked> Save family contact to Forever-Protected Contact Directory as <strong>LEAD</strong>' +
        '</label>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-danger" id="btnArGo">✕ Confirm Reject</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnArCancel">Cancel</button>' +
        '</div>' +
      '</form>',
      { size: 'sm' }
    );
    const inp = document.getElementById('arReason');
    document.querySelectorAll('#frmAdmRej .gpn-reason-chip').forEach((ch) => {
      ch.addEventListener('click', () => { inp.value = ch.dataset.r; inp.focus(); });
    });
    document.getElementById('btnArCancel').addEventListener('click', () => closeModal(true));
    document.getElementById('frmAdmRej').addEventListener('submit', async (e) => {
      e.preventDefault();
      const reason = inp.value.trim();
      if (reason.length < 3) { toast('Enter a short reason (min 3 characters).', 'warn'); return; }
      const btn = document.getElementById('btnArGo');
      btn.disabled = true;
      const r = await GPN.api('admissions.reject', {
        applicationId: a.application_id,
        reason,
        saveToContacts: document.getElementById('arSaveLead').checked
      });
      btn.disabled = false;
      if (r.ok) {
        closeModal(true);
        toast('Application ' + a.application_id + ' rejected' + (r.data && r.data.savedLead ? ' (saved as LEAD).' : '.'), 'ok');
        if (onRejected) onRejected();
      } else {
        toast(r.error || 'Reject failed.', 'err');
      }
    });
  }

  async function openAdmissionConfigModal() {
    openModal('⚙️ Live Admission Form Settings', loading('Loading live admission.html configuration...'), { size: 'md' });
    const res = await GPN.api('public.admissions.config', {});
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!res.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error || 'Could not load config.') + '</div>'; return; }
    const cfg = res.data || {};
    body.innerHTML =
      '<form id="frmAdmCfg">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Form Status *</label><select class="gpn-select" id="acOpen">' +
            '<option value="TRUE"' + (cfg.isOpen !== false ? ' selected' : '') + '>OPEN (Accepting Submissions)</option>' +
            '<option value="FALSE"' + (cfg.isOpen === false ? ' selected' : '') + '>PAUSED (Show Closed Notice)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label>Academic Session Label *</label><input class="gpn-input" id="acSess" value="' + esc(cfg.sessionLabel || '2026-27') + '" required placeholder="e.g. 2026-27"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Form Heading Title</label><input class="gpn-input" id="acTitle" value="' + esc(cfg.title || 'GPN Offline Admission Form') + '"></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Subtitle (English)</label><input class="gpn-input" id="acSubEn" value="' + esc(cfg.subtitleEn || '') + '"></div>' +
          '<div class="gpn-field"><label>Subtitle (हिंदी)</label><input class="gpn-input" id="acSubHi" value="' + esc(cfg.subtitleHi || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Paused / Closed Notice Message</label><textarea class="gpn-textarea" id="acClosed" rows="2">' + esc(cfg.closedMessage || '') + '</textarea></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Courses Link</label><input class="gpn-input" id="acCourses" value="' + esc(cfg.coursesUrl || './digital/#courses') + '"></div>' +
          '<div class="gpn-field"><label>Fee Guide Link</label><input class="gpn-input" id="acFees" value="' + esc(cfg.feesUrl || './digital/#fees') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>WhatsApp Fee Catalogue URL</label><input class="gpn-input" id="acCat" value="' + esc(cfg.catalogueUrl || 'https://wa.me/c/919599411511') + '"></div>' +
        '<p class="gpn-muted" style="font-size:0.76rem;margin:8px 0 0">Tip: Keep Courses &amp; Fee Guide as <code>./digital/#courses</code> and <code>./digital/#fees</code> so they open inside an in-page modal without leaving the form.</p>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="btnAcSave">Save Live Form Settings</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnAcCancel">Cancel</button>' +
        '</div>' +
      '</form>';

    document.getElementById('btnAcCancel').addEventListener('click', () => closeModal(true));
    document.getElementById('frmAdmCfg').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnAcSave');
      btn.disabled = true;
      const sr = await GPN.api('admissions.config.save', {
        isOpen: document.getElementById('acOpen').value === 'TRUE',
        sessionLabel: document.getElementById('acSess').value.trim(),
        title: document.getElementById('acTitle').value.trim(),
        subtitleEn: document.getElementById('acSubEn').value.trim(),
        subtitleHi: document.getElementById('acSubHi').value.trim(),
        closedMessage: document.getElementById('acClosed').value.trim(),
        coursesUrl: document.getElementById('acCourses').value.trim(),
        feesUrl: document.getElementById('acFees').value.trim(),
        catalogueUrl: document.getElementById('acCat').value.trim()
      });
      btn.disabled = false;
      if (sr.ok) {
        closeModal(true);
        toast('Admission form settings updated live!', 'ok');
      } else {
        toast(sr.error || 'Could not save settings.', 'err');
      }
    });
  }

  /* ==========================================================================
   * TAB 2: 3-LAYER BULK REGISTER (20 ROWS/CALL + OPTIONAL 10TH TEACHER_ID + UNDO)
   * ========================================================================== */
  function renderBulkTab(el, isSuper, lookups) {
    let lastCreatedBatch = [];
    const validTeacherIds = new Set(lookups.admins.map((a) => String(a.Admin_ID || '').trim().toUpperCase()).filter(Boolean));
    const teacherNameMap = {};
    lookups.admins.forEach((a) => {
      const id = String(a.Admin_ID || '').trim().toUpperCase();
      if (id) teacherNameMap[id] = a.Display_Name || id;
    });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">📥 3-Layer Bulk Student Registration</h3><span class="gpn-badge gpn-badge-info">20 rows / call chunked</span></div>' +
        '<p class="gpn-muted" style="margin-top:0">Paste comma or tab-separated rows from Excel/CSV. Columns (10th column optional): <code>Student_Name, Father_Name, Parent_Phone, Class, Monthly_Fee, DOJ, Parent_Email, Paid_Till_Month, Unpaid_Months, Teacher_ID</code>. Blank <code>Teacher_ID</code> automatically uses the Default Faculty selected below.</p>' +

        '<div class="gpn-form-row gpn-mb">' +
          '<div class="gpn-field"><label>Default Mode</label><select class="gpn-select" id="bkMode"><option value="OFFLINE">OFFLINE</option><option value="ONLINE">ONLINE (Fee forced ₹0)</option><option value="BOTH">BOTH</option></select></div>' +
          '<div class="gpn-field"><label>Default Faculty (Fallback)</label><select class="gpn-select" id="bkTeacher">' +
            lookups.admins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Default Batch (Optional)</label><select class="gpn-select" id="bkBatch"><option value="">-- Assign Later --</option>' +
            lookups.batches.map((b) => '<option value="' + esc(b.Batch_Name || b.batch_name) + '">' + esc(b.Batch_Name || b.batch_name) + '</option>').join('') +
          '</select></div>' +
        '</div>' +

        '<div class="gpn-field"><label>Paste Student Rows (1 student per line)</label>' +
        '<textarea class="gpn-textarea" id="bkRaw" rows="8" placeholder="Aarav Sharma, Rajesh Sharma, 9876543210, Class 10, 2500, 05-Apr-2026, rajesh@example.com, Oct-2026, 0, T0001"></textarea></div>' +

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
      const defTeacher = String(el.querySelector('#bkTeacher').value || 'T0001').trim().toUpperCase();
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
        const paidTill = normalizePaidTillMonth(cols[7] || '');
        const rawUnpaid = cols[8] !== undefined ? String(cols[8]).trim() : '';
        const unpaidM = rawUnpaid === '' ? '' : (/^\d+$/.test(rawUnpaid) ? Number(rawUnpaid) : rawUnpaid);
        const rawTeacher = String(cols[9] || '').trim().toUpperCase();
        const resolvedTeacher = rawTeacher || defTeacher;

        if (idx === 0 && name.toLowerCase().includes('student_name')) return;
        if (!name) { errs.push('Row ' + (idx + 1) + ': Missing Student Name'); return; }
        if (!isValidPhone10(phone)) { errs.push('Row ' + (idx + 1) + ' (' + name + '): Invalid 10-digit Indian mobile "' + phone + '"'); return; }
        if (!GPN.CLASSES.includes(cls)) { errs.push('Row ' + (idx + 1) + ' (' + name + '): Class "' + cls + '" not in locked Nursery–Class 12 list'); return; }
        if (rawTeacher && validTeacherIds.size && !validTeacherIds.has(rawTeacher)) {
          errs.push('Row ' + (idx + 1) + ' (' + name + '): Unknown Teacher_ID "' + rawTeacher + '" (active: ' + Array.from(validTeacherIds).join(', ') + ')');
          return;
        }

        valid.push({
          Student_Name: name,
          Father_Name: father,
          Parent_Phone: cleanPhone10(phone),
          Class: cls,
          Monthly_Fee: fee,
          DOJ: doj,
          Parent_Email: email,
          Paid_Till_Month: paidTill,
          Unpaid_Months: unpaidM,
          Teacher_ID: resolvedTeacher
        });
      });

      validatedRows = valid;
      runBtn.disabled = !valid.length;

      out.innerHTML =
        '<div class="gpn-alert ' + (errs.length ? 'gpn-alert-warn' : 'gpn-alert-ok') + '">' +
          'Validated: <strong>' + valid.length + ' ready</strong>' + (errs.length ? ' • <strong>' + errs.length + ' skipped/invalid</strong>' : '') +
        '</div>' +
        (errs.length ? '<ul style="font-size:0.8rem;color:#FCA5A5;margin:0 0 10px 18px">' + errs.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
        (valid.length
          ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>#</th><th>Student &amp; Guardian</th><th>Class</th><th>Mobile</th><th>Fee</th><th>DOJ</th><th>Paid Till / Unpaid</th><th>Faculty</th></tr></thead><tbody>' +
            valid.map((v, i) =>
              '<tr><td>' + (i + 1) + '</td>' +
              '<td><strong>' + esc(v.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(v.Father_Name || '-') + '</div></td>' +
              '<td>' + esc(v.Class) + '</td>' +
              '<td><code>' + esc(v.Parent_Phone) + '</code></td>' +
              '<td>' + formatINR(v.Monthly_Fee) + '</td>' +
              '<td>' + esc(v.DOJ) + '</td>' +
              '<td style="font-size:0.78rem">' + esc(v.Paid_Till_Month || '-') + (v.Unpaid_Months !== '' ? (' / ' + esc(v.Unpaid_Months)) : '') + '</td>' +
              '<td><code>' + esc(v.Teacher_ID) + '</code>' + (teacherNameMap[v.Teacher_ID] ? '<div class="gpn-muted" style="font-size:0.72rem">' + esc(teacherNameMap[v.Teacher_ID]) + '</div>' : '') + '</td></tr>'
            ).join('') +
            '</tbody></table></div>'
          : '');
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
          const chunkCreated = (r.data.created || []).map((c, ci) => {
            const src = chunk.find((x) => x.Student_Name === c.Student_Name) || chunk[ci] || {};
            return Object.assign({}, c, { Teacher_ID: c.Teacher_ID || src.Teacher_ID || el.querySelector('#bkTeacher').value || 'T0001' });
          });
          lastCreatedBatch = lastCreatedBatch.concat(chunkCreated);
          (r.data.errors || []).forEach((er) => allErrors.push(er));
        } else {
          allErrors.push({ row: i + 1, error: r.error || 'Chunk failed' });
        }
      }

      out.innerHTML =
        '<div class="gpn-alert ' + (allErrors.length ? 'gpn-alert-warn' : 'gpn-alert-ok') + ' gpn-between" style="flex-wrap:wrap;gap:8px">' +
          '<span>✅ Registered <strong>' + lastCreatedBatch.length + '</strong> student(s)' + (allErrors.length ? ' • <strong>' + allErrors.length + ' failed</strong>' : '') + '.</span>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnBkCsv">⬇ Credentials CSV</button>' +
            (isSuper && lastCreatedBatch.length ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnBkUndo">↩ Undo This Batch</button>' : '') +
          '</div></div>' +
        (allErrors.length
          ? '<ul style="font-size:0.8rem;color:#FCA5A5;margin:0 0 10px 18px">' +
            allErrors.map((er) => '<li>Row ' + esc(er.row || '?') + (er.name ? (' (' + esc(er.name) + ')') : '') + ': ' + esc(er.error || 'Failed') + '</li>').join('') +
            '</ul>'
          : '') +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Student ID</th><th>Name</th><th>Faculty</th><th>Student Code</th><th>Parent ID</th><th>Parent Code</th></tr></thead><tbody>' +
          lastCreatedBatch.map((c) => '<tr><td><strong>' + esc(c.Student_ID) + '</strong></td><td>' + esc(c.Student_Name) + '</td><td><code>' + esc(c.Teacher_ID || '-') + '</code></td><td><code>' + esc(c.Onboarding_Temp_PW) + '</code></td><td>' + esc(c.Parent_ID || '-') + '</td><td><code>' + esc(c.Parent_Temp_PW || '-') + '</code></td></tr>').join('') +
        '</tbody></table></div>';

      out.querySelector('#btnBkCsv').addEventListener('click', () => {
        downloadCsv('GPN_Bulk_Onboarding_' + todayISTStr() + '.csv',
          ['Student_ID', 'Student_Name', 'Teacher_ID', 'Student_Temp_PW', 'Parent_ID', 'Parent_Temp_PW'],
          lastCreatedBatch.map((c) => [c.Student_ID, c.Student_Name, c.Teacher_ID || '', c.Onboarding_Temp_PW, c.Parent_ID, c.Parent_Temp_PW])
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
  async function renderParentsAndPresetsTab(el, isSuper) {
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
      const filtered = term ? parents.filter((p) => (p.Parent_ID + ' ' + p.Parent_Name + ' ' + p.Parent_Phone + ' ' + (p.Parent_Email || '') + ' ' + p.Linked_Student_IDs).toLowerCase().includes(term)) : parents;
      el.querySelector('#parTblWrap').innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Parent ID</th><th>Name</th><th>Mobile / WhatsApp</th><th>Linked Students</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        (filtered.length
          ? filtered.map((p) => {
              const wa = waHref(p.Parent_WhatsApp || p.Parent_Phone);
              return (
                '<tr><td><strong>' + esc(p.Parent_ID) + '</strong></td>' +
                '<td>' + esc(p.Parent_Name) + '<div class="gpn-muted" style="font-size:0.76rem">' + esc(p.Parent_Email || '') + '</div></td>' +
                '<td>' + esc(p.Parent_Phone) + (wa ? ' <a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 6px;min-height:22px;font-size:0.72rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</td>' +
                '<td><code>' + esc(p.Linked_Student_IDs || '-') + '</code></td>' +
                '<td>' + statusBadge(p.Parent_Status) + '</td>' +
                '<td><div class="gpn-flex">' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdPar" data-id="' + esc(p.Parent_ID) + '">Edit</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnRstPar" data-id="' + esc(p.Parent_ID) + '" title="Reset Parent Password">🔑 Reset PW</button>' +
                  (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelPar" data-id="' + esc(p.Parent_ID) + '" title="Hard Delete Parent">🗑</button>' : '') +
                '</div></td></tr>'
              );
            }).join('')
          : '<tr><td colspan="6">' + empty('No parent accounts match.') + '</td></tr>') +
        '</tbody></table></div>';

      el.querySelectorAll('.btnEdPar').forEach((b) => {
        b.addEventListener('click', () => {
          const par = parents.find((x) => x.Parent_ID === b.dataset.id);
          if (par) openParentEditModal(par, () => renderParentsAndPresetsTab(el, isSuper));
        });
      });
      el.querySelectorAll('.btnRstPar').forEach((b) => b.addEventListener('click', () => resetAccountPassword('PARENT', b.dataset.id)));
      el.querySelectorAll('.btnDelPar').forEach((b) => {
        b.addEventListener('click', async () => {
          const par = parents.find((x) => x.Parent_ID === b.dataset.id);
          const linkedTxt = par && par.Linked_Student_IDs ? (' Linked student(s): ' + par.Linked_Student_IDs + '.') : '';
          const ok = await confirmDialog('Hard Delete Parent ' + b.dataset.id + '?', 'Permanently removes this parent login.' + linkedTxt + ' Student records, receipts, and Contact Directory stay intact.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          let dr = await GPN.api('master.parents.hardDelete', { parentId: b.dataset.id, confirmText: 'DELETE', forceUnlink: false });
          if (!dr.ok && dr.code === 'LINKED_STUDENTS_EXIST') {
            const ok2 = await confirmDialog('Unlink Students & Delete Parent?', dr.error, { danger: true, okText: 'Unlink & Delete' });
            if (!ok2) return;
            dr = await GPN.api('master.parents.hardDelete', { parentId: b.dataset.id, confirmText: 'DELETE', forceUnlink: true });
          }
          if (dr.ok) {
            toast('Parent ' + b.dataset.id + ' deleted cleanly.', 'ok');
            renderParentsAndPresetsTab(el, isSuper);
          } else {
            toast(dr.error || 'Delete failed.', 'err');
          }
        });
      });
    }

    drawParents('');
    el.querySelector('#fParSearch').addEventListener('input', (e) => drawParents(e.target.value));

    el.querySelector('#btnAddPreset').addEventListener('click', () => openPresetModal(null, () => renderParentsAndPresetsTab(el, isSuper)));
    el.querySelectorAll('.btnEdNp').forEach((b) => {
      b.addEventListener('click', () => {
        const np = presets.find((x) => x.Preset_ID === b.dataset.id);
        if (np) openPresetModal(np, () => renderParentsAndPresetsTab(el, isSuper));
      });
    });
    el.querySelectorAll('.btnDelNp').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Note Preset?', 'Remove preset ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('master.notePresets.delete', { presetId: b.dataset.id });
        if (r.ok) { toast('Preset deleted.', 'ok'); renderParentsAndPresetsTab(el, isSuper); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
  }

  function openParentEditModal(parent, onSaved) {
    const p = parent || {};
    const curStatus = String(p.Parent_Status || 'ACTIVE').toUpperCase();
    openModal('Edit Parent — ' + p.Parent_ID,
      '<form id="frmParEdit">' +
        (p.Linked_Student_IDs ? '<div class="gpn-alert gpn-alert-info" style="margin-top:0;font-size:0.82rem">Linked Student(s): <strong>' + esc(p.Linked_Student_IDs) + '</strong></div>' : '') +
        '<div class="gpn-field"><label>Parent Full Name *</label><input class="gpn-input" id="peName" value="' + esc(p.Parent_Name || '') + '" required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="pePhone" value="' + esc(p.Parent_Phone || '') + '" required></div>' +
          '<div class="gpn-field"><label>WhatsApp (10-Digit)</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="peWa" value="' + esc(p.Parent_WhatsApp || '') + '" placeholder="Same as mobile if blank"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Parent Email</label><input class="gpn-input" type="email" id="peEmail" value="' + esc(p.Parent_Email || '') + '" placeholder="Optional"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Account Status</label><select class="gpn-select" id="peStatus">' +
          '<option value="ACTIVE"' + (curStatus === 'ACTIVE' ? ' selected' : '') + '>ACTIVE (Portal Login Enabled)</option>' +
          '<option value="INACTIVE"' + (curStatus === 'INACTIVE' ? ' selected' : '') + '>INACTIVE (Portal Login Disabled)</option>' +
        '</select></div>' +
        '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary" id="btnPeSave">Save Parent</button></div>' +
      '</form>',
      { size: 'sm' }
    );
    document.getElementById('frmParEdit').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ph = document.getElementById('pePhone').value.trim();
      if (!isValidPhone10(ph)) { toast('Enter a valid 10-digit Indian mobile number.', 'err'); return; }
      const btn = document.getElementById('btnPeSave');
      btn.disabled = true;
      const r = await GPN.api('master.parents.update', {
        parentId: p.Parent_ID,
        patch: {
          Parent_Name: document.getElementById('peName').value.trim(),
          Parent_Phone: cleanPhone10(ph),
          Parent_WhatsApp: document.getElementById('peWa').value.trim() ? cleanPhone10(document.getElementById('peWa').value.trim()) : cleanPhone10(ph),
          Parent_Email: document.getElementById('peEmail').value.trim(),
          Parent_Status: document.getElementById('peStatus').value
        }
      });
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Parent ' + p.Parent_ID + ' updated.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Update failed.', 'err');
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
            '<td>' + esc(c.Phone || '-') + (wa ? ' <a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 6px;min-height:22px;font-size:0.72rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</td>' +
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
   * TAB 6: ANNUAL PROMOTION ROSTER (Single Class OR All Remaining Classes)
   * ========================================================================== */
  function renderPromoteTab(el) {
    el.innerHTML =
      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title" style="margin-bottom:8px">🚀 Annual Student Promotion Roster</h3>' +
        '<p class="gpn-muted" style="margin-top:0">Promote a single class or choose <strong>All Classes</strong> to promote all remaining active students at once (Class 12 automatically moves to ALUMNI while keeping Contact Directory forever).</p>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="prFromCls" style="max-width:170px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<input class="gpn-input" id="prTargetSess" value="2027-28" placeholder="Target Session" style="max-width:135px">' +
          '<label class="gpn-flex" style="font-size:0.84rem"><input type="checkbox" id="prClearBat" checked> Clear old batches</label>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrLoad">Load Roster</button>' +
        '</div>' +
        '<div id="prWrap">' + empty('Select "All Classes" or a specific class and click "Load Roster".') + '</div>' +
      '</div>';

    const getNextClass = (cls) => {
      const idx = GPN.CLASSES.indexOf(cls);
      if (idx >= 0 && idx < GPN.CLASSES.length - 1) return GPN.CLASSES[idx + 1];
      if (idx === GPN.CLASSES.length - 1) return 'ALUMNI';
      return '-';
    };

    el.querySelector('#btnPrLoad').addEventListener('click', async () => {
      const fromCls = el.querySelector('#prFromCls').value;
      const targetSess = el.querySelector('#prTargetSess').value.trim() || '2027-28';
      const wrap = el.querySelector('#prWrap');
      const isAll = fromCls === 'ALL';
      wrap.innerHTML = loading('Loading ' + (isAll ? 'all active' : fromCls) + ' students...');
      const r = await GPN.api('master.students.list', { status: 'ACTIVE', className: fromCls });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      let list = (r.data && r.data.students) || [];
      if (!list.length) { wrap.innerHTML = empty('No active students found' + (isAll ? '.' : (' in ' + fromCls + '.'))); return; }

      list = list.slice().sort((a, b) => {
        const ia = GPN.CLASSES.indexOf(a.Class), ib = GPN.CLASSES.indexOf(b.Class);
        if (ia !== ib) return ia - ib;
        return String(a.Student_ID || '').localeCompare(String(b.Student_ID || ''));
      });

      const alreadyInTarget = list.filter((s) => String(s.Session_Label || s.session_label || '').trim() === targetSess).length;
      const nextHeaderLabel = isAll ? 'Next Class / ALUMNI' : getNextClass(fromCls);

      wrap.innerHTML =
        (alreadyInTarget
          ? '<div class="gpn-alert gpn-alert-warn" style="margin-top:0;font-size:0.82rem">' + alreadyInTarget + ' student(s) are already on session <strong>' + esc(targetSess) + '</strong> and are unchecked by default to prevent accidental double-promotion.</div>'
          : '') +
        '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap">' +
          '<label class="gpn-flex" style="font-size:0.86rem;cursor:pointer"><input type="checkbox" id="prAllChk"' + (alreadyInTarget === 0 ? ' checked' : '') + '> Select All Eligible (' + list.length + ')</label>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnRunPromote">🚀 Promote Selected → ' + esc(nextHeaderLabel) + '</button>' +
        '</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Pick</th><th>Student ID</th><th>Name</th><th>Promotion Path</th><th>Current Batch</th><th>Mode</th></tr></thead><tbody>' +
        list.map((s) => {
          const curCls = s.Class || '-';
          const nxtCls = getNextClass(curCls);
          const curSess = String(s.Session_Label || s.session_label || '').trim();
          const isAlready = curSess === targetSess;
          return (
            '<tr>' +
              '<td><input type="checkbox" class="prChk" value="' + esc(s.Student_ID) + '" data-next="' + esc(nxtCls) + '"' + (isAlready ? '' : ' checked') + '></td>' +
              '<td><strong>' + esc(s.Student_ID) + '</strong>' + (curSess ? '<div class="gpn-muted" style="font-size:0.72rem">' + esc(curSess) + '</div>' : '') + '</td>' +
              '<td>' + esc(s.Student_Name) + (isAlready ? ' <span class="gpn-badge gpn-badge-warn" style="font-size:0.68rem">Already ' + esc(targetSess) + '</span>' : '') + '</td>' +
              '<td><span class="gpn-muted">' + esc(curCls) + '</span> → <strong style="color:' + (nxtCls === 'ALUMNI' ? '#FBBF24' : '#22D3EE') + '">' + esc(nxtCls) + '</strong></td>' +
              '<td>' + esc(s.Batch_Name || '-') + '</td>' +
              '<td>' + esc(s.Mode) + '</td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody></table></div>';

      const runBtn = wrap.querySelector('#btnRunPromote');
      const syncPromoteBtn = () => {
        const cnt = wrap.querySelectorAll('.prChk:checked').length;
        runBtn.disabled = cnt === 0;
        runBtn.textContent = '🚀 Promote ' + cnt + ' Selected → ' + nextHeaderLabel;
      };
      syncPromoteBtn();

      wrap.querySelector('#prAllChk').addEventListener('change', (e) => {
        wrap.querySelectorAll('.prChk').forEach((c) => { c.checked = e.target.checked; });
        syncPromoteBtn();
      });
      wrap.querySelectorAll('.prChk').forEach((c) => c.addEventListener('change', syncPromoteBtn));

      runBtn.addEventListener('click', async () => {
        const picked = Array.from(wrap.querySelectorAll('.prChk:checked'));
        const ids = picked.map((c) => c.value);
        if (!ids.length) { toast('Select at least one student.', 'warn'); return; }
        const alumniCnt = picked.filter((c) => c.dataset.next === 'ALUMNI').length;
        const msg = isAll
          ? ('Promote ' + ids.length + ' selected student(s) across classes to their next class' + (alumniCnt ? (' (' + alumniCnt + ' Class 12 → ALUMNI)') : '') + ' for session ' + targetSess + '?')
          : ('Promote ' + ids.length + ' selected student(s) from ' + fromCls + ' to ' + nextHeaderLabel + ' for session ' + targetSess + '?');
        const ok = await confirmDialog('Promote ' + ids.length + ' Student(s)?', msg);
        if (!ok) return;
        const pr = await GPN.api('master.students.promote', {
          studentIds: ids,
          targetSession: targetSess,
          clearBatches: el.querySelector('#prClearBat').checked
        });
        if (pr.ok) {
          toast('Promoted ' + pr.data.promotedCount + ' student(s) for session ' + targetSess + '!', 'ok');
          wrap.innerHTML = empty('Promotion completed cleanly for ' + pr.data.promotedCount + ' student(s).');
        } else {
          toast(pr.error || 'Promotion failed.', 'err');
        }
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-students'] = { render };
})();
