/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/sw.js
 * Role: Final Cutover — Root-Scope Network-First Service Worker (/sw.js, scope: '/')
 *   - Cache Version: gpn-hub-v4.0.0 (purges all legacy v3.x caches on activate)
 *   - Precaches all 9 modular CSS files (app.css + css/01..08), gpn-splash.css,
 *     all 12 modular Core JS files (gpn-boot, gpn-manifest, core-urls,
 *     core-badges, core-i18n, core-ui-utils, core-ui, core-modals,
 *     core-shell-fx, core-shell, core-services, core-api), root HTML shells,
 *     digital/ hub & subpages, icons, manifest & modules/modules.json.
 *   - Strictly Same-Origin Guard First: Zero interception of Contabo VPS API,
 *     Cloudflare Workers (download., secure-dl., comments.), Google, or Razorpay.
 *   - Preserves Web Push notifications, App Icon Badging & tap-to-open routing.
 *   - OBS-21 P0 compliant OFFLINE_HTML fallback (Obsidian-Navy + Cyan rim/ledge).
 * ============================================================================ */

const CACHE_NAME = 'gpn-hub-v4.0.0';

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/login.html',
  '/resources.html',
  '/schedule.html',
  '/admission.html',
  '/estore.html',
  '/leaderboard.html',
  '/staff.html',
  '/portal.html',
  '/admin.html',
  '/manifest.webmanifest',

  /* Modular CSS Architecture (9 Files + Locked Brand Splash) */
  '/assets/app.css',
  '/assets/css/01-tokens-base.css',
  '/assets/css/02-controls.css',
  '/assets/css/03-shell.css',
  '/assets/css/04-components.css',
  '/assets/css/05-pages-public.css',
  '/assets/css/06-pages-hub.css',
  '/assets/css/07-pages-app.css',
  '/assets/css/08-print.css',
  '/assets/gpn-splash.css',

  /* Modular Core JS Control Plane & Runtime (12 Files) */
  '/assets/gpn-boot.js',
  '/assets/gpn-manifest.js',
  '/assets/core-urls.js',
  '/assets/core-badges.js',
  '/assets/core-i18n.js',
  '/assets/core-ui-utils.js',
  '/assets/core-ui.js',
  '/assets/core-modals.js',
  '/assets/core-shell-fx.js',
  '/assets/core-shell.js',
  '/assets/core-services.js',
  '/assets/core-api.js',

  /* PWA Brand Icons */
  '/assets/icons/hub-emblem.png',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',

  /* Digital Info & Policy Hub */
  '/digital/index.html',
  '/digital/pages.json',
  '/digital/about.html',
  '/digital/courses.html',
  '/digital/contact.html',
  '/digital/locate.html',
  '/digital/fees.html',
  '/digital/exam-rules.html',
  '/digital/refunds.html',
  '/digital/privacy.html',
  '/digital/disclaimer.html',
  '/digital/online-presence.html',

  /* Module Registry */
  '/modules/modules.json'
];

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#050E1D">
  <title>Offline — GPN Central HUB</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 18% 0%,#0E2242 0%,#071324 52%,#040B16 100%);color:#DCE7F7;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;padding:20px;text-align:center}
    .card{max-width:410px;background:linear-gradient(180deg,#0E203C,#081428);border:1px solid rgba(56,189,248,0.52);border-radius:4px;padding:26px 22px;box-shadow:0 5px 0 #0C2542,0 16px 38px rgba(0,0,0,0.64),0 0 20px rgba(56,189,248,0.18),inset 0 1px 0 rgba(186,230,253,0.24)}
    .badge{display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:#061325;border:1.5px solid #38BDF8;color:#67E8F9;font-weight:700;font-size:1.24rem;margin-bottom:12px;box-shadow:0 0 14px rgba(56,189,248,0.36)}
    h1{margin:0 0 8px;font-size:1.18rem;font-weight:700;color:#67E8F9}
    p{margin:0 0 18px;color:#B8CBE3;font-size:0.9rem;line-height:1.56}
    button{padding:11px 22px;border-radius:4px;border:1px solid rgba(103,232,249,0.84);background:linear-gradient(180deg,#103A60,#082038);color:#FFFFFF;font-weight:700;font-size:0.92rem;cursor:pointer;box-shadow:0 5px 0 #103F66,0 0 16px rgba(56,189,248,0.24),inset 0 1px 0 rgba(186,230,253,0.24);transition:transform 0.13s ease,box-shadow 0.14s ease}
    button:active{transform:translateY(5px) scale(0.955);box-shadow:0 0 0 transparent,inset 0 3px 8px rgba(0,0,0,0.65)}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">GPN</div>
    <h1>You Are Offline</h1>
    <p>GPN Central HUB needs an active internet connection to load live portal data. Please reconnect and try again.</p>
    <button type="button" onclick="window.location.reload()">Retry Connection</button>
  </div>
</body>
</html>`;

/* ============================================================================
 * APP ICON BUBBLE HELPERS (Badging API inside Service Worker)
 * ============================================================================ */
function swSetBadge(count) {
  try {
    const n = Math.max(0, parseInt(count, 10) || 0);
    if (n > 0 && self.navigator && typeof self.navigator.setAppBadge === 'function') {
      return self.navigator.setAppBadge(n).catch(() => {});
    }
    if (n === 0 && self.navigator && typeof self.navigator.clearAppBadge === 'function') {
      return self.navigator.clearAppBadge().catch(() => {});
    }
  } catch (e) {}
  return Promise.resolve();
}

function swClearBadge() {
  try {
    if (self.navigator && typeof self.navigator.clearAppBadge === 'function') {
      return self.navigator.clearAppBadge().catch(() => {});
    }
  } catch (e) {}
  return Promise.resolve();
}

function safeSameOriginUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '/'), self.location.origin);
    if (u.origin === self.location.origin) return u.href;
  } catch (e) {}
  return self.location.origin + '/';
}

/* ============================================================================
 * INSTALL & ACTIVATE (Clean Cache Bump to gpn-hub-v4.0.0 & Immediate Takeover)
 * ============================================================================ */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_ASSETS.map((asset) =>
          cache.add(new Request(asset, { cache: 'reload' })).catch(() => {})
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

/* ============================================================================
 * CLIENT MESSAGES (SKIP_WAITING, SET_BADGE, CLEAR_BADGE)
 * ============================================================================ */
self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (msg.type === 'SET_BADGE') {
    swSetBadge(msg.count);
  } else if (msg.type === 'CLEAR_BADGE') {
    swClearBadge();
  }
});

/* ============================================================================
 * NATIVE WEB PUSH RECEIVER + APP ICON BUBBLE + TAP-TO-OPEN ROUTING
 * ============================================================================ */
self.addEventListener('push', (event) => {
  let payload = {
    title: 'GPN Central HUB',
    body: 'You have a new update from Guided Path Noida.',
    url: '/portal.html',
    tag: 'gpn-alert',
    badgeCount: 1
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = Object.assign(payload, parsed);
      }
    } catch (e) {
      try {
        const txt = event.data.text();
        if (txt) payload.body = txt;
      } catch (_e2) {}
    }
  }

  const title = String(payload.title || 'GPN Central HUB').slice(0, 100);
  const targetUrl = safeSameOriginUrl(payload.url || '/portal.html');
  const badgeCount = payload.badgeCount !== undefined ? Number(payload.badgeCount) : 1;

  const notifOptions = {
    body: String(payload.body || '').slice(0, 240),
    icon: payload.icon || '/assets/icons/icon-192.png',
    badge: payload.badge || '/assets/icons/icon-192.png',
    tag: String(payload.tag || 'gpn-alert'),
    renotify: Boolean(payload.renotify !== false),
    silent: Boolean(payload.silent),
    requireInteraction: Boolean(payload.requireInteraction),
    vibrate: [140, 60, 140],
    data: {
      url: targetUrl,
      ts: Date.now()
    }
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, notifOptions),
      badgeCount > 0 ? swSetBadge(badgeCount) : Promise.resolve()
    ])
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = safeSameOriginUrl(
    event.notification && event.notification.data && event.notification.data.url
      ? event.notification.data.url
      : '/portal.html'
  );

  event.waitUntil(
    Promise.all([
      swClearBadge(),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url && client.url.indexOf(self.location.origin) === 0 && 'focus' in client) {
            return client.focus().then(() => {
              if (client.url !== targetUrl && 'navigate' in client) {
                return client.navigate(targetUrl).catch(() => {});
              }
            });
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
    ])
  );
});

/* ============================================================================
 * FETCH STRATEGY (STRICT SAME-ORIGIN GUARD + NETWORK-FIRST CORE)
 * ============================================================================ */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  /* MANDATORY STRICT SAME-ORIGIN GUARD:
   * Never intercept Contabo VPS API, Google Sign-In, Razorpay, or Cloudflare Workers */
  if (url.origin !== self.location.origin) return;

  const path = url.pathname.toLowerCase();
  const isNav = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  const isCoreCode =
    isNav ||
    path.endsWith('.html') ||
    path.endsWith('.css') ||
    path.endsWith('.js') ||
    path.endsWith('.json') ||
    path.endsWith('.webmanifest');

  /* Network-First for all HTML, CSS, JS, JSON, and manifest (prevents stale PWA cache) */
  if (isCoreCode) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then((cached) => {
            if (cached) return cached;
            if (isNav) {
              return new Response(OFFLINE_HTML, {
                status: 503,
                headers: { 'Content-Type': 'text/html; charset=utf-8' }
              });
            }
            return new Response('', { status: 503 });
          })
        )
    );
    return;
  }

  /* Stale-While-Revalidate for same-origin static media/icons/fonts */
  event.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || net;
    })
  );
});
