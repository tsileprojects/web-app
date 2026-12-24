/* TSPL Cutting app: opens instantly from the phone's saved copy, updates in the background.
   Live data from Google is never cached. Bump VERSION when app files change. */
const VERSION = 'tspl-cutting-v3';
const SHELL = ['cutting.html', 'cutting.webmanifest', 'js/tspl-config.js', 'js/tspl-app.js', 'js/fcr-style.js', 'js/cut-tree.js', 'js/cut-target.js', 'img/cut-192.png', 'img/cut-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('tspl-cutting-') === 0 && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const base = location.pathname.replace(/cutting-sw\.js$/, '');
  const rel = u.pathname.startsWith(base) ? u.pathname.slice(base.length) : u.pathname;
  if (SHELL.indexOf(rel) < 0) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return net.then(r => r || c.match('cutting.html'));
  })));
});
