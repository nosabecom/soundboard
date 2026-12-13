/* This service worker owns only /soundboard/ and its own cache. */
var CACHE = 'nosa-soundboard-v11';
var FILES = [
  './kits.js?v=11', './beat.js?v=11', './controls.svg', './grotesk.woff2', './plex.woff2',
  './audio/soul.wav', './audio/soul.json', './audio/room.wav', './audio/room.json',
  './audio/club.wav', './audio/club.json',
  './play.css?v=11', './play.js?v=11', './effects.js?v=11',
  './icons.svg', './fun.svg', './instruments.svg', './nunito.woff2', './fredoka.woff2',
  './', './index.html', './style.css?v=11', './synth.js?v=11', './layout.js?v=11', './audio-session.js?v=11', './voice-worker.js?v=11', './app.js?v=11', './icon.svg', './apple-touch-icon.png', './manifest.webmanifest', './audio/session.wav'
];
for (var i = 1; i <= 16; i++) FILES.push('./audio/' + String(i).padStart(2, '0') + '.wav');
self.addEventListener('install', function (event) { event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (event) { event.waitUntil(caches.keys().then(function (names) { return Promise.all(names.filter(function (name) { return name.indexOf('nosa-soundboard-') === 0 && name !== CACHE; }).map(function (name) { return caches.delete(name); })); }).then(function () { return self.clients.claim(); }).then(function () { return self.clients.matchAll(); }).then(function (clients) { clients.forEach(function (client) { client.postMessage('OFFLINE_READY'); }); })); });
self.addEventListener('message', function (event) { if (event.data === 'CHECK_OFFLINE') caches.open(CACHE).then(function (cache) { return cache.keys(); }).then(function (keys) { if (keys.length >= FILES.length && event.source) event.source.postMessage('OFFLINE_READY'); }); });
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url), scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || url.pathname.indexOf(scope.pathname) !== 0) return;
  if (event.request.mode === 'navigate') {
    // Prefer current HTML online; versioned script URLs avoid mixing old/new code.
    // Offline, use the saved page even when opened through an update link.
    event.respondWith(fetch(event.request).then(function (response) {
      // The known shell is precached; don't store arbitrary query strings.
      return response.ok ? response : caches.match(new URL('./', scope).href).then(function (cached) { return cached || response; });
    }).catch(function () { return caches.match(new URL('./', scope).href); }));
    return;
  }
  event.respondWith(caches.match(event.request).then(function (cached) { return cached || fetch(event.request); }));
});
