/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.2 / CSS 2026.6.4)
 * File: gpn-hub/assets/gpn-manifest.js
 * Role: Single-Source Control Plane Manifest (Handoff 52 Cache Bump)
 *       Central registry for APP_VERSION, CSS_VERSION, R2_ICON_VER, SW_CACHE_NAME,
 *       ordered CORE_SCRIPTS (10 modular core files), complete PAGE_SCRIPTS map
 *       (all 12 page keys / 24 split page controllers verified in gpn-hub/pages/),
 *       and shell metadata consumed by assets/gpn-boot.js, assets/core-urls.js,
 *       assets/core-shell.js, and assets/core-api.js.
 * Exposes: window.GPN_MANIFEST
 * ============================================================================ */

(function (global) {
  'use strict';

  var APP_VERSION      = '2026.6.2';
  var CSS_VERSION      = '2026.6.4';
  var R2_ICON_VER      = '2026.6.1';
  var SW_CACHE_NAME    = 'gpn-hub-v4.0.2';
  var MODULES_MANIFEST = 'modules/modules.json';

  /* Ordered core runtime scripts loaded sequentially (script.async = false)
   * by assets/gpn-boot.js on every HTML shell — zero HTML edits needed. */
  var CORE_SCRIPTS = [
    'assets/core-urls.js',
    'assets/core-badges.js',
    'assets/core-i18n.js',
    'assets/core-ui-utils.js',
    'assets/core-ui.js',
    'assets/core-modals.js',
    'assets/core-shell-fx.js',
    'assets/core-shell.js',
    'assets/core-services.js',
    'assets/core-api.js'
  ];

  /* Page-specific controller scripts keyed by <body data-gpn-page="...">.
   * Loaded strictly in listed dependency order after all CORE_SCRIPTS finish. */
  var PAGE_SCRIPTS = {
    'home': [
      'pages/page-home.js'
    ],
    'login': [
      'pages/page-login-claim.js',
      'pages/page-login-register.js',
      'pages/page-login-gis.js',
      'pages/page-login.js'
    ],
    'staff': [
      'pages/page-staff.js'
    ],
    'portal': [
      'pages/page-portal.js'
    ],
    'admin': [
      'pages/page-admin.js'
    ],
    'estore': [
      'pages/page-estore-auth.js',
      'pages/page-estore-perks.js',
      'pages/page-estore-elevate.js',
      'pages/page-estore-checkout.js',
      'pages/page-estore-purchases.js',
      'pages/page-estore-catalog.js',
      'pages/page-estore.js'
    ],
    'leaderboard': [
      'pages/page-leaderboard-guide.js',
      'pages/page-leaderboard-peek.js',
      'pages/page-leaderboard.js'
    ],
    'admission': [
      'pages/page-admission-docs.js',
      'pages/page-admission.js'
    ],
    'schedule': [
      'pages/page-schedule.js'
    ],
    'resources': [
      'pages/page-resources.js'
    ],
    'digital-hub': [
      'pages/page-digital.js'
    ],
    'digital-sub': [
      'pages/page-digital-sub.js'
    ]
  };

  /* Optional per-file version overrides for surgical hotfixes without
   * forcing a full-app cache bust. Leave empty during standard releases. */
  var SCRIPT_VERSION_OVERRIDES = {};

  /* Pages that render their own 5-icon bottom navigation bar or act as the
   * root launcher (standalone fixed bottom Back bar permanently retired). */
  var NO_STANDALONE_BACKBAR_PAGES = ['home', 'portal', 'admin', 'estore'];

  function getVersionFor(relPath) {
    var clean = String(relPath || '').replace(/^\.?\//, '');
    return SCRIPT_VERSION_OVERRIDES[clean] || APP_VERSION;
  }

  function resolveVersionedUrl(basePrefix, relPath) {
    var raw = String(relPath || '').trim();
    if (!raw) return '';
    if (/^(https?:)?\/\//i.test(raw)) return raw;

    var clean = raw.replace(/^\.?\//, '');
    var prefix = String(basePrefix || './');
    if (prefix && prefix.charAt(prefix.length - 1) !== '/') {
      prefix += '/';
    }
    var ver = getVersionFor(clean);
    var sep = clean.indexOf('?') >= 0 ? '&' : '?';
    return prefix + clean + sep + 'v=' + encodeURIComponent(ver);
  }

  function getPageScripts(pageKey) {
    var key = String(pageKey || '').trim().toLowerCase();
    if (!key || !Object.prototype.hasOwnProperty.call(PAGE_SCRIPTS, key)) {
      return [];
    }
    var list = PAGE_SCRIPTS[key];
    return Array.isArray(list) ? list.slice() : [];
  }

  global.GPN_MANIFEST = {
    VERSION:                     APP_VERSION,
    APP_VERSION:                 APP_VERSION,
    CSS_VERSION:                 CSS_VERSION,
    R2_ICON_VER:                 R2_ICON_VER,
    SW_CACHE_NAME:               SW_CACHE_NAME,
    MODULES_MANIFEST:            MODULES_MANIFEST,
    CORE_SCRIPTS:                CORE_SCRIPTS.slice(),
    PAGE_SCRIPTS:                PAGE_SCRIPTS,
    SCRIPT_VERSION_OVERRIDES:    SCRIPT_VERSION_OVERRIDES,
    NO_STANDALONE_BACKBAR_PAGES: NO_STANDALONE_BACKBAR_PAGES.slice(),
    getVersionFor:               getVersionFor,
    resolveVersionedUrl:         resolveVersionedUrl,
    getPageScripts:              getPageScripts
  };
})(window);
