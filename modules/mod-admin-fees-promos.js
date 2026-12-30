/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-fees-promos.js
 * Role: Targeted Multi-Month Fee Coupons Companion for mod-admin-fees.js
 * - Supports all 5 target scopes across 1–24 monthly cycles:
 *   GLOBAL | CLASS | STUDENT | STUDENTS (multi-select picker + comma IDs) |
 *   BATCH (offline batch selector)
 * - Full Create & Edit wired to fees.promos.create and fees.promos.update,
 *   plus Pause/Activate (fees.promos.toggle), Delete Unused
 *   (fees.promos.delete), and Redemption Audit Log (fees.promos.redemptions)
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_ADMIN_FEES_PROMOS
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, classOptionsHtml, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog,
    loading, empty, skeletonRows
  } = GPN.ui;

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const TARGET_CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);

  const SVG_PATHS = {
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.tag;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function getCached(key) {
    const item = _cache[key];
    if (!item || (Date.now() - item.ts) > TARGET_CACHE_TTL_MS) return null;
    return item.data;
  }

  function setCached(key, data) {
    _cache[key] = { data, ts: Date.now() };
  }

  function invalidateCache(key) {
    if (!key) {
      Object.keys(_cache).forEach((k) => { delete _cache[k]; });
      return;
    }
    delete _cache[key];
  }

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

  function parseStudentIdList(raw) {
    const seen = new Set();
    return String(raw || '')
      .toUpperCase()
      .split(/[\s,;]+/)
      .map((x) => x.trim())
      .filter((x) => x && !seen.has(x) && seen.add(x));
  }

  /* ==========================================================================
   * 01. ACTIVE OFFLINE/BOTH STUDENTS & BATCH LOOKUP CACHE
   * ========================================================================== */
  async function loadCouponTargets() {
    const cachedStudents = getCached('students');
    const cachedBatches = getCached('batches');
    if (cachedStudents && cachedBatches) {
      return { students: cachedStudents, batches: cachedBatches };
    }

    const [stRes, bRes] = await Promise.all([
      GPN.api('master.students.list', { status: 'ACTIVE' }, { silentAuthRedirect: true }),
      GPN.api('offline.batches.list', { status: 'ALL' }, { silentAuthRedirect: true })
    ]);

    const students = ((stRes && stRes.ok && stRes.data && stRes.data.students) || [])
      .filter((s) => String(s.Mode || 'OFFLINE').toUpperCase() !== 'ONLINE')
      .map((s) => ({
        id: String(s.Student_ID || s.student_id || '').trim().toUpperCase(),
        name: String(s.Student_Name || s.student_name || '').trim(),
        cls: String(s.Class || s.class_name || '').trim(),
        batch: String(s.Batch_Name || s.batch_name || '').trim()
      }))
      .filter((s) => s.id)
      .sort((a, b) => a.name.localeCompare(b.name));

    const batches = ((bRes && bRes.ok && bRes.data && bRes.data.batches) || [])
      .map((b) => ({
        id: String(b.Batch_ID || b.batch_id || '').trim().toUpperCase(),
        name: String(b.Batch_Name || b.batch_name || '').trim(),
        cls: String(b.Class || b.class_name || '').trim(),
        status: String(b.Status || b.status || 'ACTIVE').trim().toUpperCase()
      }))
      .filter((b) => b.id);

    setCached('students', students);
    setCached('batches', batches);
    return { students, batches };
  }

  function formatPromoScope(p, batchNameMap) {
    const st = String(p.scope_type || 'GLOBAL').toUpperCase();
    const sv = String(p.scope_value || '').trim();
    if (st === 'GLOBAL') return 'All Offline / Both Students';
    if (st === 'CLASS') return 'Class: ' + (sv || '-');
    if (st === 'STUDENT') return 'Single Student: ' + (sv || '-');
    if (st === 'STUDENTS') {
      const ids = parseStudentIdList(sv);
      return ids.length <= 3
        ? ('Selected Students (' + ids.join(', ') + ')')
        : ('Selected Students (' + ids.length + ': ' + ids.slice(0, 3).join(', ') + '...)');
    }
    if (st === 'BATCH') {
      const nm = batchNameMap && batchNameMap[sv.toUpperCase()];
      return 'Batch: ' + (nm ? (nm + ' (' + sv + ')') : (sv || '-'));
    }
    return st + (sv ? ': ' + sv : '');
  }

  /* ==========================================================================
   * 02. MAIN TAB: TARGETED MULTI-MONTH FEE COUPONS
   * ========================================================================== */
  async function renderFeePromosTab(el, isSuper, opts) {
    opts = opts || {};
    const cachedPromos = !opts.forceRefresh ? getCached('promos') : null;
    const cachedBatches = getCached('batches') || [];

    function paint(promos, batchesList) {
      const batchNameMap = {};
      (batchesList || []).forEach((b) => { batchNameMap[b.id] = b.name; });

      const activeCnt = promos.filter((p) => p.is_active).length;
      const totalApplied = promos.reduce((s, p) => s + Number(p.applied_count || 0), 0);
      const totalSaved = promos.reduce((s, p) => s + Number(p.total_discount_given || 0), 0);

      el.innerHTML =
        '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Active Fee Coupons</div><div class="gpn-kpi-value">' + activeCnt + '</div><div class="gpn-kpi-sub">' + promos.length + ' total configured</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Cycles Redeemed</div><div class="gpn-kpi-value">' + totalApplied + '</div><div class="gpn-kpi-sub">Portal online checkouts</div></div>' +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Total Discounts Granted</div><div class="gpn-kpi-value">' + formatINR(totalSaved) + '</div><div class="gpn-kpi-sub">Reversed cycles auto-restored</div></div>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('tag') + '<span>Targeted Multi-Month Fee Coupons (' + promos.length + ')</span></h3>' +
            '<div class="gpn-flex gpn-gap-sm">' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnRefPromos">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnAllRedemp">' + svgIco('list', 'gpn-svg-ico-xs') + '<span>Redemption Log</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewFeePromo">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Create Coupon</span></button>' +
            '</div>' +
          '</div>' +
          '<p class="gpn-muted gpn-mt-0 gpn-text-sm">' +
            'Strictly for <strong>Portal Online Razorpay Checkout</strong> (blocked on office cash/UPI collection). ' +
            'Target <strong>All Students</strong>, a <strong>Class</strong>, a <strong>Single Student</strong>, <strong>Multiple Selected Students</strong>, or an <strong>Entire Batch</strong> across 1–24 monthly cycles.' +
          '</p>' +

          (promos.length
            ? '<div class="gpn-row-list">' +
              promos.map((p) => {
                const isAct = Boolean(p.is_active);
                const discLabel = p.discount_type === 'PERCENT'
                  ? (Number(p.discount_value) + '% OFF' + (Number(p.max_discount_cap) > 0 ? ' (Cap ' + formatINR(p.max_discount_cap) + ')' : ''))
                  : (formatINR(p.discount_value) + ' FLAT OFF');
                const scopeLabel = formatPromoScope(p, batchNameMap);
                const perkLabel = p.perk_type && p.perk_type !== 'NONE'
                  ? (p.perk_type === 'WALLET_BONUS'
                    ? 'Wallet Bonus +' + formatINR(p.perk_value)
                    : 'E-Store Coupon ' + (p.perk_coupon_type === 'PERCENT' ? (p.perk_value + '%') : formatINR(p.perk_value)))
                  : 'No Extra Perk';
                const maxUses = Number(p.max_total_uses || 0) > 0 ? String(p.max_total_uses) : 'Unlimited';

                return (
                  '<div class="gpn-row ' + (isAct ? 'is-ok' : 'is-cyan') + ' is-clickable feePromoRow" data-id="' + esc(p.promo_id) + '">' +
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
                          '<span>' + esc(scopeLabel) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Up to <strong>' + esc(p.max_cycles) + '</strong> cycle(s)/student</span>' +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>Used: <strong>' + esc(p.applied_count || 0) + '</strong> / ' + esc(maxUses) + '</span>' +
                          (Number(p.reversed_count || 0) > 0 ? '<span class="gpn-row-dot">&middot;</span><span>Reversed: ' + esc(p.reversed_count) + '</span>' : '') +
                          '<span class="gpn-row-dot">&middot;</span><span>Saved: ' + formatINR(p.total_discount_given || 0) + '</span>' +
                          '<span class="gpn-row-dot">&middot;</span><span>Perk: ' + esc(perkLabel) + '</span>' +
                          (p.valid_until ? '<span class="gpn-row-dot">&middot;</span><span>Valid till ' + esc(fmtIsoIstDate(p.valid_until)) + '</span>' : '<span class="gpn-row-dot">&middot;</span><span>No expiry</span>') +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<button type="button" class="gpn-btn gpn-btn-xs btnPromoManage" data-id="' + esc(p.promo_id) + '">Manage</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>'
            : empty('No Targeted Fee Coupons created yet. Tap Create Coupon to launch a portal-only monthly fee offer.')) +
        '</div>';

      const reload = () => {
        invalidateCache('promos');
        renderFeePromosTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnRefPromos').addEventListener('click', reload);
      el.querySelector('#btnNewFeePromo').addEventListener('click', () => openFeePromoFormModal(null, reload));
      el.querySelector('#btnAllRedemp').addEventListener('click', () => openRedemptionsModal('', 'All Fee Coupon Redemptions'));

      const openPopup = (pid) => {
        const promo = promos.find((x) => x.promo_id === pid);
        if (promo) openPromoActionsModal(promo, isSuper, reload, batchNameMap);
      };
      el.querySelectorAll('.feePromoRow').forEach((row) => row.addEventListener('click', (e) => {
        if (!e.target.closest('button')) openPopup(row.dataset.id);
      }));
      el.querySelectorAll('.btnPromoManage').forEach((b) => b.addEventListener('click', () => openPopup(b.dataset.id)));
    }

    if (cachedPromos) paint(cachedPromos, cachedBatches);
    else el.innerHTML = skeletonRows(3);

    const [r, targets] = await Promise.all([
      GPN.api('fees.promos.list'),
      loadCouponTargets()
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;
    if (!r.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not load fee coupons.') + '</div>';
      return;
    }
    const promos = (r.data && r.data.promos) || [];
    setCached('promos', promos);
    paint(promos, targets.batches);
  }

  /* ==========================================================================
   * 03. MANAGE ACTIONS, CREATE/EDIT MODAL & REDEMPTION AUDIT LOG
   * ========================================================================== */
  function openPromoActionsModal(p, isSuper, onChanged, batchNameMap) {
    const isAct = Boolean(p.is_active);
    const totalUsed = Number(p.applied_count || 0) + Number(p.reversed_count || 0);

    openModal('Manage Fee Coupon — ' + p.code,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div class="gpn-fw-700 gpn-text-strong">' + esc(p.code) + ' — ' + esc(p.title) + '</div>' +
        '<div class="gpn-muted gpn-text-xs gpn-mt-xs">' +
          esc(p.promo_id) + ' &middot; ' + esc(formatPromoScope(p, batchNameMap)) + ' &middot; Max ' + esc(p.max_cycles) + ' cycle(s)/student' +
        '</div>' +
      '</div>' +
      '<div class="gpn-act-grid">' +
        '<button type="button" class="gpn-btn ' + (isAct ? 'gpn-btn-danger' : 'gpn-btn-ok') + ' gpn-btn-sm" id="fpToggle">' + svgIco('power', 'gpn-svg-ico-xs') + '<span>' + (isAct ? 'Pause Coupon' : 'Activate Coupon') + '</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="fpEditFull">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Edit Scope / Rules</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-sm gpn-col-full" id="fpViewRed">' + svgIco('list', 'gpn-svg-ico-xs') + '<span>View Redemptions (' + esc(totalUsed) + ')</span></button>' +
        (isSuper && totalUsed === 0
          ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm gpn-col-full" id="fpDel">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete Unused Coupon (T0001)</span></button>'
          : '') +
      '</div>',
      { titleHtml: svgIco('tag', 'gpn-svg-ico-sm') + '<span>' + esc(p.code) + ' Actions</span>', size: 'sm', centeredZoom: true }
    );

    document.getElementById('fpToggle').addEventListener('click', async () => {
      const r = await GPN.api('fees.promos.toggle', { promoId: p.promo_id, isActive: !isAct });
      if (r.ok) { closeModal(true); toast(p.code + ' is now ' + (!isAct ? 'ACTIVE' : 'PAUSED') + '.', 'ok'); onChanged(); }
      else toast(r.error || 'Toggle failed.', 'err');
    });

    document.getElementById('fpEditFull').addEventListener('click', () => {
      closeModal(true);
      openFeePromoFormModal(p, onChanged);
    });

    document.getElementById('fpViewRed').addEventListener('click', () => {
      closeModal(true);
      openRedemptionsModal(p.promo_id, 'Redemptions — ' + p.code);
    });

    const delBtn = document.getElementById('fpDel');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        closeModal(true);
        const ok = await confirmDialog('Delete Unused Coupon ' + p.code + '?', 'Permanently removes ' + p.promo_id + ' (has 0 redemptions).', { danger: true });
        if (!ok) return;
        const r = await GPN.api('fees.promos.delete', { promoId: p.promo_id });
        if (r.ok) { toast('Deleted ' + p.code + '.', 'ok'); onChanged(); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    }
  }

  async function openFeePromoFormModal(existingPromo, onSaved) {
    const isEdit = Boolean(existingPromo);
    const p = existingPromo || {};
    const modalTitle = isEdit ? ('Edit Fee Coupon — ' + p.code) : 'Create Targeted Multi-Month Fee Coupon';

    openModal(modalTitle, loading('Loading students & offline batches for targeting...'), {
      titleHtml: svgIco('tag', 'gpn-svg-ico-sm') + '<span>' + esc(modalTitle) + '</span>',
      size: 'md',
      centeredZoom: true
    });

    const { students, batches } = await loadCouponTargets();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const initScope = String(p.scope_type || 'GLOBAL').toUpperCase();
    const initScopeVal = String(p.scope_value || '').trim();
    const initMultiSet = new Set(initScope === 'STUDENTS' ? parseStudentIdList(initScopeVal) : []);
    const initPerk = String(p.perk_type || 'NONE').toUpperCase();

    const batchOpts = '<option value="">-- Select Offline Batch --</option>' +
      batches.map((b) =>
        '<option value="' + esc(b.id) + '"' + (initScope === 'BATCH' && initScopeVal.toUpperCase() === b.id ? ' selected' : '') + '>' +
          esc(b.name) + (b.cls ? ' (' + esc(b.cls) + ')' : '') + ' [' + esc(b.id) + ']' +
        '</option>'
      ).join('') +
      (initScope === 'BATCH' && initScopeVal && !batches.some((b) => b.id === initScopeVal.toUpperCase())
        ? '<option value="' + esc(initScopeVal.toUpperCase()) + '" selected>' + esc(initScopeVal.toUpperCase()) + '</option>'
        : '');

    const singleStuOpts = '<option value="">-- Pick Active Student (or type below) --</option>' +
      students.map((s) =>
        '<option value="' + esc(s.id) + '"' + (initScope === 'STUDENT' && initScopeVal.toUpperCase() === s.id ? ' selected' : '') + '>' +
          esc(s.id) + ' — ' + esc(s.name) + ' (' + esc(s.cls || '-') + ')' +
        '</option>'
      ).join('');

    body.innerHTML =
      '<form id="frmFpForm">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="fpCode">Promo Code *</label><input class="gpn-input" id="fpCode" value="' + esc(p.code || '') + '" required minlength="3" maxlength="24" placeholder="e.g. GPNAPP10"' + (isEdit ? ' readonly' : '') + '></div>' +
          '<div class="gpn-field"><label for="fpTitle">Display Title *</label><input class="gpn-input" id="fpTitle" value="' + esc(p.title || '') + '" required placeholder="e.g. 3-Month Loyalty 10% Off"></div>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="fpDType">Discount Type *</label><select class="gpn-select" id="fpDType">' +
            '<option value="PERCENT"' + ((p.discount_type || 'PERCENT') === 'PERCENT' ? ' selected' : '') + '>PERCENT (%)</option>' +
            '<option value="FLAT"' + (p.discount_type === 'FLAT' ? ' selected' : '') + '>FLAT (INR)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label for="fpDVal">Discount Value *</label><input class="gpn-input" type="number" min="1" step="0.5" id="fpDVal" required value="' + esc(p.discount_value || 10) + '"></div>' +
          '<div class="gpn-field"><label for="fpCap">Max Cap (INR, 0 = None)</label><input class="gpn-input" type="number" min="0" id="fpCap" value="' + esc(p.max_discount_cap || 0) + '"></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="fpScope">Target Scope *</label>' +
          '<select class="gpn-select" id="fpScope">' +
            '<option value="GLOBAL"' + (initScope === 'GLOBAL' ? ' selected' : '') + '>GLOBAL — All Offline &amp; Both Students</option>' +
            '<option value="CLASS"' + (initScope === 'CLASS' ? ' selected' : '') + '>CLASS — Specific Class (Nursery–Class 12)</option>' +
            '<option value="STUDENT"' + (initScope === 'STUDENT' ? ' selected' : '') + '>STUDENT — Single Student (Sxxxx)</option>' +
            '<option value="STUDENTS"' + (initScope === 'STUDENTS' ? ' selected' : '') + '>STUDENTS — Multiple Selected Students</option>' +
            '<option value="BATCH"' + (initScope === 'BATCH' ? ' selected' : '') + '>BATCH — Entire Offline Batch</option>' +
          '</select>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm' + (initScope === 'CLASS' ? '' : ' gpn-hidden') + '" id="fpScopeClsWrap">' +
          '<label for="fpScopeCls">Target Class (Locked) *</label>' +
          '<select class="gpn-select" id="fpScopeCls">' + classOptionsHtml(initScope === 'CLASS' ? (initScopeVal || 'Class 10') : 'Class 10') + '</select>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm' + (initScope === 'STUDENT' ? '' : ' gpn-hidden') + '" id="fpScopeStuWrap">' +
          '<div class="gpn-field"><label for="fpScopeStuSel">Pick Student</label><select class="gpn-select" id="fpScopeStuSel">' + singleStuOpts + '</select></div>' +
          '<div class="gpn-field"><label for="fpScopeStu">Student ID *</label><input class="gpn-input" id="fpScopeStu" value="' + esc(initScope === 'STUDENT' ? initScopeVal : '') + '" placeholder="S0001"></div>' +
        '</div>' +

        '<div class="gpn-mt-sm' + (initScope === 'STUDENTS' ? '' : ' gpn-hidden') + '" id="fpScopeMultiWrap">' +
          '<div class="gpn-field">' +
            '<label for="fpScopeMultiIds">Selected Student IDs (Comma-Separated) * — <span id="fpMultiCnt">' + initMultiSet.size + '</span> selected</label>' +
            '<input class="gpn-input" id="fpScopeMultiIds" value="' + esc(Array.from(initMultiSet).join(', ')) + '" placeholder="e.g. S0003, S0012, S0018">' +
          '</div>' +
          '<div class="gpn-field gpn-mt-xs">' +
            '<input class="gpn-input" id="fpMultiSearch" placeholder="Filter students by name, ID, class, or batch...">' +
          '</div>' +
          '<div id="fpMultiList" class="gpn-att-scroll gpn-mt-xs"></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm' + (initScope === 'BATCH' ? '' : ' gpn-hidden') + '" id="fpScopeBatchWrap">' +
          '<label for="fpScopeBatch">Target Offline Batch *</label>' +
          '<select class="gpn-select" id="fpScopeBatch">' + batchOpts + '</select>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="fpMaxCyc">Max Cycles / Student (1–24) *</label><input class="gpn-input" type="number" min="1" max="24" id="fpMaxCyc" value="' + esc(p.max_cycles || 3) + '"></div>' +
          '<div class="gpn-field"><label for="fpMaxTot">Max Total Uses (0 = Unlimited)</label><input class="gpn-input" type="number" min="0" id="fpMaxTot" value="' + esc(p.max_total_uses || 0) + '"></div>' +
          '<div class="gpn-field"><label for="fpExp">Valid Until (IST Date)</label><input class="gpn-input" type="date" id="fpExp" value="' + esc(toYmdInput(p.valid_until)) + '"></div>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="fpPerk">Optional Bonus Perk</label><select class="gpn-select" id="fpPerk">' +
            '<option value="NONE"' + (initPerk === 'NONE' ? ' selected' : '') + '>NONE</option>' +
            '<option value="WALLET_BONUS"' + (initPerk === 'WALLET_BONUS' ? ' selected' : '') + '>WALLET_BONUS (Exam Wallet INR)</option>' +
            '<option value="ESTORE_COUPON"' + (initPerk === 'ESTORE_COUPON' ? ' selected' : '') + '>ESTORE_COUPON (Auto-Minted)</option>' +
          '</select></div>' +
          '<div class="gpn-field' + (initPerk === 'NONE' ? ' gpn-hidden' : '') + '" id="fpPerkValWrap"><label for="fpPerkVal">Perk Value</label><input class="gpn-input" type="number" min="0" id="fpPerkVal" value="' + esc(p.perk_value || 0) + '"></div>' +
          '<div class="gpn-field' + (initPerk === 'ESTORE_COUPON' ? '' : ' gpn-hidden') + '" id="fpPerkTypeWrap"><label for="fpPerkCType">E-Store Coupon Type</label><select class="gpn-select" id="fpPerkCType">' +
            '<option value="FLAT"' + ((p.perk_coupon_type || 'FLAT') === 'FLAT' ? ' selected' : '') + '>FLAT (INR)</option>' +
            '<option value="PERCENT"' + (p.perk_coupon_type === 'PERCENT' ? ' selected' : '') + '>PERCENT (%)</option>' +
          '</select></div>' +
        '</div>' +

        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="btnFpSubmit">' + svgIco(isEdit ? 'check' : 'plus', 'gpn-svg-ico-xs') + '<span>' + (isEdit ? 'Save Coupon Changes' : 'Create Fee Coupon') + '</span></button>' +
          '<button type="button" class="gpn-btn" id="btnFpCancel">Cancel</button>' +
        '</div>' +
      '</form>';

    const codeInp = body.querySelector('#fpCode');
    const scopeSel = body.querySelector('#fpScope');
    const stuSel = body.querySelector('#fpScopeStuSel');
    const stuInp = body.querySelector('#fpScopeStu');
    const multiInp = body.querySelector('#fpScopeMultiIds');
    const multiSearch = body.querySelector('#fpMultiSearch');
    const multiList = body.querySelector('#fpMultiList');
    const multiCnt = body.querySelector('#fpMultiCnt');
    const perkSel = body.querySelector('#fpPerk');

    if (codeInp && !isEdit) codeInp.addEventListener('input', () => { codeInp.value = codeInp.value.toUpperCase(); });
    if (stuInp) stuInp.addEventListener('input', () => { stuInp.value = stuInp.value.toUpperCase(); });
    if (stuSel && stuInp) stuSel.addEventListener('change', () => { if (stuSel.value) stuInp.value = stuSel.value; });

    function drawMultiPicker() {
      const selected = new Set(parseStudentIdList(multiInp.value));
      if (multiCnt) multiCnt.textContent = String(selected.size);
      const q = String(multiSearch.value || '').trim().toLowerCase();
      const filtered = q
        ? students.filter((s) => (s.id + ' ' + s.name + ' ' + s.cls + ' ' + s.batch).toLowerCase().includes(q))
        : students;
      if (!filtered.length) {
        multiList.innerHTML = '<div class="gpn-muted gpn-text-xs gpn-p-sm">No active offline/both students match your filter.</div>';
        return;
      }
      multiList.innerHTML = filtered.slice(0, 80).map((s) =>
        '<label class="gpn-flex gpn-text-sm gpn-mb-xs">' +
          '<input type="checkbox" class="fpMultiChk" value="' + esc(s.id) + '"' + (selected.has(s.id) ? ' checked' : '') + '>' +
          '<span><strong>' + esc(s.id) + '</strong> &middot; ' + esc(s.name) + ' (' + esc(s.cls || '-') + (s.batch ? (' &middot; ' + esc(s.batch)) : '') + ')</span>' +
        '</label>'
      ).join('');
      multiList.querySelectorAll('.fpMultiChk').forEach((chk) => {
        chk.addEventListener('change', () => {
          const cur = new Set(parseStudentIdList(multiInp.value));
          if (chk.checked) cur.add(chk.value);
          else cur.delete(chk.value);
          multiInp.value = Array.from(cur).join(', ');
          if (multiCnt) multiCnt.textContent = String(cur.size);
        });
      });
    }

    drawMultiPicker();
    multiSearch.addEventListener('input', drawMultiPicker);
    multiInp.addEventListener('input', drawMultiPicker);

    scopeSel.addEventListener('change', () => {
      const v = scopeSel.value;
      body.querySelector('#fpScopeClsWrap').classList.toggle('gpn-hidden', v !== 'CLASS');
      body.querySelector('#fpScopeStuWrap').classList.toggle('gpn-hidden', v !== 'STUDENT');
      body.querySelector('#fpScopeMultiWrap').classList.toggle('gpn-hidden', v !== 'STUDENTS');
      body.querySelector('#fpScopeBatchWrap').classList.toggle('gpn-hidden', v !== 'BATCH');
    });

    perkSel.addEventListener('change', () => {
      body.querySelector('#fpPerkValWrap').classList.toggle('gpn-hidden', perkSel.value === 'NONE');
      body.querySelector('#fpPerkTypeWrap').classList.toggle('gpn-hidden', perkSel.value !== 'ESTORE_COUPON');
    });

    body.querySelector('#btnFpCancel').addEventListener('click', () => closeModal(true));

    body.querySelector('#frmFpForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const scopeType = scopeSel.value;
      let scopeValue = '';
      if (scopeType === 'CLASS') scopeValue = body.querySelector('#fpScopeCls').value;
      else if (scopeType === 'STUDENT') scopeValue = stuInp.value.trim().toUpperCase();
      else if (scopeType === 'STUDENTS') scopeValue = parseStudentIdList(multiInp.value).join(',');
      else if (scopeType === 'BATCH') scopeValue = body.querySelector('#fpScopeBatch').value.trim().toUpperCase();

      if (scopeType !== 'GLOBAL' && !scopeValue) {
        toast('Please specify the target ' + scopeType.toLowerCase() + ' for this coupon.', 'warn');
        return;
      }

      const maxCycles = Math.max(1, Math.min(24, Number(body.querySelector('#fpMaxCyc').value || 1)));
      const ymd = body.querySelector('#fpExp').value;
      const btn = body.querySelector('#btnFpSubmit');
      btn.disabled = true;

      const payload = {
        code: codeInp.value.trim().toUpperCase(),
        title: body.querySelector('#fpTitle').value.trim(),
        discountType: body.querySelector('#fpDType').value,
        discountValue: Number(body.querySelector('#fpDVal').value || 0),
        maxDiscountCap: Number(body.querySelector('#fpCap').value || 0),
        scopeType,
        scopeValue,
        maxCycles,
        maxTotalUses: Number(body.querySelector('#fpMaxTot').value || 0),
        perkType: perkSel.value,
        perkValue: perkSel.value === 'NONE' ? 0 : Number(body.querySelector('#fpPerkVal').value || 0),
        perkCouponType: body.querySelector('#fpPerkCType').value,
        validUntil: ymd ? (ymd + 'T23:59:59+05:30') : null
      };

      const r = isEdit
        ? await GPN.api('fees.promos.update', Object.assign({ promoId: p.promo_id, isActive: Boolean(p.is_active) }, payload))
        : await GPN.api('fees.promos.create', payload);

      btn.disabled = false;
      if (r.ok) {
        closeModal(true);
        const finalCode = (r.data && r.data.promo && r.data.promo.code) || payload.code;
        toast((isEdit ? 'Updated fee coupon ' : 'Created fee coupon ') + finalCode + '!', 'ok');
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Could not save fee coupon.', 'err');
      }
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
    if (!rows.length) { body.innerHTML = empty('No fee coupon redemptions recorded yet.'); return; }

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
                '<div class="gpn-row-meta">' +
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

  global.GPN_ADMIN_FEES_PROMOS = {
    renderFeePromosTab,
    openFeePromoFormModal,
    openRedemptionsModal,
    invalidateCache
  };
})(window);
