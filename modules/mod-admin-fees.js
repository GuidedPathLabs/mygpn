/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.15 — Step F Fees)
 * File: gpn-hub/modules/mod-admin-fees.js
 * Module: admin-fees
 * 3-Tab GPN Center Fees & Automation Suite:
 *   1. DOJ-Anchored GPN Center Fee Cycles (Full-Fee Only, Sleek Rows, Mark Paid,
 *      Pure-White Official Receipt PDF, Reverse, Edit/Waive, T0001 Delete Unpaid)
 *   2. Step B App-Only N-Cycle Fee Discount Codes (FDxxxx CRUD, GLOBAL/CLASS/STUDENT
 *      Scope, 1-24 Cycles, Optional Wallet/E-Store Perks, Redemption Audit Log)
 *   3. Automation & Master Kill-Switch (SYSTEM_LAUNCH_ENABLED, 90-Day PostgreSQL
 *      Log Pruning, WhatsApp / Razorpay Webhook / Zoho Email / DOJ Sync Logs)
 * - Option A 2px-stroke inline SVGs & sleek full-width rows (zero emojis/arrows)
 * - In-memory Stale-While-Revalidate tab cache (instant switch + auto-invalidate)
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, classOptionsHtml, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog,
    printPureWhitePdf, loading, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  /* Option A: Crisp 2px-Stroke Inline Vector Icons */
  const SVG_PATHS = {
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    undo: '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    archive: '<polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.card;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* ==========================================================================
   * IN-MEMORY STALE-WHILE-REVALIDATE TAB CACHE (Instant Tab Switch + Safe Writes)
   * ========================================================================== */
  const TAB_CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);

  function getCached(key) {
    const item = _cache[key];
    if (!item) return null;
    if ((Date.now() - item.ts) > TAB_CACHE_TTL_MS) return null;
    return item.data;
  }

  function setCached(key, data) {
    _cache[key] = { data, ts: Date.now() };
  }

  function invalidateCache(keys) {
    if (!keys) {
      Object.keys(_cache).forEach((k) => { delete _cache[k]; });
      return;
    }
    (Array.isArray(keys) ? keys : [keys]).forEach((k) => { delete _cache[k]; });
  }

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtIsoIstDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const ist = new Date(d.getTime() + 330 * 60000);
    return String(ist.getUTCDate()).padStart(2, '0') + '-' + MONTHS_SHORT[ist.getUTCMonth()] + '-' + ist.getUTCFullYear();
  }

  function fmtIsoIstDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const ist = new Date(d.getTime() + 330 * 60000);
    return (
      String(ist.getUTCDate()).padStart(2, '0') + '-' + MONTHS_SHORT[ist.getUTCMonth()] + '-' + ist.getUTCFullYear() + ' ' +
      String(ist.getUTCHours()).padStart(2, '0') + ':' + String(ist.getUTCMinutes()).padStart(2, '0') + ' IST'
    );
  }

  function toYmdInput(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const ist = new Date(d.getTime() + 330 * 60000);
    return ist.getUTCFullYear() + '-' + String(ist.getUTCMonth() + 1).padStart(2, '0') + '-' + String(ist.getUTCDate()).padStart(2, '0');
  }

  /* ==========================================================================
   * PURE-WHITE OFFICIAL GPN CENTER FEE RECEIPT HTML
   * ========================================================================== */
  function buildFeeReceiptHtml(d) {
    const b = d.brand || {};
    const r = d.receipt || {};
    const s = d.student || {};
    const isAuto = String(r.Source || '').toUpperCase().includes('RAZORPAY') || String(r.Method || '').toUpperCase() === 'RAZORPAY';
    const discAmt = Number(r.Discount_Amount || 0);
    const origAmt = Number(r.Original_Amount || r.Amount || 0);

    return (
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(b.logo || GPN.URLS.LOGO) + '" alt="Guided Path Noida">' +
          '<div><h2>' + esc(b.name || 'Guided Path Noida') + '</h2>' +
            '<div class="meta">' + esc(b.address || 'Sector 62, Noida, Uttar Pradesh') + ' &middot; Official GPN Center Fee Receipt</div>' +
          '</div>' +
        '</div>' +
        '<div style="text-align:right;font-size:12px">' +
          '<div><strong>Receipt No:</strong> ' + esc(r.Receipt_No) + '</div>' +
          '<div><strong>Paid At:</strong> ' + esc(r.Paid_At || todayISTStr()) + '</div>' +
          '<div><strong>Status:</strong> ' + esc(r.Status || 'VALID') + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="box">' +
        '<table><tbody>' +
          '<tr><th style="width:24%">Student Name</th><td><strong>' + esc(s.Student_Name || r.Student_Name) + '</strong></td><th style="width:24%">Student ID</th><td><strong>' + esc(s.Student_ID || r.Student_ID) + '</strong></td></tr>' +
          '<tr><th>Father / Guardian</th><td>' + esc(s.Father_Name || r.Father_Name || '-') + '</td><th>Class / Batch</th><td>' + esc(s.Class || r.Class || '-') + (s.Batch_Name ? ' &middot; ' + esc(s.Batch_Name) : '') + '</td></tr>' +
          '<tr><th>Fee Cycle</th><td><strong>' + esc(r.Cycle_Label) + '</strong> (' + esc(r.Cycle_ID) + ')</td><th>Payment Channel</th><td>' + esc(r.Method || '-') + ' (' + (isAuto ? 'Online Auto' : 'Office Manual') + ')</td></tr>' +
          (discAmt > 0
            ? '<tr><th>Cycle Base Fee</th><td>' + formatINR(origAmt) + '</td><th>Portal Promo (' + esc(r.Promo_Code || 'OFFER') + ')</th><td>-' + formatINR(discAmt) + '</td></tr>'
            : '') +
          '<tr><th>Reference ID</th><td>' + esc(r.Reference || '-') + '</td><th>Net Amount Paid</th><td><strong style="font-size:15px">' + formatINR(r.Amount) + '</strong> (Full Cycle Paid)</td></tr>' +
        '</tbody></table>' +
      '</div>' +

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
    const isSuper = user && String(user.role || '').toUpperCase() === 'SUPER_ADMIN';
    let activeTab = 'ledger';
    let renderToken = 0;

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="ledger">' + svgIco('card') + '<span>GPN Center Fee Cycles</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="promos">' + svgIco('tag') + '<span>Fee Discount Codes</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="auto">' + svgIco('settings') + '<span>Automation &amp; Kill-Switch</span></button>' +
      '</div>' +
      '<div id="feeBody">' + skeletonRows(4) + '</div>';

    const bodyEl = container.querySelector('#feeBody');
    const getToken = () => renderToken;

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (activeTab === btn.dataset.tab) return;
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab(false);
      });
    });

    function loadTab(forceRefresh) {
      renderToken++;
      const tok = renderToken;
      if (activeTab === 'ledger') return renderFeeLedgerTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
      if (activeTab === 'promos') return renderFeePromosTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
      if (activeTab === 'auto') return renderAutomationTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
    }

    loadTab(false);
  }

  /* ==========================================================================
   * TAB 1: DOJ-ANCHORED GPN CENTER FEE CYCLES (SLEEK ROWS + ACTION POPUP)
   * ========================================================================== */
  async function renderFeeLedgerTab(el, isSuper, opts) {
    opts = opts || {};
    let admins = getCached('admins');
    if (!admins) {
      const admRes = await GPN.api('master.admins.list');
      if (opts.getToken && opts.tok !== opts.getToken()) return;
      admins = ((admRes.ok && admRes.data && admRes.data.admins) || [])
        .filter((a) => String(a.Admin_Status || a.status || 'ACTIVE').toUpperCase() === 'ACTIVE');
      setCached('admins', admins);
    }

    const tMap = {};
    admins.forEach((a) => { tMap[a.Admin_ID || a.admin_id] = a.Display_Name || a.display_name || a.full_name; });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('card') + '<span>DOJ-Anchored GPN Center Fees (Full-Fee Only)</span></h3>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnPrintFeeSum">' + svgIco('printer', 'gpn-svg-ico-xs') + '<span>Print Summary</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnSyncCycles">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Sync DOJ Cycles</span></button>' +
          '</div>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0">ONLINE-only students are automatically excluded. Online portal checkouts settle via Razorpay (with optional App-Only Discount Codes); office cash/UPI payments record as manual fallback.</p>' +

        '<div class="gpn-filter-bar gpn-mb">' +
          '<input class="gpn-input" id="fFeeSearch" placeholder="Search student, ID, cycle, receipt..." style="max-width:240px">' +
          '<select class="gpn-select" id="fFeeStatus" style="max-width:140px">' +
            '<option value="UNPAID">UNPAID</option><option value="OVERDUE">OVERDUE</option>' +
            '<option value="PAID">PAID</option><option value="WAIVED">WAIVED</option><option value="ALL">ALL</option>' +
          '</select>' +
          '<select class="gpn-select" id="fFeeTeacher" style="max-width:165px"><option value="ALL">All Faculty</option>' +
            admins.map((a) => {
              const id = a.Admin_ID || a.admin_id;
              const nm = a.Display_Name || a.display_name || a.full_name;
              return '<option value="' + esc(id) + '">' + esc(nm) + ' (' + esc(id) + ')</option>';
            }).join('') +
          '</select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnFeeLoad">Filter</button>' +
        '</div>' +

        '<div id="feeRowsWrap">' + skeletonRows(4) + '</div>' +
      '</div>';

    function paintCycles(list) {
      const wrap = el.querySelector('#feeRowsWrap');
      if (!wrap) return;
      if (!list.length) {
        wrap.innerHTML = empty('No fee cycles match your filter.');
        return;
      }

      const totalAmt = list.reduce((s, c) => s + Number(c.Cycle_Fee || 0), 0);

      wrap.innerHTML =
        '<div class="gpn-between gpn-mb">' +
          '<span class="gpn-muted">Showing <strong>' + list.length + '</strong> cycle(s) &middot; Sum: <strong style="color:var(--gpn-amber-bright)">' + formatINR(totalAmt) + '</strong></span>' +
        '</div>' +
        '<div class="gpn-row-list">' +
        list.slice(0, 150).map((c) => {
          const st = String(c.Payment_Status || 'UNPAID').toUpperCase();
          const isPaid = st === 'PAID';
          const isWaived = st === 'WAIVED';
          const isOverdue = !isPaid && !isWaived && Number(c.Days_Overdue || 0) > 0;
          const isAuto = String(c.Payment_Source || '').toUpperCase().includes('RAZORPAY');
          const accent = isPaid ? 'is-ok' : (isOverdue ? 'is-err' : (isWaived ? 'is-cyan' : 'is-gold'));

          return (
            '<div class="gpn-row ' + accent + ' is-clickable feeCycRow" data-id="' + esc(c.Cycle_ID) + '">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-title">' + esc(c.Student_Name) + '</span>' +
                    '<span class="gpn-badge gpn-badge-gold">' + esc(c.Student_ID) + '</span>' +
                    statusBadge(c.Bucket || st) +
                    (isPaid ? '<span class="gpn-badge ' + (isAuto ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' + (isAuto ? 'RAZORPAY AUTO' : 'MANUAL') + '</span>' : '') +
                    (c.Promo_Code ? '<span class="gpn-badge gpn-badge-gold">' + esc(c.Promo_Code) + ' (-' + formatINR(c.Discount_Amount) + ')</span>' : '') +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    '<span><strong>' + esc(c.Cycle_Label) + '</strong> (' + esc(c.Cycle_ID) + ')</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(c.Class || '-') + '</span>' +
                    (c.Teacher_ID ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(tMap[c.Teacher_ID] || c.Teacher_ID) + '</span>' : '') +
                  '</div>' +
                  '<div class="gpn-row-meta" style="margin-top:2px">' +
                    '<span>' + esc(c.Cycle_Start) + ' – ' + esc(c.Cycle_End) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>Due: <strong>' + esc(c.Due_Date) + '</strong></span>' +
                    (isOverdue ? '<span class="gpn-row-dot">&middot;</span><strong style="color:#FCA5A5">' + esc(c.Days_Overdue) + 'd overdue</strong>' : '') +
                    (isPaid ? '<span class="gpn-row-dot">&middot;</span><span>Paid via ' + esc(c.Payment_Method) + ' on ' + esc(c.Paid_At) + '</span>' : '') +
                    (c.Receipt_No ? '<span class="gpn-row-dot">&middot;</span><span>Receipt: <code>' + esc(c.Receipt_No) + '</code></span>' : '') +
                  '</div>' +
                '</div>' +
                '<div class="gpn-row-right">' +
                  '<span class="gpn-row-metric">' + formatINR(isPaid ? (c.Paid_Amount || c.Cycle_Fee) : c.Cycle_Fee) + '</span>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnCycManage" data-id="' + esc(c.Cycle_ID) + '">Manage</button>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>';

      const openPopup = (cid) => {
        const cyc = list.find((x) => x.Cycle_ID === cid);
        if (!cyc) return;
        openCycleActionsModal(cyc, isSuper, () => {
          invalidateCache(['cycles_UNPAID_ALL_', 'cycles_OVERDUE_ALL_', 'cycles_PAID_ALL_', 'cycles_ALL_ALL_']);
          fetchCycles(true);
        });
      };

      wrap.querySelectorAll('.feeCycRow').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          openPopup(row.dataset.id);
        });
      });
      wrap.querySelectorAll('.btnCycManage').forEach((b) => {
        b.addEventListener('click', () => openPopup(b.dataset.id));
      });
    }

    async function fetchCycles(force) {
      const search = el.querySelector('#fFeeSearch').value.trim();
      const status = el.querySelector('#fFeeStatus').value;
      const teacherId = el.querySelector('#fFeeTeacher').value;
      const cacheKey = 'cycles_' + status + '_' + teacherId + '_' + search;

      const c = !force ? getCached(cacheKey) : null;
      if (c) paintCycles(c);
      else el.querySelector('#feeRowsWrap').innerHTML = skeletonRows(4);

      const r = await GPN.api('fees.cycles.list', { search, status, teacherId });
      if (opts.getToken && opts.tok !== opts.getToken()) return;
      const wrap = el.querySelector('#feeRowsWrap');
      if (!r.ok) { if (wrap) wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.cycles) || [];
      setCached(cacheKey, list);
      paintCycles(list);
    }

    el.querySelector('#btnFeeLoad').addEventListener('click', () => fetchCycles(true));
    el.querySelector('#fFeeSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') fetchCycles(true); });
    ['fFeeStatus', 'fFeeTeacher'].forEach((id) => el.querySelector('#' + id).addEventListener('change', () => fetchCycles(false)));

    el.querySelector('#btnSyncCycles').addEventListener('click', async () => {
      const btn = el.querySelector('#btnSyncCycles');
      btn.disabled = true;
      btn.textContent = 'Syncing...';
      const r = await GPN.api('fees.cycles.sync');
      btn.disabled = false;
      btn.innerHTML = svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Sync DOJ Cycles</span>';
      if (r.ok) {
        toast('Checked ' + r.data.studentsChecked + ' students, created ' + r.data.cyclesCreated + ' new cycle(s).', 'ok');
        invalidateCache();
        fetchCycles(true);
      } else {
        toast(r.error || 'Sync failed.', 'err');
      }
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
        '<div class="meta">Session ' + esc(d.session || '2026-27') + ' &middot; Generated: ' + esc(d.generatedAt || todayISTStr()) + '</div></div></div></div>' +
        '<div class="box"><strong>Paid:</strong> ' + formatINR(tot.paidSum) + ' (' + (tot.paidCount || 0) + ') &nbsp;|&nbsp; <strong>Unpaid:</strong> ' + formatINR(tot.unpaidSum) + ' (' + (tot.unpaidCount || 0) + ')' +
        '<div class="meta">Refund Policy: <a href="' + esc(d.refundsUrl || GPN.URLS.REFUNDS) + '">' + esc(d.refundsUrl || GPN.URLS.REFUNDS) + '</a></div></div>' +
        '<table><thead><tr><th>Cycle</th><th>Student</th><th>Due Date</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' +
        (d.cycles || []).map((c) => '<tr><td>' + esc(c.Cycle_Label) + '</td><td><strong>' + esc(c.Student_Name) + '</strong> (' + esc(c.Student_ID) + ')</td><td>' + esc(c.Due_Date) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + esc(c.Payment_Status) + '</td><td>' + esc(c.Receipt_No || '-') + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN Center Fee Summary', html);
    });

    fetchCycles(Boolean(opts.forceRefresh));
  }

  function openCycleActionsModal(c, isSuper, onChanged) {
    const st = String(c.Payment_Status || 'UNPAID').toUpperCase();
    const isPaid = st === 'PAID';
    const isWaived = st === 'WAIVED';

    openModal('Manage Fee Cycle — ' + c.Cycle_ID,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div style="font-weight:800;color:#FFF">' + esc(c.Student_Name) + ' (' + esc(c.Student_ID) + ')</div>' +
        '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">' +
          esc(c.Cycle_Label) + ' &middot; Due ' + esc(c.Due_Date) + ' &middot; Fee ' + formatINR(c.Cycle_Fee) +
          (c.Receipt_No ? ' &middot; Receipt ' + esc(c.Receipt_No) : '') +
        '</div>' +
        (c.Notes ? '<div class="gpn-muted" style="font-size:0.76rem;margin-top:3px">Note: ' + esc(c.Notes) + '</div>' : '') +
      '</div>' +
      '<div class="gpn-act-grid">' +
        (!isPaid && !isWaived ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="fcMarkPaid">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Mark Paid</span></button>' : '') +
        (isPaid && c.Receipt_No ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="fcPrintRcp">' + svgIco('printer', 'gpn-svg-ico-xs') + '<span>Print Receipt</span></button>' : '') +
        (isPaid ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm" id="fcReverse">' + svgIco('undo', 'gpn-svg-ico-xs') + '<span>Reverse Payment</span></button>' : '') +
        (!isPaid ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="fcEditWaive">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Edit / Waive</span></button>' : '') +
        (isSuper && !isPaid ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" style="grid-column:1/-1" id="fcDelete">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete Unpaid Cycle (T0001)</span></button>' : '') +
      '</div>',
      { titleHtml: svgIco('card', 'gpn-svg-ico-sm') + '<span>' + esc(c.Cycle_ID) + ' Actions</span>', size: 'sm', centeredZoom: true }
    );

    const mpBtn = document.getElementById('fcMarkPaid');
    if (mpBtn) mpBtn.addEventListener('click', () => { closeModal(true); openMarkPaidModal(c, onChanged); });

    const prBtn = document.getElementById('fcPrintRcp');
    if (prBtn) {
      prBtn.addEventListener('click', async () => {
        prBtn.disabled = true;
        const rr = await GPN.api('reports.feeReceipt', { receiptNo: c.Receipt_No });
        prBtn.disabled = false;
        if (!rr.ok) { toast(rr.error || 'Receipt not found.', 'err'); return; }
        closeModal(true);
        printPureWhitePdf('Receipt ' + c.Receipt_No, buildFeeReceiptHtml(rr.data));
      });
    }

    const revBtn = document.getElementById('fcReverse');
    if (revBtn) {
      revBtn.addEventListener('click', async () => {
        closeModal(true);
        const ok = await confirmDialog(
          'Reverse Paid Cycle ' + c.Cycle_ID + '?',
          'Marks this cycle UNPAID, flags receipt ' + (c.Receipt_No || '') + ' REVERSED, and restores any redeemed Step B discount cycle cleanly.',
          { danger: true, okText: 'Reverse Payment' }
        );
        if (!ok) return;
        const rr = await GPN.api('fees.cycles.toggle', { cycleId: c.Cycle_ID, mode: 'REVERSE', reason: 'Admin reversed via Fees Console' });
        if (rr.ok) { toast('Payment reversed cleanly.', 'ok'); onChanged(); }
        else toast(rr.error || 'Reversal failed.', 'err');
      });
    }

    const ewBtn = document.getElementById('fcEditWaive');
    if (ewBtn) ewBtn.addEventListener('click', () => { closeModal(true); openEditWaiveModal(c, onChanged); });

    const delBtn = document.getElementById('fcDelete');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        closeModal(true);
        const ok = await confirmDialog('Delete Unpaid Cycle ' + c.Cycle_ID + '?', 'Permanently removes this unpaid fee cycle (Super Admin only).', { requireText: 'DELETE', danger: true });
        if (!ok) return;
        const dr = await GPN.api('fees.cycles.deleteUnpaid', { cycleId: c.Cycle_ID, confirmText: 'DELETE' });
        if (dr.ok) { toast('Cycle deleted.', 'ok'); onChanged(); }
        else toast(dr.error || 'Delete failed.', 'err');
      });
    }
  }

  function openMarkPaidModal(cycle, onSaved) {
    openModal('Record Manual Payment — ' + cycle.Cycle_ID,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div><strong>' + esc(cycle.Student_Name) + '</strong> (' + esc(cycle.Student_ID) + ') &middot; ' + esc(cycle.Cycle_Label) + '</div>' +
        '<div style="margin-top:4px">Full Cycle Amount (No Partial Payments): <strong style="color:var(--gpn-amber-bright)">' + formatINR(cycle.Cycle_Fee) + '</strong></div>' +
        '<div class="gpn-muted" style="font-size:0.75rem;margin-top:4px">Note: App-Only Fee Discount Codes apply exclusively to online portal Razorpay checkouts and cannot be applied on desk cash/UPI collections.</div>' +
      '</div>' +
      '<form id="frmMp">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Payment Method *</label><select class="gpn-select" id="mpMethod">' +
            '<option value="UPI">UPI (Direct Office)</option><option value="CASH">CASH (Office Desk)</option><option value="BANK_TRANSFER">BANK_TRANSFER</option><option value="CHEQUE">CHEQUE</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label>Reference / UTR (Optional)</label><input class="gpn-input" id="mpRef" placeholder="UTR / Receipt Ref"></div>' +
        '</div>' +
        '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer"><input type="checkbox" id="mpNotify" checked> Trigger WhatsApp Receipt Notification (respects Launch Kill-Switch)</label>' +
        '<button type="submit" class="gpn-btn gpn-btn-ok gpn-btn-block gpn-mt" id="btnMpGo">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Confirm Full Payment (' + formatINR(cycle.Cycle_Fee) + ')</span></button>' +
      '</form>',
      { titleHtml: svgIco('check', 'gpn-svg-ico-sm') + '<span>Record Manual Payment</span>', size: 'sm', centeredZoom: true }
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
      toast('Paid! Receipt ' + (r.data.Receipt_No || r.data.receiptId || '') + ' issued.', 'ok');
      if (onSaved) onSaved();
    });
  }

  function openEditWaiveModal(cycle, onSaved) {
    const isWaived = String(cycle.Payment_Status).toUpperCase() === 'WAIVED';
    openModal('Edit / Waive Cycle — ' + cycle.Cycle_ID,
      '<form id="frmEw">' +
        '<div class="gpn-field"><label>Cycle Label</label><input class="gpn-input" id="ewLbl" value="' + esc(cycle.Cycle_Label || '') + '"></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Cycle Fee (INR)</label><input class="gpn-input" type="number" min="0" id="ewFee" value="' + esc(cycle.Cycle_Fee || 0) + '"></div>' +
          '<div class="gpn-field"><label>Due Date (dd-MMM-yyyy)</label><input class="gpn-input" id="ewDue" value="' + esc(cycle.Due_Date || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="ewSt">' +
          '<option value="UNPAID"' + (!isWaived ? ' selected' : '') + '>UNPAID</option>' +
          '<option value="WAIVED"' + (isWaived ? ' selected' : '') + '>WAIVED (Zero Fee Waiver)</option>' +
        '</select></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Waiver / Edit Reason</label><input class="gpn-input" id="ewRea" value="' + esc(cycle.Notes || '') + '" placeholder="e.g. Scholarship waiver / DOJ adjustment"></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Changes</button>' +
      '</form>',
      { titleHtml: svgIco('edit', 'gpn-svg-ico-sm') + '<span>Edit / Waive ' + esc(cycle.Cycle_ID) + '</span>', size: 'sm', centeredZoom: true }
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
   * TAB 2: STEP B — APP-ONLY N-CYCLE FEE DISCOUNT CODES (FDxxxx)
   * ========================================================================== */
  async function renderFeePromosTab(el, isSuper, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('fee_promos') : null;

    function paint(promos) {
      const activeCnt = promos.filter((p) => p.is_active).length;
      const totalApplied = promos.reduce((s, p) => s + Number(p.applied_count || 0), 0);
      const totalSaved = promos.reduce((s, p) => s + Number(p.total_discount_given || 0), 0);

      el.innerHTML =
        '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Active Fee Codes</div><div class="gpn-kpi-value">' + activeCnt + '</div><div class="gpn-kpi-sub">' + promos.length + ' total configured</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Cycles Redeemed</div><div class="gpn-kpi-value">' + totalApplied + '</div><div class="gpn-kpi-sub">Portal online checkouts</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Total Discounts Granted</div><div class="gpn-kpi-value">' + formatINR(totalSaved) + '</div><div class="gpn-kpi-sub">Reversed cycles auto-restored</div></div>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('tag') + '<span>App-Only N-Cycle Fee Discount Codes (' + promos.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnRefPromos">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAllRedemp">' + svgIco('list', 'gpn-svg-ico-xs') + '<span>Redemption Log</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewFeePromo">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Create Discount Code</span></button>' +
            '</div>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0">Strictly enforced for <strong>Portal Online Razorpay Checkout only</strong> (blocked on office cash/UPI collection). Tracks per-student multi-month cycle limits (1–24 cycles) and restores redeemed cycles if reversed.</p>' +

          (promos.length
            ? '<div class="gpn-row-list">' +
              promos.map((p) => {
                const isAct = Boolean(p.is_active);
                const discLabel = p.discount_type === 'PERCENT'
                  ? (Number(p.discount_value) + '% OFF' + (Number(p.max_discount_cap) > 0 ? ' (Cap ' + formatINR(p.max_discount_cap) + ')' : ''))
                  : (formatINR(p.discount_value) + ' FLAT OFF');
                const scopeLabel = p.scope_type === 'GLOBAL'
                  ? 'All Students'
                  : (p.scope_type + ': ' + (p.scope_value || '-'));
                const perkLabel = p.perk_type && p.perk_type !== 'NONE'
                  ? (p.perk_type === 'WALLET_BONUS'
                    ? 'Wallet Bonus +' + formatINR(p.perk_value)
                    : 'E-Store Coupon ' + (p.perk_coupon_type === 'PERCENT' ? (p.perk_value + '%') : formatINR(p.perk_value)))
                  : 'No Extra Perk';
                const maxUses = Number(p.max_total_uses || 0) > 0 ? String(p.max_total_uses) : 'Unlimited';

                return (
                  '<div class="gpn-row ' + (isAct ? 'is-gold' : 'is-cyan') + ' is-clickable feePromoRow" data-id="' + esc(p.promo_id) + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-badge gpn-badge-gold">' + esc(p.code) + '</span>' +
                          '<span class="gpn-row-title">' + esc(p.title) + '</span>' +
                          '<span class="gpn-badge gpn-badge-info">' + esc(p.promo_id) + '</span>' +
                          statusBadge(isAct ? 'ACTIVE' : 'INACTIVE') +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span><strong>' + esc(discLabel) + '</strong></span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Scope: ' + esc(scopeLabel) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Up to <strong>' + esc(p.max_cycles) + '</strong> cycle(s)/student</span>' +
                        '</div>' +
                        '<div class="gpn-row-meta" style="margin-top:2px">' +
                          '<span>Used: <strong>' + esc(p.applied_count || 0) + '</strong> / ' + esc(maxUses) + '</span>' +
                          (Number(p.reversed_count || 0) > 0 ? '<span class="gpn-row-dot">&middot;</span><span>Reversed: ' + esc(p.reversed_count) + '</span>' : '') +
                          '<span class="gpn-row-dot">&middot;</span><span>Saved: ' + formatINR(p.total_discount_given || 0) + '</span>' +
                          '<span class="gpn-row-dot">&middot;</span><span>Perk: ' + esc(perkLabel) + '</span>' +
                          (p.valid_until ? '<span class="gpn-row-dot">&middot;</span><span>Valid till ' + esc(fmtIsoIstDate(p.valid_until)) + '</span>' : '<span class="gpn-row-dot">&middot;</span><span>No expiry</span>') +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnPromoManage" data-id="' + esc(p.promo_id) + '">Manage</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No App-Only Fee Discount Codes created yet. Tap Create Discount Code to launch a portal-only monthly fee offer.')) +
        '</div>';

      const reload = () => {
        invalidateCache('fee_promos');
        renderFeePromosTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnRefPromos').addEventListener('click', reload);
      el.querySelector('#btnNewFeePromo').addEventListener('click', () => openCreateFeePromoModal(reload));
      el.querySelector('#btnAllRedemp').addEventListener('click', () => openRedemptionsModal('', 'All Fee Discount Redemptions'));

      const openPopup = (pid) => {
        const promo = promos.find((x) => x.promo_id === pid);
        if (!promo) return;
        openPromoActionsModal(promo, isSuper, reload);
      };

      el.querySelectorAll('.feePromoRow').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          openPopup(row.dataset.id);
        });
      });
      el.querySelectorAll('.btnPromoManage').forEach((b) => {
        b.addEventListener('click', () => openPopup(b.dataset.id));
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(3);

    const r = await GPN.api('fees.promos.list');
    if (opts.getToken && opts.tok !== opts.getToken()) return;
    if (!r.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not load fee discount codes.') + '</div>'; return; }
    const promos = (r.data && r.data.promos) || [];
    setCached('fee_promos', promos);
    paint(promos);
  }

  function openPromoActionsModal(p, isSuper, onChanged) {
    const isAct = Boolean(p.is_active);
    const totalUsed = Number(p.applied_count || 0) + Number(p.reversed_count || 0);

    openModal('Manage Fee Discount — ' + p.code,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div style="font-weight:800;color:#FFF">' + esc(p.code) + ' — ' + esc(p.title) + '</div>' +
        '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">' +
          esc(p.promo_id) + ' &middot; ' + (p.discount_type === 'PERCENT' ? (p.discount_value + '% OFF') : (formatINR(p.discount_value) + ' FLAT')) +
          ' &middot; Max ' + esc(p.max_cycles) + ' cycles/student &middot; Applied: ' + esc(p.applied_count || 0) +
        '</div>' +
      '</div>' +
      '<div class="gpn-act-grid">' +
        '<button type="button" class="gpn-btn ' + (isAct ? 'gpn-btn-warn' : 'gpn-btn-ok') + ' gpn-btn-sm" id="fpToggle">' + svgIco('power', 'gpn-svg-ico-xs') + '<span>' + (isAct ? 'Pause Code' : 'Activate Code') + '</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="fpEditLim">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Edit Limits / Expiry</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" style="grid-column:1/-1" id="fpViewRed">' + svgIco('list', 'gpn-svg-ico-xs') + '<span>View Redemptions (' + esc(totalUsed) + ')</span></button>' +
        (isSuper && totalUsed === 0
          ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" style="grid-column:1/-1" id="fpDel">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete Unused Code (T0001)</span></button>'
          : '') +
      '</div>',
      { titleHtml: svgIco('tag', 'gpn-svg-ico-sm') + '<span>' + esc(p.code) + ' Actions</span>', size: 'sm', centeredZoom: true }
    );

    document.getElementById('fpToggle').addEventListener('click', async () => {
      const r = await GPN.api('fees.promos.toggle', { promoId: p.promo_id, isActive: !isAct });
      if (r.ok) { closeModal(true); toast(p.code + ' is now ' + (!isAct ? 'ACTIVE' : 'PAUSED') + '.', 'ok'); onChanged(); }
      else toast(r.error || 'Toggle failed.', 'err');
    });

    document.getElementById('fpEditLim').addEventListener('click', () => {
      closeModal(true);
      openModal('Update Limits — ' + p.code,
        '<form id="frmFpLim">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label>Max Cycles / Student (1–24)</label><input class="gpn-input" type="number" min="1" max="24" id="fplCyc" value="' + esc(p.max_cycles || 1) + '"></div>' +
            '<div class="gpn-field"><label>Max Total Uses (0 = Unlimited)</label><input class="gpn-input" type="number" min="0" id="fplTot" value="' + esc(p.max_total_uses || 0) + '"></div>' +
          '</div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Valid Until (IST Date, Optional)</label><input class="gpn-input" type="date" id="fplExp" value="' + esc(toYmdInput(p.valid_until)) + '"></div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Save Limits</button>' +
        '</form>',
        { size: 'sm', centeredZoom: true }
      );
      document.getElementById('frmFpLim').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const ymd = document.getElementById('fplExp').value;
        const r = await GPN.api('fees.promos.toggle', {
          promoId: p.promo_id,
          isActive: isAct,
          maxCycles: Number(document.getElementById('fplCyc').value || 1),
          maxTotalUses: Number(document.getElementById('fplTot').value || 0),
          validUntil: ymd ? (ymd + 'T23:59:59+05:30') : null
        });
        if (r.ok) { closeModal(true); toast('Limits updated for ' + p.code + '.', 'ok'); onChanged(); }
        else toast(r.error || 'Update failed.', 'err');
      });
    });

    document.getElementById('fpViewRed').addEventListener('click', () => {
      closeModal(true);
      openRedemptionsModal(p.promo_id, 'Redemptions — ' + p.code);
    });

    const delBtn = document.getElementById('fpDel');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        closeModal(true);
        const ok = await confirmDialog('Delete Unused Code ' + p.code + '?', 'Permanently removes ' + p.promo_id + ' (has 0 redemptions).', { danger: true });
        if (!ok) return;
        const r = await GPN.api('fees.promos.delete', { promoId: p.promo_id });
        if (r.ok) { toast('Deleted ' + p.code + '.', 'ok'); onChanged(); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    }
  }

  function openCreateFeePromoModal(onSaved) {
    openModal('Create App-Only Fee Discount Code',
      '<form id="frmNewFp">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Promo Code *</label><input class="gpn-input" id="fpCode" required minlength="3" maxlength="24" placeholder="e.g. GPNAPP10" style="text-transform:uppercase"></div>' +
          '<div class="gpn-field"><label>Display Title *</label><input class="gpn-input" id="fpTitle" required placeholder="e.g. App Checkout 10% Off (3 Months)"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Discount Type *</label><select class="gpn-select" id="fpDType"><option value="PERCENT">PERCENT (%)</option><option value="FLAT">FLAT (INR)</option></select></div>' +
          '<div class="gpn-field"><label>Discount Value *</label><input class="gpn-input" type="number" min="1" step="0.5" id="fpDVal" required value="10"></div>' +
          '<div class="gpn-field"><label>Max Cap (INR, 0 = None)</label><input class="gpn-input" type="number" min="0" id="fpCap" value="0"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Target Scope *</label><select class="gpn-select" id="fpScope"><option value="GLOBAL">GLOBAL (All Students)</option><option value="CLASS">CLASS (Single Class)</option><option value="STUDENT">STUDENT (Single Sxxxx)</option></select></div>' +
          '<div class="gpn-field gpn-hidden" id="fpScopeClsWrap"><label>Select Class (Locked)</label><select class="gpn-select" id="fpScopeCls">' + classOptionsHtml('Class 10') + '</select></div>' +
          '<div class="gpn-field gpn-hidden" id="fpScopeStuWrap"><label>Student ID (e.g. S0003)</label><input class="gpn-input" id="fpScopeStu" placeholder="S0001" style="text-transform:uppercase"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Max Cycles / Student (1–24) *</label><input class="gpn-input" type="number" min="1" max="24" id="fpMaxCyc" value="3"></div>' +
          '<div class="gpn-field"><label>Max Total Uses (0 = Unlimited)</label><input class="gpn-input" type="number" min="0" id="fpMaxTot" value="0"></div>' +
          '<div class="gpn-field"><label>Valid Until (Optional)</label><input class="gpn-input" type="date" id="fpExp"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Optional Bonus Perk</label><select class="gpn-select" id="fpPerk"><option value="NONE">NONE</option><option value="WALLET_BONUS">WALLET_BONUS (Exam Wallet INR)</option><option value="ESTORE_COUPON">ESTORE_COUPON (Auto-Minted)</option></select></div>' +
          '<div class="gpn-field gpn-hidden" id="fpPerkValWrap"><label>Perk Value</label><input class="gpn-input" type="number" min="0" id="fpPerkVal" value="0"></div>' +
          '<div class="gpn-field gpn-hidden" id="fpPerkTypeWrap"><label>E-Store Coupon Type</label><select class="gpn-select" id="fpPerkCType"><option value="FLAT">FLAT (INR)</option><option value="PERCENT">PERCENT (%)</option></select></div>' +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnFpCreate">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Create Fee Discount Code</span></button>' +
      '</form>',
      { titleHtml: svgIco('tag', 'gpn-svg-ico-sm') + '<span>Create App-Only Fee Discount Code</span>', size: 'md', centeredZoom: true }
    );

    const scopeSel = document.getElementById('fpScope');
    const clsWrap = document.getElementById('fpScopeClsWrap');
    const stuWrap = document.getElementById('fpScopeStuWrap');
    scopeSel.addEventListener('change', () => {
      clsWrap.classList.toggle('gpn-hidden', scopeSel.value !== 'CLASS');
      stuWrap.classList.toggle('gpn-hidden', scopeSel.value !== 'STUDENT');
    });

    const perkSel = document.getElementById('fpPerk');
    const pValWrap = document.getElementById('fpPerkValWrap');
    const pTypeWrap = document.getElementById('fpPerkTypeWrap');
    perkSel.addEventListener('change', () => {
      pValWrap.classList.toggle('gpn-hidden', perkSel.value === 'NONE');
      pTypeWrap.classList.toggle('gpn-hidden', perkSel.value !== 'ESTORE_COUPON');
    });

    document.getElementById('frmNewFp').addEventListener('submit', async (e) => {
      e.preventDefault();
      const scopeType = scopeSel.value;
      const scopeValue = scopeType === 'CLASS'
        ? document.getElementById('fpScopeCls').value
        : (scopeType === 'STUDENT' ? document.getElementById('fpScopeStu').value.trim().toUpperCase() : '');
      const ymd = document.getElementById('fpExp').value;
      const btn = document.getElementById('btnFpCreate');
      btn.disabled = true;

      const r = await GPN.api('fees.promos.create', {
        code: document.getElementById('fpCode').value.trim().toUpperCase(),
        title: document.getElementById('fpTitle').value.trim(),
        discountType: document.getElementById('fpDType').value,
        discountValue: Number(document.getElementById('fpDVal').value || 0),
        maxDiscountCap: Number(document.getElementById('fpCap').value || 0),
        scopeType,
        scopeValue,
        maxCycles: Number(document.getElementById('fpMaxCyc').value || 1),
        maxTotalUses: Number(document.getElementById('fpMaxTot').value || 0),
        perkType: perkSel.value,
        perkValue: perkSel.value === 'NONE' ? 0 : Number(document.getElementById('fpPerkVal').value || 0),
        perkCouponType: document.getElementById('fpPerkCType').value,
        validUntil: ymd ? (ymd + 'T23:59:59+05:30') : null
      });
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Created fee discount code ' + r.data.promo.code + '!', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Could not create fee discount code.', 'err');
    });
  }

  async function openRedemptionsModal(promoId, title) {
    openModal(title, loading('Loading redemption ledger...'), {
      titleHtml: svgIco('list', 'gpn-svg-ico-sm') + '<span>' + esc(title) + '</span>',
      size: 'lg'
    });
    const r = await GPN.api('fees.promos.redemptions', { promoId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
    const rows = (r.data && r.data.redemptions) || [];
    if (!rows.length) { body.innerHTML = empty('No fee discount redemptions recorded yet.'); return; }

    body.innerHTML =
      '<div class="gpn-row-list">' +
      rows.map((x) => {
        const isRev = String(x.status || '').toUpperCase() === 'REVERSED';
        return (
          '<div class="gpn-row ' + (isRev ? 'is-err' : 'is-ok') + '">' +
            '<div class="gpn-row-main">' +
              '<div class="gpn-row-body">' +
                '<div class="gpn-row-head">' +
                  '<span class="gpn-badge gpn-badge-gold">' + esc(x.promo_code) + '</span>' +
                  '<span class="gpn-row-title">' + esc(x.student_name || x.student_id) + '</span>' +
                  '<span class="gpn-badge gpn-badge-info">' + esc(x.student_id) + '</span>' +
                  statusBadge(x.status) +
                '</div>' +
                '<div class="gpn-row-meta">' +
                  '<span>' + esc(x.class_name || '-') + '</span><span class="gpn-row-dot">&middot;</span>' +
                  '<span>Cycle #' + esc(x.cycle_use_no) + ' (' + esc(x.month_label || x.fee_cycle_id) + ')</span><span class="gpn-row-dot">&middot;</span>' +
                  '<span>Base ' + formatINR(x.original_amount) + ' &minus; ' + formatINR(x.discount_amount) + ' = <strong>' + formatINR(x.net_amount) + '</strong></span>' +
                '</div>' +
                '<div class="gpn-row-meta" style="margin-top:2px">' +
                  '<span>Applied: ' + esc(fmtIsoIstDateTime(x.applied_at || x.created_at)) + '</span>' +
                  (x.receipt_id ? '<span class="gpn-row-dot">&middot;</span><span>Receipt: <code>' + esc(x.receipt_id) + '</code></span>' : '') +
                  (x.perk_granted_ref ? '<span class="gpn-row-dot">&middot;</span><span>Perk: <code>' + esc(x.perk_granted_ref) + '</code></span>' : '') +
                '</div>' +
              '</div>' +
              '<div class="gpn-row-right"><span class="gpn-row-metric">-' + formatINR(x.discount_amount) + '</span></div>' +
            '</div>' +
          '</div>'
        );
      }).join('') +
      '</div>';
  }

  /* ==========================================================================
   * TAB 3: AUTOMATION DASHBOARD, MASTER KILL-SWITCH & 90-DAY LOG PRUNING
   * ========================================================================== */
  async function renderAutomationTab(el, isSuper, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('auto') : null;

    function paint(d) {
      const live = Boolean(d.launchEnabled);

      el.innerHTML =
        '<div class="gpn-card ' + (live ? '' : 'gpn-card-gold') + ' gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('shield') + '<span>Master Automation Kill-Switch</span></h3>' +
            '<div class="gpn-flex">' +
              (isSuper ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAutoArch90">' + svgIco('archive', 'gpn-svg-ico-xs') + '<span>Prune &gt;90d Logs</span></button>' : '') +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAutoRef">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
            '<div>' +
              '<div>Status: ' + (live ? '<span class="gpn-badge gpn-badge-ok">LIVE — REAL MESSAGES ACTIVE</span>' : '<span class="gpn-badge gpn-badge-warn">STAGING DRY-RUN (INR 0 META SPEND)</span>') + '</div>' +
              '<div class="gpn-muted" style="font-size:0.8rem;margin-top:4px">Digest Inbox: <code>' + esc(d.adminEmailTo) + '</code> &middot; Staging Test Mobile: <code>' + esc(d.testAdminWhatsApp) + '</code></div>' +
            '</div>' +
            (isSuper
              ? '<button type="button" class="gpn-btn ' + (live ? 'gpn-btn-danger' : 'gpn-btn-ok') + '" id="btnFlipKs">' + svgIco('power', 'gpn-svg-ico-xs') + '<span>' + (live ? 'Pause to Staging (FALSE)' : 'Activate Live Mode (TRUE)') + '</span></button>'
              : '<span class="gpn-badge gpn-badge-info">Super Admin Controlled</span>') +
          '</div>' +
        '</div>' +

        '<div class="gpn-grid gpn-grid-2">' +

          '<div class="gpn-card">' +
            '<h4 class="gpn-card-title" style="margin-bottom:8px">' + svgIco('message') + '<span>WhatsApp Message Log (' + (d.messageLogs || []).length + ')</span></h4>' +
            '<div class="gpn-table-wrap" style="max-height:300px">' +
            ((d.messageLogs || []).length
              ? '<table class="gpn-table"><thead><tr><th>Sent</th><th>Student / Day</th><th>Template</th><th>Status</th></tr></thead><tbody>' +
                d.messageLogs.slice(0, 40).map((m) =>
                  '<tr><td style="font-size:0.75rem;white-space:nowrap">' + esc(m.Sent_At) + '</td><td>' + esc(m.Student_ID) + ' (D' + esc(m.Reminder_Day) + ')</td><td><code style="font-size:0.75rem">' + esc(m.Template_Name) + '</code></td><td>' + statusBadge(m.Delivery_Status || m.API_Status) + '</td></tr>'
                ).join('') + '</tbody></table>'
              : empty('No WhatsApp dispatch logs yet.')) +
            '</div>' +
          '</div>' +

          '<div class="gpn-card">' +
            '<h4 class="gpn-card-title" style="margin-bottom:8px">' + svgIco('bell') + '<span>Razorpay &amp; Webhook Log (' + (d.webhookLogs || []).length + ')</span></h4>' +
            '<div class="gpn-table-wrap" style="max-height:300px">' +
            ((d.webhookLogs || []).length
              ? '<table class="gpn-table"><thead><tr><th>Received</th><th>Source / Event</th><th>External Ref</th><th>Status</th></tr></thead><tbody>' +
                d.webhookLogs.slice(0, 40).map((w) =>
                  '<tr><td style="font-size:0.75rem;white-space:nowrap">' + esc(w.Received_At) + '</td><td>' + esc(w.Source) + ' &middot; ' + esc(w.Event_Type) + '</td><td><code style="font-size:0.74rem">' + esc(w.External_Ref) + '</code></td><td>' + statusBadge(w.Status) + '</td></tr>'
                ).join('') + '</tbody></table>'
              : empty('No webhook events recorded yet.')) +
            '</div>' +
          '</div>' +

          '<div class="gpn-card">' +
            '<h4 class="gpn-card-title" style="margin-bottom:8px">' + svgIco('mail') + '<span>Admin Digest Email Log (' + (d.emailLogs || []).length + ')</span></h4>' +
            '<div class="gpn-table-wrap" style="max-height:260px">' +
            ((d.emailLogs || []).length
              ? '<table class="gpn-table"><thead><tr><th>Sent</th><th>Subject</th><th>Type</th><th>Status</th></tr></thead><tbody>' +
                d.emailLogs.slice(0, 30).map((em) =>
                  '<tr><td style="font-size:0.75rem;white-space:nowrap">' + esc(em.Sent_At) + '</td><td style="font-size:0.8rem">' + esc(em.Subject) + '</td><td>' + esc(em.Overdue_Count) + '</td><td>' + statusBadge(em.Status) + '</td></tr>'
                ).join('') + '</tbody></table>'
              : empty('No admin digest emails logged yet.')) +
            '</div>' +
          '</div>' +

          '<div class="gpn-card">' +
            '<h4 class="gpn-card-title" style="margin-bottom:8px">' + svgIco('activity') + '<span>DOJ Fee Sync &amp; Activity Log (' + (d.syncLogs || []).length + ')</span></h4>' +
            '<div class="gpn-table-wrap" style="max-height:260px">' +
            ((d.syncLogs || []).length
              ? '<table class="gpn-table"><thead><tr><th>Run At</th><th>Actor</th><th>Checked</th><th>Created</th></tr></thead><tbody>' +
                d.syncLogs.slice(0, 20).map((s) =>
                  '<tr><td style="font-size:0.75rem;white-space:nowrap">' + esc(s.Run_At) + '</td><td>' + esc(s.Actor) + '</td><td>' + esc(s.Students_Checked) + '</td><td><strong>' + esc(s.Cycles_Created) + '</strong></td></tr>'
                ).join('') + '</tbody></table>'
              : empty('No DOJ sync runs logged yet.')) +
            '</div>' +
          '</div>' +

        '</div>';

      const reload = () => {
        invalidateCache('auto');
        renderAutomationTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnAutoRef').addEventListener('click', reload);

      const archBtn = el.querySelector('#btnAutoArch90');
      if (archBtn) {
        archBtn.addEventListener('click', async () => {
          const ok = await confirmDialog(
            'Prune Operational Logs Older Than 90 Days?',
            'Cleans 90+ day old Message, Webhook, Email, Activity, and Resolved Error rows in PostgreSQL (6-hourly encrypted backups remain archived in Private R2 gpn-db-backups).'
          );
          if (!ok) return;
          const ar = await GPN.api('maintenance.logs.archiveNow');
          if (ar.ok) { toast('Pruned ' + (ar.data.totalArchived || 0) + ' old log row(s).', 'ok'); reload(); }
          else toast(ar.error || 'Maintenance failed.', 'err');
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
          if (kr.ok) { toast('SYSTEM_LAUNCH_ENABLED = ' + (target ? 'TRUE' : 'FALSE'), 'ok'); reload(); }
          else toast(kr.error || 'Failed.', 'err');
        });
      }
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const r = await GPN.api('auto.dashboard');
    if (opts.getToken && opts.tok !== opts.getToken()) return;
    if (!r.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
    const fresh = r.data || {};
    setCached('auto', fresh);
    paint(fresh);
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-fees'] = { render };
})();
