const scope = new URL(self.registration.scope);
const prefix = `mossi-performance:${scope.pathname}:`;
const version = '1.7-protocolo';
const cacheName = prefix + version;
const assets = [
  './', './index.html', './styles.css', './treinos.js', './protocolo.js', './mobilidade.js', './nuvem.js', './app.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './protocolo-mobilidade.jpg',
].map(path => new URL(path, scope).href);
const appURLs = new Set(assets);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const responses = await Promise.all(assets.map(async url => {
      const revision = new URL(url);
      revision.searchParams.set('mossi-version', version);
      const response = await fetch(revision, { cache: 'reload' });
      if (!response.ok) throw new Error(`Falha no cache offline: ${url}`);
      return response;
    }));
    const cache = await caches.open(cacheName);
    await Promise.all(assets.map((url, index) => cache.put(url, responses[index])));
    await self.skipWaiting();
  })());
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
