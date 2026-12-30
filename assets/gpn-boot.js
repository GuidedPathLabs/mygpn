/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/assets/gpn-boot.js
 * Role: Universal Zero-HTML-Edit Control Plane Boot Loader
 * - Reads window.GPN_MANIFEST (or auto-fetches assets/gpn-manifest.js)
 * - Automatically syncs app.css & gpn-splash.css <link> tags to
 *   GPN_MANIFEST.CSS_VERSION (zero-FOUC swap, eliminating stale ?v= in HTML)
 * - Injects <link rel="preload" as="script"> hints for page controllers
 *   as soon as the manifest resolves so core + page scripts fetch in parallel
 * - Loads CORE_SCRIPTS then PAGE_SCRIPTS[pageKey] via parallel download with
 *   strict ordered execution (script.async = false) and 1 retry on failure
 * - Enforces history.scrollRestoration = 'manual' and clean top-of-page
 *   landing while preserving ?embed=1 iframes and non-channel anchor hashes
 * - Exposes: window.GPN_READY(fn) and window.GPN_BOOT
 * ============================================================================ */

(function (global) {
  'use strict';

  if (global.__GPN_BOOT_INIT__) return;
  global.__GPN_BOOT_INIT__ = true;

  function findBootScriptEl() {
    if (document.currentScript) return document.currentScript;
    var scripts = document.getElementsByTagName('script');
    for (var i = scripts.length - 1; i >= 0; i--) {
      var src = String(scripts[i].getAttribute('src') || '');
      if (/assets\/gpn-boot\.js(\?|$)/i.test(src)) return scripts[i];
    }
    return null;
  }

  var currentScript = findBootScriptEl();
  var _readyQueue = [];
  var _isReady = false;
  var _bootError = null;
  var _loadedSrcs = {};
  var _inFlightSrcs = {};
  var _preloadedUrls = {};
  var _userScrolled = false;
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

  /* --------------------------------------------------------------------------
   * 02B. CENTRAL CSS VERSION SYNC (Zero-FOUC Upgrade to GPN_MANIFEST.CSS_VERSION)
   * Keeps every HTML shell automatically locked to GPN_MANIFEST.CSS_VERSION
   * even when HTML <link> tags carry an earlier ?v= query string.
   * -------------------------------------------------------------------------- */
  function syncManifestStylesheets(manifest) {
    if (!manifest) return;
    var cssVer = String(manifest.CSS_VERSION || manifest.APP_VERSION || manifest.VERSION || '').trim();
    if (!cssVer) return;

    var links = document.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      var lnk = links[i];
      if (lnk.getAttribute('data-gpn-css-synced') === cssVer) continue;
      var rawHref = String(lnk.getAttribute('href') || '').trim();
      if (!rawHref) continue;
      if (!/assets\/(?:app|gpn-splash)\.css(\?|$)/i.test(rawHref)) continue;

      var qIdx = rawHref.indexOf('?');
      var basePath = qIdx >= 0 ? rawHref.slice(0, qIdx) : rawHref;
      var qsRaw = qIdx >= 0 ? rawHref.slice(qIdx + 1) : '';
      var curVer = '';
      var keptParams = [];

      if (qsRaw) {
        var parts = qsRaw.split('&');
        for (var j = 0; j < parts.length; j++) {
          var pair = parts[j];
          if (!pair) continue;
          if (/^v=/i.test(pair)) {
            curVer = decodeURIComponent(pair.slice(2));
          } else {
            keptParams.push(pair);
          }
        }
      }

      if (curVer === cssVer) {
        lnk.setAttribute('data-gpn-css-synced', cssVer);
        continue;
      }

      keptParams.push('v=' + encodeURIComponent(cssVer));
      var nextHref = basePath + '?' + keptParams.join('&');

      (function (oldLink, targetHref) {
        try {
          var freshLink = document.createElement('link');
          freshLink.rel = 'stylesheet';
          freshLink.href = targetHref;
          freshLink.setAttribute('data-gpn-css-synced', cssVer);
          freshLink.onload = function () {
            if (oldLink.parentNode) {
              try { oldLink.parentNode.removeChild(oldLink); } catch (e) {}
            }
          };
          freshLink.onerror = function () {
            if (freshLink.parentNode) {
              try { freshLink.parentNode.removeChild(freshLink); } catch (e) {}
            }
          };
          if (oldLink.parentNode) {
            oldLink.parentNode.insertBefore(freshLink, oldLink.nextSibling);
          } else {
            (document.head || document.documentElement).appendChild(freshLink);
          }
        } catch (e) {}
      })(lnk, nextHref);
    }
  }

  /* --------------------------------------------------------------------------
   * 03. SCROLL RESTORATION & TOP-OF-PAGE ENFORCEMENT
   * Preserves ?embed=1 iframes and genuine non-channel anchor hashes.
   * -------------------------------------------------------------------------- */
  var CHANNEL_HASHES = {
    'about': 1,
    'courses': 1,
    'fees': 1,
    'exam-rules': 1,
    'refunds': 1,
    'privacy': 1,
    'disclaimer': 1,
    'contact': 1,
    'locate': 1,
    'online-presence': 1,
    'online-channels': 1,
    'channels': 1,
    'info': 1
  };

  function isChannelOrSystemHash(rawHash, pageKey) {
    var h = String(rawHash || '').replace(/^#/, '').trim().toLowerCase();
    if (!h) return true;
    if (h.indexOf('gpn_token=') === 0 || h.indexOf('access_token=') === 0) return true;
    if (pageKey === 'digital-hub') return true;
    return Boolean(CHANNEL_HASHES[h]);
  }

  function shouldEnforceScrollTop(pageKey) {
    if (isEmbedMode()) return false;
    var rawHash = String((global.location && global.location.hash) || '').trim();
    if (!rawHash || rawHash === '#') return true;
    return isChannelOrSystemHash(rawHash, pageKey || detectPageKey());
  }

  function scrollToTopNow() {
    try {
      global.scrollTo(0, 0);
    } catch (e) {}
    try {
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    } catch (e) {}
  }

  function scheduleScrollToTop(force, pageKey) {
    if (!force && _userScrolled) return;
    if (!shouldEnforceScrollTop(pageKey)) return;
    scrollToTopNow();
    if (typeof global.requestAnimationFrame === 'function') {
      global.requestAnimationFrame(function () {
        if (!force && _userScrolled) return;
        if (shouldEnforceScrollTop(pageKey)) scrollToTopNow();
      });
    }
  }

  function initScrollGuard() {
    if (!shouldEnforceScrollTop()) return;

    try {
      if (global.history && 'scrollRestoration' in global.history) {
        global.history.scrollRestoration = 'manual';
      }
    } catch (e) {}

    scrollToTopNow();

    function markUserScrolled() {
      _userScrolled = true;
    }

    function onKeyScroll(ev) {
      var k = ev && ev.key;
      if (
        k === 'ArrowDown' || k === 'ArrowUp' ||
        k === 'PageDown' || k === 'PageUp' ||
        k === 'End' || k === 'Home' || k === ' '
      ) {
        _userScrolled = true;
      }
    }

    try {
      global.addEventListener('wheel', markUserScrolled, { passive: true, once: true });
      global.addEventListener('touchmove', markUserScrolled, { passive: true, once: true });
      global.addEventListener('keydown', onKeyScroll, { passive: true });
    } catch (e) {}

    global.addEventListener('pageshow', function (ev) {
      if (ev && ev.persisted) {
        _userScrolled = false;
      }
      scheduleScrollToTop(Boolean(ev && ev.persisted));
    });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function onDomTop() {
        document.removeEventListener('DOMContentLoaded', onDomTop);
        scheduleScrollToTop(false);
      });
    }
  }

  initScrollGuard();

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
   * 04. PARALLEL-DOWNLOAD, ORDERED-EXECUTION SCRIPT LOADER + PRELOAD HINTS
   * Uses script.async = false so dynamically inserted scripts fetch in
   * parallel over HTTP/2 and execute strictly in insertion order.
   * -------------------------------------------------------------------------- */
  function normalizeScriptList(list) {
    var raw = Array.isArray(list) ? list : (list ? [list] : []);
    var out = [];
    var seen = {};
    for (var i = 0; i < raw.length; i++) {
      var key = String(raw[i] || '').trim().replace(/^\.?\//, '');
      if (!key || seen[key]) continue;
      seen[key] = true;
      out.push(key);
    }
    return out;
  }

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

  function preloadScript(relPath, manifest) {
    var cleanKey = String(relPath || '').trim().replace(/^\.?\//, '');
    if (!cleanKey || _loadedSrcs[cleanKey]) return;

    var url = resolveScriptUrl(cleanKey, manifest || global.GPN_MANIFEST || null, false);
    if (!url || _preloadedUrls[url]) return;
    _preloadedUrls[url] = true;

    try {
      var link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'script';
      link.href = url;
      (document.head || document.documentElement).appendChild(link);
    } catch (e) {}
  }

  function preloadScripts(list, manifest) {
    var items = normalizeScriptList(list);
    for (var i = 0; i < items.length; i++) {
      preloadScript(items[i], manifest);
    }
  }

  function injectScriptOnce(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.defer = false;
      s.onload = function () {
        resolve(src);
      };
      s.onerror = function () {
        if (s.parentNode) {
          try { s.parentNode.removeChild(s); } catch (e) {}
        }
        reject(new Error('Failed to load script: ' + src));
      };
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
    if (_inFlightSrcs[cleanKey] && !opts.force) {
      return _inFlightSrcs[cleanKey];
    }

    var manifest = global.GPN_MANIFEST || null;
    var url = resolveScriptUrl(cleanKey, manifest, Boolean(opts.bust));

    var p = injectScriptOnce(url)
      .catch(function () {
        if (opts.noRetry) throw new Error('Script load failed: ' + url);
        var retryUrl = resolveScriptUrl(cleanKey, manifest, true);
        return injectScriptOnce(retryUrl);
      })
      .then(function (finalUrl) {
        delete _inFlightSrcs[cleanKey];
        _loadedSrcs[cleanKey] = finalUrl;
        return finalUrl;
      }, function (err) {
        delete _inFlightSrcs[cleanKey];
        throw err;
      });

    _inFlightSrcs[cleanKey] = p;
    return p;
  }

  function loadScriptsSequential(list) {
    var items = normalizeScriptList(list);
    return items.reduce(function (chain, item) {
      return chain.then(function () {
        return loadScript(item);
      });
    }, Promise.resolve());
  }

  function loadScriptsParallelOrdered(list, opts) {
    opts = opts || {};
    var items = normalizeScriptList(list);
    if (!items.length) return Promise.resolve([]);

    var manifest = global.GPN_MANIFEST || null;
    var tasks = [];

    for (var i = 0; i < items.length; i++) {
      (function (key) {
        if (_loadedSrcs[key] && !opts.force) {
          tasks.push(Promise.resolve({ ok: true, key: key, url: _loadedSrcs[key] }));
          return;
        }
        if (_inFlightSrcs[key] && !opts.force) {
          tasks.push(
            _inFlightSrcs[key].then(
              function (u) { return { ok: true, key: key, url: u }; },
              function (err) { return { ok: false, key: key, error: err }; }
            )
          );
          return;
        }

        var url = resolveScriptUrl(key, manifest, Boolean(opts.bust));
        var req = injectScriptOnce(url).then(function (finalUrl) {
          delete _inFlightSrcs[key];
          _loadedSrcs[key] = finalUrl;
          return finalUrl;
        }, function (err) {
          delete _inFlightSrcs[key];
          throw err;
        });

        _inFlightSrcs[key] = req;
        tasks.push(
          req.then(
            function (u) { return { ok: true, key: key, url: u }; },
            function (err) { return { ok: false, key: key, url: url, error: err }; }
          )
        );
      })(items[i]);
    }

    return Promise.all(tasks).then(function (results) {
      var failed = [];
      for (var j = 0; j < results.length; j++) {
        if (!results[j].ok) failed.push(results[j]);
      }
      if (!failed.length) return results;
      if (opts.noRetry) {
        throw failed[0].error || new Error('Script load failed: ' + failed[0].key);
      }
      return failed.reduce(function (chain, item) {
        return chain.then(function () {
          return loadScript(item.key, { bust: true, force: true, noRetry: true });
        });
      }, Promise.resolve()).then(function () {
        return results;
      });
    });
  }

  /* --------------------------------------------------------------------------
   * 05. PUBLIC GPN_READY(fn) QUEUE & BOOT ORCHESTRATOR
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

    scheduleScrollToTop(false, pageKey);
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
        global.GPN_BOOT.cssVersion = manifest.CSS_VERSION || '';
        syncManifestStylesheets(manifest);

        var earlyPageKey = detectPageKey();
        if (earlyPageKey && typeof manifest.getPageScripts === 'function') {
          preloadScripts(manifest.getPageScripts(earlyPageKey), manifest);
        }

        return Promise.all([
          loadScriptsParallelOrdered(manifest.CORE_SCRIPTS || []),
          waitForDomReady()
        ]);
      })
      .then(function () {
        resolvedPageKey = detectPageKey();
        global.GPN_BOOT.pageKey = resolvedPageKey;
        var pageScripts = (activeManifest && typeof activeManifest.getPageScripts === 'function')
          ? activeManifest.getPageScripts(resolvedPageKey)
          : [];
        return loadScriptsParallelOrdered(pageScripts);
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
    cssVersion: (global.GPN_MANIFEST && global.GPN_MANIFEST.CSS_VERSION) || '',
    ready: false,
    error: _bootError,
    readyPromise: _readyPromise,
    onReady: onReady,
    loadScript: loadScript,
    loadScriptsSequential: loadScriptsSequential,
    loadScriptsParallelOrdered: loadScriptsParallelOrdered,
    preloadScripts: preloadScripts,
    syncManifestStylesheets: syncManifestStylesheets,
    scrollToTop: scrollToTopNow,
    shouldEnforceScrollTop: shouldEnforceScrollTop,
    isEmbedMode: isEmbedMode
  };

  startBoot();
})(window);
