/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-fees.js
 * Role: 4-Tab GPN Center Fees, Session Matrix, Targeted Coupons & Automation
 * Companions:
 * - modules/mod-admin-fees-matrix.js (window.GPN_ADMIN_FEES_MATRIX)
 * - modules/mod-admin-fees-promos.js (window.GPN_ADMIN_FEES_PROMOS)
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, formatDateIST, todayISTStr, statusBadge,
    toast, openModal, closeModal, confirm: confirmDialog,
    printPureWhitePdf, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  const U = GPN.URLS || {};
  const FALLBACK_OFFICE_HOURS = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const SYNTHETIC_RCP_RE = /^(prior|migrated|pre[-_ ]?app|legacy|none|n\/a|-+)$/i;

  const SVG_PATHS = {
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    undo: '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    archive: '<polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.card;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function getPrintLogo(brandLogo) {
    return brandLogo || U.INSTITUTE_LOGO || U.LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
  }

  function getLiveOfficeHours() {
    if (GPN.ui && typeof GPN.ui.getOfficeHours === 'function') return GPN.ui.getOfficeHours('en');
    return GPN.OFFICE_HOURS || FALLBACK_OFFICE_HOURS;
  }

  function fmtDateSafe(val) {
    if (!val || val === '-') return '-';
    if (typeof formatDateIST === 'function') {
      const f = formatDateIST(val);
      if (f) return f;
    }
    return String(val);
  }

  function scrollAdminTopInstant() {
    try {
      const main = document.getElementById('adminMain') || document.querySelector('main');
      if (main && typeof main.scrollTo === 'function') main.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      global.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } catch (e) {}
  }

  /* 01. DEFENSIVE COMPANION LOADER (FEE MATRIX + TARGETED COUPONS) */
  const _companionPromises = Object.create(null);

  function loadCompanionScript(relPath) {
    if (_companionPromises[relPath]) return _companionPromises[relPath];
    let p;
    if (global.GPN_BOOT && typeof global.GPN_BOOT.loadScript === 'function') {
      p = global.GPN_BOOT.loadScript(relPath);
    } else {
      p = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        const ver = (global.GPN && global.GPN.VERSION) || '2026.6.1';
        const base = (global.GPN && typeof global.GPN.resolveAsset === 'function')
          ? global.GPN.resolveAsset(relPath) : ('./' + relPath);
        s.src = base + '?v=' + encodeURIComponent(ver);
        s.async = false;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Could not load ' + relPath));
        (document.head || document.documentElement).appendChild(s);
      });
    }
    _companionPromises[relPath] = p.catch((err) => { delete _companionPromises[relPath]; throw err; });
    return _companionPromises[relPath];
  }

  async function ensureMatrixCompanion() {
    if (!global.GPN_ADMIN_FEES_MATRIX) await loadCompanionScript('modules/mod-admin-fees-matrix.js');
    return global.GPN_ADMIN_FEES_MATRIX || null;
  }

  async function ensurePromosCompanion() {
    if (!global.GPN_ADMIN_FEES_PROMOS) await loadCompanionScript('modules/mod-admin-fees-promos.js');
    return global.GPN_ADMIN_FEES_PROMOS || null;
  }

  /* 02. STALE-WHILE-REVALIDATE TAB CACHE */
  const TAB_CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);

  function getCached(key) {
    const item = _cache[key];
    return (!item || (Date.now() - item.ts) > TAB_CACHE_TTL_MS) ? null : item.data;
  }
  function setCached(key, data) { _cache[key] = { data, ts: Date.now() }; }
  function invalidateCache(keys) {
    if (!keys) { Object.keys(_cache).forEach((k) => { delete _cache[k]; }); return; }
    (Array.isArray(keys) ? keys : [keys]).forEach((k) => { delete _cache[k]; });
  }

  /* 03. PURE-WHITE OFFICIAL GPN CENTER FEE RECEIPT HTML */
  const PRINT_RECEIPT_CSS = '.doc-right{text-align:right;font-size:12px}.doc-amt{font-size:15px}.doc-meta-gap{margin-top:6px}';

  function buildFeeReceiptHtml(d) {
    const b = (d && d.brand) || {};
    const r = (d && d.receipt) || {};
    const s = (d && d.student) || {};
    const isAuto = String(r.Source || '').toUpperCase().includes('RAZORPAY') || String(r.Method || '').toUpperCase() === 'RAZORPAY';
    const discAmt = Number(r.Discount_Amount || 0);
    const origAmt = Number(r.Original_Amount || r.Amount || 0);
    const refundsUrl = b.refundsUrl || U.REFUNDS || 'https://my.guidedpathnoida.in/digital/#refunds';

    return (
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(getPrintLogo(b.logo)) + '" alt="Guided Path Noida">' +
          '<div><h2>' + esc(b.name || 'Guided Path Noida') + '</h2>' +
          '<div class="meta">' + esc(b.address || 'Sector 62, Noida, Uttar Pradesh') + ' &middot; Official GPN Center Fee Receipt</div></div>' +
        '</div>' +
        '<div class="doc-right">' +
          '<div><strong>Receipt No:</strong> ' + esc(r.Receipt_No || '-') + '</div>' +
          '<div><strong>Paid (IST):</strong> ' + esc(fmtDateSafe(r.Paid_At || todayISTStr())) + '</div>' +
          '<div><strong>Status:</strong> ' + esc(r.Status || 'VALID') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="box"><table><tbody>' +
        '<tr><th>Student Name</th><td><strong>' + esc(s.Student_Name || r.Student_Name || '-') + '</strong></td><th>Student ID</th><td><strong>' + esc(s.Student_ID || r.Student_ID || '-') + '</strong></td></tr>' +
        '<tr><th>Father / Guardian</th><td>' + esc(s.Father_Name || r.Father_Name || '-') + '</td><th>Class / Batch</th><td>' + esc(s.Class || r.Class || '-') + (s.Batch_Name ? ' &middot; ' + esc(s.Batch_Name) : '') + '</td></tr>' +
        '<tr><th>Fee Cycle</th><td><strong>' + esc(r.Cycle_Label || '-') + '</strong> (' + esc(r.Cycle_ID || '-') + ')</td><th>Payment Channel</th><td>' + esc(r.Method || '-') + ' (' + (isAuto ? 'Online Auto' : 'Office Manual') + ')</td></tr>' +
        (discAmt > 0 ? '<tr><th>Cycle Base Fee</th><td>' + formatINR(origAmt) + '</td><th>Portal Promo (' + esc(r.Promo_Code || 'OFFER') + ')</th><td>-' + formatINR(discAmt) + '</td></tr>' : '') +
        '<tr><th>Reference ID</th><td>' + esc(r.Reference || '-') + '</td><th>Net Amount Paid</th><td><strong class="doc-amt">' + formatINR(r.Amount) + '</strong> (Full Cycle Paid)</td></tr>' +
      '</tbody></table></div>' +
      '<div class="box">' +
        '<div class="meta"><strong>Policy Note:</strong> Monthly GPN Center Fees are anchored to Date of Joining (DOJ). Full cycle settlement only. Official Refund Policy: <a href="' + esc(refundsUrl) + '">' + esc(refundsUrl) + '</a></div>' +
        '<div class="meta doc-meta-gap"><strong>Office Hours:</strong> ' + esc(getLiveOfficeHours()) + ' &middot; Generated (IST): ' + esc(fmtDateSafe((d && d.generatedAt) || todayISTStr())) + '</div>' +
      '</div>'
    );
  }

  /* 04. MODULE ENTRY POINT (4 TABS) */
  async function render(container, user) {
    const isSuper = Boolean(user && String(user.role || '').toUpperCase() === 'SUPER_ADMIN');
    let activeTab = 'ledger';
    let renderToken = 0;

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="ledger">' + svgIco('card') + '<span>Fee Cycles</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="matrix">' + svgIco('grid') + '<span>Session Fee Matrix</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="promos">' + svgIco('tag') + '<span>Fee Coupons</span></button>' +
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
        scrollAdminTopInstant();
        loadTab(false);
      });
    });

    async function loadTab(forceRefresh) {
      renderToken++;
      const tok = renderToken;

      if (activeTab === 'ledger') return renderFeeLedgerTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
      if (activeTab === 'matrix') {
        bodyEl.innerHTML = skeletonCards(3);
        try {
          const M = await ensureMatrixCompanion();
          if (tok !== getToken()) return;
          if (!M || typeof M.renderFeeMatrixTab !== 'function') throw new Error('Session Fee Matrix companion is unavailable.');
          return M.renderFeeMatrixTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
        } catch (err) {
          bodyEl.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((err && err.message) || 'Could not load Fee Matrix.') + '</div>';
          return;
        }
      }
      if (activeTab === 'promos') {
        bodyEl.innerHTML = skeletonRows(3);
        try {
          const P = await ensurePromosCompanion();
          if (tok !== getToken()) return;
          if (!P || typeof P.renderFeePromosTab !== 'function') throw new Error('Targeted Fee Coupons companion is unavailable.');
          return P.renderFeePromosTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
        } catch (err) {
          bodyEl.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((err && err.message) || 'Could not load Fee Coupons.') + '</div>';
          return;
        }
      }
      if (activeTab === 'auto') return renderAutomationTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
    }

    loadTab(false);
  }

  /* 05. TAB 1: DOJ-ANCHORED GPN CENTER FEE CYCLES */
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
          '<div class="gpn-flex gpn-gap-sm">' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnPrintFeeSum">' + svgIco('printer', 'gpn-svg-ico-xs') + '<span>Print Summary</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSyncCycles">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Sync DOJ Cycles</span></button>' +
          '</div>' +
        '</div>' +
        '<p class="gpn-muted gpn-mt-0 gpn-text-sm">ONLINE-only students are automatically excluded. Portal checkouts settle via Razorpay (with optional App-Only Fee Coupons); office cash/UPI payments record as manual fallback.</p>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<input class="gpn-input gpn-flex-1" id="fFeeSearch" placeholder="Search student, ID, cycle, receipt...">' +
          '<select class="gpn-select" id="fFeeStatus">' +
            '<option value="UNPAID">UNPAID</option><option value="OVERDUE">OVERDUE</option>' +
            '<option value="PAID">PAID</option><option value="WAIVED">WAIVED</option><option value="ALL">ALL</option>' +
          '</select>' +
          '<select class="gpn-select" id="fFeeTeacher"><option value="ALL">All Faculty</option>' +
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
      if (!list.length) { wrap.innerHTML = empty('No fee cycles match your filter.'); return; }
      const totalAmt = list.reduce((s, c) => s + Number(c.Cycle_Fee || 0), 0);

      wrap.innerHTML =
        '<div class="gpn-between gpn-mb"><span class="gpn-muted">Showing <strong>' + list.length + '</strong> cycle(s) &middot; Sum: <strong class="gpn-text-gold">' + formatINR(totalAmt) + '</strong></span></div>' +
        '<div class="gpn-row-list">' +
        list.slice(0, 150).map((c) => {
          const st = String(c.Payment_Status || 'UNPAID').toUpperCase();
          const isPaid = st === 'PAID';
          const isWaived = st === 'WAIVED';
          const isOverdue = !isPaid && !isWaived && Number(c.Days_Overdue || 0) > 0;
          const isAuto = String(c.Payment_Source || '').toUpperCase().includes('RAZORPAY');
          const hasRealRcp = Boolean(c.Receipt_No && !SYNTHETIC_RCP_RE.test(String(c.Receipt_No).trim()));
          const accent = isPaid ? 'is-ok' : (isOverdue ? 'is-err' : 'is-cyan');

          return (
            '<div class="gpn-row ' + accent + ' is-clickable feeCycRow" data-id="' + esc(c.Cycle_ID) + '">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-title">' + esc(c.Student_Name) + '</span>' +
                    '<span class="gpn-badge gpn-badge-gold">' + esc(c.Student_ID) + '</span>' +
                    (isPaid && !hasRealRcp ? '<span class="gpn-badge gpn-badge-ok">Paid (Prior)</span>' : statusBadge(c.Bucket || st)) +
                    (isPaid && hasRealRcp ? '<span class="gpn-badge ' + (isAuto ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' + (isAuto ? 'RAZORPAY AUTO' : 'MANUAL') + '</span>' : '') +
                    (c.Promo_Code ? '<span class="gpn-badge gpn-badge-gold">' + esc(c.Promo_Code) + ' (-' + formatINR(c.Discount_Amount) + ')</span>' : '') +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    '<span><strong>' + esc(c.Cycle_Label) + '</strong> (' + esc(c.Cycle_ID) + ')</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(c.Class || '-') + '</span>' +
                    (c.Teacher_ID ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(tMap[c.Teacher_ID] || c.Teacher_ID) + '</span>' : '') +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    '<span>' + esc(fmtDateSafe(c.Cycle_Start)) + ' – ' + esc(fmtDateSafe(c.Cycle_End)) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>Due: <strong>' + esc(fmtDateSafe(c.Due_Date)) + '</strong></span>' +
                    (isOverdue ? '<span class="gpn-row-dot">&middot;</span><strong class="gpn-text-err">' + esc(c.Days_Overdue) + 'd overdue</strong>' : '') +
                    (isPaid && hasRealRcp ? '<span class="gpn-row-dot">&middot;</span><span>Paid via ' + esc(c.Payment_Method) + ' on ' + esc(fmtDateSafe(c.Paid_At)) + '</span>' : '') +
                    (hasRealRcp ? '<span class="gpn-row-dot">&middot;</span><span>Receipt: <code>' + esc(c.Receipt_No) + '</code></span>' : '') +
                  '</div>' +
                '</div>' +
                '<div class="gpn-row-right">' +
                  '<span class="gpn-row-metric">' + formatINR(isPaid ? (c.Paid_Amount || c.Cycle_Fee) : c.Cycle_Fee) + '</span>' +
                  '<button type="button" class="gpn-btn gpn-btn-xs btnCycManage" data-id="' + esc(c.Cycle_ID) + '">Manage</button>' +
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
      wrap.querySelectorAll('.feeCycRow').forEach((row) => row.addEventListener('click', (e) => {
        if (!e.target.closest('button')) openPopup(row.dataset.id);
      }));
      wrap.querySelectorAll('.btnCycManage').forEach((b) => b.addEventListener('click', () => openPopup(b.dataset.id)));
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
      } else toast(r.error || 'Sync failed.', 'err');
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
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(getPrintLogo()) + '" alt="Guided Path Noida">' +
          '<div><h2>Guided Path Noida — GPN Center Fee Summary</h2>' +
          '<div class="meta">Session ' + esc(d.session || '2026-27') + ' &middot; Generated (IST): ' + esc(fmtDateSafe(d.generatedAt || todayISTStr())) + '</div></div></div></div>' +
        '<div class="box"><strong>Paid:</strong> ' + formatINR(tot.paidSum) + ' (' + (tot.paidCount || 0) + ') &nbsp;|&nbsp; <strong>Unpaid:</strong> ' + formatINR(tot.unpaidSum) + ' (' + (tot.unpaidCount || 0) + ')' +
          '<div class="meta">Refund Policy: <a href="' + esc(d.refundsUrl || U.REFUNDS) + '">' + esc(d.refundsUrl || U.REFUNDS) + '</a> &middot; Office Hours: ' + esc(getLiveOfficeHours()) + '</div></div>' +
        '<table><thead><tr><th>Cycle</th><th>Student</th><th>Due Date (IST)</th><th>Fee</th><th>Status</th><th>Receipt</th></tr></thead><tbody>' +
          (d.cycles || []).map((c) => '<tr><td>' + esc(c.Cycle_Label) + '</td><td><strong>' + esc(c.Student_Name) + '</strong> (' + esc(c.Student_ID) + ')</td><td>' + esc(fmtDateSafe(c.Due_Date)) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + esc(c.Payment_Status) + '</td><td>' + esc(c.Receipt_No || '-') + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN Center Fee Summary', html);
    });

    fetchCycles(Boolean(opts.forceRefresh));
  }

  function openCycleActionsModal(c, isSuper, onChanged) {
    const st = String(c.Payment_Status || 'UNPAID').toUpperCase();
    const isPaid = st === 'PAID';
    const isWaived = st === 'WAIVED';
    const hasRealRcp = Boolean(c.Receipt_No && !SYNTHETIC_RCP_RE.test(String(c.Receipt_No).trim()));

    openModal('Manage Fee Cycle — ' + c.Cycle_ID,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div class="gpn-fw-700 gpn-text-strong">' + esc(c.Student_Name) + ' (' + esc(c.Student_ID) + ')</div>' +
        '<div class="gpn-muted gpn-text-xs gpn-mt-xs">' +
          esc(c.Cycle_Label) + ' &middot; Due ' + esc(fmtDateSafe(c.Due_Date)) + ' &middot; Fee ' + formatINR(c.Cycle_Fee) +
          (hasRealRcp ? (' &middot; Receipt ' + esc(c.Receipt_No)) : (isPaid ? ' &middot; Paid (Prior)' : '')) +
        '</div>' +
        (c.Notes ? '<div class="gpn-muted gpn-text-xs gpn-mt-xs">Note: ' + esc(c.Notes) + '</div>' : '') +
      '</div>' +
      '<div class="gpn-act-grid">' +
        (!isPaid && !isWaived ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="fcMarkPaid">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Mark Paid</span></button>' : '') +
        (isPaid && hasRealRcp ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="fcPrintRcp">' + svgIco('printer', 'gpn-svg-ico-xs') + '<span>Print Receipt</span></button>' : '') +
        (isPaid ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="fcReverse">' + svgIco('undo', 'gpn-svg-ico-xs') + '<span>Reverse Payment</span></button>' : '') +
        (!isPaid ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="fcEditWaive">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Edit / Waive</span></button>' : '') +
        (isSuper && !isPaid ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm gpn-col-full" id="fcDelete">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete Unpaid Cycle (T0001)</span></button>' : '') +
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
        printPureWhitePdf('Receipt ' + c.Receipt_No, buildFeeReceiptHtml(rr.data), { extraCss: PRINT_RECEIPT_CSS });
      });
    }

    const revBtn = document.getElementById('fcReverse');
    if (revBtn) {
      revBtn.addEventListener('click', async () => {
        closeModal(true);
        const ok = await confirmDialog('Reverse Paid Cycle ' + c.Cycle_ID + '?', 'Marks this cycle UNPAID, flags any issued receipt REVERSED, and restores any redeemed multi-month fee coupon cycle cleanly.', { danger: true, okText: 'Reverse Payment' });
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
        '<div class="gpn-mt-xs">Full Cycle Amount (No Partial Payments): <strong class="gpn-text-gold">' + formatINR(cycle.Cycle_Fee) + '</strong></div>' +
        '<div class="gpn-muted gpn-text-xs gpn-mt-xs">App-Only Fee Discount Codes apply exclusively to online portal Razorpay checkouts.</div>' +
      '</div>' +
      '<form id="frmMp">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="mpMethod">Payment Method *</label><select class="gpn-select" id="mpMethod">' +
            '<option value="UPI">UPI (Direct Office)</option><option value="CASH">CASH (Office Desk)</option><option value="BANK_TRANSFER">BANK_TRANSFER</option><option value="CHEQUE">CHEQUE</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label for="mpRef">Reference / UTR (Optional)</label><input class="gpn-input" id="mpRef" placeholder="UTR / Receipt Ref"></div>' +
        '</div>' +
        '<label class="gpn-flex gpn-mt-sm gpn-text-sm"><input type="checkbox" id="mpNotify" checked> Trigger WhatsApp Receipt Notification (respects Launch Kill-Switch)</label>' +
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
        '<div class="gpn-field"><label for="ewLbl">Cycle Label</label><input class="gpn-input" id="ewLbl" value="' + esc(cycle.Cycle_Label || '') + '"></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="ewFee">Cycle Fee (INR)</label><input class="gpn-input" type="number" min="0" id="ewFee" value="' + esc(cycle.Cycle_Fee || 0) + '"></div>' +
          '<div class="gpn-field"><label for="ewDue">Due Date (dd-MMM-yyyy)</label><input class="gpn-input" id="ewDue" data-gpn-date="1" value="' + esc(fmtDateSafe(cycle.Due_Date)) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="ewSt">Status</label><select class="gpn-select" id="ewSt">' +
          '<option value="UNPAID"' + (!isWaived ? ' selected' : '') + '>UNPAID</option>' +
          '<option value="WAIVED"' + (isWaived ? ' selected' : '') + '>WAIVED (Zero Fee Waiver)</option>' +
        '</select></div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="ewRea">Waiver / Edit Reason</label><input class="gpn-input" id="ewRea" value="' + esc(cycle.Notes || '') + '" placeholder="e.g. Scholarship waiver / DOJ adjustment"></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Changes</button>' +
      '</form>',
      { titleHtml: svgIco('edit', 'gpn-svg-ico-sm') + '<span>Edit / Waive ' + esc(cycle.Cycle_ID) + '</span>', size: 'sm', centeredZoom: true }
    );
    if (typeof GPN.initDatePickers === 'function') GPN.initDatePickers(document.getElementById('gpnModalBody'));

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

  /* 06. TAB 4: AUTOMATION DASHBOARD, MASTER KILL-SWITCH & 90-DAY LOG PRUNING */
  async function renderAutomationTab(el, isSuper, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('auto') : null;

    function paint(d) {
      const live = Boolean(d.launchEnabled);

      el.innerHTML =
        '<div class="gpn-card ' + (live ? '' : 'is-spotlight ') + 'gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('shield') + '<span>Master Automation Kill-Switch</span></h3>' +
            '<div class="gpn-flex gpn-gap-sm">' +
              (isSuper ? '<button type="button" class="gpn-btn gpn-btn-sm" id="btnAutoArch90">' + svgIco('archive', 'gpn-svg-ico-xs') + '<span>Prune &gt;90d Logs</span></button>' : '') +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnAutoRef">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="gpn-between gpn-gap-md">' +
            '<div>' +
              '<div>Status: ' + (live ? '<span class="gpn-badge gpn-badge-ok">LIVE — REAL MESSAGES ACTIVE</span>' : '<span class="gpn-badge gpn-badge-warn">STAGING DRY-RUN (INR 0 META SPEND)</span>') + '</div>' +
              '<div class="gpn-muted gpn-text-xs gpn-mt-xs">Digest Inbox: <code>' + esc(d.adminEmailTo) + '</code> &middot; Staging Test Mobile: <code>' + esc(d.testAdminWhatsApp) + '</code></div>' +
            '</div>' +
            (isSuper
              ? '<button type="button" class="gpn-btn ' + (live ? 'gpn-btn-danger' : 'gpn-btn-ok') + '" id="btnFlipKs">' + svgIco('power', 'gpn-svg-ico-xs') + '<span>' + (live ? 'Pause to Staging (FALSE)' : 'Activate Live Mode (TRUE)') + '</span></button>'
              : '<span class="gpn-badge gpn-badge-info">Super Admin Controlled</span>') +
          '</div>' +
        '</div>' +

        '<div class="gpn-grid gpn-grid-2">' +
          '<div class="gpn-card">' +
            '<h4 class="gpn-card-title gpn-mb-sm">' + svgIco('message') + '<span>WhatsApp Message Log (' + (d.messageLogs || []).length + ')</span></h4>' +
            '<div class="gpn-table-wrap gpn-att-scroll">' +
              ((d.messageLogs || []).length
                ? '<table class="gpn-table"><thead><tr><th>Sent</th><th>Student / Day</th><th>Template</th><th>Status</th></tr></thead><tbody>' +
                  d.messageLogs.slice(0, 40).map((m) => '<tr><td class="gpn-nowrap gpn-text-xs">' + esc(m.Sent_At) + '</td><td>' + esc(m.Student_ID) + ' (D' + esc(m.Reminder_Day) + ')</td><td><code>' + esc(m.Template_Name) + '</code></td><td>' + statusBadge(m.Delivery_Status || m.API_Status) + '</td></tr>').join('') + '</tbody></table>'
                : empty('No WhatsApp dispatch logs yet.')) +
            '</div>' +
          '</div>' +

          '<div class="gpn-card">' +
            '<h4 class="gpn-card-title gpn-mb-sm">' + svgIco('bell') + '<span>Razorpay &amp; Webhook Log (' + (d.webhookLogs || []).length + ')</span></h4>' +
            '<div class="gpn-table-wrap gpn-att-scroll">' +
              ((d.webhookLogs || []).length
                ? '<table class="gpn-table"><thead><tr><th>Received</th><th>Source / Event</th><th>External Ref</th><th>Status</th></tr></thead><tbody>' +
                  d.webhookLogs.slice(0, 40).map((w) => '<tr><td class="gpn-nowrap gpn-text-xs">' + esc(w.Received_At) + '</td><td>' + esc(w.Source) + ' &middot; ' + esc(w.Event_Type) + '</td><td><code>' + esc(w.External_Ref) + '</code></td><td>' + statusBadge(w.Status) + '</td></tr>').join('') + '</tbody></table>'
                : empty('No webhook events recorded yet.')) +
            '</div>' +
          '</div>' +

          '<div class="gpn-card">' +
            '<h4 class="gpn-card-title gpn-mb-sm">' + svgIco('mail') + '<span>Admin Digest Email Log (' + (d.emailLogs || []).length + ')</span></h4>' +
            '<div class="gpn-table-wrap gpn-att-scroll">' +
              ((d.emailLogs || []).length
                ? '<table class="gpn-table"><thead><tr><th>Sent</th><th>Subject</th><th>Count</th><th>Status</th></tr></thead><tbody>' +
                  d.emailLogs.slice(0, 30).map((em) => '<tr><td class="gpn-nowrap gpn-text-xs">' + esc(em.Sent_At) + '</td><td class="gpn-text-sm">' + esc(em.Subject) + '</td><td>' + esc(em.Overdue_Count) + '</td><td>' + statusBadge(em.Status) + '</td></tr>').join('') + '</tbody></table>'
                : empty('No admin digest emails logged yet.')) +
            '</div>' +
          '</div>' +

          '<div class="gpn-card">' +
            '<h4 class="gpn-card-title gpn-mb-sm">' + svgIco('activity') + '<span>DOJ Fee Sync &amp; Activity Log (' + (d.syncLogs || []).length + ')</span></h4>' +
            '<div class="gpn-table-wrap gpn-att-scroll">' +
              ((d.syncLogs || []).length
                ? '<table class="gpn-table"><thead><tr><th>Run At</th><th>Actor</th><th>Checked</th><th>Created</th></tr></thead><tbody>' +
                  d.syncLogs.slice(0, 20).map((s) => '<tr><td class="gpn-nowrap gpn-text-xs">' + esc(s.Run_At) + '</td><td>' + esc(s.Actor) + '</td><td>' + esc(s.Students_Checked) + '</td><td><strong>' + esc(s.Cycles_Created) + '</strong></td></tr>').join('') + '</tbody></table>'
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
          const ok = await confirmDialog('Prune Operational Logs Older Than 90 Days?', 'Cleans 90+ day old Message, Webhook, Email, Activity, and Resolved Error rows in PostgreSQL (6-hourly encrypted backups remain archived in Private R2 gpn-db-backups).');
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

  global.GPN_MODULES = global.GPN_MODULES || {};
  global.GPN_MODULES['admin-fees'] = { render };
})(window);
