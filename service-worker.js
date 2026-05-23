const CACHE = 'buenos-dias-junio-2026-v30-canciones';
const CORE = [
  './', './index.html', './css/styles.css', './js/app.js', './js/dias-junio-2026.js', './manifest.json', './img/portada.jpg', './img/icon-192-v15.png', './img/icon-512-v15.png', './img/preview-whatsapp-v26.jpg', './escuchar-corazon.html', './escuchar-el-corazon/index.html', './escuchar-el-corazon/js/config-root.js', './escuchar-el-corazon/js/data-root.js', './escuchar-el-corazon/js/app-root.js', './img/escuchar-corazon-bg.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE).catch(() => null)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(k => k.startsWith('buenos-dias-junio-2026-') && k !== CACHE)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isHTML(request){
  return request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html');
}
function isFreshAsset(url){
  return url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('.json') || url.pathname.endsWith('manifest.json');
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // La app emocional tiene su propia carpeta y su propio sw. No interferimos.
  if (url.origin === self.location.origin && url.pathname.startsWith('/escuchar-el-corazon/')) return;

  if (isHTML(event.request) || isFreshAsset(url)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request, { cache: 'no-store' });
        const cache = await caches.open(CACHE);
        cache.put(event.request, response.clone()).catch(() => null);
        return response;
      } catch (e) {
        return caches.match(event.request) || caches.match('./index.html');
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(event.request);
    const fetched = fetch(event.request).then(response => {
      if (response && response.ok) {
        caches.open(CACHE).then(cache => cache.put(event.request, response.clone())).catch(() => null);
      }
      return response;
    }).catch(() => null);
    return cached || fetched || caches.match('./index.html');
  })());
});
