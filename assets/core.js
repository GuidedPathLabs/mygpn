/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.20 — Wave 1 Auth,
 * Portal-Isolated Google Sign-In & Date Picker Wiring)
 * File: gpn-hub/assets/core.js
 * Role: File 4 of 4 Static Core Split — Auth, Cart, VPS api() + examApi,
 *       Web Push (GPN.push), App Icon Badge (GPN.badge), Google OAuth
 *       (STAFF / ESTORE / STUDENT / PARENT), Razorpay Checkout,
 *       Password/Profile/Report Modals, Support FAB, PWA Install &
 *       Service Worker Registration, Lifecycle Hooks, and Full
 *       Backwards-Compatible window.GPN Assembly.
 * Requires (loaded synchronously immediately above core.js):
 *   1. assets/core-registry.js?v=2026.5.19 (window.GPN_REGISTRY)
 *   2. assets/core-i18n.js?v=2026.5.19     (window.GPN_I18N)
 *   3. assets/core-ui.js?v=2026.5.19       (window.GPN_UI)
 * Exposes: window.GPN
 * ============================================================================ */

(function (global) {
  'use strict';

  const REG = global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};
  const UI_MOD = global.GPN_UI || {};
  const UI = UI_MOD.ui || {};

  /* ==========================================================================
   * 01. CONSTANTS & SHARED REFERENCES FROM CORE-REGISTRY / I18N / UI
   * ========================================================================== */
  const VERSION = REG.VERSION || '2026.5.19';
  const R2_ICON_VER = REG.R2_ICON_VER || VERSION;
  const API_ORIGIN = REG.API_ORIGIN || 'https://api.guidedpathnoida.in';
  const API_URL = REG.API_URL || (API_ORIGIN + '/api');
  const URLS = REG.URLS || {};
  const OFFICIAL_CHANNELS = REG.OFFICIAL_CHANNELS || [];
  const FACULTY_PROFILES = REG.FACULTY_PROFILES || {};
  const CLASSES = REG.CLASSES || [];
  const WIDGET_PAGES = REG.WIDGET_PAGES || [];
  const WIDGET_ZONES = REG.WIDGET_ZONES || ['TOP', 'MIDDLE', 'BOTTOM'];

  const SK = REG.STORAGE_KEYS || {};
  const SES_TOKEN_KEY = SK.SES_TOKEN_KEY || 'gpn_session_token';
  const SES_USER_KEY = SK.SES_USER_KEY || 'gpn_session_user';
  const SES_CHILD_KEY = SK.SES_CHILD_KEY || 'gpn_active_child_id';
  const BUNDLE_CACHE_KEY = SK.BUNDLE_CACHE_KEY || 'gpn_public_bundle_v6';
  const PUSH_DISMISSED_KEY = SK.PUSH_DISMISSED_KEY || 'gpn_push_prompt_dismissed';

  const t = typeof I18N.t === 'function' ? I18N.t : ((k, fb) => (fb !== undefined ? fb : k));
  const getLang = typeof I18N.getLang === 'function' ? I18N.getLang : (() => 'en');
  const setLang = typeof I18N.setLang === 'function' ? I18N.setLang : (() => {});
  const applyI18nToDom = typeof I18N.applyI18nToDom === 'function' ? I18N.applyI18nToDom : (() => {});
  const renderLangSwitchHtml = typeof I18N.renderLangSwitchHtml === 'function' ? I18N.renderLangSwitchHtml : (() => '');
  const loadLangPack = typeof I18N.loadLangPack === 'function' ? I18N.loadLangPack : (async () => ({}));

  const esc = UI.esc || ((v) => String(v == null ? '' : v));
  const toast = UI.toast || (() => {});
  const openModal = UI.openModal || (() => null);
  const closeModal = UI.closeModal || (() => {});
  const statusBadge = UI.statusBadge || ((s) => esc(s));
  const classOptionsHtml = UI.classOptionsHtml || (() => '');
  const isValidPhone10 = UI.isValidPhone10 || (() => false);
  const cleanPhone10 = UI.cleanPhone10 || (() => '');
  const pwFieldHtml = UI.pwFieldHtml || (() => '');
  const helpIcon = UI.helpIcon || (() => '');
  const r2Icon = UI.r2Icon || (() => '');
  const imgWithFallback = UI.imgWithFallback || (() => '');
  const sweepBrokenImages = UI.sweepBrokenImages || (() => {});

  const resolvePage = UI_MOD.resolvePage || ((p) => String(p || './index.html'));
  const resolveAsset = UI_MOD.resolveAsset || ((p) => String(p || ''));
  const isEmbedMode = UI_MOD.isEmbedMode || (() => false);
  const getToastWrap = UI_MOD.getToastWrap || (() => document.body);
  const openIosInstallGuideModal = UI_MOD.openIosInstallGuideModal || (() => {});
  const markIosInstallTapped = UI_MOD.markIosInstallTapped || (() => {});
  const syncTopbarInstallState = UI_MOD.syncTopbarInstallState || (() => {});
  const syncTopbarActiveState = UI_MOD.syncTopbarActiveState || (() => {});
  const syncTopbarHeightVar = UI_MOD.syncTopbarHeightVar || (() => {});
  const wireGlobalHomeNavigation = UI_MOD.wireGlobalHomeNavigation || (() => {});
  const initDiagonalArrowGuard = UI_MOD.initDiagonalArrowGuard || (() => {});
  const schedulePaintReadyAnimations = UI_MOD.schedulePaintReadyAnimations || (() => {});
  const triggerPaintReadyAnimations = UI_MOD.triggerPaintReadyAnimations || (() => {});
  const initScrollReveal = UI_MOD.initScrollReveal || (() => {});
  const initDatePickers = UI_MOD.initDatePickers || (() => {});
  const backGuard = UI_MOD.backGuard || { init: () => {}, rearm: () => {}, disable: () => {}, enable: () => {}, isArmed: () => false };

  /* ==========================================================================
   * 02. SYNCHRONOUS #gpn_token= CROSS-ORIGIN HANDOFF (Runs BEFORE requireAuth)
   * ========================================================================== */
  function wipeAllScopedData() {
    try {
      sessionStorage.removeItem(SES_CHILD_KEY);
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && (k.indexOf('gpn_cart_') === 0 || k.indexOf('gpn_cache_') === 0)) {
          sessionStorage.removeItem(k);
        }
      }
      for (let j = localStorage.length - 1; j >= 0; j--) {
        const lk = localStorage.key(j);
        if (lk && (lk.indexOf('gpn_cart_') === 0 || lk === SES_CHILD_KEY)) {
          localStorage.removeItem(lk);
        }
      }
    } catch (e) {}
  }

  (function consumeEmbedTokenHashSync() {
    try {
      const h = String(window.location.hash || '');
      if (h.indexOf('gpn_token=') >= 0) {
        const match = h.match(/gpn_token=([^&]+)/);
        if (match && match[1]) {
          const incomingToken = decodeURIComponent(match[1]).trim();
          if (incomingToken) {
            wipeAllScopedData();
            sessionStorage.setItem(SES_TOKEN_KEY, incomingToken);
          }
        }
        const cleanedHash = h.replace(/(^#|&)gpn_token=[^&]*/g, '').replace(/^&/, '#');
        const nextUrl = window.location.pathname + window.location.search + (cleanedHash && cleanedHash !== '#' ? cleanedHash : '');
        window.history.replaceState(null, '', nextUrl);
      }
    } catch (e) {}
  })();

  /* ==========================================================================
   * 03. SESSION STORAGE AUTH ENGINE & SESSION-SCOPED E-STORE CART
   * ========================================================================== */
  const auth = {
    getToken() { return sessionStorage.getItem(SES_TOKEN_KEY) || ''; },
    getUser() {
      try { return JSON.parse(sessionStorage.getItem(SES_USER_KEY) || 'null'); }
      catch (e) { return null; }
    },
    setUser(user) {
      sessionStorage.setItem(SES_USER_KEY, JSON.stringify(user || null));
    },
    setSession(token, user) {
      const prev = auth.getUser();
      if (prev && user && prev.userId && user.userId && prev.userId !== user.userId) {
        wipeAllScopedData();
      }
      sessionStorage.setItem(SES_TOKEN_KEY, token || '');
      sessionStorage.setItem(SES_USER_KEY, JSON.stringify(user || null));
    },
    clearSession() {
      sessionStorage.removeItem(SES_TOKEN_KEY);
      sessionStorage.removeItem(SES_USER_KEY);
      wipeAllScopedData();
    },
    getActiveChildId() {
      return sessionStorage.getItem(SES_CHILD_KEY) || '';
    },
    setActiveChildId(sid) {
      if (sid) sessionStorage.setItem(SES_CHILD_KEY, String(sid));
      else sessionStorage.removeItem(SES_CHILD_KEY);
    },
    async logout(redirectTo) {
      try { await push.unsubscribe({ silent: true }); } catch (e) {}
      try { await badge.clear(); } catch (e) {}
      try { await api('auth.logout', {}, { silentAuthRedirect: true }); } catch (e) {}
      auth.clearSession();
      window.location.href = resolvePage(redirectTo || 'index.html');
    },
    async requireAuth(allowedRoles, opts) {
      opts = opts || {};
      const token = auth.getToken();
      if (!token) {
        window.location.href = resolvePage(opts.loginUrl || 'index.html');
        return null;
      }
      const res = await api('auth.me', {}, { silentAuthRedirect: true });
      if (!res.ok) {
        auth.clearSession();
        window.location.href = resolvePage(opts.loginUrl || 'index.html');
        return null;
      }
      const user = (res.data && res.data.user) ? res.data.user : res.data;
      auth.setSession(token, user);

      if (allowedRoles && allowedRoles.length && !allowedRoles.includes(user.role)) {
        toast('Access restricted for your account role.', 'err');
        if (user.role === 'CUSTOMER') {
          window.location.replace(resolvePage('estore.html#purchases'));
        } else if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(user.role)) {
          window.location.replace(resolvePage('admin.html'));
        } else {
          window.location.replace(resolvePage('portal.html'));
        }
        return null;
      }
      if (user.mustChangePassword) {
        openChangePasswordModal(true);
      }
      return user;
    }
  };

  const cart = {
    _key() {
      const u = auth.getUser();
      return 'gpn_cart_' + (u && u.userId ? u.userId : 'guest');
    },
    get() {
      try {
        const arr = JSON.parse(sessionStorage.getItem(cart._key()) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    },
    set(items) {
      sessionStorage.setItem(cart._key(), JSON.stringify(Array.isArray(items) ? items : []));
      window.dispatchEvent(new CustomEvent('gpn:cartchange', { detail: { count: cart.count() } }));
    },
    add(product, qty) {
      const list = cart.get();
      const pid = String(product.Product_ID || product.productId || '');
      if (!pid) return list;
      const pType = String(product.Product_Type || 'DIGITAL').toUpperCase();
      if (pType === 'AFFILIATE') {
        toast('Partner items open directly on the partner website.', 'warn');
        return list;
      }
      const lockQty1 = pType !== 'PHYSICAL';
      const existing = list.find((x) => x.productId === pid);
      if (existing) {
        existing.qty = lockQty1 ? 1 : Math.min(20, (Number(existing.qty) || 1) + (Number(qty) || 1));
      } else {
        list.push({
          productId: pid,
          name: product.Name || product.name || pid,
          category: product.Category || '',
          productType: pType,
          price: Number(product.Final_Price ?? product.Price ?? 0),
          mrp: Number(product.Price ?? product.Final_Price ?? 0),
          imageUrl: product.Image_URL || URLS.ESTORE_DEFAULT_IMG,
          qty: lockQty1 ? 1 : Math.max(1, Number(qty) || 1)
        });
      }
      cart.set(list);
      return list;
    },
    remove(productId) {
      const list = cart.get().filter((x) => x.productId !== String(productId));
      cart.set(list);
      return list;
    },
    updateQty(productId, qty) {
      const list = cart.get();
      const item = list.find((x) => x.productId === String(productId));
      if (!item) return list;
      if (item.productType !== 'PHYSICAL') { item.qty = 1; }
      else {
        const q = parseInt(qty, 10) || 0;
        if (q <= 0) return cart.remove(productId);
        item.qty = Math.min(20, q);
      }
      cart.set(list);
      return list;
    },
    clear() {
      sessionStorage.removeItem(cart._key());
      window.dispatchEvent(new CustomEvent('gpn:cartchange', { detail: { count: 0 } }));
    },
    count() {
      return cart.get().reduce((sum, x) => sum + (Number(x.qty) || 1), 0);
    },
    subtotal() {
      return cart.get().reduce((sum, x) => sum + ((Number(x.price) || 0) * (Number(x.qty) || 1)), 0);
    }
  };

  /* ==========================================================================
   * 04. CORS-SAFE VPS API CLIENT, BINARY EXAM STREAMING & 0ms PUBLIC BUNDLE
   * ========================================================================== */
  async function api(action, payload, opts) {
    opts = opts || {};
    const body = {
      action: action,
      token: auth.getToken(),
      payload: payload || {}
    };

    try {
      const resp = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body)
      });
      const json = await resp.json();

      if (!json.ok) {
        if (json.code === 'UNAUTHORIZED' && !opts.silentAuthRedirect) {
          auth.clearSession();
          toast('Session expired. Please sign in again.', 'warn');
          setTimeout(() => { window.location.href = resolvePage('index.html'); }, 900);
        } else if (json.code === 'MUST_CHANGE_PASSWORD') {
          openChangePasswordModal(true);
        }
      }
      return json;
    } catch (err) {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        error: 'Network error. Please check your internet connection and retry.'
      };
    }
  }

  /* Binary Streaming Exam Upload (6 / 12 / 18 / 24 MB) with Live Progress */
  const examApi = {
    uploadBinary(blob, opts) {
      opts = opts || {};
      return new Promise((resolve) => {
        const tok = auth.getToken();
        if (!tok) { resolve({ ok: false, error: 'Sign in required.' }); return; }
        const qs = new URLSearchParams();
        if (opts.attemptId) qs.set('attemptId', opts.attemptId);
        if (opts.questionNo) qs.set('questionNo', String(opts.questionNo));
        if (opts.fileName) qs.set('fileName', opts.fileName);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', API_ORIGIN + '/api/exam/upload?' + qs.toString(), true);
        xhr.setRequestHeader('Authorization', 'Bearer ' + tok);
        xhr.setRequestHeader('Content-Type', (blob && blob.type) || 'application/octet-stream');

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && typeof opts.onProgress === 'function') {
            const pct = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
            try { opts.onProgress(pct, ev.loaded, ev.total); } catch (e) {}
          }
        };
        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText || '{}');
            resolve(parsed);
          } catch (e) {
            resolve({ ok: false, error: 'Invalid upload response from server.' });
          }
        };
        xhr.onerror = () => {
          resolve({ ok: false, error: 'Upload failed due to network interruption. Please retry.' });
        };
        xhr.send(blob);
      });
    },
    downloadUrl(attemptId, questionNo) {
      const qs = new URLSearchParams({
        attemptId: String(attemptId || ''),
        token: auth.getToken()
      });
      if (questionNo) qs.set('questionNo', String(questionNo));
      return API_ORIGIN + '/api/exam/download?' + qs.toString();
    },
    paperUrl(testId) {
      const qs = new URLSearchParams({
        testId: String(testId || ''),
        token: auth.getToken()
      });
      return API_ORIGIN + '/api/exam/paper?' + qs.toString();
    }
  };

  let _bootstrapPromise = null;
  function getBootstrap(force) {
    if (!_bootstrapPromise || force) {
      _bootstrapPromise = api('config.public.bootstrap', {}, { silentAuthRedirect: true })
        .then((res) => (res && res.ok && res.data ? res.data : {}))
        .catch(() => ({}));
    }
    return _bootstrapPromise;
  }

  const EMPTY_PUBLIC_BUNDLE = {
    announcements: [],
    banners: [],
    widgets: [],
    counters: [],
    hubs: [],
    onlineChannelsCustomHtml: '',
    footer: {
      brandTitle: '',
      tagline: '',
      copyright: '',
      customHtml: '',
      links: [],
      socials: []
    }
  };

  function getCachedPublicBundle() {
    try {
      const raw = localStorage.getItem(BUNDLE_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return EMPTY_PUBLIC_BUNDLE;
  }

  let _publicBundlePromise = null;
  let _publicBundleFresh = null;

  function getPublicBundle(opts) {
    opts = opts || {};
    const force = Boolean(opts.force);

    if (_publicBundleFresh && !force) {
      if (typeof opts.onFresh === 'function') {
        try { opts.onFresh(_publicBundleFresh, false); } catch (e) {}
      }
      return Promise.resolve(_publicBundleFresh);
    }

    if (!_publicBundlePromise || force) {
      const prevRaw = (() => {
        try { return localStorage.getItem(BUNDLE_CACHE_KEY) || ''; } catch (e) { return ''; }
      })();

      _publicBundlePromise = api('promos.public.bundle', {}, { silentAuthRedirect: true })
        .then((res) => {
          if (res && res.ok && res.data && typeof res.data === 'object') {
            const fresh = res.data;
            _publicBundleFresh = fresh;
            let nextRaw = '';
            try {
              nextRaw = JSON.stringify(fresh);
              localStorage.setItem(BUNDLE_CACHE_KEY, nextRaw);
            } catch (e) {}
            const changed = nextRaw !== prevRaw;
            if (changed) {
              window.dispatchEvent(new CustomEvent('gpn:bundleupdated', { detail: { bundle: fresh } }));
            }
            return { bundle: fresh, changed };
          }
          return { bundle: getCachedPublicBundle(), changed: false };
        })
        .catch(() => ({ bundle: getCachedPublicBundle(), changed: false }));
    }

    return _publicBundlePromise.then((res) => {
      if (typeof opts.onFresh === 'function') {
        try { opts.onFresh(res.bundle, res.changed); } catch (e) {}
      }
      return res.bundle;
    });
  }

  /* ==========================================================================
   * 05. APP ICON BUBBLE (BADGING API) & NATIVE WEB PUSH NOTIFICATION ENGINE
   * ========================================================================== */
  const badge = {
    isSupported() {
      return typeof navigator !== 'undefined' && typeof navigator.setAppBadge === 'function';
    },
    async set(count) {
      const n = Math.max(0, parseInt(count, 10) || 0);
      try {
        if (n > 0 && typeof navigator.setAppBadge === 'function') {
          await navigator.setAppBadge(n);
        } else if (n === 0 && typeof navigator.clearAppBadge === 'function') {
          await navigator.clearAppBadge();
        }
      } catch (e) {}
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'SET_BADGE', count: n });
        }
      } catch (e) {}
      return n;
    },
    async clear() {
      try {
        if (typeof navigator.clearAppBadge === 'function') {
          await navigator.clearAppBadge();
        }
      } catch (e) {}
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_BADGE' });
        }
      } catch (e) {}
    }
  };

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  const push = {
    isSupported() {
      return Boolean(
        typeof window !== 'undefined' &&
        'Notification' in window &&
        'serviceWorker' in navigator &&
        'PushManager' in window
      );
    },
    permission() {
      if (!push.isSupported()) return 'unsupported';
      return Notification.permission || 'default';
    },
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
      const sub = await push.getSubscription();
      return Boolean(sub && push.permission() === 'granted');
    },
    async subscribe(opts) {
      opts = opts || {};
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

      if (!auth.getToken()) {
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
        const boot = await getBootstrap();
        vapidKey = String((boot && boot.vapidPublicKey) || '').trim();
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
          toast(
            isHi ? 'ऐप नोटिफिकेशन चालू हो गए हैं!' : 'App notifications & icon badges enabled!',
            'ok'
          );
        }
        window.dispatchEvent(new CustomEvent('gpn:pushchange', { detail: { subscribed: true } }));
        return { ok: true, subscription: subJson };
      } catch (err) {
        if (!opts.silent) toast('Could not activate notifications: ' + err.message, 'err');
        return { ok: false, error: err.message };
      }
    },
    async unsubscribe(opts) {
      opts = opts || {};
      try {
        const sub = await push.getSubscription();
        if (sub) {
          const ep = sub.endpoint;
          if (auth.getToken() && ep) {
            await api('push.unsubscribe', { endpoint: ep }, { silentAuthRedirect: true });
          }
          await sub.unsubscribe();
        }
        if (!opts.silent) toast('App notifications paused on this device.', 'info');
        window.dispatchEvent(new CustomEvent('gpn:pushchange', { detail: { subscribed: false } }));
        return { ok: true };
      } catch (e) {
        return { ok: false };
      }
    },
    async toggle() {
      const active = await push.isSubscribed();
      if (active) return push.unsubscribe();
      return push.subscribe();
    },
    async renderPromptBar(hostEl) {
      if (!hostEl || !auth.getToken() || !push.isSupported()) return;
      if (push.permission() === 'denied') return;
      try { if (localStorage.getItem(PUSH_DISMISSED_KEY) === '1') return; } catch (e) {}
      if (await push.isSubscribed()) return;

      const isHi = getLang() === 'hi';
      hostEl.innerHTML =
        '<div class="gpn-alert gpn-between" id="gpnPushPromptBar" style="margin-bottom:12px">' +
          '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
            r2Icon(URLS.ICON_ANNOUNCEMENTS, 'icon-announcements', 'gpn-r2-ico-xs') +
            '<span style="font-size:0.84rem">' +
              (isHi
                ? '<strong>परीक्षा व परिणाम अलर्ट चालू करें</strong> — लाइव टेस्ट, रिज़ल्ट और नोटिस सीधे मोबाइल पर पाएं।'
                : '<strong>Turn on Exam & Result Alerts</strong> — get live exam windows, results & notices on your device.') +
            '</span>' +
          '</div>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-special gpn-btn-xs" id="btnGpnEnablePush">' + (isHi ? 'चालू करें' : 'Allow Alerts') + '</button>' +
            '<button type="button" class="gpn-btn gpn-btn-ghost gpn-btn-xs" id="btnGpnDismissPush" aria-label="Dismiss">✕</button>' +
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
   * 06. GOOGLE IDENTITY SERVICES (STAFF / ESTORE / STUDENT / PARENT) & RAZORPAY
   * ========================================================================== */
  let _gisLoadPromise = null;
  function loadGisScript() {
    if (global.google && global.google.accounts && global.google.accounts.id) {
      return Promise.resolve(true);
    }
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
      return /CriOS/i.test(ua) && (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1));
    } catch (e) { return false; }
  }

  async function renderGoogleButton(container, opts) {
    opts = opts || {};
    const intent = String(opts.intent || '').toUpperCase();
    if (!['STAFF', 'ESTORE', 'STUDENT', 'PARENT'].includes(intent)) {
      throw new Error('Google Sign-In intent must be STAFF, ESTORE, STUDENT, or PARENT.');
    }
    const el = (typeof container === 'string') ? document.getElementById(container) : container;
    if (!el) return { ok: false };

    const boot = await getBootstrap();
    const clientId = String(boot.googleClientId || '').trim();
    if (!clientId) {
      el.innerHTML =
        '<div class="gpn-alert gpn-alert-warn" style="margin:0;font-size:0.82rem">' +
        'Google Sign-In is not configured yet (missing GOOGLE_OAUTH_CLIENT_ID in backend).</div>';
      return { ok: false, reason: 'MISSING_CLIENT_ID' };
    }

    try {
      await loadGisScript();
      el.innerHTML = '';

      /* OBS-09 iPad Chrome WKWebView Guard:
       * Disable FedCM prompt auto-hijack and pin ux_mode: 'popup' + itp_support: true
       * so Google Identity Services does not trip WKWebView origin_mismatch loops. */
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
            intent: intent,
            phone: opts.phone || ''
          }, { silentAuthRedirect: true });

          if (!res.ok) {
            if (opts.onError) opts.onError(res.error || 'Google Sign-In failed.', res);
            else toast(res.error || 'Google Sign-In failed.', 'err');
            return;
          }
          if (res.data && (res.data.needsDisambiguation || res.data.needsPasswordVerification || !res.data.token)) {
            if (opts.onSuccess) opts.onSuccess(res.data, rawIdToken);
            return;
          }
          auth.setSession(res.data.token, res.data.user);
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

      /* OBS-09 Helpful iPad Chrome Fallback Note if Apple WKWebView blocks third-party popup origin */
      if (isIosChromeBrowser()) {
        const note = document.createElement('div');
        note.className = 'gpn-muted';
        note.style.cssText = 'font-size:0.74rem;margin-top:6px;text-align:center;line-height:1.4';
        note.textContent = 'Using iPad Chrome? If Google shows an origin popup warning, use ID/Mobile + Password below or open in Safari.';
        el.appendChild(note);
      }

      return { ok: true };
    } catch (err) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err" style="margin:0;font-size:0.82rem">' + esc(err.message) + '</div>';
      return { ok: false };
    }
  }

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

  async function startRazorpayCheckout(orderPayload, callbacks) {
    callbacks = callbacks || {};
    const user = auth.getUser();
    if (!auth.getToken() || !user) {
      toast('Please sign in before making a payment.', 'warn');
      return { ok: false, code: 'UNAUTHORIZED' };
    }

    if (callbacks.onStatus) callbacks.onStatus('Creating secure server order...');
    const createRes = await api('payments.razorpay.createOrder', orderPayload);
    if (!createRes.ok) {
      toast(createRes.error || 'Could not initialize payment order.', 'err');
      if (callbacks.onError) callbacks.onError(createRes);
      return createRes;
    }

    const od = createRes.data || {};
    const keyId = od.razorpayKeyId || od.keyId || (await getBootstrap()).razorpayKeyId;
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
          if (verRes.ok) {
            toast('Payment verified & confirmed!', 'ok');
            if (callbacks.onSuccess) callbacks.onSuccess(verRes.data, od);
          } else {
            toast(verRes.error || 'Payment verification pending. Please check receipts shortly.', 'warn');
            if (callbacks.onError) callbacks.onError(verRes);
          }
          resolve(verRes);
        }
      });
      rzp.on('payment.failed', (failEvt) => {
        const msg = (failEvt && failEvt.error && failEvt.error.description) || 'Payment failed.';
        toast(msg, 'err');
        if (callbacks.onError) callbacks.onError({ ok: false, error: msg });
        resolve({ ok: false, error: msg });
      });
      rzp.open();
    });
  }

  /* ==========================================================================
   * 07. PASSWORD (LOOP-FIXED), PROFILE, REPORT MODALS & SUPPORT WIDGET
   * ========================================================================== */
  function applyFreshPasswordSession(res) {
    const freshToken = (res && res.data && res.data.token) ? res.data.token : auth.getToken();
    const freshUser = (res && res.data && res.data.user)
      ? Object.assign({}, auth.getUser() || {}, res.data.user)
      : Object.assign({}, auth.getUser() || {});
    freshUser.mustChangePassword = false;
    freshUser.hasDirectPassword = true;
    auth.setSession(freshToken, freshUser);
  }

  function openChangePasswordModal(forced, opts) {
    opts = opts || {};
    const skipCurrent = Boolean(opts.skipCurrent);
    const note = forced
      ? '<div class="gpn-alert gpn-alert-warn"><strong>First-Login Security Check:</strong> Please set your personal password (minimum 8 characters) to continue. Your temporary code will be permanently erased once updated.</div>'
      : (skipCurrent
        ? '<p class="gpn-muted">Set a direct password (minimum 8 characters) so you can also sign in with your Student ID anytime.</p>'
        : '<p class="gpn-muted">Choose a strong personal password of at least 8 characters.</p>');

    const html =
      note +
      '<form id="gpnChangePwForm">' +
        (skipCurrent ? '' : pwFieldHtml('gpnCurPw', 'Current / Temporary Password', 'Enter current password', { autocomplete: 'current-password' })) +
        pwFieldHtml('gpnNewPw', 'New Password (min 8 chars)', 'Create a strong password', { mt: !skipCurrent, minlength: 8, autocomplete: 'new-password' }) +
        pwFieldHtml('gpnConfPw', 'Confirm New Password', 'Re-enter new password', { mt: true, minlength: 8, autocomplete: 'new-password' }) +
        '<div id="gpnPwErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:600"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnPwSubmitBtn">' + esc(t('update_password', 'Update Password')) + '</button>' +
          (forced ? '<button type="button" class="gpn-btn gpn-btn-danger" id="gpnPwLogoutBtn">' + esc(t('logout', 'Logout')) + '</button>' : '') +
        '</div>' +
      '</form>';

    openModal(forced ? 'Set New Password Required' : 'Change Password', html, { locked: Boolean(forced), size: 'sm' });

    const logoutBtn = document.getElementById('gpnPwLogoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => auth.logout());

    document.getElementById('gpnChangePwForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const curEl = document.getElementById('gpnCurPw');
      const cur = curEl ? curEl.value : '';
      const nw = document.getElementById('gpnNewPw').value;
      const cf = document.getElementById('gpnConfPw').value;
      const errEl = document.getElementById('gpnPwErr');
      errEl.textContent = '';

      if (nw.length < 8) { errEl.textContent = 'New password must be at least 8 characters.'; return; }
      if (nw !== cf) { errEl.textContent = 'New password and confirmation do not match.'; return; }

      const btn = document.getElementById('gpnPwSubmitBtn');
      btn.disabled = true;
      btn.textContent = 'Updating...';

      const res = await api('auth.password.change', { currentPassword: cur, newPassword: nw });
      btn.disabled = false;
      btn.textContent = t('update_password', 'Update Password');

      if (!res.ok) {
        errEl.textContent = res.error || 'Could not update password.';
        return;
      }

      /* CRITICAL FIX: Persist fresh JWT (mustChangePassword: false) returned by VPS */
      applyFreshPasswordSession(res);
      closeModal(true);
      toast('Password updated successfully!', 'ok');
      if (forced) window.location.reload();
    });
  }

  function openProfileModal(opts) {
    opts = opts || {};
    const user = auth.getUser();
    if (!user) { toast('Please sign in first.', 'warn'); return; }

    const role = String(user.role || '').toUpperCase();
    const isGoogle = String(user.authMethod || '').toUpperCase() === 'GOOGLE' || String(user.authMethod || '').toUpperCase() === 'GOOGLE_LINKED_SWITCH';
    const isStudent = role === 'STUDENT';
    const isParent = role === 'PARENT';
    const isCustomer = role === 'CUSTOMER';
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(role);
    const activeTab = opts.tab === 'password' ? 'password' : 'contact';
    const shownName = user.fullName || user.displayName || user.name || user.userId;

    const contactFields =
      '<div class="gpn-alert" style="margin-bottom:12px">' +
        '<strong>' + esc(shownName) + '</strong> (' + esc(user.userId) + ') &middot; ' + statusBadge(role) +
        (user.className ? ' &middot; <span class="gpn-badge gpn-badge-info">' + esc(user.className) + '</span>' : '') +
      '</div>' +
      (isStudent
        ? '<p class="gpn-muted" style="margin-top:0">You can update your own Student Email. Parent Mobile stays protected and can be changed only via the Parent Portal or GPN Admin.</p>'
        : '') +
      '<form id="gpnProfContactForm">' +
        (isCustomer || isStaff
          ? '<div class="gpn-field"><label>' + (isCustomer ? 'Full Name' : 'Display Name') + '</label><input class="gpn-input" id="gpnProfName" value="' + esc(shownName || '') + '" required></div>'
          : '') +
        (isCustomer
          ? '<div class="gpn-field gpn-mt-sm"><label>Class / Target</label><select class="gpn-select" id="gpnProfClass" required>' +
              classOptionsHtml(user.className || '', { placeholder: 'Select Class or Parent / General', includeParentGeneral: true }) +
            '</select></div>'
          : '') +
        '<div class="gpn-field gpn-mt-sm"><label>' + (isStudent ? 'Student Email' : 'Email Address') + '</label>' +
          '<input class="gpn-input" type="email" id="gpnProfEmail" value="' + esc(user.email || '') + '" placeholder="name@example.com"></div>' +
        ((isParent || isCustomer || isStaff)
          ? '<div class="gpn-field gpn-mt-sm"><label>10-Digit Mobile Number</label>' +
            '<input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="gpnProfPhone" value="' + esc(user.phone || '') + '" placeholder="e.g. 9876543210"' + (isParent ? ' required' : '') + '></div>'
          : '') +
        (isParent && !isGoogle
          ? pwFieldHtml('gpnProfCurPw', 'Current Password (to confirm contact changes)', 'Enter current password', { mt: true, autocomplete: 'current-password' })
          : '') +
        '<div id="gpnProfErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:600"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnProfSaveBtn">' + esc(t('save_changes', 'Save Changes')) + '</button>' +
        '</div>' +
      '</form>' +
      '<hr class="gpn-divider">' +
      '<div class="gpn-between">' +
        '<div>' +
          '<div style="font-weight:700;color:var(--gpn-cyan-bright);font-size:0.88rem">Device Notifications &amp; App Icon Badge</div>' +
          '<div class="gpn-muted" id="gpnProfPushStatus" style="font-size:0.79rem">Checking status...</div>' +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnProfPushBtn">Enable Alerts</button>' +
      '</div>';

    const pwNoCurrent = isGoogle || user.hasDirectPassword === false;
    const pwPanel =
      '<form id="gpnProfPwForm">' +
        (pwNoCurrent
          ? '<div class="gpn-alert">Setting a direct password lets you sign in with your ID + Password anytime.</div>'
          : pwFieldHtml('gpnProfOldPw', 'Current Password', 'Enter current password', { autocomplete: 'current-password' })) +
        pwFieldHtml('gpnProfNewPw', 'New Password (min 8 chars)', 'At least 8 characters', { mt: !pwNoCurrent, minlength: 8, autocomplete: 'new-password' }) +
        pwFieldHtml('gpnProfConfPw', 'Confirm New Password', 'Re-enter new password', { mt: true, minlength: 8, autocomplete: 'new-password' }) +
        '<div id="gpnProfPwErr" class="gpn-muted gpn-mt-sm" style="color:#FCA5A5;font-weight:600"></div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-primary" id="gpnProfPwBtn">' + esc(t('update_password', 'Update Password')) + '</button>' +
        '</div>' +
      '</form>';

    const body =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'contact' ? 'active' : '') + '" data-proftab="contact">' + r2Icon(URLS.ICON_PROFILE, 'icon-profile', 'gpn-r2-ico-xs') + ' ' + esc(t('tab_contact', 'Contact & Profile')) + '</button>' +
        '<button type="button" class="gpn-tab-btn ' + (activeTab === 'password' ? 'active' : '') + '" data-proftab="password">' + r2Icon(URLS.ICON_INFO_PRIVACY, 'info-privacy', 'gpn-r2-ico-xs') + ' ' + esc(t('tab_password', 'Change Password')) + '</button>' +
        helpIcon('profile') +
      '</div>' +
      '<div id="gpnProfTabContact" class="' + (activeTab === 'contact' ? '' : 'gpn-hidden') + '">' + contactFields + '</div>' +
      '<div id="gpnProfTabPassword" class="' + (activeTab === 'password' ? '' : 'gpn-hidden') + '">' + pwPanel + '</div>';

    const titleText = t('profile_title', 'My Profile & Security');
    openModal(titleText, body, {
      titleHtml: r2Icon(URLS.ICON_PROFILE, 'icon-profile', 'gpn-r2-ico-sm') + '<span>' + esc(titleText) + '</span>',
      size: 'sm'
    });

    const pStEl = document.getElementById('gpnProfPushStatus');
    const pBtnEl = document.getElementById('gpnProfPushBtn');
    async function refreshPushBox() {
      if (!pStEl || !pBtnEl) return;
      if (!push.isSupported()) {
        pStEl.textContent = pwa.isIOS() && !pwa.isStandalone()
          ? 'Install app to Home Screen first to enable iPhone/iPad alerts.'
          : 'Not supported on this browser.';
        pBtnEl.textContent = pwa.isIOS() && !pwa.isStandalone() ? 'How to Install' : 'Unavailable';
        pBtnEl.disabled = !(pwa.isIOS() && !pwa.isStandalone());
        return;
      }
      const subbed = await push.isSubscribed();
      if (subbed) {
        pStEl.innerHTML = '<span class="gpn-txt-ok">Active on this device</span>';
        pBtnEl.textContent = 'Turn Off';
      } else if (push.permission() === 'denied') {
        pStEl.innerHTML = '<span class="gpn-txt-err">Blocked in browser Site Settings</span>';
        pBtnEl.textContent = 'Blocked';
        pBtnEl.disabled = true;
      } else {
        pStEl.textContent = 'Off — tap to receive live exam & result alerts.';
        pBtnEl.textContent = 'Enable Alerts';
      }
    }
    refreshPushBox();
    if (pBtnEl) {
      pBtnEl.addEventListener('click', async () => {
        pBtnEl.disabled = true;
        await push.toggle();
        pBtnEl.disabled = false;
        refreshPushBox();
      });
    }

    document.querySelectorAll('[data-proftab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.proftab;
        document.querySelectorAll('[data-proftab]').forEach((b) => b.classList.toggle('active', b.dataset.proftab === target));
        document.getElementById('gpnProfTabContact').classList.toggle('gpn-hidden', target !== 'contact');
        document.getElementById('gpnProfTabPassword').classList.toggle('gpn-hidden', target !== 'password');
      });
    });

    const cForm = document.getElementById('gpnProfContactForm');
    if (cForm) {
      cForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('gpnProfErr');
        errEl.textContent = '';

        const payload = {};
        const nameEl = document.getElementById('gpnProfName');
        const clsEl = document.getElementById('gpnProfClass');
        const emailEl = document.getElementById('gpnProfEmail');
        const phoneEl = document.getElementById('gpnProfPhone');
        const curPwEl = document.getElementById('gpnProfCurPw');

        if (nameEl) {
          if (isCustomer) payload.fullName = nameEl.value.trim();
          else payload.displayName = nameEl.value.trim();
        }
        if (clsEl) payload.className = clsEl.value.trim();
        if (emailEl) payload.email = emailEl.value.trim();
        if (phoneEl) {
          const ph = phoneEl.value.trim();
          if (ph && !isValidPhone10(ph)) {
            errEl.textContent = 'Please enter a valid 10-digit Indian mobile number (starts with 6-9).';
            return;
          }
          if (ph) payload.phone = cleanPhone10(ph);
        }
        if (curPwEl) payload.currentPassword = curPwEl.value;

        const btn = document.getElementById('gpnProfSaveBtn');
        btn.disabled = true;
        btn.textContent = 'Saving...';
        const res = await api('auth.profile.update', payload);
        btn.disabled = false;
        btn.textContent = t('save_changes', 'Save Changes');

        if (!res.ok) {
          errEl.textContent = res.error || 'Could not update profile.';
          return;
        }
        const u = auth.getUser();
        if (u) {
          if (res.data && res.data.user) {
            Object.assign(u, res.data.user);
          } else {
            if (res.data.email !== undefined) u.email = res.data.email;
            if (res.data.phone !== undefined) u.phone = res.data.phone;
            if (res.data.displayName) {
              u.displayName = res.data.displayName;
              u.fullName = res.data.displayName;
            }
          }
          auth.setSession(auth.getToken(), u);
        }
        toast('Profile updated successfully!', 'ok');
        closeModal(true);
        if (opts.onUpdated) opts.onUpdated(res.data);
      });
    }

    const pForm = document.getElementById('gpnProfPwForm');
    if (pForm) {
      pForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('gpnProfPwErr');
        errEl.textContent = '';
        const oldEl = document.getElementById('gpnProfOldPw');
        const cur = oldEl ? oldEl.value : '';
        const nw = document.getElementById('gpnProfNewPw').value;
        const cf = document.getElementById('gpnProfConfPw').value;

        if (nw.length < 8) { errEl.textContent = 'New password must be at least 8 characters.'; return; }
        if (nw !== cf) { errEl.textContent = 'Passwords do not match.'; return; }

        const btn = document.getElementById('gpnProfPwBtn');
        btn.disabled = true;
        btn.textContent = 'Updating...';
        const res = await api('auth.password.change', { currentPassword: cur, newPassword: nw });
        btn.disabled = false;
        btn.textContent = t('update_password', 'Update Password');

        if (!res.ok) {
          errEl.textContent = res.error || 'Could not update password.';
          return;
        }
        applyFreshPasswordSession(res);
        toast('Password updated successfully!', 'ok');
        closeModal(true);
      });
    }
  }

  function openReportErrorModal(pageName, tabName) {
    const html =
      '<p class="gpn-muted" style="margin-top:0">Facing a display issue, wrong data, or broken button? Send a quick note directly to Guided Path Noida support.</p>' +
      '<form id="gpnErrRepForm">' +
        '<div class="gpn-field"><label>Page / Section</label><input class="gpn-input" id="gpnErrPage" value="' + esc((pageName || document.title) + ' — ' + (tabName || 'General')) + '" readonly></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Describe what happened</label><textarea class="gpn-textarea" id="gpnErrDesc" required minlength="5" placeholder="Briefly describe what you tapped and what went wrong..."></textarea></div>' +
        '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block" id="gpnErrSendBtn">' + esc(t('submit_report', 'Submit Report')) + '</button></div>' +
      '</form>';

    const titleText = t('report_issue_title', 'Report an Issue');
    openModal(titleText, html, {
      titleHtml: r2Icon(URLS.ICON_ERROR_REPORTS, 'icon-error-reports', 'gpn-r2-ico-sm') + '<span>' + esc(titleText) + '</span>',
      size: 'sm',
      centeredZoom: true
    });

    document.getElementById('gpnErrRepForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const desc = document.getElementById('gpnErrDesc').value.trim();
      const btn = document.getElementById('gpnErrSendBtn');
      btn.disabled = true;
      btn.textContent = 'Sending...';

      const res = await api('report.error', {
        page: pageName || document.title,
        tab: tabName || 'General',
        description: desc,
        device: navigator.userAgent
      }, { silentAuthRedirect: true });

      btn.disabled = false;
      btn.textContent = t('submit_report', 'Submit Report');
      if (res.ok) {
        closeModal(true);
        toast('Report ' + (res.data.reportId || '') + ' logged for GPN Support.', 'ok');
      } else {
        toast(res.error || 'Could not send report. Please retry.', 'err');
      }
    });
  }

  async function initSupportWidget() {
    if (!auth.getToken()) return;
    const res = await api('auth.supportContacts', {}, { silentAuthRedirect: true });
    if (!res.ok || !res.data || !Array.isArray(res.data.contacts)) return;

    const existing = document.getElementById('gpnWaFab');
    if (existing) existing.remove();

    const waIconUrl = typeof REG.r2SocialUrl === 'function'
      ? REG.r2SocialUrl('whatsapp.png')
      : ((URLS.SOCIAL_ICON_BASE || '') + 'whatsapp.png');

    const btn = document.createElement('button');
    btn.id = 'gpnWaFab';
    btn.className = 'gpn-wa-fab gpn-no-print';
    btn.type = 'button';
    btn.innerHTML = imgWithFallback(waIconUrl, 'whatsapp', 'WhatsApp', 'gpn-btn-ico-img') + '<span>WhatsApp Support</span>';
    btn.addEventListener('click', () => {
      const items = res.data.contacts.map((c) =>
        '<div class="gpn-card" style="margin-bottom:10px">' +
          '<div style="font-weight:700;color:var(--gpn-cyan-bright)">' + esc(c.fullName || c.displayName) + '</div>' +
          '<div class="gpn-muted" style="font-size:0.8rem">' + esc(c.displayName) + ' &middot; ' + esc(c.email || '') + '</div>' +
          '<div class="gpn-btn-pair gpn-mt-sm">' +
            '<a class="gpn-btn gpn-btn-ok gpn-btn-sm" target="_blank" rel="noopener noreferrer" href="' + esc(c.whatsappUrl) + '">Chat on WhatsApp</a>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(resolvePage('digital/#about')) + '">About Faculty</a>' +
          '</div>' +
        '</div>'
      ).join('');
      openModal('Guided Path Noida Support', items, { size: 'sm', centeredZoom: true });
    });
    document.body.appendChild(btn);
    sweepBrokenImages(btn);
  }

  /* ==========================================================================
   * 08. PWA INSTALL MANAGER & SERVICE WORKER REGISTRATION
   * ========================================================================== */
  let _deferredInstallPrompt = null;

  function isAppleTouchDevice() {
    try {
      const ua = String(navigator.userAgent || '');
      if (/iPad|iPhone|iPod/i.test(ua) && !window.MSStream) return true;
      if (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1) return true;
    } catch (e) {}
    return false;
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredInstallPrompt = e;
    syncTopbarInstallState();
    window.dispatchEvent(new CustomEvent('gpn:installready'));
  });

  window.addEventListener('appinstalled', () => {
    _deferredInstallPrompt = null;
    syncTopbarInstallState();
    window.dispatchEvent(new CustomEvent('gpn:appinstalled'));
  });

  const pwa = {
    isStandalone() {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    },
    isIOS() {
      return isAppleTouchDevice();
    },
    hasNativePrompt() {
      return Boolean(_deferredInstallPrompt);
    },
    canInstall() {
      if (pwa.isStandalone()) return false;
      if (_deferredInstallPrompt) return true;
      return isAppleTouchDevice();
    },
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
            const wrap = getToastWrap();
            const el = document.createElement('div');
            el.className = 'gpn-toast ok';
            el.style.cursor = 'pointer';
            el.textContent = 'New GPN Central HUB update ready — Tap to refresh';
            el.addEventListener('click', () => {
              try { nw.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
              window.location.reload();
            });
            wrap.appendChild(el);
          }
        });
      });
    }).catch(() => {});
  }

  /* ==========================================================================
   * 09. LIFECYCLE BOOTSTRAP HOOKS
   * ========================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    applyI18nToDom(document);
    initDiagonalArrowGuard();
    sweepBrokenImages(document);
    wireGlobalHomeNavigation();
    syncTopbarActiveState();
    syncTopbarInstallState();
    syncTopbarHeightVar();
    schedulePaintReadyAnimations();
    initScrollReveal(document);
    initDatePickers(document);
    backGuard.init();
    badge.clear();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      badge.clear();
    }
  });

  window.addEventListener('load', () => {
    sweepBrokenImages(document);
    syncTopbarInstallState();
    syncTopbarHeightVar();
    triggerPaintReadyAnimations();
    registerSW();
  });

  /* ==========================================================================
   * 10. EXPORT FULL BACKWARDS-COMPATIBLE GLOBAL GPN NAMESPACE
   * ========================================================================== */
  global.GPN = {
    VERSION,
    R2_ICON_VER,
    API_ORIGIN,
    API_URL,
    URLS,
    OFFICIAL_CHANNELS,
    FACULTY_PROFILES,
    CLASSES,
    WIDGET_PAGES,
    WIDGET_ZONES,

    /* Central R2 & 16-Badge Registry Helpers */
    r2Url: REG.r2Url,
    r2IconUrl: REG.r2IconUrl,
    r2TopbarUrl: REG.r2TopbarUrl,
    r2BadgeUrl: REG.r2BadgeUrl,
    r2SocialUrl: REG.r2SocialUrl,
    r2AdminPhotoUrl: REG.r2AdminPhotoUrl,
    BADGE_TIERS: REG.BADGE_TIERS,
    BADGE_PHILOSOPHY: REG.BADGE_PHILOSOPHY,
    BADGES_MASTER: REG.BADGES_MASTER,
    BADGES_BY_KEY: REG.BADGES_BY_KEY,
    getBadgeMeta: REG.getBadgeMeta,
    mergeBadgeCatalog: REG.mergeBadgeCatalog,
    enrichEarnedBadge: REG.enrichEarnedBadge,
    badges: {
      TIERS: REG.BADGE_TIERS,
      PHILOSOPHY: REG.BADGE_PHILOSOPHY,
      MASTER: REG.BADGES_MASTER,
      BY_KEY: REG.BADGES_BY_KEY,
      getMeta: REG.getBadgeMeta,
      mergeCatalog: REG.mergeBadgeCatalog,
      enrichEarned: REG.enrichEarnedBadge
    },

    /* API, Auth, Cart, Push & Badging */
    api,
    examApi,
    getBootstrap,
    getPublicBundle,
    getCachedPublicBundle,
    auth,
    cart,
    push,
    badge,
    google: { renderButton: renderGoogleButton },
    payments: { startCheckout: startRazorpayCheckout },

    /* Bilingual i18n */
    i18n: {
      getLang,
      setLang,
      t,
      apply: applyI18nToDom,
      switchHtml: renderLangSwitchHtml,
      loadPack: loadLangPack
    },
    t,

    /* PWA, Navigation, Widgets & UI */
    pwa,
    backGuard,
    isEmbedMode,
    resolveAsset,
    resolvePage,
    renderTopbar: UI_MOD.renderTopbar,
    syncTopbarHeightVar,
    initWidgets: UI_MOD.initWidgets,
    injectHtmlWithScripts: UI_MOD.injectHtmlWithScripts,
    ui: UI,
    openProfileModal,
    openChangePasswordModal,
    openReportErrorModal,
    initSupportWidget,
    initMarquee: UI_MOD.initMarquee,
    initFooter: UI_MOD.initFooter,
    hydrateDynamicSocials: UI_MOD.hydrateDynamicSocials,
    initScrollReveal,
    initDatePickers,
    registerSW
  };
})(window);
