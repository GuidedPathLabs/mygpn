/* ============================================================================
 * GPN Central System 2026 — Relative PWA Service Worker (COR-04)
 * Network-First for HTML/JSON/CSS/JS so mobile & iPad PWAs always load updates.
 * Strictly bypasses Apps Script /exec, Cloudflare Workers, Google OAuth & Razorpay.
 * ============================================================================ */

const CACHE_NAME = 'gpn-hub-v2.0.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './admin.html',
  './portal.html',
  './estore.html',
  './leaderboard.html',
  './manifest.webmanifest',
  './assets/app.css',
  './assets/core.js',
  './modules/modules.json',
  './modules/mod-admin-discussions.js'
];

const BYPASS_HOSTS = [
  'script.google.com',
  'googleusercontent.com',
  'comments.guidedpathnoida.in',
  'secure-dl.guidedpathnoida.in',
  'agent.guidedpathnoida.in',
  'accounts.google.com',
  'oauth2.googleapis.com',
  'checkout.razorpay.com',
  'api.razorpay.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept or cache dynamic APIs, Workers, OAuth, or Razorpay checkout
  if (BYPASS_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith('.' + h))) {
    return;
  }

  // Only cache same-origin portal assets
  if (url.origin !== self.location.origin) {
    return;
  }

  const accept = req.headers.get('accept') || '';
  const isCodeOrDoc =
    accept.includes('text/html') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.json') ||
    url.pathname === '/';

  // Network-First for HTML, JS, CSS, JSON (guarantees fresh fixes on iPad/mobile)
  if (isCodeOrDoc) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Stale-While-Revalidate for static icons/images
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
