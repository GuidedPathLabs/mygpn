/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-estore-auth.js
 * Role: Pass 4 (File 12A) — E-Store Dual-Auth Visitor Modal Controller
 *   - 3-Tab Auth Modal: Google Sign-In (intent: 'ESTORE'), Non-Google Email
 *     OTP Free Registration (auth.customer.sendEmailOtp / register), and
 *     Existing Customer Sign-In (auth.login, portal: 'CUSTOMER')
 *   - Hands off post-signup Quick Profile (5% Off) & WhatsApp OTP (10% Off)
 *     cleanly to pages/page-estore-perks.js (window.GPN_ESTORE_PERKS)
 *   - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_ESTORE_AUTH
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
    getPerkAnnouncements: () => [],
    syncUserHeader: noop,
    renderShelves: noop,
    getIcons: () => ({})
  };

  function getIco() {
    const GPN = getGpn();
    const U = GPN.URLS || {};
    const custom = (typeof ctx.getIcons === 'function' ? ctx.getIcons() : {}) || {};
    return Object.assign({
      store: U.ICON_ESTORE,
      student: U.ICON_STUDENT_PORTAL
    }, custom);
  }

  /* ==========================================================================
   * 01. DUAL-AUTH VISITOR MODAL (GOOGLE + EMAIL OTP REGISTER + SIGN IN)
   * ========================================================================== */
  function openVisitorAuthModal(initialTab, onAuthed) {
    if (typeof initialTab === 'function') {
      onAuthed = initialTab;
      initialTab = 'google';
    }

    const GPN = getGpn();
    const { esc, toast, openModal, closeModal, r2Icon, sanitizeRichHtml, classOptionsHtml, pwFieldHtml } = GPN.ui;
    const ICO = getIco();
    const perks = getPerks();
    const activeTab = ['google', 'register', 'signin'].includes(initialTab) ? initialTab : 'google';
    const perkList = ctx.getPerkAnnouncements() || [];

    const perkHtml = perkList.length
      ? perkList.slice(0, 2).map((a) => (
        '<div class="gpn-alert gpn-mb-sm"><strong>' + esc(a.Title) + ':</strong> ' + sanitizeRichHtml(a.Message) + '</div>'
      )).join('')
      : '';

    const googlePanel =
      '<p class="gpn-muted gpn-mt-0">Fastest 1-tap sign-in with Google. Complete Name &amp; Class for <strong>5% Off</strong>, and verify WhatsApp for <strong>10% Off</strong>!</p>' +
      '<div id="estoreGoogleBtnSlot" class="store-google-slot">' +
        '<span class="gpn-muted">Loading Google Sign-In...</span>' +
      '</div>' +
      '<div id="estoreGoogleErr" class="gpn-ta-center gpn-fw-700 gpn-text-sm gpn-text-err" role="alert"></div>';

    const registerPanel =
      '<p class="gpn-muted gpn-mt-0">No Google account? Register free with any email to unlock your <strong>5% Welcome Discount</strong> immediately!</p>' +
      '<form id="frmCustRegister">' +
        '<div class="gpn-field">' +
          '<label for="regEmail">Email Address *</label>' +
          '<div class="gpn-otp-row">' +
            '<input class="gpn-input" type="email" id="regEmail" placeholder="you@example.com" required autocomplete="email">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSendEmailOtp">Send OTP</button>' +
          '</div>' +
        '</div>' +
        '<div id="regOtpStatus" class="gpn-mt-sm gpn-text-xs" role="status"></div>' +
        '<div id="regStep2Fields" class="gpn-mt-sm">' +
          '<div class="gpn-field">' +
            '<label for="regEmailOtp">6-Digit Email Verification Code *</label>' +
            '<input class="gpn-input" id="regEmailOtp" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit code from email" required>' +
          '</div>' +
          '<div class="gpn-field gpn-mt-sm">' +
            '<label for="regFullName">Full Name *</label>' +
            '<input class="gpn-input" id="regFullName" minlength="2" placeholder="Your real full name" required autocomplete="name">' +
          '</div>' +
          '<div class="gpn-field gpn-mt-sm">' +
            '<label for="regClass">Class / Target *</label>' +
            '<select class="gpn-select" id="regClass" required>' +
              classOptionsHtml('', { placeholder: 'Select Class or Parent / General', includeParentGeneral: true }) +
            '</select>' +
          '</div>' +
          pwFieldHtml('regPassword', 'Create Password (min 8 chars) *', 'Choose a strong password', { mt: true, minlength: 8, autocomplete: 'new-password' }) +
          pwFieldHtml('regConfirmPw', 'Confirm Password *', 'Re-enter password', { mt: true, minlength: 8, autocomplete: 'new-password' }) +
          '<div id="regErr" class="gpn-mt-sm gpn-text-sm gpn-text-err gpn-fw-700" role="alert"></div>' +
          '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block gpn-mt" id="btnCustRegister">Create Free Account &amp; Unlock 5% Off &raquo;</button>' +
        '</div>' +
      '</form>';

    const signinPanel =
      '<p class="gpn-muted gpn-mt-0">Already created a GPN E-Store account with email &amp; password?</p>' +
      '<form id="frmCustSignIn">' +
        '<div class="gpn-field">' +
          '<label for="custLoginId">Email, 10-Digit Mobile, or Customer ID *</label>' +
          '<input class="gpn-input" id="custLoginId" placeholder="e.g. you@example.com or U0001" required autocomplete="username">' +
        '</div>' +
        pwFieldHtml('custLoginPw', 'Password *', 'Enter your password', { mt: true, autocomplete: 'current-password' }) +
        '<div id="custSignInErr" class="gpn-mt-sm gpn-text-sm gpn-text-err gpn-fw-700" role="alert"></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block gpn-mt" id="btnCustSignIn">Sign In to E-Store &raquo;</button>' +
      '</form>';

    const html =
      '<div class="gpn-alert gpn-alert-ok gpn-mt-0 gpn-text-sm">' +
        '<strong>100% Free Account</strong> &middot; No Card Needed &middot; Get <strong>5% Off</strong> on signup &amp; <strong>10% Off</strong> after WhatsApp verification!' +
      '</div>' +
      perkHtml +
      '<div class="gpn-auth-tabs" role="tablist">' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'google' ? 'active' : '') + '" data-authtab="google">Google</button>' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'register' ? 'active' : '') + '" data-authtab="register">Register Now</button>' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'signin' ? 'active' : '') + '" data-authtab="signin">Sign In</button>' +
      '</div>' +
      '<div id="authPaneGoogle" class="' + (activeTab === 'google' ? '' : 'gpn-hidden') + '">' + googlePanel + '</div>' +
      '<div id="authPaneRegister" class="' + (activeTab === 'register' ? '' : 'gpn-hidden') + '">' + registerPanel + '</div>' +
      '<div id="authPaneSignIn" class="' + (activeTab === 'signin' ? '' : 'gpn-hidden') + '">' + signinPanel + '</div>' +
      '<hr class="gpn-divider">' +
      '<div class="gpn-ta-center">' +
        '<div class="gpn-muted gpn-text-xs gpn-mb-sm">Already an enrolled Guided Path Noida Student or Parent?</div>' +
        '<a class="gpn-btn gpn-btn-sm" href="./login.html?role=student">' +
          r2Icon(ICO.student, 'student-portal', 'gpn-r2-ico-xs') +
          '<span>Student / Parent ID Login &raquo;</span>' +
        '</a>' +
      '</div>';

    openModal('GPN E-Store Account', html, {
      titleHtml: r2Icon(ICO.store, 'estore-shop', 'gpn-r2-ico-sm') + '<span>GPN E-Store Account</span>',
      size: 'sm'
    });

    function switchAuthTab(tab) {
      document.querySelectorAll('[data-authtab]').forEach((b) => {
        b.classList.toggle('active', b.dataset.authtab === tab);
      });
      const gPane = $('authPaneGoogle');
      const rPane = $('authPaneRegister');
      const sPane = $('authPaneSignIn');
      if (gPane) gPane.classList.toggle('gpn-hidden', tab !== 'google');
      if (rPane) rPane.classList.toggle('gpn-hidden', tab !== 'register');
      if (sPane) sPane.classList.toggle('gpn-hidden', tab !== 'signin');
    }

    document.querySelectorAll('[data-authtab]').forEach((b) => {
      b.addEventListener('click', () => switchAuthTab(b.dataset.authtab));
    });

    /* 1. Mount Google Sign-In (intent: 'ESTORE') */
    if (GPN.google && typeof GPN.google.renderButton === 'function') {
      GPN.google.renderButton('estoreGoogleBtnSlot', {
        intent: 'ESTORE',
        theme: 'filled_blue',
        text: 'continue_with',
        onStart() {
          const err = $('estoreGoogleErr');
          if (err) {
            err.className = 'gpn-ta-center gpn-fw-700 gpn-text-sm gpn-text-cyan';
            err.textContent = 'Signing you in...';
          }
        },
        onSuccess(data) {
          const usr = data && data.user;
          ctx.setUser(usr);
          closeModal(true);
          if (data && data.autoRoutedFromCustomer) {
            toast('Signed in on your unified Student ID ' + ((usr && usr.userId) || '') + '!', 'ok');
          } else {
            toast('Welcome, ' + ((usr && (usr.displayName || usr.userId)) || 'Learner') + '!', 'ok');
          }
          ctx.syncUserHeader();
          ctx.renderShelves();
          if (
            usr && usr.role === 'CUSTOMER' &&
            (data.needsQuickProfile || Number(usr.profilePct || 0) < 50) &&
            typeof perks.openQuickProfileModal === 'function'
          ) {
            perks.openQuickProfileModal(onAuthed);
          } else if (typeof onAuthed === 'function') {
            onAuthed();
          }
        },
        onError(msg) {
          const err = $('estoreGoogleErr');
          if (err) {
            err.className = 'gpn-ta-center gpn-fw-700 gpn-text-sm gpn-text-err';
            err.textContent = msg || 'Google Sign-In failed.';
          }
        }
      });
    }

    /* 2. Non-Google Email OTP + Free Account Registration */
    let emailOtpCooldownTimer = null;
    on('btnSendEmailOtp', 'click', async () => {
      const sendOtpBtn = $('btnSendEmailOtp');
      const emailEl = $('regEmail');
      const stEl = $('regOtpStatus');
      const errEl = $('regErr');
      if (errEl) errEl.textContent = '';

      const email = String((emailEl && emailEl.value) || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (stEl) stEl.innerHTML = '<span class="gpn-text-err gpn-fw-700">Please enter a valid email address first.</span>';
        return;
      }

      if (sendOtpBtn) { sendOtpBtn.disabled = true; sendOtpBtn.textContent = 'Sending...'; }
      const res = await GPN.api('auth.customer.sendEmailOtp', { email }, { silentAuthRedirect: true });
      if (!res || !res.ok) {
        if (sendOtpBtn) { sendOtpBtn.disabled = false; sendOtpBtn.textContent = 'Send OTP'; }
        if (stEl) stEl.innerHTML = '<span class="gpn-text-err gpn-fw-700">' + esc((res && res.error) || 'Could not send OTP.') + '</span>';
        return;
      }

      if (stEl) {
        stEl.innerHTML = '<span class="gpn-text-ok gpn-fw-700">' + esc((res.data && res.data.message) || '6-digit code sent! Check Inbox / Spam.') + '</span>';
      }
      let left = Number((res.data && res.data.cooldownSec) || 45);
      global.clearInterval(emailOtpCooldownTimer);
      if (sendOtpBtn) sendOtpBtn.textContent = left + 's';
      emailOtpCooldownTimer = global.setInterval(() => {
        left--;
        if (left <= 0 || !sendOtpBtn || !document.contains(sendOtpBtn)) {
          global.clearInterval(emailOtpCooldownTimer);
          if (sendOtpBtn && document.contains(sendOtpBtn)) {
            sendOtpBtn.disabled = false;
            sendOtpBtn.textContent = 'Resend OTP';
          }
        } else {
          sendOtpBtn.textContent = left + 's';
        }
      }, 1000);

      const otpInput = $('regEmailOtp');
      if (otpInput) otpInput.focus();
    });

    on('frmCustRegister', 'submit', async (e) => {
      e.preventDefault();
      const errEl = $('regErr');
      if (errEl) errEl.textContent = '';

      const email = String(($('regEmail') && $('regEmail').value) || '').trim();
      const otp = String(($('regEmailOtp') && $('regEmailOtp').value) || '').replace(/\D/g, '').trim();
      const fullName = String(($('regFullName') && $('regFullName').value) || '').trim();
      const className = String(($('regClass') && $('regClass').value) || '').trim();
      const password = String(($('regPassword') && $('regPassword').value) || '');
      const confirmPw = String(($('regConfirmPw') && $('regConfirmPw').value) || '');

      if (otp.length !== 6) { if (errEl) errEl.textContent = 'Enter the 6-digit code sent to your email.'; return; }
      if (fullName.length < 2) { if (errEl) errEl.textContent = 'Please enter your full name.'; return; }
      if (!className) { if (errEl) errEl.textContent = 'Please select your Class or Parent / General.'; return; }
      if (password.length < 8) { if (errEl) errEl.textContent = 'Password must be at least 8 characters.'; return; }
      if (password !== confirmPw) { if (errEl) errEl.textContent = 'Passwords do not match.'; return; }

      const btn = $('btnCustRegister');
      if (btn) { btn.disabled = true; btn.textContent = 'Creating account...'; }

      const res = await GPN.api('auth.customer.register', {
        email, otp, fullName, className, password
      }, { silentAuthRedirect: true });

      if (btn) { btn.disabled = false; btn.textContent = 'Create Free Account & Unlock 5% Off \u00BB'; }

      if (!res || !res.ok || !res.data) {
        if (errEl) errEl.textContent = (res && res.error) || 'Registration failed.';
        return;
      }

      global.clearInterval(emailOtpCooldownTimer);
      const usr = res.data.user;
      ctx.setUser(usr);
      GPN.auth.setSession(res.data.token, usr);
      closeModal(true);
      ctx.syncUserHeader();
      ctx.renderShelves();
      const cCode = (res.data.welcomeCoupon && res.data.welcomeCoupon.code) || (usr && usr.welcomeCouponCode) || '';
      toast('Account created! ' + (cCode ? ('5% Coupon unlocked: ' + cCode) : 'Welcome to GPN E-Store!'), 'ok');

      if (typeof onAuthed === 'function') {
        onAuthed();
      } else if (typeof perks.openPhoneOtpVerifyModal === 'function') {
        perks.openPhoneOtpVerifyModal({ optionalPrompt: true });
      }
    });

    /* 3. Existing Customer Password Sign-In */
    on('frmCustSignIn', 'submit', async (e) => {
      e.preventDefault();
      const errEl = $('custSignInErr');
      if (errEl) errEl.textContent = '';

      const identifier = String(($('custLoginId') && $('custLoginId').value) || '').trim();
      const password = String(($('custLoginPw') && $('custLoginPw').value) || '');
      if (!identifier || !password) {
        if (errEl) errEl.textContent = 'Enter your email/mobile/ID and password.';
        return;
      }

      const btn = $('btnCustSignIn');
      if (btn) { btn.disabled = true; btn.textContent = 'Signing in...'; }

      const res = await GPN.api('auth.login', {
        portal: 'CUSTOMER',
        identifier,
        password
      }, { silentAuthRedirect: true });

      if (btn) { btn.disabled = false; btn.textContent = 'Sign In to E-Store \u00BB'; }

      if (!res || !res.ok || !res.data) {
        if (res && res.code === 'USE_GOOGLE_SIGNIN' && errEl) {
          errEl.innerHTML =
            esc(res.error) +
            ' <div class="gpn-mt-sm"><button type="button" class="gpn-btn gpn-btn-xs" id="btnJumpGoogleTab">Switch to Google Tab</button></div>';
          on('btnJumpGoogleTab', 'click', () => switchAuthTab('google'));
        } else if (errEl) {
          errEl.textContent = (res && res.error) || 'Invalid credentials.';
        }
        return;
      }

      const usr = res.data.user;
      ctx.setUser(usr);
      GPN.auth.setSession(res.data.token, usr);
      closeModal(true);
      if (res.data.autoRoutedFromCustomer) {
        toast('Signed in on your unified Student ID ' + ((usr && usr.userId) || '') + '!', 'ok');
      } else {
        toast('Welcome back, ' + ((usr && (usr.displayName || usr.userId)) || 'Learner') + '!', 'ok');
      }
      ctx.syncUserHeader();
      ctx.renderShelves();
      if (typeof onAuthed === 'function') onAuthed();
    });
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
  }

  global.GPN_ESTORE_AUTH = {
    init,
    openVisitorAuthModal
  };
})(window);
