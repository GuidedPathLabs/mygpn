/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/pages/page-estore-checkout.js
 * Role: E-Store Shopping Cart, Coupons & 7-Layer Checkout
 * - Parent Pay-on-Behalf child selector displaying full child name + class
 *   (e.g., Kalpana Srivastava (S0018) · Class 9) hydrated from
 *   user.linkedStudents, auth.me, or master.students.get
 * - Saved Cart loader (estore.savedCart.get) & Student Save-for-Parent sync
 * - Coupon validation (estore.coupons.validate) & Pre-Payment Lock-In summary
 * - 1-Step Atomic Razorpay Checkout + Free (₹0) + Exam Wallet Checkout
 * - Delegates Flow 2/4a elevation & welcome perk box to GPN_ESTORE_ELEVATE
 * - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN) +
 *   pages/page-estore-auth.js + pages/page-estore-perks.js +
 *   pages/page-estore-elevate.js
 * Exposes: window.GPN_ESTORE_CHECKOUT
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const noop = () => {};
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

  const getGpn = () => global.GPN || {};
  const getAuth = () => global.GPN_ESTORE_AUTH || {};
  const getPerks = () => global.GPN_ESTORE_PERKS || {};
  const getElevate = () => global.GPN_ESTORE_ELEVATE || {};

  let ctx = {
    getUser: () => null,
    setUser: noop,
    getProducts: () => [],
    getBeneficiaryId: () => '',
    setBeneficiaryId: noop,
    setView: noop,
    syncUserHeader: noop,
    getIcons: () => ({})
  };

  let appliedCoupon = null;
  let eventsBound = false;

  /* Child profile cache for Parent Pay-on-Behalf dropdown (sid -> { studentId, name, className }) */
  const childProfileMap = Object.create(null);
  let hydratedParentId = '';
  let childHydrationInFlight = false;

  function getIco() {
    const GPN = getGpn();
    const U = GPN.URLS || {};
    const custom = (typeof ctx.getIcons === 'function' ? ctx.getIcons() : {}) || {};
    return Object.assign({
      cart: U.ICON_CART,
      parent: U.ICON_PARENT_PORTAL,
      privacy: U.ICON_INFO_PRIVACY
    }, custom);
  }

  function buildApiCartItems() {
    const GPN = getGpn();
    return GPN.cart.get().map((x) => ({ productId: x.productId, quantity: x.qty || 1 }));
  }

  /* ==========================================================================
   * 00. LINKED CHILD PROFILE HYDRATION (FULL NAME + CLASS IN DROPDOWN)
   * ========================================================================== */
  function normalizeChildRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const sid = String(raw.Student_ID || raw.studentId || raw.student_id || raw.id || '').trim();
    if (!sid) return null;
    const name = String(
      raw.Student_Name || raw.studentName || raw.student_name ||
      raw.Full_Name || raw.fullName || raw.full_name ||
      raw.Display_Name || raw.displayName || raw.name || ''
    ).trim();
    const cls = String(raw.Class || raw.className || raw.class_name || raw.class || '').trim();
    return { studentId: sid, name, className: cls };
  }

  function absorbLinkedStudents(user) {
    if (!user || user.role !== 'PARENT') return;
    const list = Array.isArray(user.linkedStudents)
      ? user.linkedStudents
      : (Array.isArray(user.children) ? user.children : []);
    list.forEach((entry) => {
      const rec = normalizeChildRecord(entry);
      if (!rec) return;
      const prev = childProfileMap[rec.studentId] || {};
      childProfileMap[rec.studentId] = {
        studentId: rec.studentId,
        name: rec.name || prev.name || '',
        className: rec.className || prev.className || ''
      };
    });
  }

  function getChildOptionLabel(sid) {
    const id = String(sid || '').trim();
    const rec = childProfileMap[id];
    if (!rec || !rec.name) return id;
    return rec.className
      ? (rec.name + ' (' + id + ') \u00B7 ' + rec.className)
      : (rec.name + ' (' + id + ')');
  }

  function getChildShortLabel(sid) {
    const id = String(sid || '').trim();
    const rec = childProfileMap[id];
    return (rec && rec.name) ? (rec.name + ' (' + id + ')') : id;
  }

  function getChildFirstName(sid) {
    const id = String(sid || '').trim();
    const rec = childProfileMap[id];
    if (!rec || !rec.name) return id;
    return rec.name;
  }

  async function hydrateLinkedChildrenIfNeeded(user) {
    const GPN = getGpn();
    if (!user || user.role !== 'PARENT' || !Array.isArray(user.linkedStudentIds) || !user.linkedStudentIds.length) {
      return;
    }

    absorbLinkedStudents(user);
    const missingIds = () => user.linkedStudentIds.filter((sid) => {
      const rec = childProfileMap[sid];
      return !rec || !rec.name;
    });

    if (!missingIds().length) return;
    if (childHydrationInFlight || hydratedParentId === user.userId) return;

    childHydrationInFlight = true;
    hydratedParentId = user.userId;

    try {
      let updatedAny = false;

      /* Step 1: Hydrate linkedStudents from live auth.me if missing */
      const meRes = await GPN.api('auth.me', {}, { silentAuthRedirect: true });
      const liveUser = (meRes && meRes.ok && meRes.data) ? (meRes.data.user || meRes.data) : null;
      if (liveUser && liveUser.role === 'PARENT') {
        const beforeCount = missingIds().length;
        absorbLinkedStudents(liveUser);
        if (Array.isArray(liveUser.linkedStudents) && liveUser.linkedStudents.length) {
          const mergedUser = Object.assign({}, user, { linkedStudents: liveUser.linkedStudents });
          ctx.setUser(mergedUser);
          if (GPN.auth && typeof GPN.auth.getToken === 'function' && GPN.auth.getToken()) {
            GPN.auth.setSession(GPN.auth.getToken(), mergedUser);
          }
        }
        if (missingIds().length < beforeCount) updatedAny = true;
      }

      /* Step 2: Fallback to master.students.get for any still-missing child profile */
      const stillMissing = missingIds();
      if (stillMissing.length) {
        const results = await Promise.all(
          stillMissing.map((sid) => GPN.api('master.students.get', { studentId: sid }, { silentAuthRedirect: true }))
        );
        results.forEach((res) => {
          const stu = res && res.ok && res.data && res.data.student;
          const rec = normalizeChildRecord(stu);
          if (rec && rec.name) {
            childProfileMap[rec.studentId] = rec;
            updatedAny = true;
          }
        });
      }

      if (updatedAny) {
        renderCartView();
      }
    } finally {
      childHydrationInFlight = false;
    }
  }

  /* ==========================================================================
   * 01. SERVER-SIDE COUPON VALIDATION
   * ========================================================================== */
  async function applyCouponCode(rawCode) {
    const GPN = getGpn();
    const { esc, formatINR } = GPN.ui;
    const code = String(rawCode || '').trim().toUpperCase();
    const inputEl = $('couponInput');
    if (inputEl) inputEl.value = code;
    const msgEl = $('couponStatusMsg');

    if (!code) {
      appliedCoupon = null;
      if (msgEl) msgEl.innerHTML = '';
      renderCartView();
      return false;
    }

    const btn = $('btnApplyCoupon');
    if (btn) { btn.disabled = true; btn.textContent = 'Checking...'; }

    const res = await GPN.api('estore.coupons.validate', {
      code,
      items: buildApiCartItems(),
      beneficiaryStudentId: ctx.getBeneficiaryId()
    }, { silentAuthRedirect: true });

    if (btn) { btn.disabled = false; btn.textContent = 'Apply Coupon'; }

    if (!res || !res.ok || !res.data) {
      appliedCoupon = null;
      if (msgEl) {
        msgEl.innerHTML = '<div class="gpn-alert gpn-alert-err gpn-m-0">' + esc((res && res.error) || 'Invalid coupon.') + '</div>';
      }
      renderCartView();
      return false;
    }

    appliedCoupon = res.data;
    if (msgEl) {
      msgEl.innerHTML =
        '<div class="gpn-alert gpn-alert-ok gpn-m-0">Coupon <strong>' + esc(res.data.code) + '</strong> applied — Saved ' + formatINR(res.data.discount) + '!</div>';
    }
    renderCartView();
    return true;
  }

  /* ==========================================================================
   * 02. CART VIEW RENDERING (PARENT BENEFICIARY + ITEMS + LOCK-IN SUMMARY)
   * ========================================================================== */
  function renderParentBeneficiaryBar(user) {
    const GPN = getGpn();
    const { esc, toast, r2Icon, sweepBrokenImages } = GPN.ui;
    const ICO = getIco();
    const parBox = $('parentBeneficiaryBox');
    if (!parBox) return;

    if (!user || user.role !== 'PARENT' || !Array.isArray(user.linkedStudentIds) || !user.linkedStudentIds.length) {
      parBox.classList.add('gpn-hidden');
      parBox.innerHTML = '';
      return;
    }

    absorbLinkedStudents(user);
    hydrateLinkedChildrenIfNeeded(user);

    const kids = user.linkedStudentIds;
    let benefId = ctx.getBeneficiaryId();
    if (!benefId || !kids.includes(benefId)) {
      benefId = kids[0];
      ctx.setBeneficiaryId(benefId);
    }

    parBox.classList.remove('gpn-hidden');
    parBox.innerHTML =
      '<div class="gpn-between">' +
        '<div class="gpn-flex">' +
          r2Icon(ICO.parent, 'parent-portal', 'gpn-r2-ico-sm') +
          '<strong>Buying on behalf of Child:</strong>' +
          '<select class="gpn-select" id="selParentBeneficiary">' +
            kids.map((sid) => '<option value="' + esc(sid) + '"' + (sid === benefId ? ' selected' : '') + '>' + esc(getChildOptionLabel(sid)) + '</option>').join('') +
          '</select>' +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLoadChildCart">' +
          r2Icon(ICO.cart, 'estore-shop', 'gpn-r2-ico-xs') +
          '<span>Load Child\'s Saved Cart</span>' +
        '</button>' +
      '</div>';
    sweepBrokenImages(parBox);

    on('selParentBeneficiary', 'change', (e) => {
      const nextId = e.target.value;
      ctx.setBeneficiaryId(nextId);
      GPN.auth.setActiveChildId(nextId);
      appliedCoupon = null;
      renderCartView();
    });

    on('btnLoadChildCart', 'click', async () => {
      const targetId = ctx.getBeneficiaryId();
      const targetLbl = getChildShortLabel(targetId);
      const res = await GPN.api('estore.savedCart.get', { studentId: targetId });
      if (!res || !res.ok) {
        toast((res && res.error) || 'Could not load child cart.', 'err');
        return;
      }
      const savedItems = (res.data && Array.isArray(res.data.items)) ? res.data.items : [];
      if (!savedItems.length) {
        toast('No saved cart found for ' + targetLbl + '.', 'info');
        return;
      }
      const mapped = savedItems.map((it) => ({
        productId: it.productId,
        name: it.name,
        category: it.category || '',
        productType: it.productType || 'DIGITAL',
        price: Number(it.unitPrice || it.price || 0),
        qty: Number(it.qty || 1)
      }));
      GPN.cart.set(mapped);
      const ci = $('couponInput');
      if (ci && res.data.couponCode) ci.value = res.data.couponCode;
      toast('Loaded ' + savedItems.length + ' item(s) saved by ' + targetLbl + '!', 'ok');
      renderCartView();
    });
  }

  function renderCartView() {
    const GPN = getGpn();
    const { esc, formatINR, r2Icon, sweepBrokenImages } = GPN.ui;
    const ICO = getIco();
    const elevate = getElevate();
    const user = ctx.getUser();
    const items = GPN.cart.get();
    const wrap = $('cartItemsWrap');
    const ctrl = $('cartCheckoutControls');

    renderParentBeneficiaryBar(user);

    if (!wrap || !ctrl) return;
    if (!items.length) {
      wrap.innerHTML = GPN.ui.empty('Your shopping cart is empty. Browse study booklets and test packs to add items.');
      ctrl.classList.add('gpn-hidden');
      return;
    }

    wrap.innerHTML = items.map((it) => {
      const isPhys = String(it.productType || '').toUpperCase() === 'PHYSICAL';
      const lineTotal = (Number(it.price) || 0) * (Number(it.qty) || 1);
      return (
        '<div class="cart-row">' +
          '<div class="store-cart-info">' +
            '<div class="gpn-fw-700 gpn-text-strong">' + esc(it.name) + '</div>' +
            '<div class="gpn-muted gpn-text-xs">' + esc(it.productId) + ' &middot; ' + esc(it.productType) + ' &middot; ' + formatINR(it.price) + ' each</div>' +
          '</div>' +
          '<div class="gpn-flex">' +
            (isPhys
              ? '<button type="button" class="gpn-btn gpn-btn-xs btnQtyDec" data-pid="' + esc(it.productId) + '">&minus;</button>' +
                '<strong class="store-cart-qty">' + esc(it.qty) + '</strong>' +
                '<button type="button" class="gpn-btn gpn-btn-xs btnQtyInc" data-pid="' + esc(it.productId) + '">+</button>'
              : '<span class="gpn-badge gpn-badge-info">Qty: 1</span>') +
            '<strong class="store-cart-line-total">' + formatINR(lineTotal) + '</strong>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnRemItem" data-pid="' + esc(it.productId) + '" aria-label="Remove item">&times;</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    wrap.querySelectorAll('.btnQtyDec').forEach((b) => b.addEventListener('click', () => {
      const it = GPN.cart.get().find((x) => x.productId === b.dataset.pid);
      if (it) { GPN.cart.updateQty(it.productId, it.qty - 1); appliedCoupon = null; renderCartView(); }
    }));
    wrap.querySelectorAll('.btnQtyInc').forEach((b) => b.addEventListener('click', () => {
      const it = GPN.cart.get().find((x) => x.productId === b.dataset.pid);
      if (it) { GPN.cart.updateQty(it.productId, it.qty + 1); appliedCoupon = null; renderCartView(); }
    }));
    wrap.querySelectorAll('.btnRemItem').forEach((b) => b.addEventListener('click', () => {
      GPN.cart.remove(b.dataset.pid);
      appliedCoupon = null;
      renderCartView();
    }));

    ctrl.classList.remove('gpn-hidden');
    if (typeof elevate.renderCartWelcomeCouponBox === 'function') elevate.renderCartWelcomeCouponBox();
    if (typeof elevate.renderCartElevationBox === 'function') elevate.renderCartElevationBox();

    const subtotal = GPN.cart.subtotal();
    const discount = appliedCoupon ? Number(appliedCoupon.discount || 0) : 0;
    const finalTotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
    const payerText = user ? ((user.displayName || user.fullName || user.userId) + ' (' + user.userId + ')') : 'Sign in required at checkout';
    const benefId = ctx.getBeneficiaryId();
    const benefDisplay = (user && user.role === 'PARENT' && benefId) ? getChildShortLabel(benefId) : benefId;
    const benefText = benefDisplay ? ('Beneficiary Student: <strong>' + esc(benefDisplay) + '</strong>') : '';

    const lockBox = $('prePayLockIn');
    if (lockBox) {
      lockBox.innerHTML =
        '<div class="store-inline-head gpn-fw-700 gpn-text-cyan gpn-mb-xs">' +
          r2Icon(ICO.privacy, 'info-privacy', 'gpn-r2-ico-xs') +
          '<span>Pre-Payment Order Lock-In Summary</span>' +
        '</div>' +
        '<div class="gpn-muted gpn-text-sm">Payer: <strong>' + esc(payerText) + '</strong>' + (benefText ? ' &middot; ' + benefText : '') + '</div>' +
        '<div class="gpn-between gpn-mt-sm"><span>Subtotal (' + items.length + ' item' + (items.length > 1 ? 's' : '') + ')</span><strong>' + formatINR(subtotal) + '</strong></div>' +
        (discount > 0
          ? '<div class="gpn-between gpn-mt-sm gpn-text-ok"><span>Coupon (' + esc(appliedCoupon.code) + ')</span><strong>&minus; ' + formatINR(discount) + '</strong></div>'
          : '') +
        '<hr class="gpn-divider gpn-my-sm">' +
        '<div class="gpn-between gpn-text-lg"><strong>Total Payable</strong><strong class="gpn-text-gold">' + (finalTotal === 0 ? 'FREE (&#8377;0)' : formatINR(finalTotal)) + '</strong></div>';
      sweepBrokenImages(lockBox);
    }

    const isFree = finalTotal === 0;
    const isStudent = user && user.role === 'STUDENT';
    const isParent = user && user.role === 'PARENT';
    const studentHasOnline = isStudent && Array.isArray(user.modes) && user.modes.includes('ONLINE');
    const canUseWallet = !isFree && (studentHasOnline || (isParent && Boolean(benefId)));

    if ($('btnPayRazorpay')) $('btnPayRazorpay').classList.toggle('gpn-hidden', isFree);
    if ($('btnClaimFree')) $('btnClaimFree').classList.toggle('gpn-hidden', !isFree);
    if ($('btnPayWallet')) $('btnPayWallet').classList.toggle('gpn-hidden', !canUseWallet);
    if ($('btnSaveForParent')) $('btnSaveForParent').classList.toggle('gpn-hidden', !isStudent);

    const lblPay = $('lblPayRazorpay');
    if (lblPay) {
      const targetName = (isParent && benefId) ? getChildFirstName(benefId) : benefId;
      lblPay.textContent = (isParent && benefId && !isFree)
        ? ('Pay ' + formatINR(finalTotal) + ' for ' + targetName + ' \u00BB')
        : ('Pay ' + formatINR(finalTotal) + ' Securely Online \u00BB');
    }
  }

  /* ==========================================================================
   * 03. CHECKOUT EXECUTION (RAZORPAY, FREE, WALLET, SAVE-FOR-PARENT)
   * ========================================================================== */
  async function runRazorpayEstoreCheckout() {
    const GPN = getGpn();
    const auth = getAuth();
    const perks = getPerks();
    const elevate = getElevate();
    const user = ctx.getUser();

    if (!user) {
      if (typeof auth.openVisitorAuthModal === 'function') auth.openVisitorAuthModal('google', runRazorpayEstoreCheckout);
      return;
    }

    const hadOnlinePack = typeof elevate.cartContainsOnlineProgramme === 'function' && elevate.cartContainsOnlineProgramme();
    if (
      hadOnlinePack &&
      typeof elevate.isPureOfflineStudent === 'function' &&
      elevate.isPureOfflineStudent(user) &&
      typeof elevate.isOfflineUpgradeConfirmed === 'function' &&
      !elevate.isOfflineUpgradeConfirmed()
    ) {
      elevate.openOfflineToBothConfirmPrompt(runRazorpayEstoreCheckout);
      return;
    }

    if (user.role === 'CUSTOMER' && !user.phoneVerified && typeof perks.openPhoneOtpVerifyModal === 'function') {
      perks.openPhoneOtpVerifyModal({
        forCheckout: true,
        async onVerified(data, upgradedTo10) {
          if (upgradedTo10 && data && data.welcomeCoupon && data.welcomeCoupon.code) {
            await applyCouponCode(data.welcomeCoupon.code);
            GPN.ui.toast('10% Welcome Discount applied! Review your updated total and tap Pay.', 'ok');
            return;
          }
          runRazorpayEstoreCheckout();
        }
      });
      return;
    }

    if (typeof elevate.stageCustomerUpgradeIfNeeded === 'function') {
      const staged = await elevate.stageCustomerUpgradeIfNeeded();
      if (!staged) return;
    }

    const btn = $('btnPayRazorpay');
    const lbl = $('lblPayRazorpay');
    if (btn) btn.disabled = true;
    const origText = lbl ? lbl.textContent : (btn ? btn.textContent : '');

    const payload = {
      gpnFlow: 'ESTORE',
      flow: 'ESTORE',
      items: buildApiCartItems(),
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      beneficiaryStudentId: ctx.getBeneficiaryId()
    };

    await GPN.payments.startCheckout(payload, {
      onStatus(s) { if (lbl) lbl.textContent = s; },
      async onSuccess(verData) {
        if (typeof elevate.handlePostCheckoutSuccess === 'function') {
          await elevate.handlePostCheckoutSuccess(verData, hadOnlinePack);
        }
      },
      onDismiss() {
        if (btn) btn.disabled = false;
        if (lbl) lbl.textContent = origText;
      },
      onError() {
        if (btn) btn.disabled = false;
        if (lbl) lbl.textContent = origText;
      }
    });

    if (btn) btn.disabled = false;
    if (lbl) lbl.textContent = origText;
  }

  async function runDirectCheckout(method) {
    const GPN = getGpn();
    const { esc, toast } = GPN.ui;
    const auth = getAuth();
    const elevate = getElevate();
    const user = ctx.getUser();

    if (!user) {
      if (typeof auth.openVisitorAuthModal === 'function') auth.openVisitorAuthModal('google', () => runDirectCheckout(method));
      return;
    }

    const hadOnlinePack = typeof elevate.cartContainsOnlineProgramme === 'function' && elevate.cartContainsOnlineProgramme();
    if (
      hadOnlinePack &&
      typeof elevate.isPureOfflineStudent === 'function' &&
      elevate.isPureOfflineStudent(user) &&
      typeof elevate.isOfflineUpgradeConfirmed === 'function' &&
      !elevate.isOfflineUpgradeConfirmed()
    ) {
      elevate.openOfflineToBothConfirmPrompt(() => runDirectCheckout(method));
      return;
    }

    if (typeof elevate.stageCustomerUpgradeIfNeeded === 'function') {
      const staged = await elevate.stageCustomerUpgradeIfNeeded();
      if (!staged) return;
    }

    const benefId = ctx.getBeneficiaryId();
    if (method === 'WALLET') {
      const walletOwner = (user && user.role === 'PARENT' && benefId)
        ? (getChildShortLabel(benefId) + "'s")
        : (benefId ? (benefId + "'s") : 'your');
      const ok = await GPN.ui.confirm(
        'Confirm Exam Wallet Spend',
        'Deduct the order total from ' + walletOwner + ' Exam Wallet?',
        { okText: 'Pay via Wallet' }
      );
      if (!ok) return;
    }

    const btn = $(method === 'FREE' ? 'btnClaimFree' : 'btnPayWallet');
    const span = btn ? btn.querySelector('span') : null;
    if (btn) btn.disabled = true;
    const orig = span ? span.textContent : (btn ? btn.textContent : '');
    if (span) span.textContent = 'Processing...';

    const res = await GPN.api('estore.cart.checkout', {
      items: buildApiCartItems(),
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      paymentMethod: method,
      beneficiaryStudentId: benefId
    });

    if (btn) btn.disabled = false;
    if (span) span.textContent = orig;

    if (!res || !res.ok || !res.data) {
      toast((res && res.error) || 'Checkout failed.', 'err');
      return;
    }

    toast('Order ' + esc(res.data.Order_ID || '') + ' confirmed!', 'ok');
    if (typeof elevate.handlePostCheckoutSuccess === 'function') {
      await elevate.handlePostCheckoutSuccess(res.data, hadOnlinePack);
    }
  }

  async function saveCartForParent() {
    const GPN = getGpn();
    const user = ctx.getUser();
    if (!user) return;

    const btn = $('btnSaveForParent');
    const span = btn ? btn.querySelector('span') : null;
    if (btn) btn.disabled = true;
    if (span) span.textContent = 'Saving...';

    const res = await GPN.api('estore.savedCart.save', {
      studentId: user.userId,
      items: buildApiCartItems(),
      couponCode: appliedCoupon ? appliedCoupon.code : ''
    });

    if (btn) btn.disabled = false;
    if (span) span.textContent = 'Save for Parent to Pay';

    if (res && res.ok) {
      GPN.ui.toast('Cart saved! Your Parent can now view and pay from their Parent Portal or E-Store.', 'ok');
    } else {
      GPN.ui.toast((res && res.error) || 'Could not save cart for parent.', 'err');
    }
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    on('btnApplyCoupon', 'click', () => applyCouponCode($('couponInput') ? $('couponInput').value : ''));
    on('btnPayRazorpay', 'click', runRazorpayEstoreCheckout);
    on('btnClaimFree', 'click', () => runDirectCheckout('FREE'));
    on('btnPayWallet', 'click', () => runDirectCheckout('WALLET'));
    on('btnSaveForParent', 'click', saveCartForParent);
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
    const elevate = getElevate();
    if (typeof elevate.init === 'function') {
      elevate.init(Object.assign({}, ctx, {
        getAppliedCoupon: () => appliedCoupon,
        clearAppliedCoupon: () => { appliedCoupon = null; },
        applyCouponCode,
        renderCartView
      }));
    }
    bindEvents();
  }

  global.GPN_ESTORE_CHECKOUT = {
    init,
    getAppliedCoupon: () => appliedCoupon,
    clearCoupon: () => { appliedCoupon = null; },
    applyCouponCode,
    renderCartView,
    runRazorpayEstoreCheckout,
    runDirectCheckout,
    saveCartForParent
  };
})(window);
