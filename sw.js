/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.4.0 — Locked UI Release)
 * File: gpn-hub/sw.js
 * Root-Scope Network-First Service Worker (/sw.js, scope: '/')
 * Strictly Same-Origin Guard First — Zero Interception of External APIs/Workers
 * ============================================================================ */

const CACHE_NAME = 'gpn-hub-v3.2.0';

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/login.html',
  '/staff.html',
  '/admin.html',
  '/portal.html',
  '/estore.html',
  '/leaderboard.html',
  '/manifest.webmanifest',
  '/assets/app.css',
  '/assets/core.js',
  '/digital/index.html',
  '/digital/pages.json',
  '/modules/modules.json'
];

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#050E1D">
  <title>Offline — Guided Path Noida</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 18% 0%,#0E2242 0%,#071324 52%,#040B16 100%);color:#EDF4FF;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;padding:20px;text-align:center}
    .card{max-width:400px;background:linear-gradient(180deg,#0E203C,#081428);border:1px solid rgba(56,189,248,0.58);border-radius:16px;padding:26px 22px;box-shadow:0 16px 38px rgba(0,0,0,0.6),0 0 20px rgba(56,189,248,0.18)}
    .badge{display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:#061325;border:1.5px solid #38BDF8;color:#FDE047;font-weight:800;font-size:1.28rem;margin-bottom:12px;box-shadow:0 0 14px rgba(56,189,248,0.35)}
    h1{margin:0 0 8px;font-size:1.22rem;color:#FDE047}
    p{margin:0 0 18px;color:#B8CBE3;font-size:0.92rem;line-height:1.5}
    button{padding:11px 22px;border-radius:11px;border:1px solid rgba(250,204,21,0.72);background:linear-gradient(180deg,#162947,#0B1930);color:#FDE047;font-weight:800;font-size:0.94rem;cursor:pointer;box-shadow:0 0 14px rgba(250,204,21,0.22)}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">GPN</div>
    <h1>You Are Offline</h1>
    <p>Guided Path Noida needs an active internet connection to load live portal data. Please reconnect and try again.</p>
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

  const url = new URL(req.url);

  // MANDATORY STRICT SAME-ORIGIN GUARD (Zero interception of Apps Script, Google, Razorpay, Cloudflare Workers)
  if (url.origin !== self.location.origin) return;

  const path = url.pathname.toLowerCase();
  const isNav = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  const isCoreCode = isNav || path.endsWith('.html') || path.endsWith('.css') || path.endsWith('.js') || path.endsWith('.json') || path.endsWith('.webmanifest');

  // Network-First for all HTML, CSS, JS, JSON (prevents stale PWA cache on iPad/Android)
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
