/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/assets/core-shell.js
 * Role: App Chrome & Navigation Shell — 2-Row Sticky Topbar, PWA Install Bar,
 *       Chrome-Free ?embed=1 Guard, Pinned Bottom Back Bar Removal (Clean
 *       5-Layer Layout), Live Office Hours Sync (Bootstrap & Public Bundle),
 *       Unified PWA App Shell + Sorted Drawer (synced to GPN.VERSION),
 *       and Full window.GPN_SHELL Re-Export.
 * Requires: assets/core-urls.js, assets/core-i18n.js, assets/core-ui.js,
 *           assets/core-shell-fx.js
 * Exposes: window.GPN_SHELL
 * ============================================================================ */

(function (global) {
  'use strict';

  const MAN = global.GPN_MANIFEST || {};
  const U = global.GPN_URLS || global.GPN_REGISTRY || {};
  const I18N = global.GPN_I18N || {};
  const UIM = global.GPN_UI || {};
  const UI = UIM.ui || {};
  const FX = global.GPN_SHELL_FX || {};

  const VER = String(MAN.APP_VERSION || U.VERSION || '2026.6.0');
  const URLS = U.URLS || {};
  const IOS_KEY = (U.STORAGE_KEYS && U.STORAGE_KEYS.IOS_INSTALL_TAPPED_KEY) || 'gpn_ios_install_tapped';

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
   * 00. EARLY CHROME-FREE ?embed=1 GUARD & LIVE OFFICE HOURS SYNC
   * ========================================================================== */
  function applyEmbedBodyClass() {
    if (!isEmbed()) return;
    if (document.documentElement) document.documentElement.classList.add('gpn-embed');
    if (document.body) {
      document.body.classList.add('is-embed');
      document.body.classList.remove('gpn-has-bottom-nav', 'gpn-has-back-bar', 'gpn-has-standalone-backbar');
    }
    ['gpnTopbarSlot', 'gpnFooter', 'gpnZoneTop', 'gpnZoneMiddle', 'gpnZoneBottom', 'gpnMarqueeBar', 'gpnStandaloneBackBar', 'gpnBottomNav'].forEach((id) => {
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
    applyEmbedBodyClass();
    syncLiveOfficeHours(false);
  });

  on(global, 'gpn:bundleupdated', (ev) => {
    const b = ev && ev.detail && ev.detail.bundle;
    if (b) applyOfficeHoursPayload(b);
  });

  if (document.readyState === 'loading') {
    on(document, 'DOMContentLoaded', applyEmbedBodyClass, { once: true });
  } else {
    applyEmbedBodyClass();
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
   * 02. PINNED BOTTOM BACK BAR PERMANENTLY REMOVED (CLEAN 5-LAYER LAYOUT)
   *     Every standalone page already exposes Home + clickable Brand in the
   *     sticky topbar. Keep this function as a clean teardown no-op for API
   *     compatibility so zero triple Home bars ever appear.
   * ========================================================================== */
  function initStandaloneBackBar() {
    const existing = $('gpnStandaloneBackBar');
    if (existing) existing.remove();
    if (document.body) {
      document.body.classList.remove('gpn-has-standalone-backbar', 'gpn-has-back-bar');
    }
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

    /* Mobile / Tablet Fixed 5-Icon Bottom Nav (< 1024px) */
    const bItems = (Array.isArray(cfg.bottomItems) && cfg.bottomItems.length) ? cfg.bottomItems.slice(0, 4) : items.slice(0, 4);
    const bnav = mk('nav', 'gpnBottomNav', 'gpn-bottom-nav gpn-no-print');
    bnav.setAttribute('aria-label', 'App Navigation');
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
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(String(user.role || '').toUpperCase());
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
      dLink(resPage('schedule.html'), URLS.ICON_CLASS_SCHEDULES, 'icon-class-schedules', 'Live Class Schedule'),
      vault ? dItem(vault) : '',
      custom.filter((x) => x !== vault).map(dItem).join(''),
      dLink(resPage('resources.html'), URLS.ICON_STUDY_FILES, 'icon-study-files', t('menu_hubs', 'Resources Hub')),
      '<hr class="gpn-divider">',
      dLink(resPage('digital/index.html'), URLS.ICON_INFO_ABOUT, 'info-about', t('menu_digital', 'Rules & Info Hub')),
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

    const setActive = (id) => QA('[data-shell-id]').forEach((el) => el.classList.toggle('active', el.dataset.shellId === id));

    [rail, bnav, dr].forEach((r) => {
      if (!r) return;
      QA('[data-shell-id]', r).forEach((b) => {
        on(b, 'click', () => {
          closeDrawer();
          setActive(b.dataset.shellId);
          if (!document.body.classList.contains('exam-room-active')) {
            try { global.scrollTo(0, 0); } catch (e) {}
          }
          onSelect(b.dataset.shellId);
        });
      });
    });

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
})(window);
