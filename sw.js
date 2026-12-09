const scope = new URL(self.registration.scope);
const prefix = `mossi-performance:${scope.pathname}:`;
const cacheName = prefix + '1.1';
const assets = [
  './', './index.html', './styles.css', './treinos.js', './app.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png',
].map(path => new URL(path, scope).href);
const appURLs = new Set(assets);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (!appURLs.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const saved = await cache.match(url.href);
    return saved || fetch(request);
  })());
});
