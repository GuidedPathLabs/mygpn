/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/assets/core-shell.js
 * Role: App Chrome & Navigation Shell — 2-Row Sticky Topbar, PWA Install Bar,
 *       Persistent Floating Back Button backed by sessionStorage Stack
 *       ({ url, tab, childId }), Chrome-Free ?embed=1 Guard, Live Office Hours
 *       Sync (Bootstrap & Public Bundle), Unified PWA App Shell + Sorted
 *       Drawer (Rules & Info Hub -> digital/#exam-rules; Live Class Schedule
 *       hidden for ONLINE-only students), and Full window.GPN_SHELL +
 *       window.GPN_NAV Export.
 * Requires: assets/core-urls.js, assets/core-i18n.js, assets/core-ui.js,
 *           assets/core-shell-fx.js
 * Exposes:  window.GPN_SHELL, window.GPN_NAV
 * ============================================================================ */

(function (global) {
  'use strict';

  const MAN = global.GPN_MANIFEST || {};
  const U = global.GPN_URLS || global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};
  const UIM = global.GPN_UI || {};
  const UI = UIM.ui || {};
  const FX = global.GPN_SHELL_FX || {};

  const VER = String(MAN.APP_VERSION || U.VERSION || '2026.6.1');
  const URLS = U.URLS || {};
  const IOS_KEY = (U.STORAGE_KEYS && U.STORAGE_KEYS.IOS_INSTALL_TAPPED_KEY) || 'gpn_ios_install_tapped';

  const NAV_STACK_KEY = 'gpn_nav_stack_v1';
  const NAV_PENDING_KEY = 'gpn_nav_pending_restore_v1';
  const PORTAL_RETURN_KEY = 'gpn_portal_return_state';
  const MAX_NAV_STACK = 30;

  const $ = (id) => document.getElementById(id);
  const Q = (s, r) => (r || document).querySelector(s);
  const QA = (s, r) => (r || document).querySelectorAll(s);
  const noop = () => {};
  const on = (el, ev, fn, o) => el && el.addEventListener(ev, fn, o);

  const t = I18N.t || ((k, fb) => (fb !== undefined ? fb : k));
  const getLang = I18N.getLang || (() => 'en');
  const applyI18n = I18N.applyI18nToDom || noop;
  const langSw = I18N.renderLangSwitchHtml || (() => '');

  const esc = UI.esc || ((v) => String(v == null ? '' : v));
  const hLbl = UI.humanLabel || ((v) => String(v || '-'));
  const toast = UI.toast || noop;
  const openModal = UI.openModal || noop;
  const openHelp = UI.openHelp || noop;
  const r2Ico = UI.r2Icon || (() => '');
  const imgFb = UI.imgWithFallback || (() => '');
  const svgFb = UI.svgFallback || (() => '');
  const sweepImg = UI.sweepBrokenImages || noop;
  const setOfficeHours = UI.setOfficeHours || UIM.setOfficeHours || noop;
  const hydrateOfficeHours = UI.hydrateOfficeHours || UIM.hydrateOfficeHours || noop;

  const syncLock = UIM.syncBodyScrollLock || noop;
  const inSub = U.isInSubfolder || (() => /\/digital(\/|$)/i.test(String(global.location.pathname || '')));
  const resAsset = U.resolveAsset || ((p) => String(p || ''));
  const resPage = U.resolvePage || ((p) => String(p || './index.html'));
  const isEmbed = U.isEmbedMode || (() => false);
  const isHome = U.isHomePage || (() => false);
  const homeHref = U.homeHref || (() => resPage('index.html'));
  const ver = () => String((global.GPN && global.GPN.VERSION) || VER);

  const extA = ' target="_blank" rel="noopener noreferrer"';
  const mk = (tg, id, cls) => {
    const e = document.createElement(tg);
    if (id) e.id = id;
    if (cls) e.className = cls;
    return e;
  };
  const btn = (cls, id, html, ex = '') => (
    `<button type="button" class="gpn-btn ${cls}"${id ? ` id="${id}"` : ''}${ex ? ' ' + ex : ''}>${html}</button>`
  );
  const tbA = (href, ico, fk, lk, fb, cls, nk, ext) => (
    `<a class="gpn-nav-ico-btn with-lbl${cls ? ' ' + cls : ''}"` +
      (nk ? ` data-nav-key="${nk}"` : '') +
      ` href="${esc(href)}"${ext ? extA : ''} title="${esc(fb)}" aria-label="${esc(fb)}">` +
      imgFb(ico, fk, fb) +
      `<span class="gpn-nav-ico-lbl" data-i18n="${lk}">${esc(t(lk, fb))}</span>` +
    '</a>'
  );

  function callAcct(fn, a, b) {
    const m = global.GPN_MODALS || {};
    if (typeof m[fn] === 'function') return m[fn](a, b);
    toast('Loading account dialog...', 'info');
    return undefined;
  }

  /* ==========================================================================
   * 00A. PERSISTENT FLOATING BACK BUTTON & SESSION NAVIGATION STACK
   *      Stores [{ url, tab, childId }] in sessionStorage.
   *      - Restores exact previous screen, active tab & selected child.
   *      - Auto-hides on App Home (empty stack) & during active timed Exam Room.
   *      - Never kicks direct-link visitors out of the app.
   * ========================================================================== */
  const _navCtx = {
    tab: '',
    childId: '',
    role: '',
    userId: '',
    onRestore: null
  };
  let _restoringNav = false;

  function normalizeNavUrl(rawUrl) {
    try {
      const u = new URL(rawUrl || global.location.href, global.location.href);
      return u.pathname + u.search + u.hash;
    } catch (e) {
      return String(rawUrl || (global.location.pathname + global.location.search + global.location.hash));
    }
  }

  function samePageWithoutHash(urlA, urlB) {
    try {
      const a = new URL(urlA, global.location.href);
      const b = new URL(urlB, global.location.href);
      return a.pathname === b.pathname && a.search === b.search;
    } catch (e) {
      return String(urlA || '').split('#')[0] === String(urlB || '').split('#')[0];
    }
  }

  function readNavStack() {
    try {
      const raw = global.sessionStorage.getItem(NAV_STACK_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter((x) => x && typeof x === 'object' && x.url) : [];
    } catch (e) {
      return [];
    }
  }

  function writeNavStack(arr) {
    try {
      const trimmed = Array.isArray(arr) ? arr.slice(-MAX_NAV_STACK) : [];
      global.sessionStorage.setItem(NAV_STACK_KEY, JSON.stringify(trimmed));
    } catch (e) {}
    syncFloatingBackVisibility();
  }

  function clearNavStack() {
    try { global.sessionStorage.removeItem(NAV_STACK_KEY); } catch (e) {}
    syncFloatingBackVisibility();
  }

  function getActiveAuthIdentity() {
    try {
      const u = global.GPN && global.GPN.auth && typeof global.GPN.auth.getUser === 'function'
        ? global.GPN.auth.getUser()
        : null;
      return {
        role: String((u && u.role) || _navCtx.role || '').trim().toUpperCase(),
        userId: String((u && u.userId) || _navCtx.userId || '').trim()
      };
    } catch (e) {
      return { role: _navCtx.role || '', userId: _navCtx.userId || '' };
    }
  }

  function setNavContext(ctx = {}) {
    if (ctx.tab !== undefined) _navCtx.tab = String(ctx.tab || '').trim();
    if (ctx.childId !== undefined) _navCtx.childId = String(ctx.childId || '').trim();
    if (ctx.role !== undefined) _navCtx.role = String(ctx.role || '').trim().toUpperCase();
    if (ctx.userId !== undefined) _navCtx.userId = String(ctx.userId || '').trim();
    if (typeof ctx.onRestore === 'function') _navCtx.onRestore = ctx.onRestore;
  }

  function pushCurrentState(opts = {}) {
    if (_restoringNav || isEmbed()) return;
    if (document.body && document.body.classList.contains('exam-room-active')) return;

    const curUrl = normalizeNavUrl(opts.url || global.location.href);
    const nextUrl = opts.nextUrl ? normalizeNavUrl(opts.nextUrl) : '';
    const tab = opts.tab !== undefined ? String(opts.tab || '').trim() : _navCtx.tab;
    const childId = opts.childId !== undefined ? String(opts.childId || '').trim() : _navCtx.childId;

    // Avoid pushing a no-op duplicate when clicking the exact current URL without tab/child change
    if (nextUrl && nextUrl === curUrl && opts.tab === undefined && opts.childId === undefined) {
      return;
    }

    const stack = readNavStack();
    const top = stack.length ? stack[stack.length - 1] : null;
    if (top && top.url === curUrl && (top.tab || '') === (tab || '') && (top.childId || '') === (childId || '')) {
      return;
    }

    const ident = getActiveAuthIdentity();
    stack.push({
      url: curUrl,
      tab: tab || '',
      childId: childId || '',
      role: ident.role,
      userId: ident.userId,
      ts: Date.now()
    });
    writeNavStack(stack);
  }

  function consumePendingRestore() {
    try {
      const raw = global.sessionStorage.getItem(NAV_PENDING_KEY);
      if (!raw) return null;
      const entry = JSON.parse(raw);
      if (!entry || typeof entry !== 'object') {
        global.sessionStorage.removeItem(NAV_PENDING_KEY);
        return null;
      }
      if (entry.url && !samePageWithoutHash(entry.url, global.location.href)) {
        return null;
      }
      global.sessionStorage.removeItem(NAV_PENDING_KEY);
      return entry;
    } catch (e) {
      return null;
    }
  }

  function syncPortalReturnForEntry(entry) {
    if (!entry || !/\/portal\.html(\?|$|#)/i.test(String(entry.url || ''))) return;
    if (!entry.tab && !entry.childId) return;
    const ident = getActiveAuthIdentity();
    const role = entry.role || ident.role;
    const userId = entry.userId || ident.userId;
    if (!['STUDENT', 'PARENT'].includes(role)) return;
    try {
      global.sessionStorage.setItem(PORTAL_RETURN_KEY, JSON.stringify({
        role,
        userId,
        section: entry.tab || 'home',
        childId: entry.childId || '',
        pendingRestore: true,
        ts: Date.now()
      }));
    } catch (e) {}
  }

  function goBackNav() {
    if (document.body && document.body.classList.contains('exam-room-active')) return false;
    const stack = readNavStack();
    if (!stack.length) {
      syncFloatingBackVisibility();
      return false;
    }

    const entry = stack.pop();
    writeNavStack(stack);
    if (!entry || !entry.url) return false;

    // Fast in-page restore when returning to a previous tab/child on the exact same page
    if (samePageWithoutHash(entry.url, global.location.href) && typeof _navCtx.onRestore === 'function') {
      _restoringNav = true;
      try {
        _navCtx.tab = entry.tab || '';
        _navCtx.childId = entry.childId || '';
        _navCtx.onRestore(entry);
        try { global.scrollTo(0, 0); } catch (e) {}
      } finally {
        setTimeout(() => { _restoringNav = false; }, 60);
      }
      syncFloatingBackVisibility();
      return true;
    }

    // Cross-page restore: persist target tab + childId for the destination page to consume
    try {
      global.sessionStorage.setItem(NAV_PENDING_KEY, JSON.stringify(entry));
    } catch (e) {}
    syncPortalReturnForEntry(entry);

    global.location.href = entry.url;
    return true;
  }

  function getBackLabel() {
    return getLang() === 'hi' ? 'वापस' : 'Back';
  }

  function ensureFloatingBackButton() {
    if (isEmbed() || !document.body) return null;
    let el = $('gpnFloatBackBtn');
    if (!el) {
      el = mk('button', 'gpnFloatBackBtn', 'gpn-float-back gpn-no-print gpn-hidden');
      el.type = 'button';
      el.setAttribute('aria-label', getBackLabel());
      el.innerHTML =
        '<span class="gpn-float-back-arrow" aria-hidden="true">←</span>' +
        `<span class="gpn-float-back-lbl">${esc(getBackLabel())}</span>`;
      on(el, 'click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        goBackNav();
      });
      document.body.appendChild(el);
    } else {
      const lbl = Q('.gpn-float-back-lbl', el);
      const txt = getBackLabel();
      if (lbl) lbl.textContent = txt;
      el.setAttribute('aria-label', txt);
    }
    return el;
  }

  function syncFloatingBackVisibility() {
    if (!document.body) return;
    if (isEmbed()) {
      const ex = $('gpnFloatBackBtn');
      if (ex) ex.classList.add('gpn-hidden');
      document.body.classList.remove('gpn-has-float-back');
      return;
    }

    // App Home always hides Back & resets stale cross-session stack
    if (isHome()) {
      const ex = $('gpnFloatBackBtn');
      if (ex) ex.classList.add('gpn-hidden');
      document.body.classList.remove('gpn-has-float-back');
      return;
    }

    const el = ensureFloatingBackButton();
    if (!el) return;

    const stack = readNavStack();
    const inExam = document.body.classList.contains('exam-room-active');
    const shouldShow = stack.length > 0 && !inExam;

    el.classList.toggle('gpn-hidden', !shouldShow);
    el.hidden = !shouldShow;
    document.body.classList.toggle('gpn-has-float-back', shouldShow);
  }

  function initFloatingBack() {
    if (isEmbed()) return;
    if (isHome()) {
      clearNavStack();
      return;
    }
    ensureFloatingBackButton();
    syncFloatingBackVisibility();
  }

  on(global, 'gpn:langchange', () => {
    const el = $('gpnFloatBackBtn');
    if (el) {
      const lbl = Q('.gpn-float-back-lbl', el);
      const txt = getBackLabel();
      if (lbl) lbl.textContent = txt;
      el.setAttribute('aria-label', txt);
    }
  });

  on(global, 'pageshow', syncFloatingBackVisibility);

  const navApi = {
    pushCurrent: pushCurrentState,
    setContext: setNavContext,
    goBack: goBackNav,
    consumePendingRestore,
    getStack: readNavStack,
    clear: clearNavStack,
    syncVisibility: syncFloatingBackVisibility,
    isRestoring: () => _restoringNav
  };
  global.GPN_NAV = navApi;

  /* ==========================================================================
   * 00B. EARLY CHROME-FREE ?embed=1 GUARD & LIVE OFFICE HOURS SYNC
   * ========================================================================== */
  function applyEmbedBodyClass() {
    if (!isEmbed()) return;
    if (document.documentElement) document.documentElement.classList.add('gpn-embed');
    if (document.body) {
      document.body.classList.add('is-embed');
      document.body.classList.remove('gpn-has-bottom-nav', 'gpn-has-back-bar', 'gpn-has-standalone-backbar', 'gpn-has-float-back');
    }
    ['gpnTopbarSlot', 'gpnFooter', 'gpnZoneTop', 'gpnZoneMiddle', 'gpnZoneBottom', 'gpnMarqueeBar', 'gpnStandaloneBackBar', 'gpnBottomNav', 'gpnFloatBackBtn'].forEach((id) => {
      const el = $(id);
      if (el) {
        el.innerHTML = '';
        el.classList.add('gpn-hidden');
      }
    });
  }

  let _officeHoursSynced = false;

  function applyOfficeHoursPayload(data) {
    if (!data || typeof data !== 'object') return false;
    const beforeEn = (UI.getOfficeHours && UI.getOfficeHours('en')) || '';
    const beforeHi = (UI.getOfficeHours && UI.getOfficeHours('hi')) || '';
    const hasFields = Boolean(
      data.officeHoursEn || data.OFFICE_HOURS_EN ||
      data.officeHoursHi || data.OFFICE_HOURS_HI ||
      data.officeHours ||
      (data.settings && (data.settings.OFFICE_HOURS_EN || data.settings.OFFICE_HOURS_HI))
    );
    if (!hasFields) return false;
    setOfficeHours(data);
    const afterEn = (UI.getOfficeHours && UI.getOfficeHours('en')) || beforeEn;
    const afterHi = (UI.getOfficeHours && UI.getOfficeHours('hi')) || beforeHi;
    if (global.GPN) {
      if (afterEn) global.GPN.OFFICE_HOURS = afterEn;
      if (afterHi) global.GPN.OFFICE_HOURS_HI = afterHi;
    }
    return true;
  }

  function syncLiveOfficeHours(force) {
    if (_officeHoursSynced && !force) return;
    const g = global.GPN;
    if (!g) return;
    _officeHoursSynced = true;

    try {
      if (typeof g.getCachedPublicBundle === 'function') {
        applyOfficeHoursPayload(g.getCachedPublicBundle());
      }
    } catch (e) {}

    let fetchedFromBundle = false;
    const checkBootstrapFallback = () => {
      if (fetchedFromBundle || typeof g.getBootstrap !== 'function') return;
      g.getBootstrap(Boolean(force))
        .then((boot) => {
          if (boot) applyOfficeHoursPayload(boot);
          hydrateOfficeHours(document);
        })
        .catch(noop);
    };

    if (typeof g.getPublicBundle === 'function') {
      g.getPublicBundle({
        force: Boolean(force),
        onFresh: (bundle) => {
          if (bundle && applyOfficeHoursPayload(bundle)) {
            fetchedFromBundle = true;
          }
          hydrateOfficeHours(document);
        }
      })
        .then((bundle) => {
          if (bundle && applyOfficeHoursPayload(bundle)) {
            fetchedFromBundle = true;
          }
          hydrateOfficeHours(document);
          if (!fetchedFromBundle) checkBootstrapFallback();
        })
        .catch(checkBootstrapFallback);
    } else {
      checkBootstrapFallback();
    }
  }

  on(global, 'gpn:ready', () => {
    if (global.GPN) global.GPN.nav = navApi;
    applyEmbedBodyClass();
    initFloatingBack();
    syncLiveOfficeHours(false);
  });

  on(global, 'gpn:bundleupdated', (ev) => {
    const b = ev && ev.detail && ev.detail.bundle;
    if (b) applyOfficeHoursPayload(b);
  });

  if (document.readyState === 'loading') {
    on(document, 'DOMContentLoaded', () => {
      applyEmbedBodyClass();
      initFloatingBack();
    }, { once: true });
  } else {
    applyEmbedBodyClass();
    initFloatingBack();
  }

  /* ==========================================================================
   * 01. TOPBAR, PWA INSTALL BAR & GLOBAL HOME NAVIGATION (SUPPRESSED IN EMBED)
   * ========================================================================== */
  let _tbObs = null;

  function syncTopbarHeightVar() {
    if (isEmbed()) {
      document.documentElement.style.setProperty('--gpn-topbar-h', '0px');
      return;
    }
    const el = Q('.gpn-topbar-wrap,.gpn-topbar');
    if (!el) return;
    const h = Math.ceil(el.getBoundingClientRect().height || 0);
    if (h > 40) document.documentElement.style.setProperty('--gpn-topbar-h', (h + 6) + 'px');
  }

  const hasIosInstallTapped = () => {
    try { return localStorage.getItem(IOS_KEY) === '1'; } catch (e) { return false; }
  };

  const markIosInstallTapped = () => {
    try { localStorage.setItem(IOS_KEY, '1'); } catch (e) {}
  };

  function openIosInstallGuideModal() {
    const hi = getLang() === 'hi';
    const ttl = hi ? 'GPN Central HUB ऐप इंस्टॉल करें' : 'Install GPN Central HUB App';
    const steps = hi
      ? [
          '<strong>Share (□↑)</strong> आइकन पर टैप करें।',
          '<strong>"Add to Home Screen"</strong> चुनें।',
          'ऊपर दाईं ओर <strong>"Add"</strong> पर टैप करें।'
        ]
      : [
          'Tap the <strong>Share (□↑)</strong> icon in Safari.',
          'Scroll down and tap <strong>"Add to Home Screen"</strong>.',
          'Tap <strong>"Add"</strong> to launch full-screen anytime.'
        ];

    const bodyHtml =
      `<p class="gpn-muted gpn-mt-0">${hi ? 'iPhone/iPad में 3 चरणों से ऐप जोड़ें:' : 'Add GPN Central HUB to Home Screen in 3 taps:'}</p>` +
      `<ol class="gpn-ol-steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;

    openModal(ttl, bodyHtml, {
      titleHtml: r2Ico(URLS.NAV_INSTALL, 'instal', 'gpn-r2-ico-sm') + `<span>${esc(ttl)}</span>`,
      size: 'sm',
      centeredZoom: true,
      footerHtml: btn('gpn-btn-primary gpn-btn-sm', '', hi ? 'समझ गया' : 'Got It', 'onclick="GPN.ui.closeModal()"')
    });
  }

  function syncTopbarActiveState() {
    const h = String(global.location.hash || '').replace(/^#/, '').toLowerCase();
    const dig = inSub();
    const hm = isHome();
    QA('.gpn-nav-ico-btn[data-nav-key]').forEach((el) => {
      const k = el.dataset.navKey;
      el.classList.toggle('is-active', (k === 'home' && hm) || (dig && k === h));
    });
  }

  function syncTopbarInstallState() {
    const p = global.GPN && global.GPN.pwa;
    const st = p
      ? p.isStandalone()
      : (global.matchMedia('(display-mode: standalone)').matches || global.navigator.standalone === true);
    const ios = p ? p.isIOS() : false;
    const nat = p ? p.hasNativePrompt() : false;
    const tap = hasIosInstallTapped();
    const blk = isEmbed() || document.body.classList.contains('exam-room-active') || st;

    QA('.gpn-install-tray').forEach((e) => e.classList.toggle('gpn-hidden', blk || !((!ios && nat) || (ios && !tap))));
    QA('.gpn-nav-ico-btn.is-ios-install').forEach((e) => e.classList.toggle('gpn-hidden', blk || !(ios && tap)));
    requestAnimationFrame(syncTopbarHeightVar);
  }

  function wireGlobalHomeNavigation() {
    if (isHome() || isEmbed()) return;
    const target = homeHref();
    QA('.gpn-topbar .gpn-brand').forEach((b) => {
      if (b.dataset.gpnHomeWired === '1') return;
      b.dataset.gpnHomeWired = '1';
      b.classList.add('gpn-brand-home');
      b.setAttribute('role', 'link');
      b.setAttribute('tabindex', '0');
      const go = (ev) => {
        if (!(ev && ev.target && ev.target.closest('a,button')) && !document.body.classList.contains('exam-room-active')) {
          global.location.href = target;
        }
      };
      on(b, 'click', go);
      on(b, 'keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          go(ev);
        }
      });
    });

    const act = Q('.gpn-topbar:not(.gpn-topbar-2row) .gpn-topbar-actions');
    if (act && !Q('a[href*="index.html"]', act)) {
      const a = mk('a', '', 'gpn-btn gpn-btn-sm');
      a.href = target;
      a.innerHTML = r2Ico(URLS.NAV_HOME, 'nav-home', 'gpn-r2-ico-xs') + ' <span class="gpn-hide-xs">Home</span>';
      act.insertBefore(a, act.firstChild);
    }
  }

  function renderTopbar(targetId, opts = {}) {
    const host = typeof targetId === 'string' ? $(targetId) : targetId;
    if (!host) return null;
    if (isEmbed()) {
      applyEmbedBodyClass();
      host.innerHTML = '';
      host.classList.add('gpn-hidden');
      syncTopbarHeightVar();
      return null;
    }

    const hm = isHome();
    const hmUrl = hm ? '#top' : homeHref();
    host.classList.add('gpn-topbar-wrap', 'gpn-no-print');
    host.classList.remove('gpn-hidden');
    host.innerHTML =
      '<header class="gpn-topbar gpn-topbar-2row">' +
        '<div class="gpn-tb-row1">' +
          `<a class="gpn-brand${hm ? '' : ' gpn-brand-home'}" href="${esc(hmUrl)}" title="GPN Central HUB">` +
            `<img src="${esc(resAsset(URLS.HUB_EMBLEM || 'assets/icons/hub-emblem.png'))}" alt="GPN Central HUB" class="gpn-logo-circle" data-fallback-key="logo" loading="eager" decoding="sync" fetchpriority="high" onerror="this.onerror=null;this.dataset.gpnFbApplied='1';this.src='${svgFb('logo')}'">` +
            '<div class="gpn-brand-text">' +
              `<div class="gpn-brand-title" data-i18n="app_name">${esc(t('app_name', 'GPN Central HUB'))}</div>` +
              `<div class="gpn-brand-sub" data-i18n="app_sub">${esc(t('app_sub', '(Guided Path Noida - Serving since 2019)'))}</div>` +
            '</div>' +
          '</a>' +
          '<div class="gpn-tb-r1-right">' +
            `<button type="button" class="gpn-nav-ico-btn with-lbl is-r1-help" data-gpn-help="${esc(opts.helpTopic || 'home')}" title="Quick Help" aria-label="Help">` +
              imgFb(URLS.NAV_HELP, 'nav-help', 'Help') +
              `<span class="gpn-nav-ico-lbl" data-i18n="tb_help">${esc(t('tb_help', 'Help'))}</span>` +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-tb-row2" id="gpnTopbarRow2">' +
          `<div class="gpn-tb-r2-left">${langSw()}<span class="gpn-tb-divider" aria-hidden="true"></span></div>` +
          '<div class="gpn-tb-r2-right">' +
            tbA(URLS.WEBSITE, URLS.NAV_WEBSITE, 'nav-website', 'tb_website', 'Website', '', '', 1) +
            tbA(resPage('digital/#about'), URLS.NAV_ABOUT, 'about-us', 'tb_about', 'About', '', 'about') +
            tbA(resPage('digital/#contact'), URLS.NAV_CONTACT, 'contact-us', 'tb_contact', 'Contact', '', 'contact') +
            tbA(resPage('digital/#locate'), URLS.NAV_LOCATE, 'locate-us', 'tb_locate', 'Locate', '', 'locate') +
            '<span class="gpn-tb-divider" aria-hidden="true"></span>' +
            tbA(hmUrl, URLS.NAV_HOME, 'nav-home', 'tb_home', 'Home', 'is-home', 'home') +
            '<button type="button" class="gpn-nav-ico-btn with-lbl is-ios-install gpn-hidden" data-gpn-install-trigger="1" title="Install App" aria-label="Install App">' +
              imgFb(URLS.NAV_INSTALL, 'instal', 'Install App') +
              `<span class="gpn-nav-ico-lbl" data-i18n="tb_install">${esc(t('tb_install', 'Install'))}</span>` +
            '</button>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<div class="gpn-install-tray gpn-hidden" id="gpnInstallTray">' +
        '<button type="button" class="gpn-install-btn" id="btnInstallApp" data-gpn-install-trigger="1">' +
          imgFb(URLS.NAV_INSTALL, 'instal', 'Install App', 'gpn-install-ico') +
          '<span class="gpn-install-sep" aria-hidden="true"></span>' +
          '<span class="gpn-install-copy">' +
            `<span class="gpn-install-title" data-i18n="install_app">${esc(t('install_app', 'Install GPN Central HUB App'))}</span>` +
            `<span class="gpn-install-sub" data-i18n="install_auto_hide">${esc(t('install_auto_hide', 'Disappears automatically once installed'))}</span>` +
          '</span>' +
        '</button>' +
      '</div>';

    sweepImg(host);
    applyI18n(host);
    syncTopbarActiveState();
    syncTopbarInstallState();
    syncTopbarHeightVar();
    initFloatingBack();
    syncLiveOfficeHours(false);

    if (typeof ResizeObserver === 'function') {
      if (_tbObs) {
        try { _tbObs.disconnect(); } catch (e) {}
      }
      _tbObs = new ResizeObserver(syncTopbarHeightVar);
      _tbObs.observe(host);
    }
    return host;
  }

  on(global, 'hashchange', syncTopbarActiveState);
  on(global, 'resize', syncTopbarHeightVar, { passive: true });

  /* ==========================================================================
   * 02. LEGACY STANDALONE BACK BAR TEARDOWN + FLOATING BACK SYNC
   * ========================================================================== */
  function initStandaloneBackBar() {
    const existing = $('gpnStandaloneBackBar');
    if (existing) existing.remove();
    if (document.body) {
      document.body.classList.remove('gpn-has-standalone-backbar', 'gpn-has-back-bar');
    }
    initFloatingBack();
  }

  /* ==========================================================================
   * 03. CLEAN 2-LINE FOOTER & LIVE OFFICE HOURS HOOK (CHROME-FREE IN EMBED)
   * ========================================================================== */
  function initFooter(targetId, opts = {}) {
    if (isEmbed()) {
      applyEmbedBodyClass();
      const el = $(targetId || 'gpnFooter');
      if (el) {
        el.innerHTML = '';
        el.classList.add('gpn-hidden');
      }
      return;
    }
    if (typeof FX.initFooter === 'function') {
      FX.initFooter(targetId, opts);
    }
    syncLiveOfficeHours(false);
    hydrateOfficeHours(document);
  }

  /* ==========================================================================
   * 04. UNIFIED PWA APP SHELL & STRICT SORTED SLIDE-OUT DRAWER
   * ========================================================================== */
  const shIco = (it) => (
    (it && it.iconUrl)
      ? r2Ico(it.iconUrl, it.fallbackKey || it.id || 'logo', 'gpn-r2-ico-sm')
      : `<span>${esc((it && it.icon) || '•')}</span>`
  );

  const dItem = (x) => {
    if (!x) return '';
    if (x.href) {
      return `<a class="gpn-drawer-item" href="${esc(x.href)}"${x.external ? extA : ''}>${shIco(x)}<span>${esc(x.label)}</span></a>`;
    }
    return `<button type="button" class="gpn-drawer-item" data-shell-id="${esc(x.id)}">${shIco(x)}<span>${esc(x.label)}</span></button>`;
  };

  const dLink = (href, ico, fk, lbl, ext) => (
    `<a class="gpn-drawer-item" href="${esc(href)}"${ext ? extA : ''}>${r2Ico(ico, fk, 'gpn-r2-ico-sm')}<span>${esc(lbl)}</span></a>`
  );

  const dBtn = (id, ico, fk, lbl, cls, ex) => (
    `<button type="button" class="gpn-drawer-item${cls ? ' ' + cls : ''}" id="${id}">${r2Ico(ico, fk, 'gpn-r2-ico-sm')}${ex || `<span>${esc(lbl)}</span>`}</button>`
  );

  function renderAppShell(cfg = {}) {
    if (isEmbed()) {
      applyEmbedBodyClass();
      return null;
    }

    const auth = global.GPN && global.GPN.auth;
    const push = global.GPN && global.GPN.push;
    const user = cfg.user || (auth && auth.getUser()) || {};
    const items = Array.isArray(cfg.items) ? cfg.items : [];
    const extras = Array.isArray(cfg.drawerItems) ? cfg.drawerItems : [];
    const onSelect = typeof cfg.onSelect === 'function' ? cfg.onSelect : noop;

    const userRole = String(user.role || '').toUpperCase();
    const userMode = String(user.mode || '').toUpperCase();
    const isOnlineOnlyStudent = userRole === 'STUDENT' && userMode === 'ONLINE';

    document.body.classList.add('gpn-has-bottom-nav');
    initStandaloneBackBar();
    ['gpnBottomNav', 'gpnDrawerBackdrop', 'gpnMenuDrawer'].forEach((id) => $(id) && $(id).remove());

    /* Desktop Left Rail (>= 1024px) */
    const rail = cfg.railId ? $(cfg.railId) : null;
    if (rail) {
      const rRow = (it) => (
        it.href
          ? `<a class="gpn-nav-btn" href="${esc(it.href)}"${it.external ? extA : ''}>${shIco(it)}<span>${esc(it.label)}</span></a>`
          : `<button type="button" class="gpn-nav-btn" data-shell-id="${esc(it.id)}">${shIco(it)}<span>${esc(it.label)}</span>` +
              (it.badge ? `<span class="gpn-nav-badge" data-badge-for="${esc(it.id)}">${esc(it.badge)}</span>` : '') +
            '</button>'
      );
      rail.innerHTML =
        `<div class="gpn-rail-section">${esc(cfg.railTitle || 'Navigation')}</div>` +
        items.map(rRow).join('') +
        (extras.length
          ? `<div class="gpn-rail-section">Quick Links</div>${extras.filter((x) => x && (x.href || x.id)).map(rRow).join('')}`
          : '');
      sweepImg(rail);
    }

    /* Mobile / Tablet Fixed Bottom Nav (< 1024px) */
    const bItems = (Array.isArray(cfg.bottomItems) && cfg.bottomItems.length) ? cfg.bottomItems.slice(0, 4) : items.slice(0, 4);
    const bnav = mk('nav', 'gpnBottomNav', 'gpn-bottom-nav gpn-no-print');
    bnav.setAttribute('aria-label', 'App Navigation');
    bnav.style.gridTemplateColumns = `repeat(${bItems.length + 1}, minmax(0, 1fr))`;
    bnav.innerHTML = bItems.map((it) => {
      const ico = it.iconUrl
        ? r2Ico(it.iconUrl, it.fallbackKey || it.id || 'logo', 'gpn-r2-ico-sm')
        : `<span class="gpn-bnav-ico">${esc(it.icon || '•')}</span>`;
      if (it.href) {
        return `<a class="gpn-bnav-btn" href="${esc(it.href)}"${it.external ? extA : ''}>${ico}<span class="gpn-bnav-lbl">${esc(it.shortLabel || it.label)}</span></a>`;
      }
      return (
        `<button type="button" class="gpn-bnav-btn" data-shell-id="${esc(it.id)}">${ico}` +
          `<span class="gpn-bnav-lbl">${esc(it.shortLabel || it.label)}</span>` +
          (it.badge ? `<span class="gpn-bnav-badge" data-badge-for="${esc(it.id)}">${esc(it.badge)}</span>` : '') +
        '</button>'
      );
    }).join('') +
      `<button type="button" class="gpn-bnav-btn" id="gpnOpenMenuBtn">` +
        '<span class="gpn-bnav-ico">☰</span>' +
        `<span class="gpn-bnav-lbl">${esc(cfg.moreLabel || t('nav_menu', 'Menu'))}</span>` +
      '</button>';

    document.body.appendChild(bnav);
    sweepImg(bnav);

    /* Strict Sorted Drawer: #1 Home -> Portal/Study -> Info/External -> Account/Controls */
    const ovf = items.slice(4);
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(userRole);
    const isDup = (x) => {
      const h = String((x && x.href) || '').toLowerCase();
      const id = String((x && x.id) || '').toLowerCase();
      const l = String((x && x.label) || '').toLowerCase();
      return (h.includes('index.html') && !h.includes('digital')) ||
        /schedule\.html|resources\.html|digital\//.test(h) ||
        (h.includes('guidedpathnoida.in') && !h.includes('my.guidedpathnoida.in')) ||
        ['home', 'schedule', 'resources', 'hubs', 'digital', 'website'].includes(id) ||
        /live class schedule|resources hub|rules & info/.test(l);
    };

    const custom = extras.filter((x) => x && !isDup(x));
    const vault = custom.find((x) => /vault|receipt/i.test(`${x.id || ''} ${x.label || ''}`));

    const dHtml = [
      dLink(homeHref(), URLS.NAV_HOME, 'nav-home', t('nav_home', 'Home')),
      '<hr class="gpn-divider">',
      ovf.map(dItem).join(''),
      !isOnlineOnlyStudent
        ? dLink(resPage('schedule.html'), URLS.ICON_CLASS_SCHEDULES, 'icon-class-schedules', 'Live Class Schedule')
        : '',
      vault ? dItem(vault) : '',
      custom.filter((x) => x !== vault).map(dItem).join(''),
      dLink(resPage('resources.html'), URLS.ICON_STUDY_FILES, 'icon-study-files', t('menu_hubs', 'Resources Hub')),
      '<hr class="gpn-divider">',
      dLink(resPage('digital/#exam-rules'), URLS.ICON_INFO_EXAM_RULES || URLS.ICON_INFO_ABOUT, 'info-exam-rules', t('menu_digital', 'Rules & Info Hub')),
      dLink(URLS.WEBSITE, URLS.NAV_WEBSITE, 'nav-website', URLS.WEBSITE_LABEL, 1),
      '<hr class="gpn-divider">',
      (user && user.userId)
        ? dBtn('gpnDrawerProfileBtn', URLS.ICON_PROFILE, 'icon-profile', t('menu_profile', 'My Profile & Password'))
        : '',
      (user && user.userId)
        ? dBtn(
            'gpnDrawerPushBtn',
            URLS.ICON_ANNOUNCEMENTS,
            'icon-announcements',
            '',
            '',
            `<span class="gpn-flex-1">${esc(t('menu_alerts', 'App Notifications'))}</span>` +
            '<span id="gpnDrawerPushTag" class="gpn-drawer-push-tag gpn-txt-muted">...</span>'
          )
        : '',
      `<div class="gpn-drawer-lang-row"><span class="gpn-muted gpn-fw-600">Language / भाषा</span>${langSw()}</div>`,
      dBtn('gpnDrawerHelpBtn', URLS.NAV_HELP, 'nav-help', t('menu_help', 'Quick Help Guide')),
      !isStaff
        ? dBtn('gpnDrawerReportBtn', URLS.ICON_ERROR_REPORTS, 'icon-error-reports', t('menu_report', 'Having trouble? Report an issue'))
        : '',
      (user && user.userId)
        ? dBtn('gpnDrawerLogoutBtn', URLS.ICON_LOGOUT, 'icon-logout', t('logout', 'Logout'), 'danger')
        : ''
    ].join('');

    const bd = mk('div', 'gpnDrawerBackdrop', 'gpn-drawer-backdrop gpn-no-print');
    const dr = mk('aside', 'gpnMenuDrawer', 'gpn-drawer gpn-no-print');
    dr.setAttribute('aria-label', 'Menu Drawer');
    dr.innerHTML =
      '<div class="gpn-drawer-head">' +
        `<a class="gpn-brand gpn-brand-home" href="${esc(homeHref())}">` +
          `<img src="${esc(resAsset(URLS.HUB_EMBLEM || 'assets/icons/hub-emblem.png'))}" alt="GPN Central HUB" data-fallback-key="logo">` +
          '<div class="gpn-brand-text">' +
            '<div class="gpn-brand-title">GPN Central HUB</div>' +
            `<div class="gpn-brand-sub" data-gpn-version>v${esc(ver())}</div>` +
          '</div>' +
        '</a>' +
        btn('gpn-btn-sm', 'gpnDrawerCloseBtn', '✕', 'aria-label="Close menu"') +
      '</div>' +
      '<div class="gpn-drawer-body">' +
        (user && user.userId
          ? '<div class="gpn-drawer-profile">' +
              `<div class="gpn-drawer-profile-name">${esc(user.fullName || user.displayName || user.name || user.userId)}</div>` +
              `<div class="gpn-drawer-profile-meta">${esc(user.userId)} &middot; ${esc(hLbl(user.role))}${user.className ? ` &middot; ${esc(user.className)}` : ''}</div>` +
            '</div>'
          : '') +
        dHtml +
      '</div>';

    document.body.appendChild(bd);
    document.body.appendChild(dr);
    sweepImg(dr);

    const syncPT = async () => {
      const tg = $('gpnDrawerPushTag');
      if (!tg || !push) return;
      const onS = await push.isSubscribed();
      tg.textContent = onS ? 'ON' : 'OFF';
      tg.className = 'gpn-drawer-push-tag ' + (onS ? 'gpn-txt-ok' : 'gpn-txt-muted');
    };

    const openDrawer = () => {
      bd.classList.add('open');
      dr.classList.add('open');
      syncLock();
      syncPT();
    };

    const closeDrawer = () => {
      bd.classList.remove('open');
      dr.classList.remove('open');
      syncLock();
    };

    on($('gpnOpenMenuBtn'), 'click', openDrawer);
    on($('gpnDrawerCloseBtn'), 'click', closeDrawer);
    on(bd, 'click', closeDrawer);
    on($('gpnDrawerPushBtn'), 'click', async () => {
      if (!push) return;
      const b = $('gpnDrawerPushBtn');
      b.disabled = true;
      await push.toggle();
      b.disabled = false;
      syncPT();
    });
    on($('gpnDrawerProfileBtn'), 'click', () => { closeDrawer(); callAcct('openProfileModal'); });
    on($('gpnDrawerHelpBtn'), 'click', () => { closeDrawer(); openHelp(cfg.helpTopic || 'home'); });
    on($('gpnDrawerReportBtn'), 'click', () => { closeDrawer(); callAcct('openReportErrorModal', cfg.pageName || document.title, 'Menu'); });
    on($('gpnDrawerLogoutBtn'), 'click', () => { closeDrawer(); if (global.GPN && global.GPN.auth) global.GPN.auth.logout(); });

    QA('a.gpn-drawer-item', dr).forEach((a) => on(a, 'click', closeDrawer));

    let currentActiveId = _navCtx.tab || (items[0] && items[0].id) || '';

    const setActive = (id) => {
      currentActiveId = String(id || '').trim();
      setNavContext({ tab: currentActiveId, role: userRole, userId: user.userId || '' });
      QA('[data-shell-id]').forEach((el) => el.classList.toggle('active', el.dataset.shellId === id));
    };

    // Register in-page tab restore handler for floating Back button
    setNavContext({
      tab: currentActiveId,
      role: userRole,
      userId: user.userId || '',
      onRestore: (entry) => {
        if (entry && entry.tab) {
          setActive(entry.tab);
          onSelect(entry.tab, { fromBack: true, childId: entry.childId || '' });
        }
      }
    });

    [rail, bnav, dr].forEach((r) => {
      if (!r) return;
      QA('[data-shell-id]', r).forEach((b) => {
        on(b, 'click', () => {
          const nextId = b.dataset.shellId;
          closeDrawer();
          if (nextId && nextId !== currentActiveId && !_restoringNav) {
            pushCurrentState({ tab: currentActiveId });
          }
          setActive(nextId);
          if (!document.body.classList.contains('exam-room-active')) {
            try { global.scrollTo(0, 0); } catch (e) {}
          }
          onSelect(nextId);
        });
      });
    });

    syncFloatingBackVisibility();
    syncLiveOfficeHours(false);

    return {
      openDrawer,
      closeDrawer,
      setActive,
      updateBadge(id, c) {
        QA(`[data-badge-for="${id}"]`).forEach((b) => {
          b.textContent = c > 0 ? String(c) : '';
          b.classList.toggle('gpn-hidden', !(c > 0));
        });
      }
    };
  }

  /* ==========================================================================
   * 05. EXPORT FULL BACKWARDS-COMPATIBLE window.GPN_SHELL
   * ========================================================================== */
  global.GPN_SHELL = {
    nav: navApi,
    renderTopbar,
    syncTopbarHeightVar,
    syncTopbarActiveState,
    syncTopbarInstallState,
    syncLiveOfficeHours,
    hasIosInstallTapped,
    markIosInstallTapped,
    openIosInstallGuideModal,
    wireGlobalHomeNavigation,
    initStandaloneBackBar,
    initFloatingBack,
    initWidgets: FX.initWidgets || noop,
    injectHtmlWithScripts: FX.injectHtmlWithScripts || noop,
    initMarquee: FX.initMarquee || noop,
    initFooter,
    hydrateDynamicSocials: FX.hydrateDynamicSocials || noop,
    renderAppShell,
    openProfileModal: (o) => callAcct('openProfileModal', o),
    openChangePasswordModal: (f, o) => callAcct('openChangePasswordModal', f, o),
    openReportErrorModal: (p, tb) => callAcct('openReportErrorModal', p, tb),
    triggerPaintReadyAnimations: FX.triggerPaintReadyAnimations || noop,
    schedulePaintReadyAnimations: FX.schedulePaintReadyAnimations || noop,
    initScrollReveal: FX.initScrollReveal || noop,
    initDiagonalArrowGuard: FX.initDiagonalArrowGuard || noop,
    backGuard: FX.backGuard || { init: noop, rearm: noop, disable: noop, enable: noop, isArmed: () => false }
  };

  if (global.GPN) {
    global.GPN.nav = navApi;
  }
})(window);
