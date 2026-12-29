/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-login-gis.js
 * Role: Pass 4 (File 8A) — Unified Google Identity Services (GIS) & OBS-12
 *   Password Gate Companion Controller (loaded before pages/page-login.js)
 *   - Portal-isolated GIS button rendering (Student / Parent / Register)
 *   - Student 1-tap login & shared-email sibling password verification gate
 *   - Parent mandatory password verification gate (zero students returned)
 *   - Strictly 4 honest button variants & zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_LOGIN_GIS
 * ============================================================================ */

(function (global) {
  'use strict';

  const FALLBACK_GOOGLE_CLIENT_ID = '43440991540-t8vsb85jvsi6124cjk8f8u69t4cpl5nh.apps.googleusercontent.com';

  const $ = (id) => document.getElementById(id);
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  const setText = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
  const setHtml = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
  const toggleHidden = (id, hidden) => { const el = $(id); if (el) el.classList.toggle('gpn-hidden', hidden); };

  const getGpn = () => global.GPN || {};
  const isHiLang = () => Boolean(getGpn().i18n && getGpn().i18n.getLang() === 'hi');

  let ctx = {
    getRole: () => 'STUDENT',
    isRegisterView: () => false,
    isSelfRegEnabled: () => true,
    showStatus: () => {},
    showRegisterMode: () => {},
    completeSessionRedirect: () => {}
  };

  let googleClientId = FALLBACK_GOOGLE_CLIENT_ID;
  let gisInitialized = false;
  let gisLoginMounted = false;
  let gisRegMounted = false;
  let pendingGoogleGate = null;
  let gateBound = false;

  function isIosChromeBrowser() {
    try {
      const ua = String(navigator.userAgent || '');
      return /CriOS/i.test(ua) && (
        /iPad|iPhone|iPod/i.test(ua) ||
        (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1)
      );
    } catch (e) {
      return false;
    }
  }

  function clearGooglePwGate() {
    pendingGoogleGate = null;
    toggleHidden('googlePwGateBox', true);
    setHtml('gPwGatePicks', '');
    toggleHidden('googlePwGateForm', true);
    const inp = $('gPwGateInput');
    if (inp) inp.value = '';
    const err = $('gPwGateErr');
    if (err) { err.textContent = ''; err.classList.add('gpn-hidden'); }
  }

  function openGooglePasswordGate(cfg) {
    const GPN = getGpn();
    const { esc } = GPN.ui;
    const isHi = isHiLang();
    const isParent = cfg.portal === 'PARENT';

    pendingGoogleGate = {
      portal: cfg.portal,
      idToken: cfg.idToken,
      email: cfg.email || '',
      selectedId: cfg.defaultSelectedId || '',
      selectedName: cfg.defaultSelectedName || '',
      items: cfg.items || []
    };

    toggleHidden('loginStatusBox', true);
    setHtml('loginStatusBox', '');

    setText(
      'gPwGateTitle',
      isParent
        ? (isHi ? 'अभिभावक पासवर्ड सत्यापन आवश्यक' : 'Parent Password Verification Required')
        : (isHi ? 'अपना नाम चुनें व निजी पासवर्ड दर्ज करें' : 'Select Your Name & Enter Personal Password')
    );
    setText(
      'gPwGateSub',
      cfg.subtitle || (isParent
        ? (isHi
          ? 'Google ईमेल (' + pendingGoogleGate.email + ') सत्यापित है। सुरक्षा के लिए आगे बढ़ने से पहले अपना Parent पासवर्ड दर्ज करें।'
          : 'Google email (' + pendingGoogleGate.email + ') verified. For security, enter your Parent password to open the Parent Portal.')
        : (isHi
          ? 'एक से अधिक छात्र यह Google ईमेल साझा करते हैं। अपना नाम टैप करें और अपना निजी पासवर्ड दर्ज करें।'
          : 'Multiple students share this Google email. Tap your name below and enter your personal password.'))
    );

    const errEl = $('gPwGateErr');
    if (errEl) { errEl.classList.add('gpn-hidden'); errEl.textContent = ''; }
    const pwInp = $('gPwGateInput');
    if (pwInp) pwInp.value = '';

    function syncGateFormVisibility() {
      const hasSel = Boolean(pendingGoogleGate && pendingGoogleGate.selectedId);
      toggleHidden('googlePwGateForm', !hasSel);
      if (hasSel) {
        setText(
          'lblGPwGateInput',
          isParent
            ? (isHi ? (pendingGoogleGate.selectedName + ' — Parent पासवर्ड दर्ज करें') : (pendingGoogleGate.selectedName + ' — Enter Parent Password'))
            : (isHi ? (pendingGoogleGate.selectedName + ' का निजी पासवर्ड दर्ज करें') : ('Enter Personal Password for ' + pendingGoogleGate.selectedName))
        );
        global.setTimeout(() => { try { if (pwInp) pwInp.focus(); } catch (e) {} }, 50);
      }
    }

    function renderPickButtons() {
      const picksEl = $('gPwGatePicks');
      if (!picksEl) return;
      picksEl.innerHTML = pendingGoogleGate.items.map((it) => {
        const isSel = it.id === pendingGoogleGate.selectedId;
        return (
          '<button type="button" class="g-pick-btn' + (isSel ? ' active' : '') + '" data-gpick="' + esc(it.id) + '" data-gname="' + esc(it.name) + '">' +
            '<div>' +
              '<div>' + esc(it.name) + '</div>' +
              (it.meta ? '<div class="gpn-muted gpn-text-xs">' + esc(it.meta) + '</div>' : '') +
            '</div>' +
            '<span class="gpn-badge ' + (isSel ? 'gpn-badge-gold' : 'gpn-badge-info') + '">' + (isSel ? 'Selected' : 'Select') + '</span>' +
          '</button>'
        );
      }).join('');

      picksEl.querySelectorAll('[data-gpick]').forEach((b) => {
        b.addEventListener('click', () => {
          pendingGoogleGate.selectedId = b.getAttribute('data-gpick') || '';
          pendingGoogleGate.selectedName = b.getAttribute('data-gname') || '';
          if (errEl) errEl.classList.add('gpn-hidden');
          renderPickButtons();
          syncGateFormVisibility();
        });
      });
    }

    renderPickButtons();
    syncGateFormVisibility();
    toggleHidden('googlePwGateBox', false);
    const box = $('googlePwGateBox');
    if (box) { try { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
  }

  function loadGisScript() {
    return new Promise((resolve, reject) => {
      if (global.google && global.google.accounts && global.google.accounts.id) return resolve();
      const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
      if (existing) {
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', () => reject(new Error('Could not load Google Sign-In script.')));
        global.setTimeout(() => {
          if (global.google && global.google.accounts && global.google.accounts.id) resolve();
        }, 1200);
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Could not load Google Sign-In script.'));
      document.head.appendChild(s);
    });
  }

  async function handleStudentGoogleLogin(response) {
    const GPN = getGpn();
    const { esc } = GPN.ui;
    clearGooglePwGate();
    const cred = response && response.credential;
    if (!cred) return ctx.showStatus('Google Sign-In was cancelled. Please try again.', 'warn');

    ctx.showStatus(isHiLang() ? 'Google खाते से छात्र खाता सत्यापित हो रहा है...' : 'Signing in securely with Google (Student Portal)...', '');
    const res = await GPN.api('auth.google.login', { idToken: cred, intent: 'STUDENT' }, { silentAuthRedirect: true });

    if (!res || !res.ok) {
      if (res && res.code === 'STUDENT_NOT_FOUND') {
        ctx.showStatus(
          '<div>' + esc(res.error || 'No active Student account is linked to this Google email yet.') + '</div>' +
          (ctx.isSelfRegEnabled()
            ? '<div class="gpn-mt-sm"><button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnGoogleNotFoundReg">Register Now for Free &raquo;</button></div>'
            : ''),
          'warn'
        );
        on('btnGoogleNotFoundReg', 'click', ctx.showRegisterMode);
        return;
      }
      return ctx.showStatus(esc((res && res.error) || 'Google Sign-In failed. Please use your Student ID & Password.'), 'err');
    }

    const d = res.data || {};
    if ((d.needsDisambiguation || d.needsPasswordVerification) && Array.isArray(d.students) && d.students.length) {
      return openGooglePasswordGate({
        portal: 'STUDENT',
        idToken: cred,
        email: d.email || '',
        subtitle: d.message || '',
        items: d.students.map((s) => ({
          id: s.studentId,
          name: s.fullName || s.studentId,
          meta: [s.className, s.mode].filter(Boolean).join(' \u00B7 ')
        }))
      });
    }

    if (d.token && d.user) {
      GPN.ui.toast('Signed in with Google!', 'ok');
      ctx.completeSessionRedirect(d.token, d.user);
    } else {
      ctx.showStatus('Could not complete Google Sign-In. Please retry.', 'err');
    }
  }

  async function handleParentGoogleLogin(response) {
    const GPN = getGpn();
    const { esc } = GPN.ui;
    clearGooglePwGate();
    const cred = response && response.credential;
    if (!cred) return ctx.showStatus('Google Sign-In was cancelled. Please try again.', 'warn');

    ctx.showStatus(isHiLang() ? 'Google खाते से अभिभावक खाता सत्यापित हो रहा है...' : 'Verifying Parent Google account...', '');
    const res = await GPN.api('auth.google.login', { idToken: cred, intent: 'PARENT' }, { silentAuthRedirect: true });

    if (!res || !res.ok) {
      return ctx.showStatus(esc((res && res.error) || 'No active Parent account is linked to this Google email. Please sign in with Parent ID or mobile.'), 'err');
    }

    const d = res.data || {};
    if (d.needsPasswordVerification && Array.isArray(d.parents) && d.parents.length) {
      const single = d.parents.length === 1 ? d.parents[0] : null;
      return openGooglePasswordGate({
        portal: 'PARENT',
        idToken: cred,
        email: d.email || '',
        defaultSelectedId: single ? single.parentId : '',
        defaultSelectedName: single ? (single.fullName || single.parentId) : '',
        subtitle: d.message || '',
        items: d.parents.map((pr) => ({
          id: pr.parentId,
          name: pr.fullName || pr.parentId,
          meta: 'Parent Account (' + pr.parentId + ')'
        }))
      });
    }
    ctx.showStatus('Parent password verification is required before signing in.', 'warn');
  }

  function handleUnifiedGoogleCredential(response) {
    const reg = global.GPN_LOGIN_REG || {};
    if (ctx.isRegisterView() && typeof reg.handleGoogleRegCredential === 'function') {
      reg.handleGoogleRegCredential(response);
    } else if (ctx.getRole() === 'PARENT') {
      handleParentGoogleLogin(response);
    } else {
      handleStudentGoogleLogin(response);
    }
  }

  async function ensureGisInitialized() {
    await loadGisScript();
    if (!global.google || !global.google.accounts || !global.google.accounts.id) {
      throw new Error('Google Sign-In unavailable offline.');
    }
    if (!gisInitialized) {
      global.google.accounts.id.initialize({
        client_id: googleClientId || FALLBACK_GOOGLE_CLIENT_ID,
        callback: handleUnifiedGoogleCredential,
        ux_mode: 'popup',
        itp_support: true,
        use_fedcm_for_prompt: false,
        use_fedcm_for_button: false
      });
      gisInitialized = true;
    }
  }

  async function mountButton(slotId, textType, isReg, fallbackMsg, showIosNote) {
    if (isReg ? gisRegMounted : gisLoginMounted) return;
    const slot = $(slotId);
    if (!slot) return;
    try {
      await ensureGisInitialized();
      slot.innerHTML = '';
      const btnHost = document.createElement('div');
      slot.appendChild(btnHost);
      const w = Math.min(340, Math.max(240, (slot.clientWidth || 300) - 8));
      global.google.accounts.id.renderButton(btnHost, {
        type: 'standard',
        theme: 'filled_blue',
        size: 'large',
        text: textType,
        shape: 'rectangular',
        width: w
      });
      if (showIosNote && isIosChromeBrowser()) {
        const note = document.createElement('div');
        note.className = 'gpn-muted gpn-text-xs gpn-mt-xs';
        note.textContent = 'Using iPad Chrome? If Google shows an origin warning, use ID/Mobile + Password above or open in Safari.';
        slot.appendChild(note);
      }
      if (isReg) gisRegMounted = true;
      else gisLoginMounted = true;
    } catch (err) {
      slot.innerHTML = '<span class="gpn-muted gpn-text-xs">' + fallbackMsg + '</span>';
    }
  }

  function bindGateEvents() {
    if (gateBound) return;
    gateBound = true;

    on('btnGPwGateCancel', 'click', clearGooglePwGate);

    const pwGateForm = $('googlePwGateForm');
    if (pwGateForm) {
      pwGateForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (!pendingGoogleGate || !pendingGoogleGate.idToken || !pendingGoogleGate.selectedId) return;
        const pwInp = $('gPwGateInput');
        const pw = pwInp ? pwInp.value : '';
        if (!pw) return;

        const GPN = getGpn();
        const errEl = $('gPwGateErr');
        if (errEl) errEl.classList.add('gpn-hidden');
        const btn = $('btnGPwGateSubmit');
        if (btn) { btn.disabled = true; btn.textContent = isHiLang() ? 'सत्यापित हो रहा है...' : 'Verifying...'; }

        const payload = { idToken: pendingGoogleGate.idToken, intent: pendingGoogleGate.portal, password: pw };
        if (pendingGoogleGate.portal === 'PARENT') payload.parentId = pendingGoogleGate.selectedId;
        else payload.studentId = pendingGoogleGate.selectedId;

        const res = await GPN.api('auth.google.login', payload, { silentAuthRedirect: true });
        if (btn) { btn.disabled = false; btn.innerHTML = isHiLang() ? 'सत्यापित करें व लॉगिन करें &raquo;' : 'Verify &amp; Sign In &raquo;'; }

        if (!res || !res.ok || !res.data || !res.data.token) {
          if (errEl) {
            errEl.className = 'gpn-mt-sm gpn-alert gpn-alert-err';
            errEl.textContent = (res && res.error) || 'Incorrect password. Please try again.';
          }
          return;
        }
        clearGooglePwGate();
        GPN.ui.toast('Verified & signed in!', 'ok');
        ctx.completeSessionRedirect(res.data.token, res.data.user);
      });
    }
  }

  function init(options) {
    ctx = Object.assign({}, ctx, options || {});
    bindGateEvents();
  }

  global.GPN_LOGIN_GIS = {
    init,
    setClientId: (cid) => { if (cid) googleClientId = String(cid).trim(); },
    clearGooglePwGate,
    mountLoginButton: () => mountButton('studentGoogleLoginBtn', 'continue_with', false, 'Google Sign-In unavailable right now. Use ID &amp; Password above.', true),
    mountRegisterButton: () => mountButton('studentGoogleRegBtn', 'signup_with', true, 'Google Sign-In could not load. Use WhatsApp OTP below.', false)
  };
})(window);
