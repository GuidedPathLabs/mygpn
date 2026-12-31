/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-portal-parent-views.js
 * Role: Parent Portal Secondary Views Companion
 *   - renderFeesAndCart (Saved E-Store Cart, GPN Center Fees + Step B Promo,
 *     Paid (Prior) badge for migrated pre-app cycles without receipt rows,
 *     Child Exam Wallet Top-Up & Private R2 Study Material Downloads)
 *   - renderToppers (Zero #0/Rank 0 guard + 4 view tabs, Class/Test-Type
 *     filters on Offline Board only & Class Wise grouped sections)
 *   - renderHubs (Admin-controlled Official Resources)
 *   - renderVault (Report Card PDF, Official Fee Receipts & E-Store Orders —
 *     Welcome Kit PDF strictly removed per Admin-only boundary)
 * Companion: modules/mod-portal-parent-docs.js (window.GPN_PORTAL_PARENT_DOCS)
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 *        4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_PORTAL_PARENT_VIEWS
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, statusBadge, classOptionsHtml, toast,
    helpIcon, contextualPolicyLinks, printPureWhitePdf,
    sweepBrokenImages, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  const getNav = () => global.GPN_NAV || (global.GPN && global.GPN.nav) || null;
  const SYNTHETIC_RECEIPT_RE = /^(prior|migrated|pre[-_ ]?app|legacy|none|n\/a|-+)$/i;
  const PRIOR_METHODS = new Set(['PRIOR', 'MIGRATED', 'PRE_APP', 'PRE-APP', 'LEGACY']);

  function pushChildSwitchNav(tab, prevChildId, nextChildId) {
    const nav = getNav();
    if (nextChildId && nextChildId !== prevChildId && nav && typeof nav.pushCurrent === 'function') {
      nav.pushCurrent({ tab, childId: prevChildId });
    }
  }

  function buildReceiptLookup(fee) {
    const hasReceiptsList = Boolean(fee && Array.isArray(fee.receipts));
    const byNo = new Map();
    const byCycle = new Map();
    if (hasReceiptsList) {
      fee.receipts.forEach((rc) => {
        if (!rc) return;
        const rno = String(rc.Receipt_No || rc.receipt_no || '').trim();
        if (!rno || SYNTHETIC_RECEIPT_RE.test(rno)) return;
        byNo.set(rno.toUpperCase(), rno);
        const cid = String(rc.Cycle_ID || rc.cycle_id || '').trim().toUpperCase();
        if (cid && !byCycle.has(cid)) byCycle.set(cid, rno);
      });
    }
    return { hasReceiptsList, byNo, byCycle };
  }

  function resolvePrintableReceiptNo(cycle, lookup) {
    if (!cycle) return '';
    if (cycle.Has_Receipt === false || cycle.has_receipt === false) return '';
    const methodUp = String(cycle.Payment_Method || cycle.payment_method || '').trim().toUpperCase();
    if (PRIOR_METHODS.has(methodUp)) return '';

    const rawNo = String(cycle.Receipt_No || cycle.receipt_no || '').trim();
    const isSynthetic = !rawNo || SYNTHETIC_RECEIPT_RE.test(rawNo);
    const cidUp = String(cycle.Cycle_ID || cycle.cycle_id || '').trim().toUpperCase();

    if (lookup && lookup.hasReceiptsList) {
      if (!isSynthetic) {
        const verified = lookup.byNo.get(rawNo.toUpperCase());
        if (verified) return verified;
      }
      if (cidUp && lookup.byCycle.has(cidUp)) {
        return lookup.byCycle.get(cidUp);
      }
      return '';
    }
    return isSynthetic ? '' : rawNo;
  }

  /* ==========================================================================
   * 01. FEES (STEP B PROMO & PAID PRIOR BADGE), SAVED CHILD CART & EXAM WALLET
   * ========================================================================== */
  async function renderFeesAndCart(el, user, children, child, reload, ctx, DOCS, helpers) {
    const { ICO, icoHtml, fmtDateSafe } = DOCS;
    const { childModes, getCached, setCached, invalidateCache } = helpers;
    const sid = child.Student_ID;
    const modes = childModes(child);
    const cacheKey = 'par_fees_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(b) {
      const fee = b.fee || { cycles: [], unpaidTotal: 0 };
      const savedCart = b.savedCart || { items: [], subtotal: 0, couponCode: '' };
      const on = b.on || null;
      const receiptLookup = buildReceiptLookup(fee);

      el.innerHTML =
        DOCS.renderChildSwitcherHtml(children, child) +

        '<div class="gpn-card is-spotlight gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + icoHtml(ICO.cart, 'icon-cart', 'gpn-r2-ico-sm') + '<span>' + esc(child.Student_Name) + '\'s Saved E-Store Cart</span></h3>' +
            '<a class="gpn-btn gpn-btn-xs" id="btnParBrowseStore" href="./estore.html">Browse E-Store &raquo;</a>' +
          '</div>' +
          (savedCart.items && savedCart.items.length
            ? '<div class="gpn-row-list">' +
                savedCart.items.map((it) =>
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body"><div class="gpn-row-title">' + esc(it.name) + ' &times; ' + esc(it.qty || 1) + '</div></div>' +
                      '<div class="gpn-row-right"><span class="gpn-row-metric">' + formatINR(it.lineTotal || (it.unitPrice * (it.qty || 1))) + '</span></div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>' +
              '<div class="gpn-between gpn-mt">' +
                '<strong class="gpn-text-gold">Cart Total: ' + formatINR(savedCart.subtotal) + '</strong>' +
                '<div class="gpn-flex">' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPayCartRzp">' + icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-xs') + '<span>Pay via Razorpay</span></button>' +
                  (modes.hasOnline && on && on.walletBalance >= savedCart.subtotal && on.walletStatus !== 'HELD'
                    ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="btnPayCartWal">Pay from Child Wallet</button>'
                    : '') +
                  '<button type="button" class="gpn-btn gpn-btn-xs" id="btnClrCart">Clear</button>' +
                '</div>' +
              '</div>' +
              '<div class="gpn-mt-sm">' + contextualPolicyLinks(['privacy', 'refunds']) + '</div>'
            : empty(child.Student_Name + ' has no saved cart items waiting for payment.')) +
        '</div>' +

        (modes.hasOffline
          ? '<div class="gpn-card gpn-mb">' +
              '<div class="gpn-card-header">' +
                '<h3 class="gpn-card-title">' + icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>GPN Center Fees — ' + esc(child.Student_Name) + '</span>' + helpIcon('fees') + '</h3>' +
                '<span class="gpn-badge ' + (fee.unpaidTotal > 0 ? 'gpn-badge-warn' : 'gpn-badge-ok') + '">Pending: ' + formatINR(fee.unpaidTotal) + '</span>' +
              '</div>' +
              '<div class="gpn-mb">' + contextualPolicyLinks(['fees', 'refunds']) + '</div>' +
              ((fee.cycles || []).length
                ? '<div class="gpn-row-list">' +
                    fee.cycles.map((c) => {
                      const st = String(c.Payment_Status || '').toUpperCase();
                      const paid = st === 'PAID';
                      const unpaid = st === 'UNPAID' || st === 'OVERDUE';
                      const printableRcp = paid ? resolvePrintableReceiptNo(c, receiptLookup) : '';
                      const isPaidPrior = paid && !printableRcp;
                      return (
                        '<div class="gpn-row ' + (paid ? 'is-ok' : (st === 'OVERDUE' ? 'is-err' : 'is-cyan')) + '">' +
                          '<div class="gpn-row-main">' +
                            '<div class="gpn-row-body">' +
                              '<div class="gpn-row-head">' +
                                '<span class="gpn-row-title">' + esc(c.Cycle_Label) + '</span>' +
                                (isPaidPrior ? '' : statusBadge(st)) +
                                (c.Promo_Code ? '<span class="gpn-badge gpn-badge-gold">' + esc(c.Promo_Code) + '</span>' : '') +
                              '</div>' +
                              '<div class="gpn-row-meta"><span>Due (IST): ' + esc(fmtDateSafe(c.Due_Date)) + '</span><span class="gpn-row-dot">&middot;</span><span><strong>' + formatINR(paid ? (c.Paid_Amount || c.Cycle_Fee) : c.Cycle_Fee) + '</strong></span></div>' +
                            '</div>' +
                            '<div class="gpn-row-right">' +
                              (paid
                                ? (printableRcp
                                    ? '<button type="button" class="gpn-btn gpn-btn-xs btnParRcp" data-rcp="' + esc(printableRcp) + '">' + icoHtml(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Receipt</span></button>'
                                    : '<span class="gpn-badge gpn-badge-ok">Paid (Prior)</span>')
                                : (unpaid
                                    ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnParPayFee" data-cid="' + esc(c.Cycle_ID) + '">Pay ' + formatINR(c.Cycle_Fee) + '</button>'
                                    : '')) +
                            '</div>' +
                          '</div>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>'
                : empty('No fee cycles generated yet.')) +
            '</div>'
          : '') +

        (modes.hasOnline && on
          ? '<div class="gpn-card">' +
              '<div class="gpn-between gpn-gap-md">' +
                '<div class="gpn-flex gpn-gap-md">' +
                  icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-md') +
                  '<div>' +
                    '<h3 class="gpn-card-title gpn-m-0">' + esc(child.Student_Name) + '\'s Exam Wallet: ' + formatINR(on.walletBalance) + '</h3>' +
                    '<div class="gpn-muted gpn-text-xs gpn-mt-xs">Status: ' + esc(on.walletStatus) + ' &middot; Top up securely via Razorpay</div>' +
                  '</div>' +
                '</div>' +
                '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnParWalTop">Top Up Child Wallet</button>' +
              '</div>' +
              ((on.studyMaterials || []).length
                ? '<hr class="gpn-divider"><div class="gpn-row-list">' +
                    on.studyMaterials.map((m) =>
                      '<div class="gpn-row is-cyan">' +
                        '<div class="gpn-row-main">' +
                          '<div class="gpn-row-body"><div class="gpn-row-title">' + esc(m.Title) + '</div></div>' +
                          '<div class="gpn-row-right">' +
                            (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-xs btnParMatDl" data-mid="' + esc(m.Material_ID) + '">Download</button>' : '') +
                          '</div>' +
                        '</div>' +
                      '</div>'
                    ).join('') +
                  '</div>'
                : '') +
            '</div>'
          : '');

      sweepBrokenImages(el);
      DOCS.wireChildSwitcher(el, (nextId) => {
        pushChildSwitchNav('fees-cart', sid, nextId);
        if (nextId && typeof helpers.savePortalState === 'function') {
          helpers.savePortalState(user, 'fees-cart', nextId, false);
        }
        reload(false);
      });

      const browseStoreBtn = el.querySelector('#btnParBrowseStore');
      if (browseStoreBtn && typeof helpers.markEstoreJump === 'function') {
        browseStoreBtn.addEventListener('click', () => helpers.markEstoreJump());
      }

      const btnCartRzp = el.querySelector('#btnPayCartRzp');
      if (btnCartRzp) {
        btnCartRzp.addEventListener('click', async () => {
          await GPN.payments.startCheckout(
            {
              flow: 'ESTORE',
              gpnFlow: 'ESTORE',
              items: savedCart.items.map((x) => ({ productId: x.productId, qty: x.qty || 1, quantity: x.qty || 1 })),
              couponCode: savedCart.couponCode || '',
              beneficiaryStudentId: sid
            },
            { onSuccess: () => { invalidateCache(); reload(true); } }
          );
        });
      }

      const btnCartWal = el.querySelector('#btnPayCartWal');
      if (btnCartWal) {
        btnCartWal.addEventListener('click', async () => {
          btnCartWal.disabled = true;
          const r = await GPN.api('estore.cart.checkout', {
            items: savedCart.items.map((x) => ({ productId: x.productId, qty: x.qty || 1, quantity: x.qty || 1 })),
            couponCode: savedCart.couponCode || '',
            paymentMethod: 'WALLET',
            beneficiaryStudentId: sid
          });
          btnCartWal.disabled = false;
          if (r.ok) {
            const oid = (r.data && (r.data.Order_ID || (r.data.order && r.data.order.order_id))) || '';
            toast('Order ' + oid + ' paid from wallet & unlocked!', 'ok');
            invalidateCache();
            reload(true);
          } else {
            toast(r.error || 'Checkout failed.', 'err');
          }
        });
      }

      const btnClr = el.querySelector('#btnClrCart');
      if (btnClr) {
        btnClr.addEventListener('click', async () => {
          await GPN.api('estore.savedCart.clear', { studentId: sid });
          toast('Saved cart cleared.', 'ok');
          invalidateCache();
          reload(true);
        });
      }

      el.querySelectorAll('.btnParPayFee').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cyc = (fee.cycles || []).find((x) => x.Cycle_ID === btn.dataset.cid);
          if (!cyc) return;
          DOCS.openFeeCheckoutModal(cyc, child, () => { invalidateCache(); reload(true); });
        });
      });

      el.querySelectorAll('.btnParRcp').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const r = await GPN.api('reports.feeReceipt', { receiptNo: btn.dataset.rcp });
          if (!r.ok) { toast(r.error || 'Receipt not found.', 'err'); return; }
          printPureWhitePdf('Receipt — ' + btn.dataset.rcp, DOCS.buildReceiptHtml(r.data), { extraCss: DOCS.PRINT_DOC_CSS });
        });
      });

      const btnWal = el.querySelector('#btnParWalTop');
      if (btnWal) {
        btnWal.addEventListener('click', () => {
          DOCS.openWalletTopUpModal(child, () => { invalidateCache(); reload(true); });
        });
      }

      el.querySelectorAll('.btnParMatDl').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          const sr = await GPN.api('online.material.signUrl', { materialId: btn.dataset.mid, studentId: sid });
          btn.disabled = false;
          if (sr.ok && sr.data && sr.data.url) global.open(sr.data.url, '_blank', 'noopener');
          else toast(sr.error || 'Download failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const [feeRes, cartRes, onRes] = await Promise.all([
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.savedCart.get', { studentId: sid }),
      modes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      fee: (feeRes.ok && feeRes.data) || { cycles: [], unpaidTotal: 0 },
      savedCart: (cartRes.ok && cartRes.data) || { items: [], subtotal: 0, couponCode: '' },
      on: (onRes.ok && onRes.data) || null
    };
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  /* ==========================================================================
   * 02. DUAL-BOARD LEADERBOARD (ZERO #0 GUARD, FILTERS & CLASS WISE)
   * ========================================================================== */
  async function renderToppers(el, children, child, reload, ctx, DOCS, helpers) {
    const { ICO, icoHtml, resolveMasterBadge, tierClass } = DOCS;
    const sid = child.Student_ID;
    const modes = helpers.childModes(child);
    let board = modes.hasOffline ? 'offline' : 'online';
    let view = 'MONTHLY';
    let classFilter = child.Class || 'ALL';
    let testType = 'ALL';

    const VIEW_TABS = [
      { key: 'MONTHLY', label: 'Monthly' },
      { key: 'MAJOR_ONLY', label: 'Major Only' },
      { key: 'ALL_TIME', label: 'All-Time' },
      { key: 'CLASS_WISE', label: 'Class Wise' }
    ];

    el.innerHTML =
      DOCS.renderChildSwitcherHtml(children, child) +
      '<div class="gpn-card is-spotlight">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + icoHtml(ICO.toppers, 'icon-toppers-leaderboard', 'gpn-r2-ico-sm') + '<span>Hall of Excellence</span>' + helpIcon('leaderboard') + '</h3>' +
          '<a class="gpn-btn gpn-btn-xs" href="./leaderboard.html">Full Board</a>' +
        '</div>' +
        (modes.hasOffline && modes.hasOnline
          ? '<div class="gpn-tabs gpn-mb-sm">' +
              '<button type="button" class="gpn-tab-btn active" data-bd="offline">' + icoHtml(ICO.offline, 'icon-offline-board', 'gpn-r2-ico-xs') + '<span>Offline Center Board</span></button>' +
              '<button type="button" class="gpn-tab-btn" data-bd="online">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-xs') + '<span>Online Exams Board</span></button>' +
            '</div>'
          : '') +
        '<div id="pTopViewTabs" class="gpn-tabs gpn-mb-sm' + (board === 'online' ? ' gpn-hidden' : '') + '">' +
          VIEW_TABS.map((vt) =>
            '<button type="button" class="gpn-tab-btn' + (vt.key === view ? ' active' : '') + '" data-view="' + vt.key + '">' + esc(vt.label) + '</button>'
          ).join('') +
        '</div>' +
        '<div class="gpn-form-row gpn-mb-sm">' +
          '<div class="gpn-field">' +
            '<label for="pTopClassSel">Class</label>' +
            '<select class="gpn-select" id="pTopClassSel">' + classOptionsHtml(classFilter, { includeAll: true }) + '</select>' +
          '</div>' +
          '<div class="gpn-field' + (board === 'online' ? ' gpn-hidden' : '') + '" id="pTopTypeWrap">' +
            '<label for="pTopTypeSel">Test Type</label>' +
            '<select class="gpn-select" id="pTopTypeSel">' +
              '<option value="ALL">All Tests (Minor + Major)</option>' +
              '<option value="MINOR">Minor Tests Only</option>' +
              '<option value="MAJOR">Major Tests Only</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div id="pTopClarity" class="gpn-muted gpn-text-xs gpn-mb-sm"></div>' +
        '<div id="pTopWrap">' + skeletonRows(4) + '</div>' +
      '</div>';

    sweepBrokenImages(el);
    DOCS.wireChildSwitcher(el, (nextId) => {
      pushChildSwitchNav('toppers', sid, nextId);
      if (nextId && typeof helpers.savePortalState === 'function') {
        helpers.savePortalState(null, 'toppers', nextId, false);
      }
      reload(false);
    });

    const viewTabsEl = el.querySelector('#pTopViewTabs');
    const classSel = el.querySelector('#pTopClassSel');
    const typeWrap = el.querySelector('#pTopTypeWrap');
    const typeSel = el.querySelector('#pTopTypeSel');

    function filterValidRows(list) {
      return (Array.isArray(list) ? list : []).filter((x) => {
        const rk = Number(x.rank ?? x.Rank ?? 0);
        const tc = Number(x.tests_count ?? x.Tests_Count ?? 0);
        return rk >= 1 && tc >= 1;
      });
    }

    function renderRowsHtml(rows, tapBadgePool) {
      return (
        '<div class="gpn-row-list">' +
          rows.map((x) => {
            const xSid = String(x.student_id || x.Student_ID || '');
            const isChild = xSid.toUpperCase() === String(child.Student_ID).toUpperCase();
            const rk = Number(x.rank ?? x.Rank ?? 1);
            const nm = x.display_name || x.Display_Name || x.Student_Name || 'Student';
            const cls = x.class_name || x.Class || '';
            const cnt = Number(x.tests_count ?? x.Tests_Count ?? 1);
            const pct = Number(x.score_percent ?? x.Avg_Percentage ?? 0).toFixed(1);
            const rawBadges = board === 'offline'
              ? (Array.isArray(x.badges) ? x.badges : (Array.isArray(x.Auto_Badges) ? x.Auto_Badges : []))
              : [];
            const badges = rawBadges.map((bg) => resolveMasterBadge(bg)).filter(Boolean);
            const rewards = (board === 'offline' && isChild && Array.isArray(x.rewards || x.claimable_rewards))
              ? (x.rewards || x.claimable_rewards)
              : [];

            return (
              '<div class="gpn-row ' + (isChild ? 'is-ok' : 'is-cyan') + '">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-badge ' + (rk === 1 ? 'gpn-badge-gold' : 'gpn-badge-info') + '">#' + esc(rk) + '</span>' +
                      '<span class="gpn-row-title">' + esc(nm) + (isChild ? ' (Your Child)' : '') + '</span>' +
                    '</div>' +
                    '<div class="gpn-row-meta">' +
                      (cls ? '<span>' + esc(cls) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                      '<span>' + esc(cnt) + ' Test(s)</span>' +
                    '</div>' +
                    (badges.length
                      ? '<div class="gpn-badge-strip">' +
                          badges.map((bg) => {
                            const idx = tapBadgePool.push(bg) - 1;
                            return (
                              '<button type="button" class="gpn-badge-chip ' + tierClass(bg.tier) + ' btnParTopBadgeTap" data-tbidx="' + idx + '" title="Tap for badge details">' +
                                icoHtml(bg.iconUrl || ICO.star, bg.filename || bg.badge_key || 'badge-faculty-star', 'gpn-badge-thumb') +
                                '<span>' + esc(bg.shortTitle || bg.title) + '</span>' +
                              '</button>'
                            );
                          }).join('') +
                        '</div>'
                      : '') +
                    (rewards.length
                      ? '<div class="gpn-badge-strip">' +
                          rewards.map((rw) => '<span class="gpn-coupon-chip">' + esc(rw.reward_label || 'Reward') + (rw.coupon_code ? ': <strong>' + esc(rw.coupon_code) + '</strong>' : '') + '</span>').join('') +
                        '</div>'
                      : '') +
                  '</div>' +
                  '<div class="gpn-row-right"><span class="gpn-row-metric">' + esc(pct) + '%</span></div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      );
    }

    async function load() {
      const wrap = el.querySelector('#pTopWrap');
      const clar = el.querySelector('#pTopClarity');
      if (!wrap) return;

      if (viewTabsEl) viewTabsEl.classList.toggle('gpn-hidden', board === 'online');
      if (typeWrap) typeWrap.classList.toggle('gpn-hidden', board === 'online' || view === 'MAJOR_ONLY');

      if (clar) {
        clar.textContent = board === 'offline'
          ? 'Offline Center Merit (Monthly 5-Tests). 3D Gaming Achievement Badges are exclusively for Offline Center students — tap any badge for details.'
          : 'Online Exams Merit (Programme & Online Assessments). Ranked strictly by pure marks; 3D Achievement Badges are for Offline Center students only.';
      }

      wrap.innerHTML = skeletonRows(4);
      let r;
      if (board === 'offline') {
        const effType = view === 'MAJOR_ONLY' ? 'MAJOR' : testType;
        r = await GPN.api('offline.badges.liveBoard', {
          view,
          className: classFilter || 'ALL',
          testType: effType,
          limit: 60
        }, { silentAuthRedirect: true });
        if (!r || !r.ok) {
          r = await GPN.api('offline.leaderboard', { className: classFilter || 'ALL', limit: 60 });
        }
      } else {
        r = await GPN.api('online.leaderboard', { className: classFilter || 'ALL', limit: 60 });
      }

      if (ctx.tok !== ctx.getToken()) return;
      if (!r || !r.ok) {
        wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((r && r.error) || 'Could not load leaderboard.') + '</div>';
        return;
      }

      const tapBadgePool = [];
      const rawGroups = (board === 'offline' && view === 'CLASS_WISE' && r.data && Array.isArray(r.data.classGroups))
        ? r.data.classGroups
        : null;

      if (rawGroups && rawGroups.length) {
        const sections = rawGroups
          .map((g) => ({
            className: g.className || g.class_name || 'Class',
            rows: filterValidRows(g.leaderboard || g.students || g.rows || [])
          }))
          .filter((g) => g.rows.length > 0);

        if (!sections.length) {
          wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results');
          return;
        }
        wrap.innerHTML = sections.map((sec) =>
          '<div class="gpn-sec-label">' + esc(sec.className) + '</div>' +
          renderRowsHtml(sec.rows, tapBadgePool)
        ).join('');
      } else {
        const rows = filterValidRows((r.data && r.data.leaderboard) || []);
        if (!rows.length) {
          wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results');
          return;
        }
        wrap.innerHTML = renderRowsHtml(rows, tapBadgePool);
      }

      sweepBrokenImages(wrap);
      wrap.querySelectorAll('.btnParTopBadgeTap').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = tapBadgePool[Number(btn.dataset.tbidx)];
          if (item) DOCS.openParentBadgeModal(item);
        });
      });
    }

    el.querySelectorAll('[data-bd]').forEach((b) => {
      b.addEventListener('click', () => {
        if (board === b.dataset.bd) return;
        board = b.dataset.bd;
        el.querySelectorAll('[data-bd]').forEach((x) => x.classList.toggle('active', x === b));
        load();
      });
    });

    el.querySelectorAll('[data-view]').forEach((b) => {
      b.addEventListener('click', () => {
        if (view === b.dataset.view) return;
        view = b.dataset.view;
        el.querySelectorAll('[data-view]').forEach((x) => x.classList.toggle('active', x === b));
        if (view === 'CLASS_WISE' && classSel) {
          classFilter = 'ALL';
          classSel.value = 'ALL';
        }
        load();
      });
    });

    if (classSel) {
      classSel.addEventListener('change', () => {
        classFilter = classSel.value || 'ALL';
        load();
      });
    }

    if (typeSel) {
      typeSel.addEventListener('change', () => {
        testType = typeSel.value || 'ALL';
        load();
      });
    }

    load();
  }

  /* ==========================================================================
   * 03. HUBS & RECEIPTS / REPORT VAULT (STRICT ADMIN-ONLY WELCOME KIT LOCK)
   * ========================================================================== */
  async function renderHubs(el, children, child, reload, ctx, DOCS, helpers) {
    const { ICO, icoHtml, r2Any } = DOCS;
    const { getCached, setCached } = helpers;
    const sid = child.Student_ID;
    const cacheKey = 'par_hubs';
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(hubs) {
      const isHi = Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');
      el.innerHTML =
        DOCS.renderChildSwitcherHtml(children, child) +
        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + icoHtml(ICO.files, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>GPN Hubs &amp; Official Resources</span></h3>' +
            '<a class="gpn-btn gpn-btn-xs" href="./resources.html">Open Full Hub</a>' +
          '</div>' +
          (hubs.length
            ? '<div class="gpn-row-list">' +
                hubs.map((h) =>
                  '<a class="gpn-row is-cyan is-clickable" href="' + esc(h.URL) + '" target="_blank" rel="noopener noreferrer">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-left">' +
                        icoHtml(h.Icon_URL ? r2Any(h.Icon_URL) : ICO.files, h.Platform || 'icon-study-files', 'gpn-r2-ico-md') +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-title">' + esc(isHi && h.Title_HI ? h.Title_HI : h.Title) + '</div>' +
                          '<div class="gpn-row-meta"><span>' + esc(h.Subtitle || 'Free CBSE/NCERT Study Resource') + '</span></div>' +
                        '</div>' +
                      '</div>' +
                      '<span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span>' +
                    '</div>' +
                  '</a>'
                ).join('') +
              '</div>'
            : empty('Official hubs coming soon.')) +
        '</div>';
      sweepBrokenImages(el);
      DOCS.wireChildSwitcher(el, (nextId) => {
        pushChildSwitchNav('hubs', sid, nextId);
        if (nextId && typeof helpers.savePortalState === 'function') {
          helpers.savePortalState(null, 'hubs', nextId, false);
        }
        reload(false);
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(2);

    const r = await GPN.api('promos.hubs.list');
    if (ctx.tok !== ctx.getToken()) return;
    const hubs = ((r.ok && r.data && r.data.hubs) || []).filter((h) => String(h.Status || 'ACTIVE').toUpperCase() === 'ACTIVE');
    hubs.sort((a, b) => (Number(a.Display_Order) || 99) - (Number(b.Display_Order) || 99));
    setCached(cacheKey, hubs);
    paint(hubs);
  }

  async function renderVault(el, user, children, child, reload, ctx, DOCS, helpers) {
    const { ICO, icoHtml, fmtDateSafe } = DOCS;
    const { getCached, setCached } = helpers;
    const sid = child.Student_ID;
    const cacheKey = 'par_vault_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(b) {
      const receipts = (b.receipts || []).filter((rc) => {
        const rno = String((rc && (rc.Receipt_No || rc.receipt_no)) || '').trim();
        return Boolean(rno) && !SYNTHETIC_RECEIPT_RE.test(rno);
      });
      const purchases = b.purchases || [];

      el.innerHTML =
        DOCS.renderChildSwitcherHtml(children, child) +
        '<div class="gpn-card is-spotlight gpn-mb">' +
          '<div class="gpn-between gpn-gap-md">' +
            '<div class="gpn-flex gpn-gap-md">' +
              icoHtml(ICO.vault, 'icon-vault', 'gpn-r2-ico-md') +
              '<div>' +
                '<h3 class="gpn-card-title gpn-m-0">' + esc(child.Student_Name) + '\'s Receipts &amp; Report Vault</h3>' +
                '<div class="gpn-muted gpn-text-sm gpn-mt-xs">Print Pure-White A4 Report Cards, Official Fee Receipts, and E-Store Downloads.</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex gpn-gap-sm">' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnVltRc">' + icoHtml(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Report Card PDF</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="gpn-card gpn-mb">' +
          '<h4 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>Official Fee Receipts (' + receipts.length + ')</span></h4>' +
          (receipts.length
            ? '<div class="gpn-row-list">' +
                receipts.map((rc) =>
                  '<div class="gpn-row is-ok">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(rc.Receipt_No) + '</span><span class="gpn-badge gpn-badge-ok">' + formatINR(rc.Amount) + '</span></div>' +
                        '<div class="gpn-row-meta"><span>' + esc(rc.Cycle_Label) + '</span><span class="gpn-row-dot">&middot;</span><span>Paid (IST): ' + esc(fmtDateSafe(rc.Paid_At)) + '</span></div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<button type="button" class="gpn-btn gpn-btn-xs btnVltRcp" data-rcp="' + esc(rc.Receipt_No) + '">' + icoHtml(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Print</span></button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : empty('No fee receipts issued yet.')) +
        '</div>' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title gpn-mb-sm">' + icoHtml(ICO.purchases, 'icon-purchases', 'gpn-r2-ico-sm') + '<span>E-Store Purchases (' + purchases.length + ')</span></h4>' +
          (purchases.length
            ? '<div class="gpn-row-list">' +
                purchases.map((o) =>
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-between"><strong>' + esc(o.Order_ID) + ' &middot; ' + esc(fmtDateSafe(o.Order_Date)) + '</strong><strong>' + formatINR(o.Amount_Paid) + '</strong></div>' +
                      (o.Items || []).map((it) =>
                        '<div class="gpn-between gpn-mt-sm gpn-text-sm"><span>' + esc(it.name) + '</span>' +
                          (it.hasDownload
                            ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnVltDl" data-oid="' + esc(o.Order_ID) + '" data-pid="' + esc(it.productId) + '">Download</button>'
                            : '<span class="gpn-muted">' + esc(it.productType || '') + '</span>') +
                        '</div>'
                      ).join('') +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : empty('No E-Store purchases yet.')) +
        '</div>';

      sweepBrokenImages(el);
      DOCS.wireChildSwitcher(el, (nextId) => {
        pushChildSwitchNav('vault', sid, nextId);
        if (nextId && typeof helpers.savePortalState === 'function') {
          helpers.savePortalState(user, 'vault', nextId, false);
        }
        reload(false);
      });

      const rcBtn = el.querySelector('#btnVltRc');
      if (rcBtn) {
        rcBtn.addEventListener('click', async () => {
          const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
          if (r.ok) printPureWhitePdf('Report Card — ' + sid, DOCS.buildReportCardHtml(r.data), { extraCss: DOCS.PRINT_DOC_CSS });
          else toast(r.error || 'Could not load report card.', 'err');
        });
      }

      el.querySelectorAll('.btnVltRcp').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const r = await GPN.api('reports.feeReceipt', { receiptNo: btn.dataset.rcp });
          if (r.ok) printPureWhitePdf('Receipt — ' + btn.dataset.rcp, DOCS.buildReceiptHtml(r.data), { extraCss: DOCS.PRINT_DOC_CSS });
          else toast(r.error || 'Receipt not found.', 'err');
        });
      });

      el.querySelectorAll('.btnVltDl').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          const r = await GPN.api('estore.download.signUrl', { orderId: btn.dataset.oid, productId: btn.dataset.pid });
          btn.disabled = false;
          if (r.ok && r.data && r.data.url) global.open(r.data.url, '_blank', 'noopener');
          else toast(r.error || 'Download failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const [feeRes, purRes] = await Promise.all([
      GPN.api('fees.portalSummary', { studentId: sid }),
      GPN.api('estore.myPurchases', { studentId: sid })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      receipts: (feeRes.ok && feeRes.data && feeRes.data.receipts) || [],
      purchases: (purRes.ok && purRes.data && purRes.data.purchases) || []
    };
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  global.GPN_PORTAL_PARENT_VIEWS = {
    renderFeesAndCart,
    renderToppers,
    renderHubs,
    renderVault
  };
})(window);
