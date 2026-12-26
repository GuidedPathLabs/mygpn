/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0)
 * File: gpn-hub/assets/gpn-manifest.js
 * Role: Phase 2 (File 1 of 8) — Single-Source Control Plane Manifest
 *       Central registry for APP_VERSION, R2_ICON_VER, ordered CORE_SCRIPTS,
 *       PAGE_SCRIPTS map, and shell metadata consumed by assets/gpn-boot.js,
 *       assets/core-urls.js, and assets/core-api.js.
 * Exposes: window.GPN_MANIFEST
 * ============================================================================ */

(function (global) {
  'use strict';

  var APP_VERSION = '2026.6.0';
  var CSS_VERSION = '2026.6.1';
  var R2_ICON_VER = '2026.6.0';
  var SW_CACHE_NAME = 'gpn-hub-v4.0.0';
  var MODULES_MANIFEST = 'modules/modules.json';

  /* Ordered core runtime scripts loaded sequentially (script.async = false)
   * by assets/gpn-boot.js on every HTML shell.
   * NOTE: core-urls.js + core-badges.js populate window.GPN_REGISTRY BEFORE
   * untouched core-i18n.js executes so zero regression occurs. */
  var CORE_SCRIPTS = [
    'assets/core-urls.js',
    'assets/core-badges.js',
    'assets/core-i18n.js',
    'assets/core-ui.js',
    'assets/core-shell.js',
    'assets/core-api.js'
  ];

  /* Page-specific controller scripts keyed by <body data-gpn-page="...">.
   * Loaded strictly in listed order after all CORE_SCRIPTS complete.
   * Keeping staff as an empty array allows staff.html to run its tiny
   * GPN_READY() initializer without 404s, while enabling future extraction
   * with zero HTML edits. */
  var PAGE_SCRIPTS = {
    'home': ['pages/page-home.js'],
    'login': ['pages/page-login-register.js', 'pages/page-login.js'],
    'staff': [],
    'portal': ['pages/page-portal.js'],
    'admin': ['pages/page-admin.js'],
    'estore': ['pages/page-estore-checkout.js', 'pages/page-estore.js'],
    'leaderboard': ['pages/page-leaderboard-guide.js', 'pages/page-leaderboard.js'],
    'admission': ['pages/page-admission.js'],
    'schedule': ['pages/page-schedule.js'],
    'resources': ['pages/page-resources.js'],
    'digital-hub': ['pages/page-digital.js'],
    'digital-sub': ['pages/page-digital-sub.js']
  };

  /* Optional per-file version overrides for surgical hotfixes without
   * forcing a full-app cache bust. Leave empty during standard releases. */
  var SCRIPT_VERSION_OVERRIDES = {};

  /* Pages that render their own 5-icon bottom navigation bar or act as the
   * root launcher (core-shell.js suppresses the OBS-30 standalone fixed
   * bottom Back bar on these pages and whenever ?embed=1 is active). */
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
    VERSION: APP_VERSION,
    APP_VERSION: APP_VERSION,
    CSS_VERSION: CSS_VERSION,
    R2_ICON_VER: R2_ICON_VER,
    SW_CACHE_NAME: SW_CACHE_NAME,
    MODULES_MANIFEST: MODULES_MANIFEST,
    CORE_SCRIPTS: CORE_SCRIPTS.slice(),
    PAGE_SCRIPTS: PAGE_SCRIPTS,
    SCRIPT_VERSION_OVERRIDES: SCRIPT_VERSION_OVERRIDES,
    NO_STANDALONE_BACKBAR_PAGES: NO_STANDALONE_BACKBAR_PAGES.slice(),
    getVersionFor: getVersionFor,
    resolveVersionedUrl: resolveVersionedUrl,
    getPageScripts: getPageScripts
  };
})(window);
