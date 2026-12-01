/* Bench Tech service worker: keeps a copy of the site on the device so it works offline.
   Pages and scripts are network-first (so updates show up right away) with the cache as a fallback;
   icons are cache-first. Only this site's own files are handled. */
const CACHE_PREFIX = 'bench-tech-v';
const CACHE = CACHE_PREFIX + '1';
const CORE = ['./', 'index.html', 'css/style.css', 'js/icons.js', 'js/data.js', 'js/ch/ch01.js','js/ch/ch02.js','js/ch/ch03.js','js/ch/ch04.js','js/ch/ch05.js','js/ch/ch06.js','js/ch/ch07.js','js/ch/ch08.js','js/ch/ch09.js','js/ch/ch10.js','js/ch/ch11.js','js/ch/ch12.js','js/ch/ch13.js','js/ch/ch17.js','js/ch/ch18.js', 'js/drills.js', 'js/app.js',
  'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.(png|svg)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
