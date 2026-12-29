/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-login-claim.js
 * Role: Pass 4 (File 7A) — Zero-Leak Ownership Promotion & Flow 4b Offline
 *   Account Claim Companion (loaded before page-login-register.js & page-login.js)
 *   - Post-Refresh Zero-Leak Ownership Confirmation (googleConfirmAndPromote)
 *   - Flow 4b: Zero-PII Instant Offline -> Unified Master (Offline + Online)
 *     Claim Modal (Existing Password OR WhatsApp OTP, 45s cooldown)
 *   - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_LOGIN_CLAIM
 * ============================================================================ */

(function (global) {
  'use strict';

  const PROMOTE_STORAGE_KEY = 'gpn_google_promote_pending';
  const PROMOTE_TTL_MS = 10 * 60 * 1000;

  const $ = (id) => document.getElementById(id);
  const noop = () => {};
  const val = (id) => String(($(id) && $(id).value) || '').trim();
  const rawVal = (id) => String(($(id) && $(id).value) || '');
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  const setHidden = (ids, hidden) => {
    ids.forEach((id) => { const el = $(id); if (el) el.classList.toggle('gpn-hidden', hidden); });
  };
  const show = (...ids) => setHidden(ids, false);
  const hide = (...ids) => setHidden(ids, true);
  const focusLater = (id, ms) => global.setTimeout(() => {
    try { const el = $(id); if (el) el.focus(); } catch (e) {}
  }, ms || 50);

  function setAlert(id, msg, kind) {
    const el = $(id);
    if (!el) return;
    el.className = 'gpn-mt-sm gpn-alert' + (kind ? ' gpn-alert-' + kind : '');
    el.textContent = msg;
  }

  function setBtnBusy(id, busy, label, isHtml) {
    const btn = $(id);
    if (!btn) return;
    btn.disabled = busy;
    if (isHtml) btn.innerHTML = label;
    else btn.textContent = label;
  }

  let ctx = {
    isEmbed: false,
    completeSessionRedirect: noop,
    showLoginMode: noop,
    showStatus: noop,
    setCurrentRole: noop,
    setLoginId: noop,
    clearLoginPw: noop,
    focusLoginPw: noop,
    onPromoteCancelled: noop,
    requestNewRegOtp: noop
  };

  let promoteBound = false;

  const getGpn = () => global.GPN || {};
  const isHiLang = () => Boolean(getGpn().i18n && getGpn().i18n.getLang() === 'hi');

  /* ==========================================================================
   * 01. POST-REFRESH ZERO-LEAK OWNERSHIP CONFIRMATION STORAGE & HANDOFF
   * ========================================================================== */
  function readPendingPromote() {
    try {
      const raw = sessionStorage.getItem(PROMOTE_STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || !obj.confirmToken || (obj.ts && (Date.now() - Number(obj.ts)) > PROMOTE_TTL_MS)) {
        sessionStorage.removeItem(PROMOTE_STORAGE_KEY);
        return null;
      }
      return obj;
    } catch (e) {
      try { sessionStorage.removeItem(PROMOTE_STORAGE_KEY); } catch (err) {}
      return null;
    }
  }

  function clearPendingPromote() {
    try { sessionStorage.removeItem(PROMOTE_STORAGE_KEY); } catch (e) {}
  }

  function triggerRefreshToPromoteConfirm(confirmToken, rawGoogleCred) {
    try {
      sessionStorage.setItem(PROMOTE_STORAGE_KEY, JSON.stringify({
        confirmToken,
        idToken: rawGoogleCred || '',
        ts: Date.now()
      }));
    } catch (e) {}
    const qs = '?role=student&promote=1' + (ctx.isEmbed ? '&embed=1' : '') + '&t=' + Date.now();
    global.location.replace(global.location.pathname + qs);
  }

  function bindPromoteEvents() {
    if (promoteBound) return;
    promoteBound = true;

    const GPN = getGpn();
    const { toast } = GPN.ui || {};

    on('btnPromoteCancel', 'click', () => {
      clearPendingPromote();
      hide('promoteConfirmCard');
      try {
        const cleanUrl = global.location.pathname + '?role=student' + (ctx.isEmbed ? '&embed=1' : '');
        global.history.replaceState(null, '', cleanUrl);
      } catch (e) {}
      ctx.onPromoteCancelled();
    });

    on('promotePwForm', 'submit', async (ev) => {
      ev.preventDefault();
      hide('promoteErrBox');

      const pending = readPendingPromote();
      if (!pending || !pending.confirmToken) {
        setAlert('promoteErrBox', 'Verification session expired. Please register with Google again.', 'err');
        return;
      }

      const password = rawVal('promotePw');
      if (!password) return;

      setBtnBusy('btnPromoteSubmit', true, isHiLang() ? 'सत्यापित हो रहा है...' : 'Verifying Ownership...');

      const res = await GPN.api('online.selfRegister.googleConfirmAndPromote', {
        confirmToken: pending.confirmToken,
        password,
        targetMode: 'ONLINE',
        idToken: pending.idToken || ''
      }, { silentAuthRedirect: true });

      setBtnBusy(
        'btnPromoteSubmit',
        false,
        isHiLang() ? 'पासवर्ड सत्यापित करें व लॉगिन करें &raquo;' : 'Verify Password &amp; Sign In &raquo;',
        true
      );

      if (!res || !res.ok || !res.data || !res.data.token) {
        setAlert('promoteErrBox', (res && res.error) || 'Incorrect password. Ownership could not be confirmed.', 'err');
        return;
      }

      clearPendingPromote();
      if (typeof toast === 'function') {
        toast(res.data.message || 'Ownership confirmed! Opening Master Dashboard...', 'ok');
      }
      ctx.completeSessionRedirect(res.data.token, res.data.user);
    });
  }

  /* ==========================================================================
   * 02. FLOW 4b — ZERO-PII OFFLINE ACCOUNT CLAIM MODAL (PASSWORD OR WA OTP)
   * ========================================================================== */
  function openOfflineClaimModal(match, enteredPhone, enteredEmail, extraCtx) {
    if (extraCtx && typeof extraCtx === 'object') {
      ctx = Object.assign({}, ctx, extraCtx);
    }

    const GPN = getGpn();
    const { esc, toast, openModal, closeModal, r2Icon } = GPN.ui;
    const isHi = isHiLang();
    const sid = String((match && match.studentId) || '').toUpperCase();
    const canPw = match && match.hasPassword !== false;
    const canOtp = match && match.canVerifyByOtp !== false;
    const defaultMethod = canPw ? 'PASSWORD' : 'OTP';

    const title = isHi ? 'आपका खाता पहले से मौजूद है' : 'Existing Account Detected';
    const waIcoUrl = typeof GPN.r2SocialUrl === 'function'
      ? GPN.r2SocialUrl('whatsapp.png')
      : ((GPN.URLS && GPN.URLS.SOCIAL_ICON_BASE ? GPN.URLS.SOCIAL_ICON_BASE : '') + 'whatsapp.png');

    const bodyHtml =
      '<div class="g-hint-box">' +
        '<div class="gpn-fw-700 gpn-text-cyan gpn-text-base">' +
          (isHi ? 'मौजूदा ऑफ़लाइन खाता मिला' : 'Existing Center Account Found') +
        '</div>' +
        '<div class="gpn-text-sm gpn-mt-xs">' +
          (isHi
            ? 'गोपनीयता सुरक्षा हेतु खाता विवरण सत्यापन के बाद ही दिखाया जाएगा।'
            : 'For your privacy, account details stay hidden until ownership is verified below.') +
        '</div>' +
      '</div>' +

      '<div id="claimStepConfirm">' +
        '<p class="gpn-mt-0 gpn-mb gpn-text-sm">' +
          (isHi
            ? '<strong>क्या आपका खाता हमारे साथ पहले से बना है?</strong> एक बार स्वामित्व सत्यापित करते ही उसी ID और पासवर्ड पर <strong>ऑनलाइन व ऑफ़लाइन मास्टर डैशबोर्ड तुरंत सक्रिय</strong> हो जाएगा।'
            : '<strong>Do you already have an account with us?</strong> Confirm ownership once to <strong>instantly activate</strong> Online + Offline Master Dashboard on your same Student ID &amp; password (zero 24-hour wait).') +
        '</p>' +
        '<div class="gpn-stack-sm">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-block" id="btnClaimYes">' +
            (isHi ? 'हाँ, यह मेरा खाता है — सत्यापित करें' : 'Yes, I Have an Account — Verify &amp; Upgrade') +
          '</button>' +
          '<button type="button" class="gpn-btn gpn-btn-sm gpn-btn-block" id="btnClaimNotMe">' +
            (isHi ? 'नहीं — नया रजिस्ट्रेशन जारी रखें' : 'No, Continue New Registration') +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div id="claimStepVerify" class="gpn-hidden">' +
        '<p class="gpn-muted gpn-mt-0 gpn-mb-sm gpn-text-sm">' +
          (isHi
            ? 'खाते की सुरक्षा के लिए अपना मौजूदा पासवर्ड या WhatsApp OTP दर्ज करें:'
            : 'Verify ownership with your existing account password or a WhatsApp OTP:') +
        '</p>' +

        '<div class="gpn-grid-2 gpn-my-sm">' +
          '<button type="button" class="gpn-tab-btn gpn-w-full ' + (defaultMethod === 'PASSWORD' ? 'active' : '') + '" id="tabClaimPw"' + (canPw ? '' : ' disabled') + '>' +
            r2Icon(GPN.URLS.ICON_INFO_PRIVACY, 'info-privacy', 'gpn-r2-ico-sm') +
            '<span>' + (isHi ? 'मौजूदा पासवर्ड' : 'Existing Password') + '</span>' +
          '</button>' +
          '<button type="button" class="gpn-tab-btn gpn-w-full ' + (defaultMethod === 'OTP' ? 'active' : '') + '" id="tabClaimOtp"' + (canOtp ? '' : ' disabled') + '>' +
            r2Icon(waIcoUrl, 'whatsapp', 'gpn-r2-ico-sm') +
            '<span>WhatsApp OTP</span>' +
          '</button>' +
        '</div>' +

        '<form id="claimPwForm" class="' + (defaultMethod === 'PASSWORD' ? '' : 'gpn-hidden') + '">' +
          GPN.ui.pwFieldHtml(
            'claimPwInput',
            isHi ? 'मौजूदा पासवर्ड' : 'Existing Account Password',
            isHi ? 'अपना मौजूदा पासवर्ड दर्ज करें' : 'Enter your existing password',
            { autocomplete: 'current-password' }
          ) +
          '<div id="claimPwErr" class="gpn-mt-sm gpn-hidden" role="alert"></div>' +
          '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block gpn-mt" id="btnClaimPwSubmit">' +
            (isHi ? 'सत्यापित करें व सक्रिय करें' : 'Verify &amp; Activate Master Access') +
          '</button>' +
        '</form>' +

        '<div id="claimOtpPane" class="' + (defaultMethod === 'OTP' ? '' : 'gpn-hidden') + '">' +
          '<div class="gpn-between gpn-mb">' +
            '<span class="gpn-muted gpn-text-xs">' +
              (isHi ? 'पंजीकृत WhatsApp पर OTP भेजें' : 'Send OTP to registered WhatsApp on file') +
            '</span>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSendClaimOtp">' +
              (isHi ? 'OTP भेजें' : 'Send WhatsApp OTP') +
            '</button>' +
          '</div>' +
          '<div id="claimOtpInfo" class="gpn-mt-sm gpn-hidden" role="status"></div>' +
          '<form id="claimOtpForm" class="gpn-mt-sm">' +
            '<div class="gpn-field">' +
              '<label for="claimOtpInput">' + (isHi ? '6-अंकों का WhatsApp OTP' : '6-Digit WhatsApp OTP') + '</label>' +
              '<input class="gpn-input" id="claimOtpInput" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit OTP" required>' +
            '</div>' +
            '<div id="claimOtpErr" class="gpn-mt-sm gpn-hidden" role="alert"></div>' +
            '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block gpn-mt" id="btnClaimOtpSubmit">' +
              (isHi ? 'OTP सत्यापित करें व सक्रिय करें' : 'Verify OTP &amp; Activate Instantly') +
            '</button>' +
          '</form>' +
        '</div>' +
      '</div>';

    openModal(title, bodyHtml, {
      titleHtml: r2Icon(GPN.URLS.ICON_PROFILE, 'icon-profile', 'gpn-r2-ico-sm') + '<span>' + esc(title) + '</span>',
      size: 'sm',
      centeredZoom: true
    });

    function completeInstantUpgrade(data) {
      GPN.auth.clearSession();
      closeModal(true);

      const finalId = (data && data.studentId) || sid;
      ctx.setCurrentRole('STUDENT');
      ctx.setLoginId(finalId);
      ctx.clearLoginPw();
      ctx.showLoginMode(true);

      ctx.showStatus(
        '<div class="gpn-fw-700 gpn-mb-xs">' +
          (isHi
            ? ('ऑनलाइन सुविधा तुरंत सक्रिय हो गई (' + esc(finalId) + ' · Both)!')
            : ('Online Access Activated Instantly (' + esc(finalId) + ' · Mode: Both)!')) +
        '</div>' +
        '<div class="gpn-text-sm">' +
          esc((data && data.message) || 'Please sign in below with your Student ID and existing password to open your unified Offline + Online Master Dashboard.') +
        '</div>',
        'ok'
      );
      toast('Unified Offline + Online access activated!', 'ok');
      global.setTimeout(() => ctx.focusLoginPw(), 80);
    }

    on('btnClaimYes', 'click', () => {
      hide('claimStepConfirm');
      show('claimStepVerify');
      if (defaultMethod === 'PASSWORD') focusLater('claimPwInput', 40);
    });

    on('btnClaimNotMe', 'click', () => {
      closeModal(true);
      ctx.requestNewRegOtp(true);
    });

    on('tabClaimPw', 'click', () => {
      const tp = $('tabClaimPw');
      if (!tp || tp.disabled) return;
      tp.classList.add('active');
      if ($('tabClaimOtp')) $('tabClaimOtp').classList.remove('active');
      show('claimPwForm');
      hide('claimOtpPane');
    });

    on('tabClaimOtp', 'click', () => {
      const to = $('tabClaimOtp');
      if (!to || to.disabled) return;
      to.classList.add('active');
      if ($('tabClaimPw')) $('tabClaimPw').classList.remove('active');
      show('claimOtpPane');
      hide('claimPwForm');
    });

    on('claimPwForm', 'submit', async (ev) => {
      ev.preventDefault();
      hide('claimPwErr');
      const pw = rawVal('claimPwInput');
      if (!pw) return;

      setBtnBusy('btnClaimPwSubmit', true, isHi ? 'सत्यापित हो रहा है...' : 'Verifying...');
      const res = await GPN.api('online.selfRegister.claimOfflineUpgrade', {
        studentId: sid,
        verificationMethod: 'PASSWORD',
        password: pw,
        email: enteredEmail || ''
      }, { silentAuthRedirect: true });
      setBtnBusy('btnClaimPwSubmit', false, isHi ? 'सत्यापित करें व सक्रिय करें' : 'Verify & Activate Master Access');

      if (!res || !res.ok) {
        setAlert('claimPwErr', (res && res.error) || 'Could not verify password.', 'err');
        return;
      }
      completeInstantUpgrade(res.data);
    });

    on('btnSendClaimOtp', 'click', async () => {
      const btn = $('btnSendClaimOtp');
      if (!btn) return;
      hide('claimOtpErr');
      btn.disabled = true;
      btn.textContent = 'Sending...';

      const res = await GPN.api('online.selfRegister.sendOtp', {
        mode: 'CLAIM_OFFLINE',
        claimStudentId: sid,
        phone: enteredPhone || ''
      }, { silentAuthRedirect: true });

      if (!res || !res.ok) {
        btn.disabled = false;
        btn.textContent = isHi ? 'OTP भेजें' : 'Send WhatsApp OTP';
        setAlert('claimOtpInfo', (res && res.error) || 'Could not send verification OTP.', 'err');
        return;
      }

      if (res.data && res.data.alreadyOnlineActive) {
        completeInstantUpgrade(res.data);
        return;
      }

      setAlert(
        'claimOtpInfo',
        (res.data && res.data.dryRunNotice) || 'OTP sent to your registered WhatsApp number on file. Valid for 10 minutes.',
        'ok'
      );

      let rem = 45;
      btn.textContent = 'Resend (' + rem + 's)';
      const tm = global.setInterval(() => {
        rem--;
        if (!document.contains(btn)) {
          global.clearInterval(tm);
          return;
        }
        if (rem <= 0) {
          global.clearInterval(tm);
          btn.disabled = false;
          btn.textContent = 'Resend OTP';
        } else {
          btn.textContent = 'Resend (' + rem + 's)';
        }
      }, 1000);
    });

    on('claimOtpForm', 'submit', async (ev) => {
      ev.preventDefault();
      hide('claimOtpErr');
      const otp = val('claimOtpInput').replace(/\D/g, '');
      if (otp.length !== 6) {
        setAlert('claimOtpErr', 'Please enter the 6-digit WhatsApp OTP.', 'err');
        return;
      }

      setBtnBusy('btnClaimOtpSubmit', true, isHi ? 'सत्यापित हो रहा है...' : 'Verifying OTP...');
      const res = await GPN.api('online.selfRegister.claimOfflineUpgrade', {
        studentId: sid,
        verificationMethod: 'OTP',
        otp,
        email: enteredEmail || ''
      }, { silentAuthRedirect: true });
      setBtnBusy('btnClaimOtpSubmit', false, isHi ? 'OTP सत्यापित करें व सक्रिय करें' : 'Verify OTP & Activate Instantly');

      if (!res || !res.ok) {
        setAlert('claimOtpErr', (res && res.error) || 'Could not verify OTP.', 'err');
        return;
      }
      completeInstantUpgrade(res.data);
    });
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
    bindPromoteEvents();
  }

  global.GPN_LOGIN_CLAIM = {
    PROMOTE_STORAGE_KEY,
    init,
    readPendingPromote,
    clearPendingPromote,
    triggerRefreshToPromoteConfirm,
    openOfflineClaimModal
  };
})(window);
