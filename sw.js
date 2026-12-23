var C = 'factory-v1';
var F = ['./', 'index.html', 'styles.css', 'app.js', 'gh.js', 'search.js', 'builder.js', 'embed.js', 'manifest.webmanifest'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (c) { return c.addAll(F).catch(function () {}); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf('api.github.com') > -1) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var c2 = res.clone();
    caches.open(C).then(function (c) { c.put(e.request, c2); });
    return res;
  }).catch(function () {
    return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); });
  }));
});
