const CACHE = 'escuchar-corazon-v26-preview-social';
const ASSETS = [
  './',
  'index.html',
  'css/styles.css',
  'js/config.js',
  'js/data.js',
  'js/app.js',
  'manifest.webmanifest',
  'assets/img/cover.png',
  'assets/img/days/01_06.png',
  'assets/img/days/02_06.png',
  'assets/img/days/03_06.png',
  'assets/img/days/04_06.png',
  'assets/img/days/05_06.png',
  'assets/img/days/06_06.png',
  'assets/img/days/07_06.png',
  'assets/img/days/08_06.png',
  'assets/img/days/09_06.png',
  'assets/img/days/10_06.png',
  'assets/img/days/11_06.png',
  'assets/img/days/12_06.png',
  'assets/img/days/13_06.png',
  'assets/img/days/14_06.png',
  'assets/img/days/15_06.png',
  'assets/img/days/16_06.png',
  'assets/img/days/17_06.png',
  'assets/img/days/18_06.png',
  'assets/img/days/19_06.png',
  'assets/img/days/20_06.png',
  'assets/img/days/21_06.png',
  'assets/img/days/22_06.png',
  'assets/img/days/23_06.png',
  'assets/img/days/24_06.png',
  'assets/img/days/25_06.png',
  'assets/img/days/26_06.png',
  'assets/img/days/27_06.png',
  'assets/img/days/28_06.png',
  'assets/img/days/29_06.png',
  'assets/img/days/30_06.png',
  'assets/img/weeks/week1.png',
  'assets/img/weeks/week2.png',
  'assets/img/weeks/week3.png',
  'assets/img/weeks/week4.png',
  'assets/img/weeks/week5.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('escuchar-corazon-junio-2026-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(caches.match(req).then(cached => cached || fetch(req).then(res => {
    const copy = res.clone();
    if(new URL(req.url).origin === location.origin){
      caches.open(CACHE).then(cache => cache.put(req, copy)).catch(()=>{});
    }
    return res;
  }).catch(() => caches.match('index.html'))));
});
