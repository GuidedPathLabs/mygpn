/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0)
 * File: gpn-hub/assets/gpn-boot.js
 * Role: Phase 2 (File 2 of 8) — Universal Zero-HTML-Edit Sequential Loader
 *       Reads window.GPN_MANIFEST (or auto-fetches assets/gpn-manifest.js),
 *       loads CORE_SCRIPTS then PAGE_SCRIPTS[pageKey] strictly in order with
 *       centralized ?v=APP_VERSION cache-busting, and exposes:
 *         - window.GPN_READY(fn)
 *         - window.GPN_BOOT
 * ============================================================================ */

(function (global) {
  'use strict';

  if (global.__GPN_BOOT_INIT__) return;
  global.__GPN_BOOT_INIT__ = true;

  var currentScript = document.currentScript || null;
  var _readyQueue = [];
  var _isReady = false;
  var _bootError = null;
  var _loadedSrcs = {};
  var _resolveReadyPromise = null;
  var _readyPromise = new Promise(function (resolve) {
    _resolveReadyPromise = resolve;
  });

  /* --------------------------------------------------------------------------
   * 01. EARLY ?embed=1 DETECTION (Zero Flash of Shell Chrome on Blogger)
   * -------------------------------------------------------------------------- */
  function isEmbedMode() {
    try {
      return new URLSearchParams(global.location.search).get('embed') === '1';
    } catch (e) {
      return false;
    }
  }

  if (isEmbedMode() && document.documentElement) {
    document.documentElement.classList.add('gpn-embed');
  }

  /* --------------------------------------------------------------------------
   * 02. SUBFOLDER-SAFE BASE PREFIX & PAGE KEY DETECTION
   * -------------------------------------------------------------------------- */
  function computeBasePrefix() {
    var attrBase =
      (currentScript && currentScript.getAttribute('data-gpn-base')) ||
      (document.documentElement && document.documentElement.getAttribute('data-gpn-base')) ||
      (document.body && document.body.getAttribute('data-gpn-base'));
    if (attrBase) {
      return attrBase.charAt(attrBase.length - 1) === '/' ? attrBase : (attrBase + '/');
    }

    if (currentScript && currentScript.getAttribute('src')) {
      var rawSrc = String(currentScript.getAttribute('src')).split('?')[0];
      var m = rawSrc.match(/^(.*)assets\/gpn-boot\.js$/i);
      if (m) {
        var prefix = m[1] || './';
        return prefix.charAt(prefix.length - 1) === '/' ? prefix : (prefix + '/');
      }
    }

    var p = String(global.location.pathname || '');
    return /\/digital(\/|$)/i.test(p) ? '../' : './';
  }

  function inferPageKeyFromLocation() {
    var p = String(global.location.pathname || '').replace(/\/+$/, '').toLowerCase();
    if (/\/digital(\/index\.html)?$/i.test(p)) return 'digital-hub';
    if (/\/digital\/[^/]+\.html$/i.test(p)) return 'digital-sub';

    var file = p.split('/').pop() || '';
    if (!file || file === 'index.html' || file === 'mygpn') return 'home';
    var map = {
      'login.html': 'login',
      'staff.html': 'staff',
      'portal.html': 'portal',
      'admin.html': 'admin',
      'estore.html': 'estore',
      'leaderboard.html': 'leaderboard',
      'admission.html': 'admission',
      'schedule.html': 'schedule',
      'resources.html': 'resources'
    };
    return map[file] || '';
  }

  function detectPageKey() {
    var raw =
      (currentScript && currentScript.getAttribute('data-gpn-page')) ||
      (document.body && document.body.getAttribute('data-gpn-page')) ||
      (document.documentElement && document.documentElement.getAttribute('data-gpn-page')) ||
      '';
    var clean = String(raw || '').trim().toLowerCase();
    return clean || inferPageKeyFromLocation();
  }

  var BASE_PREFIX = computeBasePrefix();

  function waitForDomReady() {
    if (document.readyState && document.readyState !== 'loading') {
      return Promise.resolve();
    }
    return new Promise(function (resolve) {
      document.addEventListener('DOMContentLoaded', function onDom() {
        document.removeEventListener('DOMContentLoaded', onDom);
        resolve();
      });
    });
  }

  /* --------------------------------------------------------------------------
   * 03. STRICT SEQUENTIAL SCRIPT LOADER (1 Retry on Transient Network Error)
   * -------------------------------------------------------------------------- */
  function resolveScriptUrl(relPath, manifest, forceBust) {
    var raw = String(relPath || '').trim();
    if (!raw) return '';
    if (/^(https?:)?\/\//i.test(raw)) return raw;

    var url = (manifest && typeof manifest.resolveVersionedUrl === 'function')
      ? manifest.resolveVersionedUrl(BASE_PREFIX, raw)
      : (BASE_PREFIX + raw.replace(/^\.?\//, ''));

    if (forceBust) {
      url += (url.indexOf('?') >= 0 ? '&' : '?') + '_r=' + Date.now();
    }
    return url;
  }

  function injectScriptOnce(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.defer = false;
      s.onload = function () { resolve(src); };
      s.onerror = function () { reject(new Error('Failed to load script: ' + src)); };
      (document.head || document.documentElement).appendChild(s);
    });
  }

  function loadScript(relPath, opts) {
    opts = opts || {};
    var cleanKey = String(relPath || '').trim().replace(/^\.?\//, '');
    if (!cleanKey) return Promise.resolve('');
    if (_loadedSrcs[cleanKey] && !opts.force) {
      return Promise.resolve(_loadedSrcs[cleanKey]);
    }

    var manifest = global.GPN_MANIFEST || null;
    var url = resolveScriptUrl(cleanKey, manifest, Boolean(opts.bust));

    return injectScriptOnce(url)
      .catch(function () {
        if (opts.noRetry) throw new Error('Script load failed: ' + url);
        var retryUrl = resolveScriptUrl(cleanKey, manifest, true);
        return injectScriptOnce(retryUrl);
      })
      .then(function (finalUrl) {
        _loadedSrcs[cleanKey] = finalUrl;
        return finalUrl;
      });
  }

  function loadScriptsSequential(list) {
    var items = Array.isArray(list) ? list : (list ? [list] : []);
    return items.reduce(function (chain, item) {
      return chain.then(function () {
        return loadScript(item);
      });
    }, Promise.resolve());
  }

  /* --------------------------------------------------------------------------
   * 04. PUBLIC GPN_READY(fn) QUEUE & BOOT ORCHESTRATOR
   * -------------------------------------------------------------------------- */
  function runCallbackSafe(fn) {
    if (typeof fn !== 'function') return;
    try {
      fn(global.GPN);
    } catch (err) {
      if (global.console && typeof global.console.error === 'function') {
        global.console.error('[GPN_BOOT] GPN_READY callback error:', err);
      }
    }
  }

  function onReady(fn) {
    if (typeof fn !== 'function') return _readyPromise;
    if (_isReady) {
      runCallbackSafe(fn);
    } else {
      _readyQueue.push(fn);
    }
    return _readyPromise;
  }

  function flushReadyQueue(pageKey, version) {
    _isReady = true;
    global.GPN_BOOT.ready = true;
    global.GPN_BOOT.pageKey = pageKey;
    global.GPN_BOOT.version = version;

    var queued = _readyQueue.slice();
    _readyQueue.length = 0;
    for (var i = 0; i < queued.length; i++) {
      runCallbackSafe(queued[i]);
    }

    try {
      global.dispatchEvent(new CustomEvent('gpn:ready', {
        detail: { pageKey: pageKey, version: version, GPN: global.GPN || null }
      }));
    } catch (e) {}

    if (_resolveReadyPromise) {
      _resolveReadyPromise(global.GPN || null);
    }
  }

  function ensureManifestLoaded() {
    if (global.GPN_MANIFEST && Array.isArray(global.GPN_MANIFEST.CORE_SCRIPTS)) {
      return Promise.resolve(global.GPN_MANIFEST);
    }
    return loadScript('assets/gpn-manifest.js').then(function () {
      if (!global.GPN_MANIFEST) {
        throw new Error('window.GPN_MANIFEST was not initialized by assets/gpn-manifest.js');
      }
      return global.GPN_MANIFEST;
    });
  }

  function startBoot() {
    var activeManifest = null;
    var resolvedPageKey = '';

    ensureManifestLoaded()
      .then(function (manifest) {
        activeManifest = manifest;
        global.GPN_BOOT.version = manifest.APP_VERSION || manifest.VERSION || '';
        return loadScriptsSequential(manifest.CORE_SCRIPTS || []);
      })
      .then(function () {
        return waitForDomReady();
      })
      .then(function () {
        resolvedPageKey = detectPageKey();
        global.GPN_BOOT.pageKey = resolvedPageKey;
        var pageScripts = (activeManifest && typeof activeManifest.getPageScripts === 'function')
          ? activeManifest.getPageScripts(resolvedPageKey)
          : [];
        return loadScriptsSequential(pageScripts);
      })
      .then(function () {
        var ver = (activeManifest && (activeManifest.APP_VERSION || activeManifest.VERSION)) || '';
        flushReadyQueue(resolvedPageKey, ver);
      })
      .catch(function (err) {
        _bootError = err;
        global.GPN_BOOT.error = err;
        if (global.console && typeof global.console.error === 'function') {
          global.console.error('[GPN_BOOT] Boot sequence failed:', err);
        }
        try {
          global.dispatchEvent(new CustomEvent('gpn:booterror', { detail: { error: err } }));
        } catch (e) {}
      });
  }

  global.GPN_READY = onReady;
  global.GPN_BOOT = {
    basePrefix: BASE_PREFIX,
    pageKey: detectPageKey(),
    version: (global.GPN_MANIFEST && global.GPN_MANIFEST.APP_VERSION) || '',
    ready: false,
    error: _bootError,
    readyPromise: _readyPromise,
    onReady: onReady,
    loadScript: loadScript,
    loadScriptsSequential: loadScriptsSequential,
    isEmbedMode: isEmbedMode
  };

  startBoot();
})(window);
