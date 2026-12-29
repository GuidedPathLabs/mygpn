/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-estore-perks.js
 * Role: Pass 4 (File 12B) — E-Store Customer Welcome Perks (25%/50%/100%),
 *   Quick Profile Modal, WhatsApp OTP Verification & Linked Student Switch
 *   - 25% / 50% / 100% Profile Completion & Single-Reward Welcome Perks Bar
 *   - Quick Profile Modal (auth.customer.updateQuickProfile -> 5% Off)
 *   - WhatsApp OTP Verification Modal (sendPhoneOtp / verifyPhoneOtp -> 10%
 *     Off upgrade + pre-payment verified-mobile checkout guard)
 *   - Linked Online Student 1-Tap Switch Banner (auth.switchToLinkedStudent)
 *   - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_ESTORE_PERKS
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const noop = () => {};
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

  const getGpn = () => global.GPN || {};

  let ctx = {
    getUser: () => null,
    setUser: noop,
    getActiveView: () => 'store',
    setView: noop,
    syncUserHeader: noop,
    renderShelves: noop,
    renderCartView: noop,
    applyCouponCode: noop,
    getIcons: () => ({})
  };

  function getIco() {
    const GPN = getGpn();
    const U = GPN.URLS || {};
    const custom = (typeof ctx.getIcons === 'function' ? ctx.getIcons() : {}) || {};
    return Object.assign({
      profile: U.ICON_PROFILE,
      student: U.ICON_STUDENT_PORTAL,
      star: U.BADGE_FACULTY_STAR,
      whatsapp: typeof GPN.r2SocialUrl === 'function' ? GPN.r2SocialUrl('whatsapp.png') : ''
    }, custom);
  }

  /* ==========================================================================
   * 01. CUSTOMER (Uxxxx) 25% / 50% / 100% WELCOME PERKS PROGRESS BAR
   * ========================================================================== */
  function renderCustomerPerksBar() {
    const GPN = getGpn();
    const { esc, toast, r2Icon, sweepBrokenImages } = GPN.ui;
    const ICO = getIco();
    const user = ctx.getUser();
    const bar = $('customerPerksBar');
    if (!bar) return;

    if (!user || user.role !== 'CUSTOMER') {
      bar.classList.add('gpn-hidden');
      bar.innerHTML = '';
      return;
    }

    const pct = Math.min(100, Math.max(0, Number(user.profilePct || 25)));
    const rewardStatus = String(user.welcomeRewardStatus || 'NONE').toUpperCase();
    const couponCode = String(user.welcomeCouponCode || '').toUpperCase();
    const phoneVerified = Boolean(user.phoneVerified);
    const isRedeemed = rewardStatus === 'REDEEMED';

    if (pct >= 100 && phoneVerified && isRedeemed) {
      bar.classList.add('gpn-hidden');
      bar.innerHTML = '';
      return;
    }

    let headline = 'Profile ' + pct + '% Complete';
    let ctaHtml = '';

    if (pct < 50) {
      headline = 'Profile ' + pct + '% Complete — Unlock 5% Off!';
      ctaHtml = '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPerkQuickProfile">Complete Profile (5% Off) &raquo;</button>';
    } else if (!phoneVerified) {
      if (isRedeemed) {
        headline = 'Profile ' + pct + '% Complete — Verify WhatsApp for Instant Receipts';
        ctaHtml = '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPerkVerifyPhone">Verify WhatsApp Mobile &raquo;</button>';
      } else {
        headline = '5% Off Unlocked! Upgrade to 10% Off at 100%';
        ctaHtml =
          (couponCode ? '<span class="gpn-coupon-chip">' + esc(couponCode) + '</span>' : '') +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPerkVerifyPhone">Verify WhatsApp for 10% Off &raquo;</button>';
      }
    } else if (rewardStatus === 'ISSUED_10' && couponCode) {
      headline = 'Profile 100% Complete — 10% Welcome Discount Ready!';
      ctaHtml =
        '<span class="gpn-coupon-chip">' + esc(couponCode) + ' (10% Off)</span>' +
        '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="btnPerkGoCart">Use in Cart &raquo;</button>';
    }

    bar.className = 'gpn-perk-bar';
    bar.innerHTML =
      '<div class="gpn-perk-head">' +
        '<div class="gpn-perk-title store-inline-head">' +
          r2Icon(ICO.star, 'badge-faculty-star', 'gpn-r2-ico-sm') +
          '<span>' + esc(headline) + '</span>' +
        '</div>' +
        '<div class="gpn-flex gpn-gap-sm">' + ctaHtml + '</div>' +
      '</div>' +
      '<div class="gpn-progress-track"><div class="gpn-progress-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="gpn-perk-steps">' +
        '<span class="gpn-perk-step done">&#10003; 25% Email Verified</span>' +
        '<span class="gpn-perk-step ' + (pct >= 50 ? 'done' : 'active') + '">' +
          (pct >= 50 ? '&#10003;' : '&#9675;') + ' 50% Name &amp; Class (5% Off)' +
        '</span>' +
        '<span class="gpn-perk-step ' + (phoneVerified ? 'done' : (pct >= 50 ? 'active' : '')) + '">' +
          (phoneVerified ? '&#10003;' : '&#9675;') + ' 100% WhatsApp OTP (' + (isRedeemed ? 'Verified' : 'Upgrade to 10% Off') + ')' +
        '</span>' +
      '</div>';

    sweepBrokenImages(bar);

    on('btnPerkQuickProfile', 'click', () => openQuickProfileModal());
    on('btnPerkVerifyPhone', 'click', () => openPhoneOtpVerifyModal({}));
    on('btnPerkGoCart', 'click', () => {
      ctx.setView('cart');
      if (GPN.cart.count() > 0 && couponCode) {
        ctx.applyCouponCode(couponCode);
      } else {
        toast('Add any booklet or test pack to your cart to apply ' + couponCode + '!', 'info');
      }
    });
  }

  /* ==========================================================================
   * 02. Uxxxx LINKED ONLINE STUDENT 1-TAP SWITCH BANNER
   * ========================================================================== */
  async function handleSwitchToLinkedStudent() {
    const GPN = getGpn();
    const { toast } = GPN.ui;
    toast('Opening your Online Exam Portal...', 'info');

    const res = await GPN.api('auth.switchToLinkedStudent', {});
    if (!res || !res.ok || !res.data) {
      toast((res && res.error) || 'Could not switch to linked student account.', 'err');
      return;
    }

    GPN.auth.setSession(res.data.token, res.data.user);
    global.location.href = './portal.html';
  }

  function renderCustomerLinkedStudentBanner() {
    const GPN = getGpn();
    const { esc, r2Icon, sweepBrokenImages } = GPN.ui;
    const ICO = getIco();
    const user = ctx.getUser();
    const banner = $('customerStudentSwitchBanner');
    if (!banner) return;

    if (!user || user.role !== 'CUSTOMER' || !user.linkedStudentId) {
      banner.classList.add('gpn-hidden');
      banner.innerHTML = '';
      return;
    }

    banner.className = 'gpn-alert gpn-alert-ok';
    banner.innerHTML =
      '<div class="gpn-between">' +
        '<div class="store-inline-head">' +
          r2Icon(ICO.student, 'student-portal', 'gpn-r2-ico-sm') +
          '<span><strong>Online Tests Unlocked!</strong> Your linked Online Student ID is <strong>' + esc(user.linkedStudentId) + '</strong>.</span>' +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSwitchToOnlineTests">Open My Online Tests &raquo;</button>' +
      '</div>';

    sweepBrokenImages(banner);
    on('btnSwitchToOnlineTests', 'click', handleSwitchToLinkedStudent);
  }

  /* ==========================================================================
   * 03. QUICK PROFILE MODAL (GOOGLE SIGN-IN 25% -> 50% UNLOCK 5% OFF)
   * ========================================================================== */
  function openQuickProfileModal(onDone) {
    const GPN = getGpn();
    const { esc, toast, openModal, closeModal, r2Icon, classOptionsHtml } = GPN.ui;
    const ICO = getIco();
    const user = ctx.getUser();

    if (!user || user.role !== 'CUSTOMER') {
      if (typeof onDone === 'function') onDone();
      return;
    }

    const html =
      '<div class="gpn-alert gpn-alert-ok gpn-mt-0">' +
        '<strong>Step 1 of 2 (50%):</strong> Confirm your real name &amp; class to unlock your personal <strong>5% Welcome Discount</strong> right now!' +
      '</div>' +
      '<form id="frmQuickProfile">' +
        '<div class="gpn-field">' +
          '<label for="qpEmail">Verified Email</label>' +
          '<input class="gpn-input" id="qpEmail" value="' + esc(user.email || '') + '" readonly>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="qpFullName">Your Real Full Name (editable) *</label>' +
          '<input class="gpn-input" id="qpFullName" value="' + esc(user.displayName || '') + '" minlength="2" required>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="qpClass">Class / Target *</label>' +
          '<select class="gpn-select" id="qpClass" required>' +
            classOptionsHtml(user.className || '', { placeholder: 'Select Class or Parent / General', includeParentGeneral: true }) +
          '</select>' +
        '</div>' +
        '<div id="qpErr" class="gpn-mt-sm gpn-text-sm gpn-text-err gpn-fw-700" role="alert"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary gpn-flex-1" id="btnSaveQuickProfile">Save &amp; Unlock 5% Off &raquo;</button>' +
        '</div>' +
      '</form>';

    openModal('Complete Your Quick Profile', html, {
      titleHtml: r2Icon(ICO.profile, 'icon-profile', 'gpn-r2-ico-sm') + '<span>Complete Your Quick Profile</span>',
      size: 'sm'
    });

    on('frmQuickProfile', 'submit', async (e) => {
      e.preventDefault();
      const errEl = $('qpErr');
      if (errEl) errEl.textContent = '';

      const fullName = String(($('qpFullName') && $('qpFullName').value) || '').trim();
      const className = String(($('qpClass') && $('qpClass').value) || '').trim();
      if (fullName.length < 2) { if (errEl) errEl.textContent = 'Please enter your full name.'; return; }
      if (!className) { if (errEl) errEl.textContent = 'Please select your Class or Parent / General.'; return; }

      const btn = $('btnSaveQuickProfile');
      if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

      const res = await GPN.api('auth.customer.updateQuickProfile', { fullName, className });
      if (btn) { btn.disabled = false; btn.textContent = 'Save & Unlock 5% Off \u00BB'; }

      if (!res || !res.ok) {
        if (errEl) errEl.textContent = (res && res.error) || 'Could not update profile.';
        return;
      }

      let updated = user;
      if (res.data && res.data.user) {
        updated = Object.assign({}, user, res.data.user);
        ctx.setUser(updated);
        GPN.auth.setSession(GPN.auth.getToken(), updated);
      }
      ctx.syncUserHeader();
      ctx.renderShelves();
      const code5 = (res.data && res.data.welcomeCoupon && res.data.welcomeCoupon.code) || updated.welcomeCouponCode || '';
      toast(code5 ? ('5% Welcome Coupon unlocked: ' + code5 + '!') : 'Quick profile saved!', 'ok');
      closeModal(true);

      if (typeof onDone === 'function') {
        onDone();
      } else if (!updated.phoneVerified) {
        openPhoneOtpVerifyModal({ optionalPrompt: true });
      }
    });
  }

  /* ==========================================================================
   * 04. WHATSAPP OTP VERIFICATION MODAL (50% -> 100% + CHECKOUT GUARD)
   * ========================================================================== */
  function openPhoneOtpVerifyModal(opts) {
    opts = opts || {};
    const GPN = getGpn();
    const { esc, toast, openModal, closeModal, r2Icon, cleanPhone10 } = GPN.ui;
    const ICO = getIco();
    const user = ctx.getUser();

    if (!user || user.role !== 'CUSTOMER') {
      if (typeof opts.onVerified === 'function') opts.onVerified();
      return;
    }

    const isRedeemed = String(user.welcomeRewardStatus || '').toUpperCase() === 'REDEEMED';
    const introMsg = opts.forCheckout
      ? (isRedeemed
        ? 'Verify your 10-digit WhatsApp mobile once to secure your payment receipt and instant download alerts.'
        : 'Verify your 10-digit WhatsApp mobile to secure your payment receipt &amp; <strong>upgrade your welcome discount from 5% to 10%!</strong>')
      : (isRedeemed
        ? 'Verify your 10-digit WhatsApp mobile to reach <strong>100% profile completion</strong> and receive instant order receipts.'
        : 'Verify your 10-digit WhatsApp mobile via OTP to reach <strong>100%</strong> and upgrade your 5% coupon to a <strong>10% Welcome Discount</strong>!');

    const html =
      '<div class="gpn-alert gpn-alert-ok gpn-mt-0">' + introMsg + '</div>' +
      '<form id="frmPhoneOtp">' +
        '<div class="gpn-field">' +
          '<label for="waPhoneInp">10-Digit Indian WhatsApp Mobile *</label>' +
          '<div class="gpn-otp-row">' +
            '<input class="gpn-input" id="waPhoneInp" type="tel" inputmode="numeric" maxlength="10" value="' + esc(user.phone || '') + '" placeholder="e.g. 9876543210" required>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSendWaOtp">Send OTP</button>' +
          '</div>' +
        '</div>' +
        '<div id="waOtpStatus" class="gpn-mt-sm gpn-text-xs" role="status"></div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="waOtpCode">6-Digit WhatsApp OTP *</label>' +
          '<input class="gpn-input" id="waOtpCode" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit OTP" required>' +
        '</div>' +
        '<div id="waOtpErr" class="gpn-mt-sm gpn-text-sm gpn-text-err gpn-fw-700" role="alert"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary gpn-flex-1" id="btnVerifyWaOtp">' +
            (isRedeemed ? 'Verify Mobile &raquo;' : 'Verify &amp; Unlock 10% Off &raquo;') +
          '</button>' +
          (opts.optionalPrompt ? '<button type="button" class="gpn-btn" id="btnSkipWaOtp">Later</button>' : '') +
        '</div>' +
      '</form>';

    const ttl = opts.forCheckout ? 'Verify Mobile Before Payment' : 'Verify WhatsApp — Unlock 10% Off';
    openModal(ttl, html, {
      titleHtml: r2Icon(ICO.whatsapp, 'whatsapp', 'gpn-r2-ico-sm') + '<span>' + esc(ttl) + '</span>',
      size: 'sm'
    });

    on('btnSkipWaOtp', 'click', () => closeModal(true));

    let waCooldownTimer = null;
    on('btnSendWaOtp', 'click', async () => {
      const sendBtn = $('btnSendWaOtp');
      const stEl = $('waOtpStatus');
      const errEl = $('waOtpErr');
      if (errEl) errEl.textContent = '';

      const phone = cleanPhone10(String(($('waPhoneInp') && $('waPhoneInp').value) || ''));
      if (!phone) {
        if (stEl) stEl.innerHTML = '<span class="gpn-text-err gpn-fw-700">Enter a valid 10-digit Indian mobile number (starts with 6\u20139).</span>';
        return;
      }

      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Sending...'; }
      const res = await GPN.api('auth.customer.sendPhoneOtp', { phone });
      if (!res || !res.ok) {
        if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = 'Send OTP'; }
        if (stEl) stEl.innerHTML = '<span class="gpn-text-err gpn-fw-700">' + esc((res && res.error) || 'Could not send WhatsApp OTP.') + '</span>';
        return;
      }

      if (stEl) stEl.innerHTML = '<span class="gpn-text-ok gpn-fw-700">' + esc((res.data && res.data.message) || 'WhatsApp OTP sent!') + '</span>';
      let left = Number((res.data && res.data.cooldownSec) || 60);
      global.clearInterval(waCooldownTimer);
      if (sendBtn) sendBtn.textContent = left + 's';
      waCooldownTimer = global.setInterval(() => {
        left--;
        if (left <= 0 || !sendBtn || !document.contains(sendBtn)) {
          global.clearInterval(waCooldownTimer);
          if (sendBtn && document.contains(sendBtn)) {
            sendBtn.disabled = false;
            sendBtn.textContent = 'Resend OTP';
          }
        } else {
          sendBtn.textContent = left + 's';
        }
      }, 1000);

      const codeEl = $('waOtpCode');
      if (codeEl) codeEl.focus();
    });

    on('frmPhoneOtp', 'submit', async (e) => {
      e.preventDefault();
      const errEl = $('waOtpErr');
      if (errEl) errEl.textContent = '';

      const otp = String(($('waOtpCode') && $('waOtpCode').value) || '').replace(/\D/g, '').trim();
      if (otp.length !== 6) {
        if (errEl) errEl.textContent = 'Please enter the 6-digit WhatsApp OTP.';
        return;
      }

      const btn = $('btnVerifyWaOtp');
      if (btn) { btn.disabled = true; btn.textContent = 'Verifying...'; }

      const res = await GPN.api('auth.customer.verifyPhoneOtp', { otp });
      if (btn) { btn.disabled = false; btn.textContent = isRedeemed ? 'Verify Mobile \u00BB' : 'Verify & Unlock 10% Off \u00BB'; }

      if (!res || !res.ok) {
        if (errEl) errEl.textContent = (res && res.error) || 'OTP verification failed.';
        return;
      }

      global.clearInterval(waCooldownTimer);
      if (res.data && res.data.user) {
        const updated = Object.assign({}, user, res.data.user);
        ctx.setUser(updated);
        GPN.auth.setSession(GPN.auth.getToken(), updated);
      }
      closeModal(true);
      ctx.syncUserHeader();

      const wc = res.data && res.data.welcomeCoupon;
      const upgradedTo10 = Boolean(wc && wc.status === 'ISSUED_10' && wc.code);
      if (upgradedTo10) {
        toast('Verified! Upgraded to 10% Welcome Coupon: ' + wc.code, 'ok');
      } else {
        toast('WhatsApp mobile verified (100% Profile)!', 'ok');
      }

      if (ctx.getActiveView() === 'cart') ctx.renderCartView();
      if (typeof opts.onVerified === 'function') {
        opts.onVerified(res.data, upgradedTo10);
      }
    });
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
  }

  global.GPN_ESTORE_PERKS = {
    init,
    renderCustomerPerksBar,
    renderCustomerLinkedStudentBanner,
    handleSwitchToLinkedStudent,
    openQuickProfileModal,
    openPhoneOtpVerifyModal
  };
})(window);
