/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-estore-purchases.js
 * Role: Pass 4 (File 12E) — E-Store My Purchases, Expiring Private R2 Signed
 *   Downloads & Pure-White A4 Invoice PDF Controller
 *   - Loads authenticated orders via estore.myPurchases (Buyer + Beneficiary)
 *   - Syncs linkedStudentId & linked-student switch banner for Uxxxx buyers
 *   - Signs expiring Private R2 links via estore.download.signUrl (Worker #2
 *     secure-dl.guidedpathnoida.in) with live MM:SS countdown & 1-tap Refresh
 *   - Prints Pure-White A4 Order Invoice PDF using gpn-logo1.jpg
 *   - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN) +
 *   pages/page-estore-auth.js + pages/page-estore-perks.js
 * Exposes: window.GPN_ESTORE_PURCHASES
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const noop = () => {};
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

  const getGpn = () => global.GPN || {};
  const getAuth = () => global.GPN_ESTORE_AUTH || {};
  const getPerks = () => global.GPN_ESTORE_PERKS || {};

  let ctx = {
    getUser: () => null,
    setUser: noop,
    getIcons: () => ({})
  };

  const activeDownloadTimers = {};

  function getIco() {
    const GPN = getGpn();
    const U = GPN.URLS || {};
    const custom = (typeof ctx.getIcons === 'function' ? ctx.getIcons() : {}) || {};
    return Object.assign({
      print: U.ICON_PRINT,
      files: U.ICON_STUDY_FILES
    }, custom);
  }

  /* ==========================================================================
   * 01. DOWNLOAD TIMER CLEANUP & SIGNED PRIVATE R2 DOWNLOAD ENGINE
   * ========================================================================== */
  function clearDownloadTimers() {
    Object.keys(activeDownloadTimers).forEach((k) => {
      global.clearInterval(activeDownloadTimers[k]);
      delete activeDownloadTimers[k];
    });
  }

  async function triggerSignedDownload(orderId, productId, slotId, triggerBtn) {
    const GPN = getGpn();
    const { esc, toast } = GPN.ui;
    const slot = $(slotId);
    const span = triggerBtn ? triggerBtn.querySelector('span') : null;

    if (triggerBtn) {
      triggerBtn.disabled = true;
      if (span) span.textContent = 'Signing link...';
    }

    const res = await GPN.api('estore.download.signUrl', { orderId, productId });

    if (triggerBtn) {
      triggerBtn.disabled = false;
      if (span) span.textContent = 'Secure Download';
    }

    if (!res || !res.ok || !res.data || !res.data.url) {
      toast((res && res.error) || 'Could not generate secure download link.', 'err');
      return;
    }

    const dlUrl = res.data.url;
    const ttl = Number(res.data.expiresInSeconds || 600);
    const expMs = Date.now() + ttl * 1000;

    global.open(dlUrl, '_blank', 'noopener,noreferrer');

    if (!slot) return;
    global.clearInterval(activeDownloadTimers[slotId]);

    function renderTimer() {
      const rem = Math.max(0, Math.floor((expMs - Date.now()) / 1000));
      if (rem <= 0) {
        global.clearInterval(activeDownloadTimers[slotId]);
        delete activeDownloadTimers[slotId];
        slot.innerHTML =
          '<div class="dl-timer-box is-expired">' +
            '<span>Secure link expired.</span>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="ref_' + esc(slotId) + '">Refresh Link</button>' +
          '</div>';
        on('ref_' + slotId, 'click', () => triggerSignedDownload(orderId, productId, slotId));
        return;
      }

      const mm = String(Math.floor(rem / 60)).padStart(2, '0');
      const ss = String(rem % 60).padStart(2, '0');
      slot.innerHTML =
        '<div class="dl-timer-box">' +
          '<a href="' + esc(dlUrl) + '" target="_blank" rel="noopener noreferrer"><strong>Open / Save PDF</strong></a>' +
          '<span>&middot; Expires in <strong>' + mm + ':' + ss + '</strong></span>' +
        '</div>';
    }

    renderTimer();
    activeDownloadTimers[slotId] = global.setInterval(renderTimer, 1000);
  }

  /* ==========================================================================
   * 02. PURE-WHITE A4 ORDER INVOICE PDF (STRICTLY gpn-logo1.jpg)
   * ========================================================================== */
  function printOrderInvoice(ord) {
    const GPN = getGpn();
    const { esc, formatINR, formatDateIST, printPureWhitePdf } = GPN.ui;
    const user = ctx.getUser();
    if (!ord || !user) return;

    const printLogo = (GPN.URLS && GPN.URLS.INSTITUTE_LOGO) || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
    const refundUrl = (GPN.URLS && GPN.URLS.REFUNDS) || 'https://my.guidedpathnoida.in/digital/#refunds';
    const items = Array.isArray(ord.Items) ? ord.Items : [];

    const rows = items.map((it) => (
      '<tr>' +
        '<td>' + esc(it.productId) + '</td>' +
        '<td>' + esc(it.name) + '</td>' +
        '<td>' + esc(it.productType) + '</td>' +
        '<td>' + esc(it.qty || 1) + '</td>' +
      '</tr>'
    )).join('');

    const body =
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(printLogo) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>Guided Path Noida</h2>' +
            '<div class="meta">Official E-Store Order Invoice &middot; Sector 62, Noida</div>' +
          '</div>' +
        '</div>' +
        '<div class="meta">' +
          '<strong>Order: ' + esc(ord.Order_ID) + '</strong><br>' +
          'Date: ' + esc(formatDateIST(ord.Order_Date)) +
        '</div>' +
      '</div>' +
      '<div class="box">' +
        '<strong>Buyer:</strong> ' + esc(user.displayName || user.fullName || user.userId) + ' (' + esc(user.userId) + ')' +
        (ord.Beneficiary_Student_ID ? ' &middot; <strong>Beneficiary Student:</strong> ' + esc(ord.Beneficiary_Student_ID) : '') +
        '<br><strong>Payment Method:</strong> ' + esc(ord.Method || 'ONLINE') +
        ' &middot; <strong>Status:</strong> ' + esc(ord.Payment_Status || 'PAID') +
      '</div>' +
      '<table>' +
        '<thead><tr><th>Product ID</th><th>Item</th><th>Type</th><th>Qty</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>' +
      '<div class="box"><strong>Total Paid: ' + formatINR(ord.Amount_Paid) + '</strong></div>' +
      '<div class="meta">Policy &amp; Support: <a href="' + esc(refundUrl) + '">' + esc(refundUrl) + '</a></div>';

    printPureWhitePdf('GPN E-Store Invoice — ' + ord.Order_ID, body);
  }

  /* ==========================================================================
   * 03. LOAD & RENDER MY PURCHASES LIST
   * ========================================================================== */
  async function loadMyPurchases() {
    clearDownloadTimers();
    const GPN = getGpn();
    const { esc, formatINR, formatDateIST, statusBadge, r2Icon, sweepBrokenImages } = GPN.ui;
    const ICO = getIco();
    const auth = getAuth();
    const perks = getPerks();
    const wrap = $('purchasesWrap');
    if (!wrap) return;

    const user = ctx.getUser();
    if (!user) {
      wrap.innerHTML =
        '<div class="gpn-center">' +
          '<p class="gpn-muted">Sign in to view your purchased booklets, invoices, and instant secure download links.</p>' +
          '<button type="button" class="gpn-btn gpn-btn-primary" id="btnSignInForPurchases">Sign In to View Purchases &raquo;</button>' +
        '</div>';
      on('btnSignInForPurchases', 'click', () => {
        if (typeof auth.openVisitorAuthModal === 'function') {
          auth.openVisitorAuthModal('google', loadMyPurchases);
        }
      });
      return;
    }

    wrap.innerHTML = GPN.ui.skeletonRows(3);
    const res = await GPN.api('estore.myPurchases', {});
    if (!res || !res.ok || !res.data) {
      wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((res && res.error) || 'Could not load purchases.') + '</div>';
      return;
    }

    if (res.data.linkedStudentId && user.role === 'CUSTOMER') {
      user.linkedStudentId = res.data.linkedStudentId;
      ctx.setUser(user);
      GPN.auth.setSession(GPN.auth.getToken(), user);
      if (typeof perks.renderCustomerLinkedStudentBanner === 'function') {
        perks.renderCustomerLinkedStudentBanner();
      }
    }

    const list = Array.isArray(res.data.purchases) ? res.data.purchases : [];
    if (!list.length) {
      wrap.innerHTML = GPN.ui.empty('You have not completed any E-Store purchases yet.');
      return;
    }

    wrap.innerHTML = list.map((ord) => {
      const items = Array.isArray(ord.Items) ? ord.Items : [];
      const hasPhys = ord.Dispatch_Status && ord.Dispatch_Status !== 'NA';
      return (
        '<div class="purchase-card">' +
          '<div class="gpn-between">' +
            '<div>' +
              '<strong class="gpn-text-cyan">Order ' + esc(ord.Order_ID) + '</strong> &middot; ' +
              '<span class="gpn-muted">' + esc(formatDateIST(ord.Order_Date)) + '</span>' +
              (ord.Beneficiary_Student_ID
                ? ' &middot; <span class="gpn-badge gpn-badge-info">For ' + esc(ord.Beneficiary_Student_ID) + '</span>'
                : '') +
            '</div>' +
            '<div class="gpn-flex">' +
              statusBadge(ord.Payment_Status || 'PAID') +
              (hasPhys ? statusBadge(ord.Dispatch_Status) : '') +
              '<strong class="gpn-text-strong">' + formatINR(ord.Amount_Paid) + '</strong>' +
              '<button type="button" class="gpn-btn gpn-btn-xs btnPrintInvoice" data-oid="' + esc(ord.Order_ID) + '">' +
                r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') +
                '<span>Invoice</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
          items.map((it) => {
            const slotId = 'dl_' + ord.Order_ID + '_' + it.productId;
            return (
              '<div class="purchase-item-row">' +
                '<div class="gpn-between">' +
                  '<div>' +
                    '<strong>' + esc(it.name) + '</strong> ' +
                    (it.fromBundle ? '<span class="gpn-badge gpn-badge-gold">From ' + esc(it.fromBundle) + '</span> ' : '') +
                    '<span class="gpn-muted gpn-text-xs">(' + esc(it.productType) + ' &times; ' + esc(it.qty || 1) + ')</span>' +
                  '</div>' +
                  '<div class="gpn-flex">' +
                    (it.hasDownload
                      ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnSignDl" data-oid="' + esc(ord.Order_ID) + '" data-pid="' + esc(it.productId) + '" data-slot="' + esc(slotId) + '">' +
                          r2Icon(ICO.files, 'icon-study-files', 'gpn-r2-ico-xs') +
                          '<span>Secure Download</span>' +
                        '</button>'
                      : '') +
                    (it.linkedProgrammeId && user.role === 'CUSTOMER' && user.linkedStudentId
                      ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnQuickSwitchTests">Open Online Tests &raquo;</button>'
                      : '') +
                    (it.linkedProgrammeId && ['STUDENT', 'PARENT'].includes(user.role)
                      ? '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="./portal.html">Open Portal Tests &raquo;</a>'
                      : '') +
                  '</div>' +
                '</div>' +
                '<div id="' + esc(slotId) + '"></div>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      );
    }).join('');

    sweepBrokenImages(wrap);

    wrap.querySelectorAll('.btnSignDl').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerSignedDownload(btn.dataset.oid, btn.dataset.pid, btn.dataset.slot, btn);
      });
    });

    wrap.querySelectorAll('.btnQuickSwitchTests').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof perks.handleSwitchToLinkedStudent === 'function') {
          perks.handleSwitchToLinkedStudent();
        }
      });
    });

    wrap.querySelectorAll('.btnPrintInvoice').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ord = list.find((x) => x.Order_ID === btn.dataset.oid);
        if (ord) printOrderInvoice(ord);
      });
    });
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
  }

  global.GPN_ESTORE_PURCHASES = {
    init,
    clearDownloadTimers,
    triggerSignedDownload,
    printOrderInvoice,
    loadMyPurchases
  };
})(window);
