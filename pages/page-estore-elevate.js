/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-estore-elevate.js
 * Role: Pass 4 (File 12C) — E-Store Single-ID Elevation (Flow 2 & Flow 4a),
 *   Cart Welcome Perk Banner & Post-Checkout Session Switch Companion
 *   - Detects Online Test / Course Packs (including inside BUNDLE items)
 *   - Flow 4a: 1-tap Offline -> Unified Master (BOTH) confirmation modal
 *   - Flow 2: Uxxxx -> Sxxxx inline elevation form & stageUpgradeProfile API
 *   - Cart 1-tap Welcome Coupon apply / 5% -> 10% WhatsApp upgrade banner
 *   - Post-checkout switchedSession auto-redirect & linked Student handoff
 *   - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN) +
 *   pages/page-estore-perks.js
 * Exposes: window.GPN_ESTORE_ELEVATE
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const noop = () => {};
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

  const getGpn = () => global.GPN || {};
  const getPerks = () => global.GPN_ESTORE_PERKS || {};

  let ctx = {
    getUser: () => null,
    setUser: noop,
    getProducts: () => [],
    getAppliedCoupon: () => null,
    clearAppliedCoupon: noop,
    applyCouponCode: noop,
    renderCartView: noop,
    setView: noop,
    syncUserHeader: noop,
    getIcons: () => ({})
  };

  let offlineUpgradeConfirmed = false;

  function getIco() {
    const GPN = getGpn();
    const U = GPN.URLS || {};
    const custom = (typeof ctx.getIcons === 'function' ? ctx.getIcons() : {}) || {};
    return Object.assign({
      student: U.ICON_STUDENT_PORTAL,
      online: U.ICON_ONLINE_BOARD
    }, custom);
  }

  function parseJsonArr(raw) {
    if (Array.isArray(raw)) return raw;
    try {
      const p = JSON.parse(String(raw || '[]'));
      return Array.isArray(p) ? p : [];
    } catch (e) {
      return [];
    }
  }

  /* ==========================================================================
   * 01. ONLINE PACK DETECTION & FLOW 4a (OFFLINE -> BOTH) PROMPT
   * ========================================================================== */
  function isProductOnlineProgrammeTrigger(prod) {
    if (!prod) return false;
    const pType = String(prod.Product_Type || prod.productType || '').toUpperCase();
    if (pType === 'TEST_PACK' || pType === 'COURSE_PACK') return true;
    if (String(prod.Linked_Programme_ID || '').trim()) return true;
    if (pType === 'BUNDLE' && prod.Bundle_Items_JSON) {
      const allProducts = ctx.getProducts() || [];
      return parseJsonArr(prod.Bundle_Items_JSON).some((it) => {
        const pid = typeof it === 'string' ? it : (it.productId || it.Product_ID || '');
        const sub = allProducts.find((x) => x.Product_ID === pid);
        if (!sub) return false;
        const st = String(sub.Product_Type || '').toUpperCase();
        return st === 'TEST_PACK' || st === 'COURSE_PACK' || Boolean(String(sub.Linked_Programme_ID || '').trim());
      });
    }
    return false;
  }

  function cartContainsOnlineProgramme() {
    const GPN = getGpn();
    const allProducts = ctx.getProducts() || [];
    return GPN.cart.get().some((ci) => {
      const full = allProducts.find((p) => p.Product_ID === ci.productId) || ci;
      return isProductOnlineProgrammeTrigger(full);
    });
  }

  function isPureOfflineStudent(user) {
    if (!user || user.role !== 'STUDENT') return false;
    const modes = Array.isArray(user.modes) ? user.modes.map((m) => String(m).toUpperCase()) : [];
    return modes.includes('OFFLINE') && !modes.includes('ONLINE');
  }

  function openOfflineToBothConfirmPrompt(onConfirm) {
    const user = ctx.getUser();
    if (!isPureOfflineStudent(user) || offlineUpgradeConfirmed) {
      if (typeof onConfirm === 'function') onConfirm();
      return;
    }

    const GPN = getGpn();
    const { esc, openModal, closeModal, r2Icon } = GPN.ui;
    const ICO = getIco();
    const sid = user.userId || 'your Student ID';

    const html =
      '<div class="gpn-alert gpn-alert-ok gpn-mt-0">' +
        '<strong>One Unified Student ID (' + esc(sid) + '):</strong> You are already verified at our Sector 62 Offline Center — zero re-registration required!' +
      '</div>' +
      '<p class="gpn-mt-0 gpn-mb gpn-text-base">' +
        'Activate <strong>Online Exams &amp; Digital Test Packs</strong> directly on your existing Student ID <strong>' + esc(sid) + '</strong>? Once this order is confirmed, your account upgrades automatically to a unified <strong>Offline + Online</strong> Master Dashboard.' +
      '</p>' +
      '<div class="gpn-flex">' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-flex-1" id="btnConfirmOff2Both">Yes, Activate on ' + esc(sid) + ' &raquo;</button>' +
        '<button type="button" class="gpn-btn" id="btnCancelOff2Both">Cancel</button>' +
      '</div>';

    openModal('Activate Online Exams on ' + sid + '?', html, {
      titleHtml: r2Icon(ICO.student, 'student-portal', 'gpn-r2-ico-sm') + '<span>Activate Online Exams on ' + esc(sid) + '?</span>',
      size: 'sm',
      centeredZoom: true
    });

    on('btnCancelOff2Both', 'click', () => closeModal(true));
    on('btnConfirmOff2Both', 'click', () => {
      offlineUpgradeConfirmed = true;
      closeModal(true);
      if (typeof onConfirm === 'function') onConfirm();
    });
  }

  /* ==========================================================================
   * 02. FLOW 2 & FLOW 4a CART ELEVATION PANEL + PROFILE STAGING
   * ========================================================================== */
  function renderCartElevationBox() {
    const GPN = getGpn();
    const { esc, r2Icon, sweepBrokenImages, classOptionsHtml } = GPN.ui;
    const ICO = getIco();
    const box = $('cartElevationBox');
    if (!box) return;

    const user = ctx.getUser();
    const hasOnlinePack = cartContainsOnlineProgramme();
    if (!user || !hasOnlinePack) {
      box.classList.add('gpn-hidden');
      box.innerHTML = '';
      return;
    }

    if (user.role === 'CUSTOMER' && !user.linkedStudentId) {
      const curClass = (user.className && user.className !== 'Parent / General') ? user.className : '';
      box.className = 'elevate-box';
      box.innerHTML =
        '<div class="store-inline-head gpn-fw-700 gpn-text-cyan gpn-mb-xs">' +
          r2Icon(ICO.student, 'student-portal', 'gpn-r2-ico-xs') +
          '<span>Instant Online Student ID Activation</span>' +
        '</div>' +
        '<p class="gpn-muted gpn-mt-0 gpn-mb-sm gpn-text-sm">' +
          'This order includes an Online Test / Course Pack. Confirm these quick details once so Guided Path Noida upgrades your account to one unified <strong>Student ID (Sxxxx)</strong> carrying all your past &amp; future E-Store orders:' +
        '</p>' +
        '<div class="gpn-grid gpn-grid-2 gpn-gap-sm">' +
          '<div class="gpn-field">' +
            '<label for="elevClass">Student Class *</label>' +
            '<select class="gpn-select" id="elevClass" required>' +
              classOptionsHtml(curClass, { placeholder: 'Select Student Class' }) +
            '</select>' +
          '</div>' +
          '<div class="gpn-field">' +
            '<label for="elevGuardian">Father / Guardian Name *</label>' +
            '<input class="gpn-input" id="elevGuardian" value="' + esc(user.fatherName || '') + '" placeholder="Guardian full name" required>' +
          '</div>' +
          '<div class="gpn-field">' +
            '<label for="elevPhone">10-Digit Mobile / WhatsApp *</label>' +
            '<input class="gpn-input" id="elevPhone" type="tel" inputmode="numeric" maxlength="10" value="' + esc(user.phone || '') + '" placeholder="10-digit mobile" required>' +
          '</div>' +
          '<div class="gpn-field">' +
            '<label for="elevPassword">Direct Student Password (Optional)</label>' +
            '<input class="gpn-input" id="elevPassword" type="password" minlength="8" placeholder="Min 8 chars (optional)" autocomplete="new-password">' +
          '</div>' +
        '</div>' +
        '<div id="elevErr" class="gpn-text-sm gpn-text-err gpn-fw-700 gpn-mt-sm" role="alert"></div>';
      sweepBrokenImages(box);
      return;
    }

    if (isPureOfflineStudent(user)) {
      box.className = 'elevate-box';
      box.innerHTML =
        '<div class="store-inline-head gpn-fw-700 gpn-text-cyan gpn-mb-xs">' +
          r2Icon(ICO.online, 'icon-online-board', 'gpn-r2-ico-xs') +
          '<span>Unified Offline + Online Upgrade (' + esc(user.userId) + ')</span>' +
        '</div>' +
        '<div class="gpn-muted gpn-text-sm">' +
          'Completing this order will automatically enable <strong>Online Exams</strong> on your existing Offline Student ID <strong>' + esc(user.userId) + '</strong> (Mode: <strong>BOTH</strong>) with zero re-registration.' +
        '</div>';
      sweepBrokenImages(box);
      return;
    }

    box.classList.add('gpn-hidden');
    box.innerHTML = '';
  }

  async function stageCustomerUpgradeIfNeeded() {
    const GPN = getGpn();
    const user = ctx.getUser();
    if (!user || user.role !== 'CUSTOMER' || user.linkedStudentId || !cartContainsOnlineProgramme()) {
      return true;
    }

    const clsEl = $('elevClass');
    const guardEl = $('elevGuardian');
    const phEl = $('elevPhone');
    const pwEl = $('elevPassword');
    const errEl = $('elevErr');
    if (errEl) errEl.textContent = '';

    const className = clsEl ? clsEl.value.trim() : '';
    const guardianName = guardEl ? guardEl.value.trim() : '';
    const phone = phEl ? GPN.ui.cleanPhone10(phEl.value.trim()) : '';
    const directPassword = pwEl ? pwEl.value : '';

    if (!className) {
      if (errEl) errEl.textContent = 'Please select Student Class to activate your Online Exam account.';
      if (clsEl) clsEl.focus();
      return false;
    }
    if (guardianName.length < 2) {
      if (errEl) errEl.textContent = 'Please enter Father / Guardian Name.';
      if (guardEl) guardEl.focus();
      return false;
    }
    if (!phone) {
      if (errEl) errEl.textContent = 'Please enter a valid 10-digit Indian mobile number.';
      if (phEl) phEl.focus();
      return false;
    }
    if (directPassword && directPassword.length < 8) {
      if (errEl) errEl.textContent = 'Optional direct password must be at least 8 characters.';
      if (pwEl) pwEl.focus();
      return false;
    }

    const res = await GPN.api('estore.customer.stageUpgradeProfile', {
      className,
      fatherName: guardianName,
      guardianName,
      phone,
      directPassword
    }, { silentAuthRedirect: true });

    if (!res || !res.ok) {
      const msg = (res && res.error) || 'Could not save upgrade profile.';
      if (errEl) errEl.textContent = msg;
      GPN.ui.toast(msg, 'err');
      return false;
    }

    user.className = className;
    user.fatherName = guardianName;
    if (!user.phone) user.phone = phone;
    ctx.setUser(user);
    GPN.auth.setSession(GPN.auth.getToken(), user);
    return true;
  }

  /* ==========================================================================
   * 03. CART 1-TAP WELCOME COUPON BANNER (Uxxxx BUYERS)
   * ========================================================================== */
  function renderCartWelcomeCouponBox() {
    const GPN = getGpn();
    const { esc } = GPN.ui;
    const perks = getPerks();
    const box = $('cartWelcomeCouponBox');
    if (!box) return;

    const user = ctx.getUser();
    if (!user || user.role !== 'CUSTOMER') {
      box.classList.add('gpn-hidden');
      box.innerHTML = '';
      return;
    }

    const rewardStatus = String(user.welcomeRewardStatus || 'NONE').toUpperCase();
    const code = String(user.welcomeCouponCode || '').toUpperCase();
    const pct = Number(user.profilePct || 0);
    const phoneVer = Boolean(user.phoneVerified);

    if (rewardStatus === 'REDEEMED') {
      box.classList.add('gpn-hidden');
      box.innerHTML = '';
      return;
    }

    if (pct < 50) {
      box.className = 'cart-perk-banner';
      box.innerHTML =
        '<div><strong class="gpn-text-gold">Unlock 5%\u201310% Off This Order!</strong>' +
        '<div class="gpn-muted gpn-text-xs">Complete Name &amp; Class for 5% Off, or verify WhatsApp for 10% Off.</div></div>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCartCompleteProf">Unlock Now &raquo;</button>';
      on('btnCartCompleteProf', 'click', () => {
        if (typeof perks.openQuickProfileModal === 'function') {
          perks.openQuickProfileModal(() => ctx.renderCartView());
        }
      });
      return;
    }

    if (code && (rewardStatus === 'ISSUED_5' || rewardStatus === 'ISSUED_10')) {
      const applied = ctx.getAppliedCoupon();
      const isApplied = applied && String(applied.code || '').toUpperCase() === code;
      const pctLbl = rewardStatus === 'ISSUED_10' ? '10% Off' : '5% Off';

      box.className = 'cart-perk-banner';
      box.innerHTML =
        '<div>' +
          '<strong class="gpn-text-ok">Your Welcome Coupon: ' + esc(code) + ' (' + pctLbl + ')</strong>' +
          (!phoneVer && rewardStatus === 'ISSUED_5'
            ? '<div class="gpn-muted gpn-text-xs">Tip: Verify WhatsApp mobile first to upgrade this to <strong>10% Off</strong> before paying!</div>'
            : '') +
        '</div>' +
        '<div class="gpn-flex gpn-gap-sm">' +
          (!isApplied
            ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="btnApplyMyWelcomeCoupon">Apply My Coupon</button>'
            : '<span class="gpn-badge gpn-badge-ok">&#10003; Applied</span>') +
          (!phoneVer && rewardStatus === 'ISSUED_5'
            ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnUpgrade10InCart">Upgrade to 10% &raquo;</button>'
            : '') +
        '</div>';

      on('btnApplyMyWelcomeCoupon', 'click', () => ctx.applyCouponCode(code));
      on('btnUpgrade10InCart', 'click', () => {
        if (typeof perks.openPhoneOtpVerifyModal === 'function') {
          perks.openPhoneOtpVerifyModal({
            onVerified(data, upgradedTo10) {
              if (upgradedTo10 && data && data.welcomeCoupon && data.welcomeCoupon.code) {
                ctx.applyCouponCode(data.welcomeCoupon.code);
              } else {
                ctx.renderCartView();
              }
            }
          });
        }
      });
      return;
    }

    box.classList.add('gpn-hidden');
    box.innerHTML = '';
  }

  /* ==========================================================================
   * 04. POST-CHECKOUT SESSION SWITCH & PORTAL REDIRECT
   * ========================================================================== */
  async function handlePostCheckoutSuccess(orderData, hadOnlinePack) {
    const GPN = getGpn();
    const { esc, toast } = GPN.ui;
    const perks = getPerks();

    GPN.cart.clear();
    ctx.clearAppliedCoupon();
    offlineUpgradeConfirmed = false;

    const switched = orderData && orderData.switchedSession;
    if (switched && switched.token && switched.user) {
      GPN.auth.setSession(switched.token, switched.user);
      toast('Upgraded to Student ID ' + esc(switched.user.userId) + '! Opening your Online Portal...', 'ok');
      global.setTimeout(() => { global.location.href = './portal.html'; }, 700);
      return;
    }

    const me = await GPN.api('auth.me', {}, { silentAuthRedirect: true });
    if (me && me.ok && me.data) {
      const fresh = me.data.user || me.data;
      ctx.setUser(fresh);
      GPN.auth.setSession(GPN.auth.getToken(), fresh);
      ctx.syncUserHeader();
    }

    const cur = ctx.getUser();
    if (hadOnlinePack && cur && cur.role === 'CUSTOMER' && cur.linkedStudentId && typeof perks.handleSwitchToLinkedStudent === 'function') {
      await perks.handleSwitchToLinkedStudent();
      return;
    }

    ctx.setView('purchases');
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
  }

  global.GPN_ESTORE_ELEVATE = {
    init,
    parseJsonArr,
    isProductOnlineProgrammeTrigger,
    cartContainsOnlineProgramme,
    isPureOfflineStudent,
    isOfflineUpgradeConfirmed: () => offlineUpgradeConfirmed,
    openOfflineToBothConfirmPrompt,
    renderCartElevationBox,
    stageCustomerUpgradeIfNeeded,
    renderCartWelcomeCouponBox,
    handlePostCheckoutSuccess
  };
})(window);
