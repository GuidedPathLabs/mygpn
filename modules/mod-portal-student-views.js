/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-portal-student-views.js
 * Role: Student Portal Secondary Views Companion
 * - renderToppers (Zero #0/Rank 0 guard + 4 view tabs, Class/Test-Type
 *   filters & Class Wise grouped sections + 16 Badges)
 * - renderHubs (Admin-controlled Official Resources)
 * - renderVault (Welcome Kit PDF, Report Card PDF, GPN Center Fee Cycles
 *   with Paid (Prior) badge for migrated pre-app cycles without receipt rows,
 *   App-Only Promo checkout & in-page policy links, E-Store Orders)
 * Companion: modules/mod-portal-student-docs.js (window.GPN_PORTAL_STUDENT_DOCS)
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_PORTAL_STUDENT_VIEWS
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, statusBadge, classOptionsHtml, toast,
    helpIcon, contextualPolicyLinks, printPureWhitePdf,
    sweepBrokenImages, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  const SYNTHETIC_RECEIPT_RE = /^(prior|migrated|pre[-_ ]?app|legacy|none|n\/a|-+)$/i;
  const PRIOR_METHODS = new Set(['PRIOR', 'MIGRATED', 'PRE_APP', 'PRE-APP', 'LEGACY']);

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
   * 01. DUAL-BOARD HALL OF EXCELLENCE (ZERO #0 GUARD, FILTERS & CLASS WISE)
   * ========================================================================== */
  async function renderToppers(el, user, sid, ctx, DOCS, helpers) {
    const { ICO, icoHtml, resolveMasterBadge, tierClass } = DOCS;
    const { getModes, getCached, setCached } = helpers;

    let stu = getCached('stu_' + sid);
    if (!stu) {
      el.innerHTML = skeletonRows(4);
      const stRes = await GPN.api('master.students.get', { studentId: sid });
      if (ctx.tok !== ctx.getToken()) return;
      stu = (stRes.ok && stRes.data && stRes.data.student) || {};
      setCached('stu_' + sid, stu);
    }

    const modes = getModes(user, stu);
    let board = modes.hasOffline ? 'offline' : 'online';
    let view = 'MONTHLY';
    let classFilter = stu.Class || 'ALL';
    let testType = 'ALL';

    const VIEW_TABS = [
      { key: 'MONTHLY', label: 'Monthly' },
      { key: 'MAJOR_ONLY', label: 'Major Only' },
      { key: 'ALL_TIME', label: 'All-Time' },
      { key: 'CLASS_WISE', label: 'Class Wise' }
    ];

    el.innerHTML =
      '<div class="gpn-card is-spotlight">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + icoHtml(ICO.toppers, 'icon-toppers-leaderboard', 'gpn-r2-ico-sm') + '<span>GPN Hall of Excellence</span>' + helpIcon('leaderboard') + '</h3>' +
          '<a class="gpn-btn gpn-btn-xs" href="./leaderboard.html">Full Board</a>' +
        '</div>' +
        (modes.hasOffline && modes.hasOnline
          ? '<div class="gpn-tabs gpn-mb-sm">' +
              '<button type="button" class="gpn-tab-btn active" data-bd="offline">' + icoHtml(ICO.offline, 'icon-offline-board', 'gpn-r2-ico-xs') + '<span>Offline Center Board</span></button>' +
              '<button type="button" class="gpn-tab-btn" data-bd="online">' + icoHtml(ICO.online, 'icon-online-board', 'gpn-r2-ico-xs') + '<span>Online Exams Board</span></button>' +
            '</div>'
          : '') +
        '<div id="sTopViewTabs" class="gpn-tabs gpn-mb-sm' + (board === 'online' ? ' gpn-hidden' : '') + '">' +
          VIEW_TABS.map((vt) =>
            '<button type="button" class="gpn-tab-btn' + (vt.key === view ? ' active' : '') + '" data-view="' + vt.key + '">' + esc(vt.label) + '</button>'
          ).join('') +
        '</div>' +
        '<div class="gpn-form-row gpn-mb-sm">' +
          '<div class="gpn-field">' +
            '<label for="sTopClassSel">Class</label>' +
            '<select class="gpn-select" id="sTopClassSel">' + classOptionsHtml(classFilter, { includeAll: true }) + '</select>' +
          '</div>' +
          '<div class="gpn-field' + (board === 'online' ? ' gpn-hidden' : '') + '" id="sTopTypeWrap">' +
            '<label for="sTopTypeSel">Test Type</label>' +
            '<select class="gpn-select" id="sTopTypeSel">' +
              '<option value="ALL">All Tests (Minor + Major)</option>' +
              '<option value="MINOR">Minor Tests Only</option>' +
              '<option value="MAJOR">Major Tests Only</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div id="topClarity" class="gpn-muted gpn-text-xs gpn-mb-sm"></div>' +
        '<div id="topWrap">' + skeletonRows(4) + '</div>' +
      '</div>';

    sweepBrokenImages(el);

    const viewTabsEl = el.querySelector('#sTopViewTabs');
    const classSel = el.querySelector('#sTopClassSel');
    const typeWrap = el.querySelector('#sTopTypeWrap');
    const typeSel = el.querySelector('#sTopTypeSel');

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
          const isMe = xSid.toUpperCase() === String(sid).toUpperCase();
          const rk = Number(x.rank ?? x.Rank ?? 1);
          const nm = x.display_name || x.Display_Name || x.Student_Name || 'Student';
          const cls = x.class_name || x.Class || '';
          const cnt = Number(x.tests_count ?? x.Tests_Count ?? 1);
          const pct = Number(x.score_percent ?? x.Avg_Percentage ?? 0).toFixed(1);
          const rawBadges = board === 'offline'
            ? (Array.isArray(x.badges) ? x.badges : (Array.isArray(x.Auto_Badges) ? x.Auto_Badges : []))
            : [];
          const badges = rawBadges.map((b) => resolveMasterBadge(b)).filter(Boolean);
          const rewards = (board === 'offline' && isMe && Array.isArray(x.rewards || x.claimable_rewards))
            ? (x.rewards || x.claimable_rewards)
            : [];

          return (
            '<div class="gpn-row ' + (isMe ? 'is-ok' : 'is-cyan') + '">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-badge ' + (rk === 1 ? 'gpn-badge-gold' : 'gpn-badge-info') + '">#' + esc(rk) + '</span>' +
                    '<span class="gpn-row-title">' + esc(nm) + (isMe ? ' (You)' : '') + '</span>' +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    (cls ? '<span>' + esc(cls) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                    '<span>' + esc(cnt) + ' Test(s)</span>' +
                  '</div>' +
                  (badges.length
                    ? '<div class="gpn-badge-strip">' +
                      badges.map((b) => {
                        const idx = tapBadgePool.push(b) - 1;
                        return (
                          '<button type="button" class="gpn-badge-chip ' + tierClass(b.tier) + ' btnTopBadgeTap" data-tbidx="' + idx + '" title="Tap for badge details">' +
                            icoHtml(b.iconUrl || ICO.star, b.filename || b.badge_key || 'badge-faculty-star', 'gpn-badge-thumb') +
                            '<span>' + esc(b.shortTitle || b.title) + '</span>' +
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

    async function loadBoard() {
      const wrap = el.querySelector('#topWrap');
      const clar = el.querySelector('#topClarity');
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
      wrap.querySelectorAll('.btnTopBadgeTap').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = tapBadgePool[Number(btn.dataset.tbidx)];
          if (item) DOCS.openStudentBadgeModal(item);
        });
      });
    }

    el.querySelectorAll('[data-bd]').forEach((b) => {
      b.addEventListener('click', () => {
        if (board === b.dataset.bd) return;
        board = b.dataset.bd;
        el.querySelectorAll('[data-bd]').forEach((x) => x.classList.toggle('active', x === b));
        loadBoard();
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
        loadBoard();
      });
    });

    if (classSel) {
      classSel.addEventListener('change', () => {
        classFilter = classSel.value || 'ALL';
        loadBoard();
      });
    }

    if (typeSel) {
      typeSel.addEventListener('change', () => {
        testType = typeSel.value || 'ALL';
        loadBoard();
      });
    }

    loadBoard();
  }

  /* ==========================================================================
   * 02. GPN HUBS & OFFICIAL RESOURCES
   * ========================================================================== */
  async function renderHubs(el, ctx, DOCS, helpers) {
    const { ICO, icoHtml, r2Any } = DOCS;
    const { getCached, setCached } = helpers;
    const cacheKey = 'hubs_list';
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(hubs) {
      const isHi = Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');
      el.innerHTML =
        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + icoHtml(ICO.files, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>Guided Path Noida Hubs &amp; Resources</span></h3>' +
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

  /* ==========================================================================
   * 03. RECEIPTS, FEES (PAID PRIOR BADGE & PROMOS), WELCOME KIT & REPORT VAULT
   * ========================================================================== */
  async function renderVault(el, user, sid, ctx, DOCS, helpers) {
    const { ICO, icoHtml, fmtDateSafe } = DOCS;
    const { getModes, getCached, setCached, invalidateCache } = helpers;
    const cacheKey = 'vault_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(bundle) {
      const stu = bundle.stu || {};
      const modes = getModes(user, stu);
      const fee = bundle.fee || { cycles: [], receipts: [], unpaidTotal: 0 };
      const purchases = bundle.purchases || [];
      const receiptLookup = buildReceiptLookup(fee);

      el.innerHTML =
        '<div class="gpn-card is-spotlight gpn-mb">' +
          '<div class="gpn-between gpn-gap-md">' +
            '<div class="gpn-flex gpn-gap-md">' +
              icoHtml(ICO.vault, 'icon-vault', 'gpn-r2-ico-md') +
              '<div>' +
                '<h3 class="gpn-card-title gpn-m-0">Receipts &amp; Academic Report Vault</h3>' +
                '<div class="gpn-muted gpn-text-sm gpn-mt-xs">Print official Pure-White A4 Welcome Kits, Report Cards, Fee Receipts, and E-Store Downloads.</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex gpn-gap-sm">' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnPrintStuWk">' + icoHtml(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Welcome Kit PDF</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrintStuRc">' + icoHtml(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Report Card PDF</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        (modes.hasOffline
          ? '<div class="gpn-card gpn-mb">' +
              '<div class="gpn-card-header">' +
                '<h3 class="gpn-card-title">' + icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>GPN Center Fee Cycles</span>' + helpIcon('fees') + '</h3>' +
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
                                ? '<button type="button" class="gpn-btn gpn-btn-xs btnStuRcp" data-rcp="' + esc(printableRcp) + '">' + icoHtml(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Receipt</span></button>'
                                : '<span class="gpn-badge gpn-badge-ok">Paid (Prior)</span>')
                              : (unpaid
                                ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnStuPayFee" data-cid="' + esc(c.Cycle_ID) + '">Pay Full Fee</button>'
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

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + icoHtml(ICO.purchases, 'icon-purchases', 'gpn-r2-ico-sm') + '<span>My E-Store Purchases (' + purchases.length + ')</span></h3>' +
            '<a class="gpn-btn gpn-btn-xs" id="btnStuVaultStore" href="./estore.html#purchases">Open E-Store &raquo;</a>' +
          '</div>' +
          (purchases.length
            ? '<div class="gpn-row-list">' +
              purchases.map((o) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-between"><strong>' + esc(o.Order_ID) + ' &middot; ' + esc(fmtDateSafe(o.Order_Date)) + '</strong><strong>' + formatINR(o.Amount_Paid) + '</strong></div>' +
                    (o.Items || []).map((it) =>
                      '<div class="gpn-between gpn-mt-sm gpn-text-sm"><span>' + esc(it.name) + '</span>' +
                        (it.hasDownload
                          ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnStuDl" data-oid="' + esc(o.Order_ID) + '" data-pid="' + esc(it.productId) + '">Download</button>'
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

      const vaultStoreBtn = el.querySelector('#btnStuVaultStore');
      if (vaultStoreBtn && typeof helpers.markEstoreJump === 'function') {
        vaultStoreBtn.addEventListener('click', () => helpers.markEstoreJump());
      }

      const wkBtn = el.querySelector('#btnPrintStuWk');
      if (wkBtn) wkBtn.addEventListener('click', () => DOCS.openWelcomeKitModal(stu));

      const rcBtn = el.querySelector('#btnPrintStuRc');
      if (rcBtn) {
        rcBtn.addEventListener('click', async () => {
          const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
          if (!r.ok) { toast(r.error || 'Could not build report card.', 'err'); return; }
          printPureWhitePdf('Report Card — ' + sid, DOCS.buildReportCardHtml(r.data), { extraCss: DOCS.PRINT_DOC_CSS });
        });
      }

      el.querySelectorAll('.btnStuRcp').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('reports.feeReceipt', { receiptNo: b.dataset.rcp });
          if (!r.ok) { toast(r.error || 'Receipt not found.', 'err'); return; }
          printPureWhitePdf('Receipt — ' + b.dataset.rcp, DOCS.buildReceiptHtml(r.data), { extraCss: DOCS.PRINT_DOC_CSS });
        });
      });

      el.querySelectorAll('.btnStuPayFee').forEach((b) => {
        b.addEventListener('click', () => {
          const cyc = (fee.cycles || []).find((x) => x.Cycle_ID === b.dataset.cid);
          if (!cyc) return;
          DOCS.openFeeCheckoutModal(cyc, sid, () => {
            invalidateCache();
            renderVault(el, user, sid, Object.assign({}, ctx, { forceRefresh: true }), DOCS, helpers);
          });
        });
      });

      el.querySelectorAll('.btnStuDl').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const r = await GPN.api('estore.download.signUrl', { orderId: b.dataset.oid, productId: b.dataset.pid });
          b.disabled = false;
          if (r.ok && r.data && r.data.url) global.open(r.data.url, '_blank', 'noopener');
          else toast(r.error || 'Download failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const stRes = await GPN.api('master.students.get', { studentId: sid });
    if (ctx.tok !== ctx.getToken()) return;
    const stu = (stRes.ok && stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);

    const [feeRes, purRes] = await Promise.all([
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.myPurchases', { studentId: sid })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      stu,
      fee: (feeRes.ok && feeRes.data) || { cycles: [], receipts: [], unpaidTotal: 0 },
      purchases: (purRes.ok && purRes.data && purRes.data.purchases) || []
    };
    setCached(cacheKey, fresh);
    setCached('stu_' + sid, stu);
    paint(fresh);
  }

  global.GPN_PORTAL_STUDENT_VIEWS = {
    renderToppers,
    renderHubs,
    renderVault
  };
})(window);
