const VERSION = 'vivi-v2.10.0';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(ASSETS.map(u =>
    fetch(u, {cache: 'reload'}).then(r => { if (r.ok) return c.put(u, r); })
  ))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Página: primero internet (máx. 3 s); si no hay o es lento, la copia guardada.
function paginaRed(req) {
  const red = fetch(req, {cache: 'no-store'}).then(res => {
    if (res && res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copia)); }
    return res;
  });
  const espera = new Promise(r => setTimeout(r, 3000));
  return Promise.race([red, espera.then(() => caches.match('./index.html'))])
    .then(res => res || red)
    .catch(() => caches.match('./index.html'));
}
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    e.respondWith(paginaRed(req)); return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
    return res;
  })));
});
