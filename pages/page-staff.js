/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-staff.js
 * Role: Pass 4 (File 10) — Staff & Faculty Login Page Controller (staff.html)
 *   - Strict RBAC staff login (auth.login, portal: 'STAFF')
 *   - Intent-gated Google Sign-In (intent: 'STAFF' via GPN.google.renderButton)
 *   - Auto-redirect to ./admin.html when an active staff session exists
 *   - Bilingual EN/HI copy sync including OBS-32 lower-nav switcher labels
 *   - OBS-22: Zero WhatsApp FAB | Zero visual inline styling
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * ============================================================================ */

(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const setText = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };

  let booted = false;

  function ensureTopbarBrandLogo(GPN) {
    const tbLogo = document.querySelector('#gpnTopbarSlot .gpn-brand img, #gpnTopbarSlot .gpn-logo-circle');
    if (!tbLogo) return;

    const primaryUrl = (GPN.resolveAsset && GPN.URLS && GPN.URLS.HUB_EMBLEM)
      ? GPN.resolveAsset(GPN.URLS.HUB_EMBLEM)
      : './assets/icons/hub-emblem.png';

    tbLogo.loading = 'eager';
    tbLogo.decoding = 'sync';
    try { tbLogo.setAttribute('fetchpriority', 'high'); } catch (e) {}
    if (!tbLogo.getAttribute('src')) tbLogo.src = primaryUrl;

    tbLogo.addEventListener('error', () => {
      if (!tbLogo.dataset.fbLocal) {
        tbLogo.dataset.fbLocal = '1';
        tbLogo.src = './assets/icons/icon-192.png';
      }
    });

    global.setTimeout(() => {
      if (tbLogo.complete && tbLogo.naturalWidth === 0 && !tbLogo.dataset.fbLocal) {
        tbLogo.dataset.fbLocal = '1';
        tbLogo.src = './assets/icons/icon-192.png';
      }
    }, 400);
  }

  function showErr(msg, type) {
    const errBox = $('staffErrBox');
    if (!errBox) return;
    errBox.className = 'gpn-mt gpn-alert' + (type === 'info' ? '' : ' gpn-alert-err');
    errBox.textContent = msg;
  }

  function syncStaffLanguageCopy(GPN) {
    const isHi = Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');
    const esc = (GPN.ui && GPN.ui.esc) || ((v) => String(v == null ? '' : v));

    setText(
      'staffSubtext',
      isHi
        ? 'केवल अधिकृत गाइडेड पाथ नोएडा प्रशासक और शिक्षकों के लिए'
        : 'Authorized Guided Path Noida administrators and teachers only'
    );

    const idEl = $('staffId');
    if (idEl) {
      idEl.placeholder = isHi
        ? 'अपनी Staff ID या आधिकारिक ईमेल दर्ज करें'
        : 'Enter your Staff ID or official email';
    }

    const pwEl = $('staffPw');
    if (pwEl) {
      pwEl.placeholder = isHi ? 'अपना पासवर्ड दर्ज करें' : 'Enter your password';
    }

    setText(
      'staffGoogleNote',
      isHi
        ? 'अपने अधिकृत GPN स्टाफ Google खाते से साइन-इन करें'
        : 'Sign in with your authorized GPN staff Google account'
    );

    const btn = $('btnStaffSubmit');
    if (btn && !btn.disabled) {
      btn.innerHTML = '<span>' + esc(GPN.t('sign_in', 'Sign In \u00BB')) + '</span>';
    }

    setText('lblSwitchStudent', isHi ? 'छात्र पोर्टल' : 'Student Portal');
    setText('lblSwitchParent', isHi ? 'अभिभावक पोर्टल' : 'Parent Portal');
  }

  function boot() {
    if (booted) return;
    booted = true;

    const GPN = global.GPN || {};
    if (!GPN.ui) return;

    const { esc } = GPN.ui;

    /* 1. Mount Unified Sticky Topbar & Fixed Anchor Footer */
    GPN.renderTopbar('gpnTopbarSlot', { helpTopic: 'staff-login' });
    GPN.initFooter('gpnFooter', { hideReport: true });
    GPN.registerSW();
    ensureTopbarBrandLogo(GPN);

    /* 2. Auto-redirect if an active staff session already exists */
    const existing = GPN.auth && typeof GPN.auth.getUser === 'function' ? GPN.auth.getUser() : null;
    if (GPN.auth && GPN.auth.getToken() && existing && ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(existing.role)) {
      global.location.replace('./admin.html');
      return;
    }

    /* 3. Sync EN/HI copy & bind language switcher */
    syncStaffLanguageCopy(GPN);
    global.addEventListener('gpn:langchange', () => syncStaffLanguageCopy(GPN));

    /* 4. Staff ID / Email + Password Sign-In */
    const form = $('staffLoginForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = $('staffErrBox');
        if (errBox) errBox.classList.add('gpn-hidden');

        const idEl = $('staffId');
        const pwEl = $('staffPw');
        const identifier = idEl ? idEl.value.trim() : '';
        const password = pwEl ? pwEl.value : '';
        if (!identifier || !password) return;

        const btn = $('btnStaffSubmit');
        if (btn) {
          btn.disabled = true;
          btn.textContent = GPN.t('signing_in', 'Signing in...');
        }

        const res = await GPN.api('auth.login', {
          portal: 'STAFF',
          identifier,
          password
        }, { silentAuthRedirect: true });

        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>' + esc(GPN.t('sign_in', 'Sign In \u00BB')) + '</span>';
        }

        if (!res || !res.ok || !res.data || !res.data.token) {
          showErr((res && res.error) || 'Invalid staff credentials.');
          return;
        }

        GPN.auth.setSession(res.data.token, res.data.user);
        global.location.replace('./admin.html');
      });
    }

    /* 5. Intent-Gated Google Sign-In (Strictly STAFF — active GPN faculty/admin only) */
    if (GPN.google && typeof GPN.google.renderButton === 'function') {
      GPN.google.renderButton('staffGoogleBtn', {
        intent: 'STAFF',
        theme: 'filled_blue',
        text: 'continue_with',
        onStart() {
          showErr('Verifying authorized staff Google account...', 'info');
        },
        onSuccess() {
          global.location.replace('./admin.html');
        },
        onError(msg) {
          showErr(msg || 'Google Sign-In is restricted to authorized staff accounts.');
        }
      });
    }

    if (typeof GPN.ui.sweepBrokenImages === 'function') {
      GPN.ui.sweepBrokenImages(document);
    }
  }

  if (typeof global.GPN_READY === 'function') {
    global.GPN_READY(boot);
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
