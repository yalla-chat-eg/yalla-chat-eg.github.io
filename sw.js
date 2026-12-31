const CACHE = 'yalla-chat-v31';
const ASSETS = ['/', '/index.html', '/assets/app.css', '/assets/js/app.js', '/assets/js/phase2.js', '/assets/js/phase2b.js', '/assets/js/phase3.js', '/assets/js/phase4.js', '/assets/js/phase4b.js', '/assets/js/config.js', '/assets/vendor/supabase.js', '/assets/img/icon.svg', '/assets/img/mark-96.png', '/assets/img/logo-512.png', '/assets/design.css', '/assets/phase5.css', '/assets/js/phase5.js', '/assets/js/settings.js', '/assets/js/time.js', '/manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); return res; }).catch(() => caches.match('/index.html'))));
});
