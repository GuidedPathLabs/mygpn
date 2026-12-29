/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/assets/core-api.js
 * Role: Pass 2 (File 4B) — Runtime VPS API Client, Exam Binary Streaming,
 *       Auth (#gpn_token= / requireAuth), Session-Scoped E-Store Cart,
 *       0ms Public Bundle Cache, Array-Capable Module Loader, Lifecycle
 *       Bootstrap Hooks, and Full Backwards-Compatible window.GPN Assembly.
 * Requires: core-urls.js, core-badges.js, core-i18n.js, core-ui-utils.js,
 *           core-ui.js, core-modals.js, core-shell-fx.js, core-shell.js,
 *           core-services.js
 * Exposes:  window.GPN, window.GPN_MODULES
 * ============================================================================ */

(function (global) {
  'use strict';

  const MAN = global.GPN_MANIFEST || {};
  const U = global.GPN_URLS || global.GPN_REGISTRY || {};
  const B = global.GPN_BADGES || global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};
  const UI_MOD = global.GPN_UI || {};
  const MODALS = global.GPN_MODALS || {};
  const SHELL = global.GPN_SHELL || {};
  const SVC = global.GPN_SERVICES || {};
  const UI = UI_MOD.ui || {};

  /* ==========================================================================
   * 01. CONSTANTS & SHARED REFERENCES
   * ========================================================================== */
  const VERSION = String(MAN.APP_VERSION || MAN.VERSION || U.VERSION || '2026.6.0');
  const R2_ICON_VER = String(MAN.R2_ICON_VER || U.R2_ICON_VER || VERSION);
  const API_ORIGIN = U.API_ORIGIN || 'https://api.guidedpathnoida.in';
  const API_URL = U.API_URL || (API_ORIGIN + '/api');
  const URLS = U.URLS || {};
  const SK = U.STORAGE_KEYS || {};

  const SES_TOKEN_KEY = SK.SES_TOKEN_KEY || 'gpn_session_token';
  const SES_USER_KEY = SK.SES_USER_KEY || 'gpn_session_user';
  const SES_CHILD_KEY = SK.SES_CHILD_KEY || 'gpn_active_child_id';
  const BUNDLE_CACHE_KEY = SK.BUNDLE_CACHE_KEY || 'gpn_public_bundle_v6';

  const noop = () => {};
  const asyncNoop = async () => ({ ok: false });

  const t = typeof I18N.t === 'function' ? I18N.t : ((k, fb) => (fb !== undefined ? fb : k));
  const getLang = typeof I18N.getLang === 'function' ? I18N.getLang : (() => 'en');
  const setLang = typeof I18N.setLang === 'function' ? I18N.setLang : noop;
  const applyI18nToDom = typeof I18N.applyI18nToDom === 'function' ? I18N.applyI18nToDom : noop;
  const renderLangSwitchHtml = typeof I18N.renderLangSwitchHtml === 'function' ? I18N.renderLangSwitchHtml : (() => '');
  const loadLangPack = typeof I18N.loadLangPack === 'function' ? I18N.loadLangPack : (async () => ({}));

  const toast = UI.toast || noop;
  const sweepBrokenImages = UI.sweepBrokenImages || noop;

  const resolvePage = U.resolvePage || UI_MOD.resolvePage || ((p) => String(p || './index.html'));
  const resolveAsset = U.resolveAsset || UI_MOD.resolveAsset || ((p) => String(p || ''));
  const isEmbedMode = U.isEmbedMode || UI_MOD.isEmbedMode || (() => false);
  const hydrateAssets = U.hydrateAssets || noop;
  const initDatePickers = UI_MOD.initDatePickers || noop;

  const callModal = (fn, a, b) => {
    const mod = global.GPN_MODALS || MODALS;
    if (mod && typeof mod[fn] === 'function') return mod[fn](a, b);
    if (typeof UI_MOD[fn] === 'function') return UI_MOD[fn](a, b);
    return undefined;
  };
  const openChangePasswordModal = (f, o) => callModal('openChangePasswordModal', f, o);
  const openProfileModal = (o) => callModal('openProfileModal', o);
  const openReportErrorModal = (p, tb) => callModal('openReportErrorModal', p, tb);

  const syncTopbarInstallState = SHELL.syncTopbarInstallState || noop;
  const syncTopbarActiveState = SHELL.syncTopbarActiveState || noop;
  const syncTopbarHeightVar = SHELL.syncTopbarHeightVar || noop;
  const wireGlobalHomeNavigation = SHELL.wireGlobalHomeNavigation || noop;
  const initDiagonalArrowGuard = SHELL.initDiagonalArrowGuard || noop;
  const schedulePaintReadyAnimations = SHELL.schedulePaintReadyAnimations || noop;
  const triggerPaintReadyAnimations = SHELL.triggerPaintReadyAnimations || noop;
  const initScrollReveal = SHELL.initScrollReveal || noop;
  const initStandaloneBackBar = SHELL.initStandaloneBackBar || noop;
  const backGuard = SHELL.backGuard || {
    init: noop,
    rearm: noop,
    disable: noop,
    enable: noop,
    isArmed: () => false
  };

  const badge = SVC.badge || { isSupported: () => false, set: async () => 0, clear: asyncNoop };
  const push = SVC.push || {
    isSupported: () => false,
    permission: () => 'unsupported',
    getSubscription: async () => null,
    isSubscribed: async () => false,
    subscribe: asyncNoop,
    unsubscribe: asyncNoop,
    toggle: asyncNoop,
    renderPromptBar: asyncNoop
  };
  const pwa = SVC.pwa || {
    isStandalone: () => false,
    isIOS: () => false,
    hasNativePrompt: () => false,
    canInstall: () => false,
    syncUI: syncTopbarInstallState,
    promptInstall: async () => false
  };
  const renderGoogleButton = SVC.renderGoogleButton || asyncNoop;
  const startRazorpayCheckout = SVC.startRazorpayCheckout || asyncNoop;
  const registerSW = SVC.registerSW || noop;

  /* ==========================================================================
   * 02. SYNCHRONOUS #gpn_token= CROSS-ORIGIN HANDOFF (RUNS BEFORE requireAuth)
   * ========================================================================== */
  function wipeAllScopedData() {
    try {
      sessionStorage.removeItem(SES_CHILD_KEY);
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && (k.startsWith('gpn_cart_') || k.startsWith('gpn_cache_'))) {
          sessionStorage.removeItem(k);
        }
      }
      for (let j = localStorage.length - 1; j >= 0; j--) {
        const lk = localStorage.key(j);
        if (lk && (lk.startsWith('gpn_cart_') || lk === SES_CHILD_KEY)) {
          localStorage.removeItem(lk);
        }
      }
    } catch (e) {}
  }

  (function consumeEmbedTokenHashSync() {
    try {
      const h = String(global.location.hash || '');
      if (h.indexOf('gpn_token=') >= 0) {
        const match = h.match(/gpn_token=([^&]+)/);
        if (match && match[1]) {
          const incomingToken = decodeURIComponent(match[1]).trim();
          if (incomingToken) {
            wipeAllScopedData();
            sessionStorage.setItem(SES_TOKEN_KEY, incomingToken);
          }
        }
        const cleaned = h.replace(/(^#|&)gpn_token=[^&]*/g, '').replace(/^&/, '#');
        const nextUrl = global.location.pathname + global.location.search + (cleaned && cleaned !== '#' ? cleaned : '');
        global.history.replaceState(null, '', nextUrl);
      }
    } catch (e) {}
  })();

  /* ==========================================================================
   * 03. SESSION STORAGE AUTH ENGINE & SESSION-SCOPED E-STORE CART
   * ========================================================================== */
  const auth = {
    getToken: () => sessionStorage.getItem(SES_TOKEN_KEY) || '',
    getUser: () => {
      try { return JSON.parse(sessionStorage.getItem(SES_USER_KEY) || 'null'); }
      catch (e) { return null; }
    },
    setUser: (user) => sessionStorage.setItem(SES_USER_KEY, JSON.stringify(user || null)),
    setSession: (token, user) => {
      const prev = auth.getUser();
      if (prev && user && prev.userId && user.userId && prev.userId !== user.userId) {
        wipeAllScopedData();
      }
      sessionStorage.setItem(SES_TOKEN_KEY, token || '');
      sessionStorage.setItem(SES_USER_KEY, JSON.stringify(user || null));
    },
    clearSession: () => {
      sessionStorage.removeItem(SES_TOKEN_KEY);
      sessionStorage.removeItem(SES_USER_KEY);
      wipeAllScopedData();
    },
    getActiveChildId: () => sessionStorage.getItem(SES_CHILD_KEY) || '',
    setActiveChildId: (sid) => {
      if (sid) sessionStorage.setItem(SES_CHILD_KEY, String(sid));
      else sessionStorage.removeItem(SES_CHILD_KEY);
    },
    async logout(redirectTo) {
      try { await push.unsubscribe({ silent: true }); } catch (e) {}
      try { await badge.clear(); } catch (e) {}
      try { await api('auth.logout', {}, { silentAuthRedirect: true }); } catch (e) {}
      auth.clearSession();
      global.location.href = resolvePage(redirectTo || 'index.html');
    },
    async requireAuth(allowedRoles, opts = {}) {
      const token = auth.getToken();
      if (!token) {
        global.location.href = resolvePage(opts.loginUrl || 'index.html');
        return null;
      }
      const res = await api('auth.me', {}, { silentAuthRedirect: true });
      if (!res.ok) {
        auth.clearSession();
        global.location.href = resolvePage(opts.loginUrl || 'index.html');
        return null;
      }
      const user = (res.data && res.data.user) ? res.data.user : res.data;
      auth.setSession(token, user);

      if (allowedRoles && allowedRoles.length && !allowedRoles.includes(user.role)) {
        toast('Access restricted for your account role.', 'err');
        if (user.role === 'CUSTOMER') {
          global.location.replace(resolvePage('estore.html#purchases'));
        } else if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(user.role)) {
          global.location.replace(resolvePage('admin.html'));
        } else {
          global.location.replace(resolvePage('portal.html'));
        }
        return null;
      }
      if (user.mustChangePassword) openChangePasswordModal(true);
      return user;
    }
  };

  const cart = {
    _key: () => {
      const u = auth.getUser();
      return 'gpn_cart_' + (u && u.userId ? u.userId : 'guest');
    },
    get: () => {
      try {
        const arr = JSON.parse(sessionStorage.getItem(cart._key()) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (e) {
        return [];
      }
    },
    set: (items) => {
      sessionStorage.setItem(cart._key(), JSON.stringify(Array.isArray(items) ? items : []));
      global.dispatchEvent(new CustomEvent('gpn:cartchange', { detail: { count: cart.count() } }));
    },
    add: (product, qty) => {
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
        const fp = product.Final_Price ?? product.Price ?? 0;
        list.push({
          productId: pid,
          name: product.Name || product.name || pid,
          category: product.Category || '',
          productType: pType,
          price: Number(fp) || 0,
          mrp: Number(product.Price ?? fp) || 0,
          imageUrl: product.Image_URL || URLS.ESTORE_DEFAULT_IMG,
          qty: lockQty1 ? 1 : Math.max(1, Number(qty) || 1)
        });
      }
      cart.set(list);
      return list;
    },
    remove: (pid) => {
      const list = cart.get().filter((x) => x.productId !== String(pid));
      cart.set(list);
      return list;
    },
    updateQty: (pid, qty) => {
      const list = cart.get();
      const item = list.find((x) => x.productId === String(pid));
      if (!item) return list;
      if (item.productType !== 'PHYSICAL') {
        item.qty = 1;
      } else {
        const q = parseInt(qty, 10) || 0;
        if (q <= 0) return cart.remove(pid);
        item.qty = Math.min(20, q);
      }
      cart.set(list);
      return list;
    },
    clear: () => {
      sessionStorage.removeItem(cart._key());
      global.dispatchEvent(new CustomEvent('gpn:cartchange', { detail: { count: 0 } }));
    },
    count: () => cart.get().reduce((s, x) => s + (Number(x.qty) || 1), 0),
    subtotal: () => cart.get().reduce((s, x) => s + ((Number(x.price) || 0) * (Number(x.qty) || 1)), 0)
  };

  /* ==========================================================================
   * 04. CORS-SAFE VPS API CLIENT, BINARY EXAM STREAMING & 0ms PUBLIC BUNDLE
   * ========================================================================== */
  async function api(action, payload, opts = {}) {
    try {
      const resp = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, token: auth.getToken(), payload: payload || {} })
      });
      const json = await resp.json();
      if (!json.ok) {
        if (json.code === 'UNAUTHORIZED' && !opts.silentAuthRedirect) {
          auth.clearSession();
          toast('Session expired. Please sign in again.', 'warn');
          setTimeout(() => { global.location.href = resolvePage('index.html'); }, 900);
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

  const examApi = {
    uploadBinary: (blob, opts = {}) => new Promise((resolve) => {
      const tok = auth.getToken();
      if (!tok) {
        resolve({ ok: false, error: 'Sign in required.' });
        return;
      }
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
          try {
            opts.onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)), ev.loaded, ev.total);
          } catch (e) {}
        }
      };
      xhr.onload = () => {
        try { resolve(JSON.parse(xhr.responseText || '{}')); }
        catch (e) { resolve({ ok: false, error: 'Invalid upload response from server.' }); }
      };
      xhr.onerror = () => resolve({ ok: false, error: 'Upload failed due to network interruption. Please retry.' });
      xhr.send(blob);
    }),
    downloadUrl: (attemptId, questionNo) => {
      const qs = new URLSearchParams({ attemptId: String(attemptId || ''), token: auth.getToken() });
      if (questionNo) qs.set('questionNo', String(questionNo));
      return API_ORIGIN + '/api/exam/download?' + qs.toString();
    },
    paperUrl: (testId) => (
      API_ORIGIN + '/api/exam/paper?' + new URLSearchParams({
        testId: String(testId || ''),
        token: auth.getToken()
      }).toString()
    )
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
    footer: { brandTitle: '', tagline: '', copyright: '', customHtml: '', links: [], socials: [] }
  };

  function getCachedPublicBundle() {
    try {
      const raw = localStorage.getItem(BUNDLE_CACHE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') return p;
      }
    } catch (e) {}
    return EMPTY_PUBLIC_BUNDLE;
  }

  let _publicBundlePromise = null;
  let _publicBundleFresh = null;

  function getPublicBundle(opts = {}) {
    const force = Boolean(opts.force);
    if (_publicBundleFresh && !force) {
      if (typeof opts.onFresh === 'function') {
        try { opts.onFresh(_publicBundleFresh, false); } catch (e) {}
      }
      return Promise.resolve(_publicBundleFresh);
    }

    if (!_publicBundlePromise || force) {
      let prevRaw = '';
      try { prevRaw = localStorage.getItem(BUNDLE_CACHE_KEY) || ''; } catch (e) {}

      _publicBundlePromise = api('promos.public.bundle', {}, { silentAuthRedirect: true })
        .then((res) => {
          if (res && res.ok && res.data && typeof res.data === 'object') {
            _publicBundleFresh = res.data;
            let nextRaw = '';
            try {
              nextRaw = JSON.stringify(res.data);
              localStorage.setItem(BUNDLE_CACHE_KEY, nextRaw);
            } catch (e) {}
            const changed = nextRaw !== prevRaw;
            if (changed) {
              global.dispatchEvent(new CustomEvent('gpn:bundleupdated', { detail: { bundle: res.data } }));
            }
            return { bundle: res.data, changed };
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
   * 05. ARRAY-CAPABLE MODULE MANIFEST & SEQUENTIAL MODULE LOADER
   * ========================================================================== */
  global.GPN_MODULES = global.GPN_MODULES || {};
  let _modulesManifestPromise = null;
  const _loadedModuleScripts = {};

  function registerModule(id, modObj) {
    if (id && modObj) global.GPN_MODULES[String(id)] = modObj;
  }

  function getModulesManifest(force) {
    if (!_modulesManifestPromise || force) {
      const rel = MAN.MODULES_MANIFEST || 'modules/modules.json';
      _modulesManifestPromise = fetch(resolveAsset(rel) + '?v=' + encodeURIComponent(VERSION), { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : []))
        .then((arr) => (Array.isArray(arr) ? arr : []))
        .catch(() => []);
    }
    return _modulesManifestPromise;
  }

  function loadModuleScriptOnce(scriptPath) {
    const raw = String(scriptPath || '').trim();
    if (!raw) return Promise.resolve();
    const rel = raw.startsWith('modules/') || /^https?:\/\//i.test(raw)
      ? raw
      : ('modules/' + raw.replace(/^\.?\//, ''));
    if (_loadedModuleScripts[rel]) return _loadedModuleScripts[rel];

    const p = (global.GPN_BOOT && typeof global.GPN_BOOT.loadScript === 'function')
      ? global.GPN_BOOT.loadScript(rel)
      : new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = resolveAsset(rel) + '?v=' + encodeURIComponent(VERSION);
          s.async = false;
          s.onload = () => resolve(s.src);
          s.onerror = () => reject(new Error('Could not load module script: ' + s.src));
          (document.head || document.documentElement).appendChild(s);
        });

    _loadedModuleScripts[rel] = p.catch((err) => {
      delete _loadedModuleScripts[rel];
      throw err;
    });
    return _loadedModuleScripts[rel];
  }

  async function loadModule(modIdOrDef, opts = {}) {
    let def = null;
    let modId = '';

    if (typeof modIdOrDef === 'string') {
      modId = modIdOrDef.trim();
      const list = await getModulesManifest(Boolean(opts.forceManifest));
      def = list.find((m) => m && (m.id === modId || (Array.isArray(m.aliases) && m.aliases.includes(modId)))) || null;
    } else if (modIdOrDef && typeof modIdOrDef === 'object') {
      def = modIdOrDef;
      modId = String(def.id || '').trim();
    }

    if (modId && global.GPN_MODULES[modId] && !opts.force) return global.GPN_MODULES[modId];

    let scripts = [];
    if (def) {
      if (Array.isArray(def.scripts) && def.scripts.length) scripts = def.scripts.slice();
      else if (def.script) scripts = Array.isArray(def.script) ? def.script.slice() : [def.script];
    } else if (opts.scripts) {
      scripts = Array.isArray(opts.scripts) ? opts.scripts.slice() : [opts.scripts];
    } else if (opts.script) {
      scripts = [opts.script];
    }

    for (let i = 0; i < scripts.length; i++) {
      await loadModuleScriptOnce(scripts[i]);
    }

    if (modId && global.GPN_MODULES[modId]) return global.GPN_MODULES[modId];
    if (def && Array.isArray(def.aliases)) {
      for (let j = 0; j < def.aliases.length; j++) {
        if (global.GPN_MODULES[def.aliases[j]]) return global.GPN_MODULES[def.aliases[j]];
      }
    }
    return null;
  }

  /* ==========================================================================
   * 06. EXPORT FULL 100% BACKWARDS-COMPATIBLE GLOBAL window.GPN NAMESPACE
   * ========================================================================== */
  global.GPN = {
    VERSION,
    R2_ICON_VER,
    API_ORIGIN,
    API_URL,
    URLS,
    OFFICE_HOURS: U.OFFICE_HOURS || 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM',
    OFFICE_HOURS_HI: U.OFFICE_HOURS_HI || 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00',
    OFFICIAL_CHANNELS: U.OFFICIAL_CHANNELS || [],
    FACULTY_PROFILES: U.FACULTY_PROFILES || {},
    CLASSES: U.CLASSES || [],
    WIDGET_PAGES: U.WIDGET_PAGES || [],
    WIDGET_ZONES: U.WIDGET_ZONES || ['TOP', 'MIDDLE', 'BOTTOM'],

    r2Url: U.r2Url,
    r2IconUrl: U.r2IconUrl,
    r2TopbarUrl: U.r2TopbarUrl,
    r2BadgeUrl: U.r2BadgeUrl,
    r2SocialUrl: U.r2SocialUrl,
    r2AdminPhotoUrl: U.r2AdminPhotoUrl,
    hydrateAssets,

    BADGE_TIERS: B.BADGE_TIERS,
    BADGE_PHILOSOPHY: B.BADGE_PHILOSOPHY,
    BADGES_MASTER: B.BADGES_MASTER,
    BADGE_CATALOG: B.BADGE_CATALOG || B.BADGES_MASTER,
    BADGES_BY_KEY: B.BADGES_BY_KEY,
    getBadgeMeta: B.getBadgeMeta,
    mergeBadgeCatalog: B.mergeBadgeCatalog,
    enrichEarnedBadge: B.enrichEarnedBadge,
    badges: {
      TIERS: B.BADGE_TIERS,
      PHILOSOPHY: B.BADGE_PHILOSOPHY,
      MASTER: B.BADGES_MASTER,
      CATALOG: B.BADGE_CATALOG || B.BADGES_MASTER,
      BY_KEY: B.BADGES_BY_KEY,
      getMeta: B.getBadgeMeta,
      mergeCatalog: B.mergeBadgeCatalog,
      enrichEarned: B.enrichEarnedBadge
    },

    api,
    examApi,
    getBootstrap,
    getPublicBundle,
    getCachedPublicBundle,
    getModulesManifest,
    loadModule,
    registerModule,
    auth,
    cart,
    push,
    badge,
    google: { renderButton: renderGoogleButton },
    payments: { startCheckout: startRazorpayCheckout },

    i18n: {
      getLang,
      setLang,
      t,
      apply: applyI18nToDom,
      switchHtml: renderLangSwitchHtml,
      loadPack: loadLangPack
    },
    t,
    pwa,
    backGuard,
    isEmbedMode,
    resolveAsset,
    resolvePage,
    renderTopbar: SHELL.renderTopbar,
    syncTopbarHeightVar,
    initWidgets: SHELL.initWidgets,
    injectHtmlWithScripts: SHELL.injectHtmlWithScripts,
    ui: UI,
    openProfileModal,
    openChangePasswordModal,
    openReportErrorModal,
    initSupportWidget: noop, /* OBS-22 P0: Floating WhatsApp FAB permanently removed */
    initMarquee: SHELL.initMarquee,
    initFooter: SHELL.initFooter,
    hydrateDynamicSocials: SHELL.hydrateDynamicSocials,
    initScrollReveal,
    initDatePickers,
    initStandaloneBackBar,
    registerSW
  };

  /* ==========================================================================
   * 07. LIFECYCLE BOOTSTRAP HOOKS (SAFE FOR DYNAMIC gpn-boot.js INJECTION)
   * ========================================================================== */
  let _domBootRan = false;
  let _loadBootRan = false;

  function runDomBootstrap() {
    if (_domBootRan) return;
    _domBootRan = true;
    hydrateAssets(document);
    applyI18nToDom(document);
    initDiagonalArrowGuard();
    sweepBrokenImages(document);
    wireGlobalHomeNavigation();
    syncTopbarActiveState();
    syncTopbarInstallState();
    syncTopbarHeightVar();
    initStandaloneBackBar();
    schedulePaintReadyAnimations();
    initScrollReveal(document);
    initDatePickers(document);
    backGuard.init();
    badge.clear();
  }

  function runLoadBootstrap() {
    if (_loadBootRan) return;
    _loadBootRan = true;
    hydrateAssets(document);
    sweepBrokenImages(document);
    syncTopbarInstallState();
    syncTopbarHeightVar();
    triggerPaintReadyAnimations();
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runDomBootstrap);
  else runDomBootstrap();

  if (document.readyState === 'complete') runLoadBootstrap();
  else global.addEventListener('load', runLoadBootstrap);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') badge.clear();
  });
})(window);
