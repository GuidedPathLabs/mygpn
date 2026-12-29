/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-login-register.js
 * Role: Pass 4 (File 7B) — Online Student Free Self-Registration Controller
 *   (loaded after page-login-claim.js and before page-login.js)
 *   - Path A: 1-Tap Google Self-Registration (googleInit / googleCheckPhone /
 *     googleComplete) with zero-PII existing-account detection
 *   - Path B: Manual WhatsApp OTP Self-Registration (sendOtp / submit, 45s
 *     cooldown) delegating existing offline matches to GPN_LOGIN_CLAIM
 *   - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN) +
 *   pages/page-login-claim.js (window.GPN_LOGIN_CLAIM)
 * Exposes: window.GPN_LOGIN_REG
 * ============================================================================ */

(function (global) {
  'use strict';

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

  function setAlert(id, msg, kind, extraCls) {
    const el = $(id);
    if (!el) return;
    el.className = 'gpn-mt-sm' + (extraCls ? ' ' + extraCls : '') + ' gpn-alert' + (kind ? ' gpn-alert-' + kind : '');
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
    focusLoginId: noop,
    focusLoginPw: noop,
    onPromoteCancelled: noop
  };

  let initialized = false;
  let activeGoogleRawCred = '';
  let activeGoogleRegToken = '';
  let activeGoogleEmail = '';
  let activeGoogleName = '';
  let ignoreExistingOnGoogleComplete = false;
  let otpCooldownTimer = null;

  const getGpn = () => global.GPN || {};
  const getClaim = () => global.GPN_LOGIN_CLAIM || {};
  const isHiLang = () => Boolean(getGpn().i18n && getGpn().i18n.getLang() === 'hi');

  /* ==========================================================================
   * 01. PATH A — GOOGLE SELF-REGISTRATION STATE & CREDENTIAL HANDLER
   * ========================================================================== */
  function resetGoogleRegState() {
    activeGoogleRawCred = '';
    activeGoogleRegToken = '';
    activeGoogleEmail = '';
    activeGoogleName = '';
    ignoreExistingOnGoogleComplete = false;
    show('googleRegLaunchBox', 'manualRegWrap', 'gHintDecision');
    hide('googleHintPane', 'gHintPhoneForm', 'gHintPhoneErr', 'googleNewRegForm', 'gNewRegErr', 'gRegStatusBox');
  }

  function openGoogleNewProfileForm(ignoreExistingFlag) {
    ignoreExistingOnGoogleComplete = Boolean(ignoreExistingFlag);
    hide('googleRegLaunchBox', 'googleHintPane', 'manualRegWrap');
    show('googleNewRegForm');

    const pill = $('gVerifiedEmailPill');
    if (pill) pill.textContent = 'Google Verified: ' + (activeGoogleEmail || 'Email verified');

    const nameInput = $('gRegName');
    if (activeGoogleName && nameInput && !nameInput.value) {
      nameInput.value = activeGoogleName;
    }
    focusLater('gRegPhone', 60);
  }

  async function handleGoogleRegCredential(response) {
    const GPN = getGpn();
    const cred = response && response.credential;
    if (!cred) {
      setAlert('gRegStatusBox', 'Google verification was cancelled. Please try again.', 'err', 'gpn-ta-left');
      return;
    }

    activeGoogleRawCred = cred;
    setAlert(
      'gRegStatusBox',
      isHiLang() ? 'Google खाता सत्यापित किया जा रहा है...' : 'Verifying your Google account securely...',
      '',
      'gpn-ta-left'
    );

    const res = await GPN.api('online.selfRegister.googleInit', {
      credential: cred
    }, { silentAuthRedirect: true });

    if (!res || !res.ok || !res.data) {
      setAlert('gRegStatusBox', (res && res.error) || 'Could not verify Google account.', 'err', 'gpn-ta-left');
      return;
    }

    const d = res.data;
    activeGoogleRegToken = d.googleRegToken || '';
    activeGoogleEmail = d.verifiedEmail || '';
    activeGoogleName = d.suggestedName || '';
    hide('gRegStatusBox');

    if (d.accountExistsHint) {
      hide('googleRegLaunchBox', 'manualRegWrap', 'googleNewRegForm', 'gHintPhoneForm', 'gHintPhoneErr');
      show('googleHintPane', 'gHintDecision');
      const msgEl = $('gHintMsg');
      if (msgEl) {
        msgEl.textContent = isHiLang()
          ? 'इस ईमेल के साथ गाइडेड पाथ नोएडा में आपका खाता पहले से मौजूद प्रतीत होता है। क्या आपका खाता हमारे साथ पहले से बना हुआ है?'
          : (d.hintMessage || 'It looks like you already have an account with Guided Path Noida using this email. Do you already have an account with us?');
      }
      return;
    }

    openGoogleNewProfileForm(false);
  }

  function renderRegistrationSuccess(data, isGoogleFlow) {
    const GPN = getGpn();
    const { esc } = GPN.ui;
    const box = $('regSuccessBox');
    if (!box) return;

    const btnId = isGoogleFlow ? 'btnGoLoginAfterGReg' : 'btnGoLoginAfterReg';
    const note = isGoogleFlow
      ? 'Please note down your Student ID. Once Guided Path Noida verifies and activates your account (within 24 hours), sign in with Google Sign-In or your Student ID &amp; password.'
      : 'Please note down your Student ID. Once Guided Path Noida verifies and activates your account (within 24 hours), sign in with this ID and the password you created.';

    box.className = 'gpn-mt gpn-alert gpn-alert-ok';
    box.innerHTML =
      '<div class="gpn-text-md gpn-fw-700 gpn-mb-sm">Registration Submitted!</div>' +
      '<p class="gpn-mt-0 gpn-mb-sm">' + esc((data && data.message) || '') + '</p>' +
      '<div class="gpn-fw-700 gpn-text-gold gpn-mb-sm">Assigned Student ID: ' + esc((data && data.Student_ID) || '') + '</div>' +
      '<p class="gpn-muted gpn-mt-0 gpn-mb">' + note + '</p>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="' + btnId + '">Go to Student Login &raquo;</button>';

    on(btnId, 'click', () => {
      ctx.setCurrentRole('STUDENT');
      ctx.setLoginId((data && data.Student_ID) || '');
      ctx.showLoginMode(false);
      ctx.focusLoginPw();
    });
  }

  /* ==========================================================================
   * 02. PATH B — MANUAL WHATSAPP OTP SELF-REGISTRATION
   * ========================================================================== */
  function startOtpCooldown(sec) {
    const btn = $('btnSendOtp');
    if (!btn) return;
    let rem = sec;
    btn.disabled = true;
    btn.textContent = 'Resend (' + rem + 's)';
    global.clearInterval(otpCooldownTimer);
    otpCooldownTimer = global.setInterval(() => {
      rem--;
      if (rem <= 0) {
        global.clearInterval(otpCooldownTimer);
        btn.disabled = false;
        btn.textContent = 'Resend OTP';
      } else {
        btn.textContent = 'Resend (' + rem + 's)';
      }
    }, 1000);
  }

  function launchOfflineClaim(match, phone, email) {
    const claim = getClaim();
    if (typeof claim.openOfflineClaimModal === 'function') {
      claim.openOfflineClaimModal(match, phone, email, { requestNewRegOtp });
    }
  }

  async function requestNewRegOtp(skipOfflineCheck) {
    const GPN = getGpn();
    const { cleanPhone10 } = GPN.ui;
    const name = val('regName');
    const email = val('regEmail');
    const phone = cleanPhone10(val('regPhone'));

    if (!name || name.length < 2) {
      setAlert('otpStatusBox', 'Please enter Student Full Name first.', 'err');
      focusLater('regName', 10);
      return;
    }
    if (!email || email.indexOf('@') < 1) {
      setAlert('otpStatusBox', 'Please enter a valid Email Address first.', 'err');
      focusLater('regEmail', 10);
      return;
    }
    if (!phone) {
      setAlert('otpStatusBox', 'Please enter a valid 10-digit Indian mobile number (starts with 6-9).', 'err');
      focusLater('regPhone', 10);
      return;
    }

    setBtnBusy('btnSendOtp', true, 'Checking...');
    hide('otpStatusBox');

    const res = await GPN.api('online.selfRegister.sendOtp', {
      studentName: name,
      email,
      phone,
      skipOfflineCheck: Boolean(skipOfflineCheck)
    }, { silentAuthRedirect: true });

    if (!res || !res.ok) {
      setBtnBusy('btnSendOtp', false, 'Send OTP');
      setAlert('otpStatusBox', (res && res.error) || 'Could not send OTP.', 'err');
      return;
    }

    if (res.data && res.data.existingOfflineMatch) {
      setBtnBusy('btnSendOtp', false, 'Send OTP');
      launchOfflineClaim(res.data, phone, email);
      return;
    }

    if (res.data && res.data.alreadyOnlineActive) {
      setBtnBusy('btnSendOtp', false, 'Send OTP');
      const box = $('otpStatusBox');
      if (box) {
        box.className = 'gpn-mt-sm gpn-alert gpn-alert-warn';
        box.innerHTML =
          '<div>An account with these details already has Online access active. Please sign in with your Student ID &amp; password.</div>' +
          '<div class="gpn-mt-sm"><button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnGoExistingLogin">Go to Student Login &raquo;</button></div>';
        on('btnGoExistingLogin', 'click', () => {
          ctx.setCurrentRole('STUDENT');
          ctx.showLoginMode(false);
          ctx.focusLoginId();
        });
      }
      return;
    }

    setAlert(
      'otpStatusBox',
      (res.data && res.data.dryRunNotice) || ('OTP sent to WhatsApp +91-' + phone + '. Valid for 10 minutes.'),
      'ok'
    );
    show('selfRegForm');
    startOtpCooldown(45);
    focusLater('regOtp', 60);
  }

  /* ==========================================================================
   * 03. DOM EVENT WIRING (CALLED ONCE BY pages/page-login.js)
   * ========================================================================== */
  function bindEvents() {
    const GPN = getGpn();
    const { cleanPhone10, toast } = GPN.ui;
    const claim = getClaim();

    /* Google Hint Pane Buttons & Phone Verification */
    on('btnGHintYes', 'click', () => {
      hide('gHintDecision');
      show('gHintPhoneForm');
      focusLater('gHintPhoneInput', 50);
    });
    on('btnGHintNo', 'click', () => openGoogleNewProfileForm(true));
    on('btnGHintPhoneNew', 'click', () => openGoogleNewProfileForm(true));
    on('btnGRegReset', 'click', resetGoogleRegState);

    on('gHintPhoneForm', 'submit', async (ev) => {
      ev.preventDefault();
      hide('gHintPhoneErr');

      const phone = cleanPhone10(val('gHintPhoneInput'));
      if (!phone) {
        setAlert('gHintPhoneErr', 'Please enter a valid 10-digit Indian mobile number.', 'err');
        return;
      }

      setBtnBusy('btnGHintPhoneSubmit', true, 'Checking...');
      const res = await GPN.api('online.selfRegister.googleCheckPhone', {
        googleRegToken: activeGoogleRegToken,
        phone
      }, { silentAuthRedirect: true });
      setBtnBusy('btnGHintPhoneSubmit', false, 'Verify Mobile Number &raquo;', true);

      if (!res || !res.ok || !res.data) {
        setAlert('gHintPhoneErr', (res && res.error) || 'Could not verify mobile number.', 'err');
        return;
      }

      if (!res.data.phoneMatched || !res.data.confirmToken) {
        setAlert(
          'gHintPhoneErr',
          res.data.message || 'Mobile number did not match an existing account. Please double-check or register as a new student.',
          'warn'
        );
        return;
      }

      toast('Verified! Refreshing securely for password confirmation...', 'ok');
      if (typeof claim.triggerRefreshToPromoteConfirm === 'function') {
        claim.triggerRefreshToPromoteConfirm(res.data.confirmToken, activeGoogleRawCred);
      }
    });

    /* Google New Student Completion Form */
    on('googleNewRegForm', 'submit', async (ev) => {
      ev.preventDefault();
      hide('gNewRegErr');

      const studentName = val('gRegName');
      const phone = cleanPhone10(val('gRegPhone'));
      const fatherName = val('gRegFather');
      const className = val('gRegClass');
      const board = val('gRegBoard') || 'CBSE';
      const schoolName = val('gRegSchool');
      const pw = rawVal('gRegPw');
      const pw2 = rawVal('gRegPw2');

      if (studentName.length < 2) return setAlert('gNewRegErr', 'Student full name is required.', 'err');
      if (!phone) return setAlert('gNewRegErr', 'Valid 10-digit Indian mobile number is required.', 'err');
      if (!className) return setAlert('gNewRegErr', 'Please select your Class.', 'err');
      if (pw.length < 8) return setAlert('gNewRegErr', 'Password must be at least 8 characters.', 'err');
      if (pw !== pw2) return setAlert('gNewRegErr', 'Passwords do not match.', 'err');

      setBtnBusy('btnGRegSubmit', true, 'Submitting Registration...');
      const res = await GPN.api('online.selfRegister.googleComplete', {
        googleRegToken: activeGoogleRegToken,
        idToken: activeGoogleRawCred || '',
        studentName,
        fatherName,
        phone,
        className,
        board,
        schoolName,
        password: pw,
        ignoreExisting: ignoreExistingOnGoogleComplete
      }, { silentAuthRedirect: true });
      setBtnBusy('btnGRegSubmit', false, 'Complete Google Registration &raquo;', true);

      if (!res || !res.ok || !res.data) {
        setAlert('gNewRegErr', (res && res.error) || 'Could not complete registration.', 'err');
        return;
      }

      if (res.data.accountExistsHint && res.data.confirmToken) {
        toast('Existing account detected — refreshing for ownership password check...', 'warn');
        if (typeof claim.triggerRefreshToPromoteConfirm === 'function') {
          claim.triggerRefreshToPromoteConfirm(res.data.confirmToken, activeGoogleRawCred);
        }
        return;
      }

      hide('googleNewRegForm');
      renderRegistrationSuccess(res.data, true);
    });

    /* Manual WhatsApp OTP Request & Submission */
    on('btnSendOtp', 'click', () => requestNewRegOtp(false));

    on('selfRegForm', 'submit', async (ev) => {
      ev.preventDefault();
      hide('regErrBox');

      const phone = cleanPhone10(val('regPhone'));
      const otp = val('regOtp').replace(/\D/g, '');
      const name = val('regName');
      const father = val('regFather');
      const cls = val('regClass');
      const board = val('regBoard') || 'CBSE';
      const school = val('regSchool');
      const email = val('regEmail');
      const pw = rawVal('regPw');
      const pw2 = rawVal('regPw2');

      if (!name || name.length < 2) return setAlert('regErrBox', 'Student full name is required.', 'err');
      if (!phone) return setAlert('regErrBox', 'Valid 10-digit mobile number is required.', 'err');
      if (!/^\d{6}$/.test(otp)) return setAlert('regErrBox', 'Please enter the 6-digit OTP.', 'err');
      if (!cls) return setAlert('regErrBox', 'Please select your Class.', 'err');
      if (!email) return setAlert('regErrBox', 'Email address is required.', 'err');
      if (pw.length < 8) return setAlert('regErrBox', 'Password must be at least 8 characters.', 'err');
      if (pw !== pw2) return setAlert('regErrBox', 'Passwords do not match.', 'err');

      setBtnBusy('btnRegSubmit', true, 'Submitting Registration...');
      const res = await GPN.api('online.selfRegister.submit', {
        studentName: name,
        fatherName: father,
        phone,
        otp,
        email,
        password: pw,
        className: cls,
        board,
        schoolName: school
      }, { silentAuthRedirect: true });
      setBtnBusy('btnRegSubmit', false, 'Complete Free Registration &raquo;', true);

      if (!res || !res.ok) {
        setAlert('regErrBox', (res && res.error) || 'Registration failed. Please check your OTP and try again.', 'err');
        return;
      }

      if (res.data && res.data.existingOfflineMatch) {
        launchOfflineClaim(res.data, phone, email);
        return;
      }

      hide('selfRegForm', 'otpStatusBox', 'googleRegLaunchBox');
      renderRegistrationSuccess(res.data, false);
    });
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
    const claim = getClaim();
    if (typeof claim.init === 'function') {
      claim.init(Object.assign({}, ctx, { requestNewRegOtp }));
    }
    if (initialized) return;
    initialized = true;
    bindEvents();
  }

  global.GPN_LOGIN_REG = {
    PROMOTE_STORAGE_KEY: (global.GPN_LOGIN_CLAIM && global.GPN_LOGIN_CLAIM.PROMOTE_STORAGE_KEY) || 'gpn_google_promote_pending',
    init,
    readPendingPromote: () => (getClaim().readPendingPromote ? getClaim().readPendingPromote() : null),
    clearPendingPromote: () => (getClaim().clearPendingPromote ? getClaim().clearPendingPromote() : undefined),
    resetGoogleRegState,
    handleGoogleRegCredential,
    openOfflineClaimModal: (m, p, e) => launchOfflineClaim(m, p, e),
    requestNewRegOtp
  };
})(window);
