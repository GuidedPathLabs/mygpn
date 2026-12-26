/* ============================================================================
* GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0)
* File: gpn-hub/assets/core-api.js
* Role: Phase 2 (File 5 of 8) — Runtime API, Auth, Cart, Array-Capable Module
*       Loader, Web Push, App Badging, Google GIS (STAFF/ESTORE/STUDENT/PARENT
*       with OBS-09/12/14), Razorpay Checkout, PWA Install & SW Registration,
*       Lifecycle Hooks, and Full Backwards-Compatible window.GPN Assembly.
* Exposes: window.GPN, window.GPN_MODULES
* ============================================================================ */
(function (global) {
 'use strict';
 const MAN = global.GPN_MANIFEST || {};
 const U = global.GPN_URLS || global.GPN_REGISTRY || {};
 const B = global.GPN_BADGES || global.GPN_REGISTRY || {};
 const I18N = global.GPN_I18N || {};
 const UI_MOD = global.GPN_UI || {};
 const SHELL = global.GPN_SHELL || {};
 const UI = UI_MOD.ui || {};
 /* 01. CONSTANTS & SHARED REFERENCES */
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
 const PUSH_DISMISSED_KEY = SK.PUSH_DISMISSED_KEY || 'gpn_push_prompt_dismissed';
 const noop = () => {};
 const t = typeof I18N.t === 'function' ? I18N.t : ((k, fb) => (fb !== undefined ? fb : k));
 const getLang = typeof I18N.getLang === 'function' ? I18N.getLang : (() => 'en');
 const setLang = typeof I18N.setLang === 'function' ? I18N.setLang : noop;
 const applyI18nToDom = typeof I18N.applyI18nToDom === 'function' ? I18N.applyI18nToDom : noop;
 const renderLangSwitchHtml = typeof I18N.renderLangSwitchHtml === 'function' ? I18N.renderLangSwitchHtml : (() => '');
 const loadLangPack = typeof I18N.loadLangPack === 'function' ? I18N.loadLangPack : (async () => ({}));
 const esc = UI.esc || ((v) => String(v == null ? '' : v));
 const toast = UI.toast || noop;
 const r2Icon = UI.r2Icon || (() => '');
 const sweepBrokenImages = UI.sweepBrokenImages || noop;
 const resolvePage = U.resolvePage || UI_MOD.resolvePage || ((p) => String(p || './index.html'));
 const resolveAsset = U.resolveAsset || UI_MOD.resolveAsset || ((p) => String(p || ''));
 const isEmbedMode = U.isEmbedMode || UI_MOD.isEmbedMode || (() => false);
 const hydrateAssets = U.hydrateAssets || noop;
 const getToastWrap = UI_MOD.getToastWrap || (() => document.body);
 const initDatePickers = UI_MOD.initDatePickers || noop;
 const openChangePasswordModal = (f, o) => UI_MOD.openChangePasswordModal && UI_MOD.openChangePasswordModal(f, o);
 const openProfileModal = (o) => UI_MOD.openProfileModal && UI_MOD.openProfileModal(o);
 const openReportErrorModal = (p, tb) => UI_MOD.openReportErrorModal && UI_MOD.openReportErrorModal(p, tb);
 const openIosInstallGuideModal = SHELL.openIosInstallGuideModal || UI_MOD.openIosInstallGuideModal || noop;
 const markIosInstallTapped = SHELL.markIosInstallTapped || UI_MOD.markIosInstallTapped || noop;
 const syncTopbarInstallState = SHELL.syncTopbarInstallState || UI_MOD.syncTopbarInstallState || noop;
 const syncTopbarActiveState = SHELL.syncTopbarActiveState || UI_MOD.syncTopbarActiveState || noop;
 const syncTopbarHeightVar = SHELL.syncTopbarHeightVar || UI_MOD.syncTopbarHeightVar || noop;
 const wireGlobalHomeNavigation = SHELL.wireGlobalHomeNavigation || UI_MOD.wireGlobalHomeNavigation || noop;
 const initDiagonalArrowGuard = SHELL.initDiagonalArrowGuard || UI_MOD.initDiagonalArrowGuard || noop;
 const schedulePaintReadyAnimations = SHELL.schedulePaintReadyAnimations || UI_MOD.schedulePaintReadyAnimations || noop;
 const triggerPaintReadyAnimations = SHELL.triggerPaintReadyAnimations || UI_MOD.triggerPaintReadyAnimations || noop;
 const initScrollReveal = SHELL.initScrollReveal || UI_MOD.initScrollReveal || noop;
 const initStandaloneBackBar = SHELL.initStandaloneBackBar || noop;
 const backGuard = SHELL.backGuard || UI_MOD.backGuard || { init: noop, rearm: noop, disable: noop, enable: noop, isArmed: () => false };
 /* 02. SYNCHRONOUS #gpn_token= CROSS-ORIGIN HANDOFF (Runs BEFORE requireAuth) */
 function wipeAllScopedData() {
  try {
   sessionStorage.removeItem(SES_CHILD_KEY);
   for (let i = sessionStorage.length - 1; i >= 0; i--) {
    const k = sessionStorage.key(i);
    if (k && (k.startsWith('gpn_cart_') || k.startsWith('gpn_cache_'))) sessionStorage.removeItem(k);
   }
   for (let j = localStorage.length - 1; j >= 0; j--) {
    const lk = localStorage.key(j);
    if (lk && (lk.startsWith('gpn_cart_') || lk === SES_CHILD_KEY)) localStorage.removeItem(lk);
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
     if (incomingToken) { wipeAllScopedData(); sessionStorage.setItem(SES_TOKEN_KEY, incomingToken); }
    }
    const cleaned = h.replace(/(^#|&)gpn_token=[^&]*/g, '').replace(/^&/, '#');
    global.history.replaceState(null, '', global.location.pathname + global.location.search + (cleaned && cleaned !== '#' ? cleaned : ''));
   }
  } catch (e) {}
 })();
 /* 03. SESSION STORAGE AUTH ENGINE & SESSION-SCOPED E-STORE CART */
 const auth = {
  getToken: () => sessionStorage.getItem(SES_TOKEN_KEY) || '',
  getUser: () => { try { return JSON.parse(sessionStorage.getItem(SES_USER_KEY) || 'null'); } catch (e) { return null; } },
  setUser: (user) => sessionStorage.setItem(SES_USER_KEY, JSON.stringify(user || null)),
  setSession: (token, user) => {
   const prev = auth.getUser();
   if (prev && user && prev.userId && user.userId && prev.userId !== user.userId) wipeAllScopedData();
   sessionStorage.setItem(SES_TOKEN_KEY, token || '');
   sessionStorage.setItem(SES_USER_KEY, JSON.stringify(user || null));
  },
  clearSession: () => {
   sessionStorage.removeItem(SES_TOKEN_KEY);
   sessionStorage.removeItem(SES_USER_KEY);
   wipeAllScopedData();
  },
  getActiveChildId: () => sessionStorage.getItem(SES_CHILD_KEY) || '',
  setActiveChildId: (sid) => { if (sid) sessionStorage.setItem(SES_CHILD_KEY, String(sid)); else sessionStorage.removeItem(SES_CHILD_KEY); },
  async logout(redirectTo) {
   try { await push.unsubscribe({ silent: true }); } catch (e) {}
   try { await badge.clear(); } catch (e) {}
   try { await api('auth.logout', {}, { silentAuthRedirect: true }); } catch (e) {}
   auth.clearSession();
   global.location.href = resolvePage(redirectTo || 'index.html');
  },
  async requireAuth(allowedRoles, opts = {}) {
   const token = auth.getToken();
   if (!token) { global.location.href = resolvePage(opts.loginUrl || 'index.html'); return null; }
   const res = await api('auth.me', {}, { silentAuthRedirect: true });
   if (!res.ok) { auth.clearSession(); global.location.href = resolvePage(opts.loginUrl || 'index.html'); return null; }
   const user = (res.data && res.data.user) ? res.data.user : res.data;
   auth.setSession(token, user);
   if (allowedRoles && allowedRoles.length && !allowedRoles.includes(user.role)) {
    toast('Access restricted for your account role.', 'err');
    if (user.role === 'CUSTOMER') global.location.replace(resolvePage('estore.html#purchases'));
    else if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(user.role)) global.location.replace(resolvePage('admin.html'));
    else global.location.replace(resolvePage('portal.html'));
    return null;
   }
   if (user.mustChangePassword) openChangePasswordModal(true);
   return user;
  }
 };
 const cart = {
  _key: () => { const u = auth.getUser(); return 'gpn_cart_' + (u && u.userId ? u.userId : 'guest'); },
  get: () => { try { const a = JSON.parse(sessionStorage.getItem(cart._key()) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
  set: (items) => {
   sessionStorage.setItem(cart._key(), JSON.stringify(Array.isArray(items) ? items : []));
   global.dispatchEvent(new CustomEvent('gpn:cartchange', { detail: { count: cart.count() } }));
  },
  add: (product, qty) => {
   const list = cart.get();
   const pid = String(product.Product_ID || product.productId || '');
   if (!pid) return list;
   const pType = String(product.Product_Type || 'DIGITAL').toUpperCase();
   if (pType === 'AFFILIATE') { toast('Partner items open directly on the partner website.', 'warn'); return list; }
   const lockQty1 = pType !== 'PHYSICAL';
   const existing = list.find((x) => x.productId === pid);
   if (existing) {
    existing.qty = lockQty1 ? 1 : Math.min(20, (Number(existing.qty) || 1) + (Number(qty) || 1));
   } else {
    const fp = product.Final_Price ?? product.Price ?? 0;
    list.push({
     productId: pid, name: product.Name || product.name || pid, category: product.Category || '',
     productType: pType, price: Number(fp) || 0, mrp: Number(product.Price ?? fp) || 0,
     imageUrl: product.Image_URL || URLS.ESTORE_DEFAULT_IMG, qty: lockQty1 ? 1 : Math.max(1, Number(qty) || 1)
    });
   }
   cart.set(list);
   return list;
  },
  remove: (pid) => { const list = cart.get().filter((x) => x.productId !== String(pid)); cart.set(list); return list; },
  updateQty: (pid, qty) => {
   const list = cart.get();
   const item = list.find((x) => x.productId === String(pid));
   if (!item) return list;
   if (item.productType !== 'PHYSICAL') item.qty = 1;
   else { const q = parseInt(qty, 10) || 0; if (q <= 0) return cart.remove(pid); item.qty = Math.min(20, q); }
   cart.set(list);
   return list;
  },
  clear: () => { sessionStorage.removeItem(cart._key()); global.dispatchEvent(new CustomEvent('gpn:cartchange', { detail: { count: 0 } })); },
  count: () => cart.get().reduce((s, x) => s + (Number(x.qty) || 1), 0),
  subtotal: () => cart.get().reduce((s, x) => s + ((Number(x.price) || 0) * (Number(x.qty) || 1)), 0)
 };
 /* 04. CORS-SAFE VPS API CLIENT, BINARY EXAM STREAMING & 0ms PUBLIC BUNDLE */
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
   return { ok: false, code: 'NETWORK_ERROR', error: 'Network error. Please check your internet connection and retry.' };
  }
 }
 const examApi = {
  uploadBinary: (blob, opts = {}) => new Promise((resolve) => {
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
     try { opts.onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)), ev.loaded, ev.total); } catch (e) {}
    }
   };
   xhr.onload = () => { try { resolve(JSON.parse(xhr.responseText || '{}')); } catch (e) { resolve({ ok: false, error: 'Invalid upload response from server.' }); } };
   xhr.onerror = () => resolve({ ok: false, error: 'Upload failed due to network interruption. Please retry.' });
   xhr.send(blob);
  }),
  downloadUrl: (attemptId, questionNo) => {
   const qs = new URLSearchParams({ attemptId: String(attemptId || ''), token: auth.getToken() });
   if (questionNo) qs.set('questionNo', String(questionNo));
   return API_ORIGIN + '/api/exam/download?' + qs.toString();
  },
  paperUrl: (testId) => API_ORIGIN + '/api/exam/paper?' + new URLSearchParams({ testId: String(testId || ''), token: auth.getToken() }).toString()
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
  announcements: [], banners: [], widgets: [], counters: [], hubs: [],
  onlineChannelsCustomHtml: '',
  footer: { brandTitle: '', tagline: '', copyright: '', customHtml: '', links: [], socials: [] }
 };
 function getCachedPublicBundle() {
  try {
   const raw = localStorage.getItem(BUNDLE_CACHE_KEY);
   if (raw) { const p = JSON.parse(raw); if (p && typeof p === 'object') return p; }
  } catch (e) {}
  return EMPTY_PUBLIC_BUNDLE;
 }
 let _publicBundlePromise = null;
 let _publicBundleFresh = null;
 function getPublicBundle(opts = {}) {
  const force = Boolean(opts.force);
  if (_publicBundleFresh && !force) {
   if (typeof opts.onFresh === 'function') try { opts.onFresh(_publicBundleFresh, false); } catch (e) {}
   return Promise.resolve(_publicBundleFresh);
  }
  if (!_publicBundlePromise || force) {
   let prevRaw = '';
   try { prevRaw = localStorage.getItem(BUNDLE_CACHE_KEY) || ''; } catch (e) {}
   _publicBundlePromise = api('promos.public.bundle', {}, { silentAuthRedirect: true }).then((res) => {
    if (res && res.ok && res.data && typeof res.data === 'object') {
     _publicBundleFresh = res.data;
     let nextRaw = '';
     try { nextRaw = JSON.stringify(res.data); localStorage.setItem(BUNDLE_CACHE_KEY, nextRaw); } catch (e) {}
     const changed = nextRaw !== prevRaw;
     if (changed) global.dispatchEvent(new CustomEvent('gpn:bundleupdated', { detail: { bundle: res.data } }));
     return { bundle: res.data, changed };
    }
    return { bundle: getCachedPublicBundle(), changed: false };
   }).catch(() => ({ bundle: getCachedPublicBundle(), changed: false }));
  }
  return _publicBundlePromise.then((res) => {
   if (typeof opts.onFresh === 'function') try { opts.onFresh(res.bundle, res.changed); } catch (e) {}
   return res.bundle;
  });
 }
 /* 05. ARRAY-CAPABLE MODULE MANIFEST & SEQUENTIAL MODULE LOADER */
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
  const rel = raw.startsWith('modules/') || /^https?:\/\//i.test(raw) ? raw : ('modules/' + raw.replace(/^\.?\//, ''));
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
  _loadedModuleScripts[rel] = p.catch((err) => { delete _loadedModuleScripts[rel]; throw err; });
  return _loadedModuleScripts[rel];
 }
 async function loadModule(modIdOrDef, opts = {}) {
  let def = null, modId = '';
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
  } else if (opts.scripts) scripts = Array.isArray(opts.scripts) ? opts.scripts.slice() : [opts.scripts];
  else if (opts.script) scripts = [opts.script];
  for (let i = 0; i < scripts.length; i++) await loadModuleScriptOnce(scripts[i]);
  if (modId && global.GPN_MODULES[modId]) return global.GPN_MODULES[modId];
  if (def && Array.isArray(def.aliases)) {
   for (let j = 0; j < def.aliases.length; j++) {
    if (global.GPN_MODULES[def.aliases[j]]) return global.GPN_MODULES[def.aliases[j]];
   }
  }
  return null;
 }
 /* 06. APP ICON BADGING & NATIVE WEB PUSH NOTIFICATION ENGINE */
 const badge = {
  isSupported: () => typeof navigator !== 'undefined' && typeof navigator.setAppBadge === 'function',
  async set(count) {
   const n = Math.max(0, parseInt(count, 10) || 0);
   try {
    if (n > 0 && navigator.setAppBadge) await navigator.setAppBadge(n);
    else if (n === 0 && navigator.clearAppBadge) await navigator.clearAppBadge();
   } catch (e) {}
   try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'SET_BADGE', count: n }); } catch (e) {}
   return n;
  },
  async clear() {
   try { if (navigator.clearAppBadge) await navigator.clearAppBadge(); } catch (e) {}
   try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_BADGE' }); } catch (e) {}
  }
 };
 function urlBase64ToUint8Array(b64) {
  const raw = global.atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
 }
 const push = {
  isSupported: () => Boolean(typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window),
  permission: () => (push.isSupported() ? (Notification.permission || 'default') : 'unsupported'),
  async getSubscription() {
   if (!push.isSupported()) return null;
   try { return await (await navigator.serviceWorker.ready).pushManager.getSubscription(); } catch (e) { return null; }
  },
  async isSubscribed() { return Boolean((await push.getSubscription()) && push.permission() === 'granted'); },
  async subscribe(opts = {}) {
   const isHi = getLang() === 'hi';
   if (pwa.isIOS() && !pwa.isStandalone()) {
    if (!opts.silent) {
     toast(isHi ? 'iPhone/iPad पर नोटिफिकेशन के लिए पहले ऐप को Home Screen पर इंस्टॉल करें।' : 'On iPhone/iPad, install GPN Central HUB to your Home Screen first to enable notifications.', 'warn');
     openIosInstallGuideModal();
    }
    return { ok: false, code: 'IOS_INSTALL_REQUIRED' };
   }
   if (!push.isSupported()) { if (!opts.silent) toast('Notifications are not supported on this browser.', 'warn'); return { ok: false, code: 'UNSUPPORTED' }; }
   if (!auth.getToken()) { if (!opts.silent) toast('Please sign in first to enable alerts.', 'warn'); return { ok: false, code: 'UNAUTHORIZED' }; }
   const perm = await Notification.requestPermission();
   if (perm !== 'granted') {
    if (!opts.silent) toast(perm === 'denied' ? 'Notifications are blocked in browser settings. Enable them in Site Settings to receive alerts.' : 'Notification permission was not granted.', 'warn');
    return { ok: false, code: 'PERMISSION_' + String(perm).toUpperCase() };
   }
   let vapidKey = '';
   try {
    vapidKey = String(((await getBootstrap()) || {}).vapidPublicKey || '').trim();
    if (!vapidKey) {
     const cfg = await api('push.config', {}, { silentAuthRedirect: true });
     if (cfg && cfg.ok && cfg.data && cfg.data.vapidPublicKey) vapidKey = String(cfg.data.vapidPublicKey).trim();
    }
   } catch (e) {}
   if (!vapidKey) {
    if (!opts.silent) toast('Push server key is being finalized. Permission is saved — alerts will activate automatically once enabled on server.', 'info');
    return { ok: false, code: 'VAPID_PENDING' };
   }
   try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) });
    const subJson = typeof sub.toJSON === 'function' ? sub.toJSON() : JSON.parse(JSON.stringify(sub));
    const res = await api('push.subscribe', { subscription: subJson, standalone: pwa.isStandalone(), device: String(navigator.userAgent || '').slice(0, 220) }, { silentAuthRedirect: true });
    if (!res || !res.ok) { if (!opts.silent) toast((res && res.error) || 'Could not register device for alerts.', 'err'); return { ok: false, error: (res && res.error) || 'Register failed' }; }
    if (!opts.silent) toast(isHi ? 'ऐप नोटिफिकेशन चालू हो गए हैं!' : 'App notifications & icon badges enabled!', 'ok');
    global.dispatchEvent(new CustomEvent('gpn:pushchange', { detail: { subscribed: true } }));
    return { ok: true, subscription: subJson };
   } catch (err) {
    if (!opts.silent) toast('Could not activate notifications: ' + err.message, 'err');
    return { ok: false, error: err.message };
   }
  },
  async unsubscribe(opts = {}) {
   try {
    const sub = await push.getSubscription();
    if (sub) {
     if (auth.getToken() && sub.endpoint) await api('push.unsubscribe', { endpoint: sub.endpoint }, { silentAuthRedirect: true });
     await sub.unsubscribe();
    }
    if (!opts.silent) toast('App notifications paused on this device.', 'info');
    global.dispatchEvent(new CustomEvent('gpn:pushchange', { detail: { subscribed: false } }));
    return { ok: true };
   } catch (e) { return { ok: false }; }
  },
  async toggle() { return (await push.isSubscribed()) ? push.unsubscribe() : push.subscribe(); },
  async renderPromptBar(hostEl) {
   if (!hostEl || !auth.getToken() || !push.isSupported() || push.permission() === 'denied') return;
   try { if (localStorage.getItem(PUSH_DISMISSED_KEY) === '1') return; } catch (e) {}
   if (await push.isSubscribed()) return;
   const isHi = getLang() === 'hi';
   hostEl.innerHTML =
    '<div class="gpn-alert gpn-between" id="gpnPushPromptBar" style="margin-bottom:12px">' +
     '<div style="display:flex;align-items:center;gap:9px;min-width:0">' +
      r2Icon(URLS.ICON_ANNOUNCEMENTS, 'icon-announcements', 'gpn-r2-ico-xs') +
      '<span style="font-size:0.84rem">' + (isHi ? '<strong>परीक्षा व परिणाम अलर्ट चालू करें</strong> — लाइव टेस्ट, रिज़ल्ट और नोटिस सीधे मोबाइल पर पाएं।' : '<strong>Turn on Exam & Result Alerts</strong> — get live exam windows, results & notices on your device.') + '</span>' +
     '</div>' +
     '<div class="gpn-flex">' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnGpnEnablePush">' + (isHi ? 'चालू करें' : 'Allow Alerts') + '</button>' +
      '<button type="button" class="gpn-btn gpn-btn-ghost gpn-btn-xs" id="btnGpnDismissPush" aria-label="Dismiss">✕</button>' +
     '</div></div>';
   sweepBrokenImages(hostEl);
   const enBtn = hostEl.querySelector('#btnGpnEnablePush');
   const disBtn = hostEl.querySelector('#btnGpnDismissPush');
   if (enBtn) enBtn.addEventListener('click', async () => { enBtn.disabled = true; const r = await push.subscribe(); if (r && r.ok) hostEl.innerHTML = ''; else enBtn.disabled = false; });
   if (disBtn) disBtn.addEventListener('click', () => { try { localStorage.setItem(PUSH_DISMISSED_KEY, '1'); } catch (e) {} hostEl.innerHTML = ''; });
  }
 };
 /* 07. GOOGLE IDENTITY SERVICES (STAFF/ESTORE/STUDENT/PARENT, OBS-09/12/14) & RAZORPAY */
 let _gisLoadPromise = null;
 function loadGisScript() {
  if (global.google && global.google.accounts && global.google.accounts.id) return Promise.resolve(true);
  if (!_gisLoadPromise) {
   _gisLoadPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
    s.onload = () => resolve(true); s.onerror = () => reject(new Error('Could not load Google Sign-In script.'));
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
 async function renderGoogleButton(container, opts = {}) {
  const intent = String(opts.intent || '').toUpperCase();
  if (!['STAFF', 'ESTORE', 'STUDENT', 'PARENT'].includes(intent)) throw new Error('Google Sign-In intent must be STAFF, ESTORE, STUDENT, or PARENT.');
  const el = (typeof container === 'string') ? document.getElementById(container) : container;
  if (!el) return { ok: false };
  const clientId = String((await getBootstrap()).googleClientId || '').trim();
  if (!clientId) {
   el.innerHTML = '<div class="gpn-alert gpn-alert-warn" style="margin:0;font-size:0.82rem">Google Sign-In is not configured yet (missing GOOGLE_OAUTH_CLIENT_ID in backend).</div>';
   return { ok: false, reason: 'MISSING_CLIENT_ID' };
  }
  try {
   await loadGisScript();
   el.innerHTML = '';
   global.google.accounts.id.initialize({
    client_id: clientId, ux_mode: 'popup', itp_support: true, use_fedcm_for_prompt: false, use_fedcm_for_button: false,
    callback: async (response) => {
     if (!response || !response.credential) { if (opts.onError) opts.onError('Google sign-in was cancelled.'); return; }
     const rawIdToken = response.credential;
     if (opts.onStart) opts.onStart();
     const res = await api('auth.google.login', { idToken: rawIdToken, intent, phone: opts.phone || '' }, { silentAuthRedirect: true });
     if (!res.ok) { if (opts.onError) opts.onError(res.error || 'Google Sign-In failed.', res); else toast(res.error || 'Google Sign-In failed.', 'err'); return; }
     if (res.data && (res.data.needsDisambiguation || res.data.needsPasswordVerification || !res.data.token)) { if (opts.onSuccess) opts.onSuccess(res.data, rawIdToken); return; }
     auth.setSession(res.data.token, res.data.user);
     if (opts.onSuccess) opts.onSuccess(res.data, rawIdToken);
    }
   });
   const btnHost = document.createElement('div');
   el.appendChild(btnHost);
   global.google.accounts.id.renderButton(btnHost, {
    theme: opts.theme || 'filled_blue', size: opts.size || 'large', shape: 'rectangular',
    text: opts.text || 'continue_with', width: Math.min(340, Math.max(240, el.clientWidth || 300))
   });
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
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.async = true;
    s.onload = () => resolve(true); s.onerror = () => reject(new Error('Could not load Razorpay Checkout. Please check your connection.'));
    document.head.appendChild(s);
   });
  }
  return _rzpLoadPromise;
 }
 async function startRazorpayCheckout(orderPayload, callbacks = {}) {
  const user = auth.getUser();
  if (!auth.getToken() || !user) { toast('Please sign in before making a payment.', 'warn'); return { ok: false, code: 'UNAUTHORIZED' }; }
  if (callbacks.onStatus) callbacks.onStatus('Creating secure server order...');
  const createRes = await api('payments.razorpay.createOrder', orderPayload);
  if (!createRes.ok) { toast(createRes.error || 'Could not initialize payment order.', 'err'); if (callbacks.onError) callbacks.onError(createRes); return createRes; }
  const od = createRes.data || {};
  const keyId = od.razorpayKeyId || od.keyId || (await getBootstrap()).razorpayKeyId;
  if (!keyId || !od.razorpayOrderId) {
   const errObj = { ok: false, error: 'Payment gateway order details incomplete.' };
   toast(errObj.error, 'err'); if (callbacks.onError) callbacks.onError(errObj); return errObj;
  }
  try { await loadRazorpayScript(); } catch (e) { toast(e.message, 'err'); if (callbacks.onError) callbacks.onError({ ok: false, error: e.message }); return { ok: false, error: e.message }; }
  return new Promise((resolve) => {
   const rzp = new global.Razorpay({
    key: keyId, amount: Number(od.amountPaise || Math.round(Number(od.amountInr || 0) * 100)), currency: 'INR',
    name: 'Guided Path Noida', description: od.description || ('GPN ' + String(orderPayload.flow || 'Payment')),
    image: URLS.LOGO, order_id: od.razorpayOrderId,
    prefill: { name: user.fullName || user.displayName || '', email: user.email || '', contact: user.phone || '' },
    theme: { color: '#0A192F' },
    modal: { ondismiss: () => { if (callbacks.onDismiss) callbacks.onDismiss(od); resolve({ ok: false, cancelled: true }); } },
    handler: async (rzpResp) => {
     if (callbacks.onStatus) callbacks.onStatus('Verifying payment cryptographically...');
     const verRes = await api('payments.razorpay.verifyAndFulfill', {
      razorpay_order_id: rzpResp.razorpay_order_id, razorpay_payment_id: rzpResp.razorpay_payment_id,
      razorpay_signature: rzpResp.razorpay_signature, flow: orderPayload.flow,
      referenceId: od.referenceId || od.orderId || orderPayload.cycleId || ''
     });
     if (verRes.ok) { toast('Payment verified & confirmed!', 'ok'); if (callbacks.onSuccess) callbacks.onSuccess(verRes.data, od); }
     else { toast(verRes.error || 'Payment verification pending. Please check receipts shortly.', 'warn'); if (callbacks.onError) callbacks.onError(verRes); }
     resolve(verRes);
    }
   });
   rzp.on('payment.failed', (ev) => {
    const msg = (ev && ev.error && ev.error.description) || 'Payment failed.';
    toast(msg, 'err'); if (callbacks.onError) callbacks.onError({ ok: false, error: msg }); resolve({ ok: false, error: msg });
   });
   rzp.open();
  });
 }
 /* 08. PWA INSTALL MANAGER & SERVICE WORKER REGISTRATION */
 let _deferredInstallPrompt = null;
 function isAppleTouchDevice() {
  try {
   const ua = String(navigator.userAgent || '');
   return (/iPad|iPhone|iPod/i.test(ua) && !global.MSStream) || (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1);
  } catch (e) { return false; }
 }
 global.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); _deferredInstallPrompt = e; syncTopbarInstallState(); global.dispatchEvent(new CustomEvent('gpn:installready')); });
 global.addEventListener('appinstalled', () => { _deferredInstallPrompt = null; syncTopbarInstallState(); global.dispatchEvent(new CustomEvent('gpn:appinstalled')); });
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
    _deferredInstallPrompt = null; syncTopbarInstallState();
    return Boolean(choice && choice.outcome === 'accepted');
   }
   if (isAppleTouchDevice() && !pwa.isStandalone()) { markIosInstallTapped(); syncTopbarInstallState(); openIosInstallGuideModal(); return false; }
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
      el.className = 'gpn-toast ok'; el.style.cursor = 'pointer';
      el.textContent = 'New GPN Central HUB update ready — Tap to refresh';
      el.addEventListener('click', () => { try { nw.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {} global.location.reload(); });
      getToastWrap().appendChild(el);
     }
    });
   });
  }).catch(noop);
 }
 /* 09. EXPORT FULL 100% BACKWARDS-COMPATIBLE GLOBAL window.GPN NAMESPACE */
 global.GPN = {
  VERSION, R2_ICON_VER, API_ORIGIN, API_URL, URLS,
  OFFICE_HOURS: U.OFFICE_HOURS || 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM',
  OFFICE_HOURS_HI: U.OFFICE_HOURS_HI || 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00',
  OFFICIAL_CHANNELS: U.OFFICIAL_CHANNELS || [], FACULTY_PROFILES: U.FACULTY_PROFILES || {},
  CLASSES: U.CLASSES || [], WIDGET_PAGES: U.WIDGET_PAGES || [], WIDGET_ZONES: U.WIDGET_ZONES || ['TOP', 'MIDDLE', 'BOTTOM'],
  r2Url: U.r2Url, r2IconUrl: U.r2IconUrl, r2TopbarUrl: U.r2TopbarUrl, r2BadgeUrl: U.r2BadgeUrl, r2SocialUrl: U.r2SocialUrl, r2AdminPhotoUrl: U.r2AdminPhotoUrl,
  hydrateAssets,
  BADGE_TIERS: B.BADGE_TIERS, BADGE_PHILOSOPHY: B.BADGE_PHILOSOPHY, BADGES_MASTER: B.BADGES_MASTER,
  BADGE_CATALOG: B.BADGE_CATALOG || B.BADGES_MASTER, BADGES_BY_KEY: B.BADGES_BY_KEY,
  getBadgeMeta: B.getBadgeMeta, mergeBadgeCatalog: B.mergeBadgeCatalog, enrichEarnedBadge: B.enrichEarnedBadge,
  badges: {
   TIERS: B.BADGE_TIERS, PHILOSOPHY: B.BADGE_PHILOSOPHY, MASTER: B.BADGES_MASTER,
   CATALOG: B.BADGE_CATALOG || B.BADGES_MASTER, BY_KEY: B.BADGES_BY_KEY,
   getMeta: B.getBadgeMeta, mergeCatalog: B.mergeBadgeCatalog, enrichEarned: B.enrichEarnedBadge
  },
  api, examApi, getBootstrap, getPublicBundle, getCachedPublicBundle,
  getModulesManifest, loadModule, registerModule,
  auth, cart, push, badge,
  google: { renderButton: renderGoogleButton },
  payments: { startCheckout: startRazorpayCheckout },
  i18n: { getLang, setLang, t, apply: applyI18nToDom, switchHtml: renderLangSwitchHtml, loadPack: loadLangPack },
  t, pwa, backGuard, isEmbedMode, resolveAsset, resolvePage,
  renderTopbar: SHELL.renderTopbar || UI_MOD.renderTopbar,
  syncTopbarHeightVar,
  initWidgets: SHELL.initWidgets || UI_MOD.initWidgets,
  injectHtmlWithScripts: SHELL.injectHtmlWithScripts || UI_MOD.injectHtmlWithScripts,
  ui: UI, openProfileModal, openChangePasswordModal, openReportErrorModal,
  initSupportWidget: noop, /* OBS-22 [P0]: Zero WhatsApp FAB */
  initMarquee: SHELL.initMarquee || UI_MOD.initMarquee,
  initFooter: SHELL.initFooter || UI_MOD.initFooter,
  hydrateDynamicSocials: SHELL.hydrateDynamicSocials || UI_MOD.hydrateDynamicSocials,
  initScrollReveal, initDatePickers, initStandaloneBackBar, registerSW
 };
 /* 10. LIFECYCLE BOOTSTRAP HOOKS (Safe for Dynamic gpn-boot.js Injection) */
 let _domBootRan = false, _loadBootRan = false;
 function runDomBootstrap() {
  if (_domBootRan) return;
  _domBootRan = true;
  hydrateAssets(document); applyI18nToDom(document); initDiagonalArrowGuard(); sweepBrokenImages(document);
  wireGlobalHomeNavigation(); syncTopbarActiveState(); syncTopbarInstallState(); syncTopbarHeightVar();
  initStandaloneBackBar(); schedulePaintReadyAnimations(); initScrollReveal(document); initDatePickers(document);
  backGuard.init(); badge.clear();
 }
 function runLoadBootstrap() {
  if (_loadBootRan) return;
  _loadBootRan = true;
  hydrateAssets(document); sweepBrokenImages(document); syncTopbarInstallState(); syncTopbarHeightVar();
  triggerPaintReadyAnimations(); registerSW();
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runDomBootstrap); else runDomBootstrap();
 if (document.readyState === 'complete') runLoadBootstrap(); else global.addEventListener('load', runLoadBootstrap);
 document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') badge.clear(); });
})(window);
