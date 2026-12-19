/* Jahresplaner Service Worker: App-Shell offline, Supabase-Anfragen laufen nie über den Cache. */
const VERSION = 'jp-v12';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'store.js', 'stat.js', 'sport.js', 'firm.js', 'offer.js', 'cal.js', 'config.js', 'vendor/supabase.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  'fonts/manrope-latin-wght-normal.woff2', 'fonts/manrope-latin-ext-wght-normal.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) =>
    fetch(u + '?sw=' + VERSION, { cache: 'reload' }).then((res) => { if (!res.ok) throw new Error('SW: ' + u); return c.put(u, res); }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // Nur eigene Caches aufräumen: auf github.io teilen sich mehrere Apps denselben Origin.
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('jp-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  // Network first: neue Version sofort, offline aus dem Cache
  e.respondWith(fetch(req).then((res) => {
    if (res.ok && !url.search) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

// Push-Erinnerungen von der Edge Function jp-remind: {title, body, tag, url}
self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { p = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(p.title || 'Jahresplaner', {
    body: p.body || '', tag: p.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: p.tag && !String(p.tag).startsWith('ev:') ? './#w=' + encodeURIComponent(p.tag) : (p.url || './#heute') }, // Widget: springt zum Widget, Termin (ev:): öffnet den Tag
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const scope = self.registration.scope, target = new URL(e.notification.data?.url || './#heute', scope).href;
  // Nur eigene Fenster: auf github.io teilen sich mehrere Apps denselben Origin.
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((x) => x.url.startsWith(scope));
    // focus() zuerst; navigate() kann bei nicht kontrollierten Fenstern (und evtl. iOS) scheitern, dann neu öffnen
    return w ? w.focus().then((f) => (f || w).navigate(target)).catch(() => clients.openWindow(target)) : clients.openWindow(target);
  }));
});
