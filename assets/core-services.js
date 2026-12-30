/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/assets/core-services.js
 * Role: Core Platform Services (Split Companion to core-api.js) — App Icon
 *       Badging, Native Web Push Notification Engine, Google Sign-In
 *       (STAFF / ESTORE / STUDENT / PARENT with context-accurate iPad Chrome
 *       guidance), Razorpay Checkout, PWA Install Manager, and Root-Scope
 *       Service Worker Registration.
 * Requires: assets/core-urls.js, assets/core-i18n.js, assets/core-ui.js,
 *           assets/core-shell.js
 * Runtime: window.GPN (api, auth, getBootstrap) from assets/core-api.js
 * Exposes: window.GPN_SERVICES
 * ============================================================================ */

(function (global) {
  'use strict';

  const U = global.GPN_URLS || global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};
  const UI_MOD = global.GPN_UI || {};
  const SHELL = global.GPN_SHELL || {};
  const UI = UI_MOD.ui || {};

  const URLS = U.URLS || {};
  const SK = U.STORAGE_KEYS || {};
  const PUSH_DISMISSED_KEY = SK.PUSH_DISMISSED_KEY || 'gpn_push_prompt_dismissed';

  const noop = () => {};
  const getLang = typeof I18N.getLang === 'function' ? I18N.getLang : (() => 'en');
  const esc = UI.esc || ((v) => String(v == null ? '' : v));
  const toast = UI.toast || noop;
  const r2Icon = UI.r2Icon || (() => '');
  const sweepBrokenImages = UI.sweepBrokenImages || noop;
  const getToastWrap = UI_MOD.getToastWrap || (() => document.body);

  const openIosInstallGuideModal = SHELL.openIosInstallGuideModal || noop;
  const markIosInstallTapped = SHELL.markIosInstallTapped || noop;
  const syncTopbarInstallState = SHELL.syncTopbarInstallState || noop;

  function rt() {
    const g = global.GPN || {};
    return {
      api: typeof g.api === 'function' ? g.api : null,
      auth: g.auth || null,
      getBootstrap: typeof g.getBootstrap === 'function' ? g.getBootstrap : (async () => ({}))
    };
  }

  /* ==========================================================================
   * 01. APP ICON BADGING (BADGING API + SERVICE WORKER SYNC)
   * ========================================================================== */
  const badge = {
    isSupported: () => typeof navigator !== 'undefined' && typeof navigator.setAppBadge === 'function',
    async set(count) {
      const n = Math.max(0, parseInt(count, 10) || 0);
      try {
        if (n > 0 && navigator.setAppBadge) await navigator.setAppBadge(n);
        else if (n === 0 && navigator.clearAppBadge) await navigator.clearAppBadge();
      } catch (e) {}
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'SET_BADGE', count: n });
        }
      } catch (e) {}
      return n;
    },
    async clear() {
      try { if (navigator.clearAppBadge) await navigator.clearAppBadge(); } catch (e) {}
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_BADGE' });
        }
      } catch (e) {}
    }
  };

  /* ==========================================================================
   * 02. NATIVE WEB PUSH NOTIFICATION ENGINE
   * ========================================================================== */
  function urlBase64ToUint8Array(b64) {
    const raw = global.atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  const push = {
    isSupported: () => Boolean(
      typeof window !== 'undefined' &&
      'Notification' in window &&
      'serviceWorker' in navigator &&
      'PushManager' in window
    ),
    permission: () => (push.isSupported() ? (Notification.permission || 'default') : 'unsupported'),
    async getSubscription() {
      if (!push.isSupported()) return null;
      try {
        const reg = await navigator.serviceWorker.ready;
        return await reg.pushManager.getSubscription();
      } catch (e) {
        return null;
      }
    },
    async isSubscribed() {
      return Boolean((await push.getSubscription()) && push.permission() === 'granted');
    },
    async subscribe(opts = {}) {
      const { api, auth, getBootstrap } = rt();
      const isHi = getLang() === 'hi';

      if (pwa.isIOS() && !pwa.isStandalone()) {
        if (!opts.silent) {
          toast(
            isHi
              ? 'iPhone/iPad पर नोटिफिकेशन के लिए पहले ऐप को Home Screen पर इंस्टॉल करें।'
              : 'On iPhone/iPad, install GPN Central HUB to your Home Screen first to enable notifications.',
            'warn'
          );
          openIosInstallGuideModal();
        }
        return { ok: false, code: 'IOS_INSTALL_REQUIRED' };
      }

      if (!push.isSupported()) {
        if (!opts.silent) toast('Notifications are not supported on this browser.', 'warn');
        return { ok: false, code: 'UNSUPPORTED' };
      }
      if (!api || !auth || !auth.getToken()) {
        if (!opts.silent) toast('Please sign in first to enable alerts.', 'warn');
        return { ok: false, code: 'UNAUTHORIZED' };
      }

      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        if (!opts.silent) {
          toast(
            perm === 'denied'
              ? 'Notifications are blocked in browser settings. Enable them in Site Settings to receive alerts.'
              : 'Notification permission was not granted.',
            'warn'
          );
        }
        return { ok: false, code: 'PERMISSION_' + String(perm).toUpperCase() };
      }

      let vapidKey = '';
      try {
        vapidKey = String(((await getBootstrap()) || {}).vapidPublicKey || '').trim();
        if (!vapidKey) {
          const cfg = await api('push.config', {}, { silentAuthRedirect: true });
          if (cfg && cfg.ok && cfg.data && cfg.data.vapidPublicKey) {
            vapidKey = String(cfg.data.vapidPublicKey).trim();
          }
        }
      } catch (e) {}

      if (!vapidKey) {
        if (!opts.silent) {
          toast('Push server key is being finalized. Permission is saved — alerts will activate automatically once enabled on server.', 'info');
        }
        return { ok: false, code: 'VAPID_PENDING' };
      }

      try {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidKey)
          });
        }
        const subJson = typeof sub.toJSON === 'function' ? sub.toJSON() : JSON.parse(JSON.stringify(sub));
        const res = await api('push.subscribe', {
          subscription: subJson,
          standalone: pwa.isStandalone(),
          device: String(navigator.userAgent || '').slice(0, 220)
        }, { silentAuthRedirect: true });

        if (!res || !res.ok) {
          if (!opts.silent) toast((res && res.error) || 'Could not register device for alerts.', 'err');
          return { ok: false, error: (res && res.error) || 'Register failed' };
        }
        if (!opts.silent) {
          toast(isHi ? 'ऐप नोटिफिकेशन चालू हो गए हैं!' : 'App notifications & icon badges enabled!', 'ok');
        }
        global.dispatchEvent(new CustomEvent('gpn:pushchange', { detail: { subscribed: true } }));
        return { ok: true, subscription: subJson };
      } catch (err) {
        if (!opts.silent) toast('Could not activate notifications: ' + err.message, 'err');
        return { ok: false, error: err.message };
      }
    },
    async unsubscribe(opts = {}) {
      const { api, auth } = rt();
      try {
        const sub = await push.getSubscription();
        if (sub) {
          if (api && auth && auth.getToken() && sub.endpoint) {
            await api('push.unsubscribe', { endpoint: sub.endpoint }, { silentAuthRedirect: true });
          }
          await sub.unsubscribe();
        }
        if (!opts.silent) toast('App notifications paused on this device.', 'info');
        global.dispatchEvent(new CustomEvent('gpn:pushchange', { detail: { subscribed: false } }));
        return { ok: true };
      } catch (e) {
        return { ok: false };
      }
    },
    async toggle() {
      return (await push.isSubscribed()) ? push.unsubscribe() : push.subscribe();
    },
    async renderPromptBar(hostEl) {
      const { auth } = rt();
      if (!hostEl || !auth || !auth.getToken() || !push.isSupported() || push.permission() === 'denied') return;
      try { if (localStorage.getItem(PUSH_DISMISSED_KEY) === '1') return; } catch (e) {}
      if (await push.isSubscribed()) return;

      const isHi = getLang() === 'hi';
      hostEl.innerHTML =
        '<div class="gpn-alert gpn-between" id="gpnPushPromptBar">' +
          '<div class="gpn-flex-nowrap gpn-minw-0 gpn-flex-1">' +
            r2Icon(URLS.ICON_ANNOUNCEMENTS, 'icon-announcements', 'gpn-r2-ico-xs') +
            '<span class="gpn-text-sm">' +
              (isHi
                ? '<strong>परीक्षा व परिणाम अलर्ट चालू करें</strong> — लाइव टेस्ट, रिज़ल्ट और नोटिस सीधे मोबाइल पर पाएं।'
                : '<strong>Turn on Exam &amp; Result Alerts</strong> — get live exam windows, results &amp; notices on your device.') +
            '</span>' +
          '</div>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnGpnEnablePush">' + (isHi ? 'चालू करें' : 'Allow Alerts') + '</button>' +
            '<button type="button" class="gpn-btn gpn-btn-xs" id="btnGpnDismissPush" aria-label="Dismiss">✕</button>' +
          '</div>' +
        '</div>';
      sweepBrokenImages(hostEl);

      const enBtn = hostEl.querySelector('#btnGpnEnablePush');
      const disBtn = hostEl.querySelector('#btnGpnDismissPush');
      if (enBtn) {
        enBtn.addEventListener('click', async () => {
          enBtn.disabled = true;
          const r = await push.subscribe();
          if (r && r.ok) hostEl.innerHTML = '';
          else enBtn.disabled = false;
        });
      }
      if (disBtn) {
        disBtn.addEventListener('click', () => {
          try { localStorage.setItem(PUSH_DISMISSED_KEY, '1'); } catch (e) {}
          hostEl.innerHTML = '';
        });
      }
    }
  };

  /* ==========================================================================
   * 03. GOOGLE IDENTITY SERVICES (STAFF / ESTORE / STUDENT / PARENT)
   * ========================================================================== */
  let _gisLoadPromise = null;

  function loadGisScript() {
    if (global.google && global.google.accounts && global.google.accounts.id) return Promise.resolve(true);
    if (!_gisLoadPromise) {
      _gisLoadPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        s.onload = () => resolve(true);
        s.onerror = () => reject(new Error('Could not load Google Sign-In script.'));
        document.head.appendChild(s);
      });
    }
    return _gisLoadPromise;
  }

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

  function getIosChromeNoteText(intent) {
    const isHi = getLang() === 'hi';
    if (intent === 'STAFF') {
      return isHi
        ? 'iPad Chrome उपयोग कर रहे हैं? यदि Google पॉपअप चेतावनी दिखे, तो ऊपर Staff ID / Email + Password से लॉगिन करें या Safari में खोलें।'
        : 'Using iPad Chrome? If Google shows an origin popup warning, use Staff ID / Email + Password above or open in Safari.';
    }
    if (intent === 'ESTORE') {
      return isHi
        ? 'iPad Chrome उपयोग कर रहे हैं? यदि Google पॉपअप चेतावनी दिखे, तो ऊपर Register या Sign In टैब का उपयोग करें या Safari में खोलें।'
        : 'Using iPad Chrome? If Google shows an origin popup warning, use the Register or Sign In tab above or open in Safari.';
    }
    return isHi
      ? 'iPad Chrome उपयोग कर रहे हैं? यदि Google पॉपअप चेतावनी दिखे, तो ऊपर ID / Mobile + Password से लॉगिन करें या Safari में खोलें।'
      : 'Using iPad Chrome? If Google shows an origin popup warning, use ID / Mobile + Password above or open in Safari.';
  }

  async function renderGoogleButton(container, opts = {}) {
    const { api, auth, getBootstrap } = rt();
    const intent = String(opts.intent || '').toUpperCase();
    if (!['STAFF', 'ESTORE', 'STUDENT', 'PARENT'].includes(intent)) {
      throw new Error('Google Sign-In intent must be STAFF, ESTORE, STUDENT, or PARENT.');
    }
    const el = (typeof container === 'string') ? document.getElementById(container) : container;
    if (!el) return { ok: false };

    const clientId = String(((await getBootstrap()) || {}).googleClientId || '').trim();
    if (!clientId) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-warn gpn-m-0 gpn-text-sm">Google Sign-In is not configured yet (missing GOOGLE_OAUTH_CLIENT_ID in backend).</div>';
      return { ok: false, reason: 'MISSING_CLIENT_ID' };
    }

    try {
      await loadGisScript();
      el.innerHTML = '';

      global.google.accounts.id.initialize({
        client_id: clientId,
        ux_mode: 'popup',
        itp_support: true,
        use_fedcm_for_prompt: false,
        use_fedcm_for_button: false,
        callback: async (response) => {
          if (!response || !response.credential) {
            if (opts.onError) opts.onError('Google sign-in was cancelled.');
            return;
          }
          const rawIdToken = response.credential;
          if (opts.onStart) opts.onStart();
          const res = await api('auth.google.login', {
            idToken: rawIdToken,
            intent,
            phone: opts.phone || ''
          }, { silentAuthRedirect: true });

          if (!res || !res.ok) {
            const msg = (res && res.error) || 'Google Sign-In failed.';
            if (opts.onError) opts.onError(msg, res);
            else toast(msg, 'err');
            return;
          }
          if (res.data && (res.data.needsDisambiguation || res.data.needsPasswordVerification || !res.data.token)) {
            if (opts.onSuccess) opts.onSuccess(res.data, rawIdToken);
            return;
          }
          if (auth) auth.setSession(res.data.token, res.data.user);
          if (opts.onSuccess) opts.onSuccess(res.data, rawIdToken);
        }
      });

      const btnHost = document.createElement('div');
      el.appendChild(btnHost);
      global.google.accounts.id.renderButton(btnHost, {
        theme: opts.theme || 'filled_blue',
        size: opts.size || 'large',
        shape: 'rectangular',
        text: opts.text || 'continue_with',
        width: Math.min(340, Math.max(240, el.clientWidth || 300))
      });

      if (isIosChromeBrowser()) {
        const note = document.createElement('div');
        note.className = 'gpn-muted gpn-text-xs gpn-mt-sm gpn-ta-center';
        note.dataset.gpnIosNoteIntent = intent;
        note.textContent = getIosChromeNoteText(intent);
        el.appendChild(note);
      }
      return { ok: true };
    } catch (err) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err gpn-m-0 gpn-text-sm">' + esc(err.message) + '</div>';
      return { ok: false };
    }
  }

  global.addEventListener('gpn:langchange', () => {
    try {
      document.querySelectorAll('[data-gpn-ios-note-intent]').forEach((node) => {
        node.textContent = getIosChromeNoteText(node.dataset.gpnIosNoteIntent);
      });
    } catch (e) {}
  });

  /* ==========================================================================
   * 04. RAZORPAY CHECKOUT ENGINE (TEST / LIVE MODE VIA BACKEND)
   * ========================================================================== */
  let _rzpLoadPromise = null;

  function loadRazorpayScript() {
    if (typeof global.Razorpay === 'function') return Promise.resolve(true);
    if (!_rzpLoadPromise) {
      _rzpLoadPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.async = true;
        s.onload = () => resolve(true);
        s.onerror = () => reject(new Error('Could not load Razorpay Checkout. Please check your connection.'));
        document.head.appendChild(s);
      });
    }
    return _rzpLoadPromise;
  }

  async function startRazorpayCheckout(orderPayload, callbacks = {}) {
    const { api, auth, getBootstrap } = rt();
    const user = auth ? auth.getUser() : null;
    if (!api || !auth || !auth.getToken() || !user) {
      toast('Please sign in before making a payment.', 'warn');
      return { ok: false, code: 'UNAUTHORIZED' };
    }

    if (callbacks.onStatus) callbacks.onStatus('Creating secure server order...');
    const createRes = await api('payments.razorpay.createOrder', orderPayload);
    if (!createRes || !createRes.ok) {
      toast((createRes && createRes.error) || 'Could not initialize payment order.', 'err');
      if (callbacks.onError) callbacks.onError(createRes);
      return createRes;
    }

    const od = createRes.data || {};
    const keyId = od.razorpayKeyId || od.keyId || ((await getBootstrap()) || {}).razorpayKeyId;
    if (!keyId || !od.razorpayOrderId) {
      const errObj = { ok: false, error: 'Payment gateway order details incomplete.' };
      toast(errObj.error, 'err');
      if (callbacks.onError) callbacks.onError(errObj);
      return errObj;
    }

    try {
      await loadRazorpayScript();
    } catch (e) {
      toast(e.message, 'err');
      if (callbacks.onError) callbacks.onError({ ok: false, error: e.message });
      return { ok: false, error: e.message };
    }

    return new Promise((resolve) => {
      const rzp = new global.Razorpay({
        key: keyId,
        amount: Number(od.amountPaise || Math.round(Number(od.amountInr || 0) * 100)),
        currency: 'INR',
        name: 'Guided Path Noida',
        description: od.description || ('GPN ' + String(orderPayload.flow || 'Payment')),
        image: URLS.LOGO,
        order_id: od.razorpayOrderId,
        prefill: {
          name: user.fullName || user.displayName || '',
          email: user.email || '',
          contact: user.phone || ''
        },
        theme: { color: '#0A192F' },
        modal: {
          ondismiss: () => {
            if (callbacks.onDismiss) callbacks.onDismiss(od);
            resolve({ ok: false, cancelled: true });
          }
        },
        handler: async (rzpResp) => {
          if (callbacks.onStatus) callbacks.onStatus('Verifying payment cryptographically...');
          const verRes = await api('payments.razorpay.verifyAndFulfill', {
            razorpay_order_id: rzpResp.razorpay_order_id,
            razorpay_payment_id: rzpResp.razorpay_payment_id,
            razorpay_signature: rzpResp.razorpay_signature,
            flow: orderPayload.flow,
            referenceId: od.referenceId || od.orderId || orderPayload.cycleId || ''
          });
          if (verRes && verRes.ok) {
            toast('Payment verified & confirmed!', 'ok');
            if (callbacks.onSuccess) callbacks.onSuccess(verRes.data, od);
          } else {
            toast((verRes && verRes.error) || 'Payment verification pending. Please check receipts shortly.', 'warn');
            if (callbacks.onError) callbacks.onError(verRes);
          }
          resolve(verRes);
        }
      });

      rzp.on('payment.failed', (ev) => {
        const msg = (ev && ev.error && ev.error.description) || 'Payment failed.';
        toast(msg, 'err');
        if (callbacks.onError) callbacks.onError({ ok: false, error: msg });
        resolve({ ok: false, error: msg });
      });
      rzp.open();
    });
  }

  /* ==========================================================================
   * 05. PWA INSTALL MANAGER & SERVICE WORKER REGISTRATION
   * ========================================================================== */
  let _deferredInstallPrompt = null;

  function isAppleTouchDevice() {
    try {
      const ua = String(navigator.userAgent || '');
      return (/iPad|iPhone|iPod/i.test(ua) && !global.MSStream) ||
        (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1);
    } catch (e) {
      return false;
    }
  }

  global.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredInstallPrompt = e;
    syncTopbarInstallState();
    global.dispatchEvent(new CustomEvent('gpn:installready'));
  });

  global.addEventListener('appinstalled', () => {
    _deferredInstallPrompt = null;
    syncTopbarInstallState();
    global.dispatchEvent(new CustomEvent('gpn:appinstalled'));
  });

  const pwa = {
    isStandalone: () => global.matchMedia('(display-mode: standalone)').matches || global.navigator.standalone === true,
    isIOS: isAppleTouchDevice,
    hasNativePrompt: () => Boolean(_deferredInstallPrompt),
    canInstall: () => !pwa.isStandalone() && (Boolean(_deferredInstallPrompt) || isAppleTouchDevice()),
    syncUI: syncTopbarInstallState,
    async promptInstall() {
      if (_deferredInstallPrompt) {
        _deferredInstallPrompt.prompt();
        const choice = await _deferredInstallPrompt.userChoice;
        _deferredInstallPrompt = null;
        syncTopbarInstallState();
        return Boolean(choice && choice.outcome === 'accepted');
      }
      if (isAppleTouchDevice() && !pwa.isStandalone()) {
        markIosInstallTapped();
        syncTopbarInstallState();
        openIosInstallGuideModal();
        return false;
      }
      toast('Use your browser menu → "Add to Home Screen" to install GPN Central HUB.', 'info');
      return false;
    }
  };

  let _swRegistered = false;
  function registerSW() {
    if (_swRegistered || !('serviceWorker' in navigator)) return;
    _swRegistered = true;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            const el = document.createElement('div');
            el.className = 'gpn-toast ok';
            el.setAttribute('role', 'button');
            el.tabIndex = 0;
            el.textContent = 'New GPN Central HUB update ready — Tap to refresh';
            const applyUpdate = () => {
              try { nw.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
              global.location.reload();
            };
            el.addEventListener('click', applyUpdate);
            el.addEventListener('keydown', (ev) => {
              if (ev.key === 'Enter' || ev.key === ' ') applyUpdate();
            });
            getToastWrap().appendChild(el);
          }
        });
      });
    }).catch(noop);
  }

  /* ==========================================================================
   * 06. EXPORT window.GPN_SERVICES
   * ========================================================================== */
  global.GPN_SERVICES = {
    badge,
    push,
    renderGoogleButton,
    startRazorpayCheckout,
    pwa,
    registerSW
  };
})(window);
