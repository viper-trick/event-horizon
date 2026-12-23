// Keeps the page usable without a connection. Always asks the network first, so updates show up at once.
const STORE = 'event-horizon-1';
const FILES = ['/', '/css/style.css', '/js/theme.js', '/js/main.js', '/js/physics.js', '/js/relativity.js', '/js/journeys.js', '/js/toys.js', '/js/capture.js', '/js/extras.js', '/js/i18n.js', '/js/audio.js', '/js/gl.js', '/js/shaders.js', '/js/noise.js', '/js/cpu.js', '/js/kernel.js', '/js/worker.js', '/favicon.svg', '/manifest.webmanifest', '/fonts/karantina-latin.woff2', '/fonts/karantina-hebrew.woff2', '/fonts/assistant-latin.woff2', '/fonts/assistant-hebrew.woff2', ...['fall', 'pair', 'worm', 'ride', 'tear', 'birth', 'ring', 'dive', 'end', 'photo', 'tour'].map(x => `/img/j-${x}.jpg`)];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(STORE).then(c => c.addAll(FILES))); });
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== STORE) await caches.delete(k); await clients.claim(); })()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? '/' : u.pathname;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(STORE).then(c => c.put(key, copy)); } return r; }).catch(async () => await caches.match(key) || Response.error()));
});
