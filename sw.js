/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.1 — Master Locked UI)
 * File: gpn-hub/sw.js
 * Root-Scope Network-First Service Worker (/sw.js, scope: '/')
 * Strictly Same-Origin Guard First — Zero Interception of External APIs/Workers
 *
 * PATCH v2026.5.1 (COR-UI-09):
 * - Bumped CACHE_NAME -> gpn-hub-v3.5.0 so all devices purge older caches and
 *   pull the v2026.5.1 UI/UX sweep (app.css, core.js, index.html, resources.html,
 *   digital/about.html, digital/courses.html, digital/contact.html) immediately
 * - Aligned OFFLINE_HTML fallback page with locked v2026.5.1 Color Grammar
 *   (Cyan #67E8F9 heading, glassy obsidian button with crisp White #FFFFFF label)
 * ============================================================================ */

const CACHE_NAME = 'gpn-hub-v3.5.0';

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/login.html',
  '/resources.html',
  '/estore.html',
  '/leaderboard.html',
  '/staff.html',
  '/portal.html',
  '/admin.html',
  '/manifest.webmanifest',
  '/assets/app.css',
  '/assets/gpn-splash.css',
  '/assets/core.js',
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
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 18% 0%,#0E2242 0%,#071324 52%,#040B16 100%);color:#DCE8FA;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;padding:20px;text-align:center}
    .card{max-width:410px;background:linear-gradient(180deg,#0E203C,#081428);border:1px solid rgba(56,189,248,0.52);border-radius:4px;padding:26px 22px;box-shadow:0 5px 0 #133B61,0 16px 38px rgba(0,0,0,0.62),0 0 20px rgba(56,189,248,0.2)}
    .badge{display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:#061325;border:1.5px solid #38BDF8;color:#67E8F9;font-weight:800;font-size:1.28rem;margin-bottom:12px;box-shadow:0 0 14px rgba(56,189,248,0.38)}
    h1{margin:0 0 8px;font-size:1.22rem;color:#67E8F9}
    p{margin:0 0 18px;color:#DCE8FA;font-size:0.92rem;line-height:1.52}
    button{padding:11px 22px;border-radius:4px;border:1px solid rgba(251,191,36,0.88);background:linear-gradient(180deg,#1A2D4F,#0C1A33);color:#FFFFFF;font-weight:800;font-size:0.94rem;cursor:pointer;box-shadow:0 5px 0 #9A5B09,0 0 16px rgba(245,158,11,0.24),inset 0 1px 0 rgba(253,224,71,0.28);transition:transform 0.13s ease,box-shadow 0.14s ease}
    button:active{transform:translateY(5px) scale(0.955);box-shadow:0 0 0 transparent,inset 0 3px 8px rgba(0,0,0,0.68)}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">GPN</div>
    <h1>You Are Offline</h1>
    <p>GPN Central HUB needs an active internet connection to load live portal data. Please reconnect and try again.</p>
    <button type="button" onclick="window.location.reload()">↻ Retry Connection</button>
  </div>
</body>
</html>`;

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

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // MANDATORY STRICT SAME-ORIGIN GUARD (Zero interception of Apps Script, Google, Razorpay, Cloudflare Workers)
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

  // Network-First for all HTML, CSS, JS, JSON, and manifest (prevents stale PWA cache on iPad/Android)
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
          caches.match(req).then((cached) => {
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

  // Stale-While-Revalidate for same-origin static media/icons/fonts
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
