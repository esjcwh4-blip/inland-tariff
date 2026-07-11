// 내륙운송료 조회기 서비스워커 — 설치 후 오프라인 동작
// 운임 고시 갱신 시 build_tariff_html.py가 CACHE 버전을 올려서 새 캐시로 교체된다.
var CACHE = 'tariff-202607111748';
var ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      if (hit) {
        // 백그라운드에서 최신본 갱신 (stale-while-revalidate)
        e.waitUntil(
          fetch(e.request).then(function (res) {
            if (res && res.ok) {
              return caches.open(CACHE).then(function (c) { return c.put(e.request, res); });
            }
          }).catch(function () {})
        );
        return hit;
      }
      return fetch(e.request).then(function (res) {
        if (res && res.ok) {
          var clone = res.clone();
          e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(e.request, clone); }));
        }
        return res;
      });
    })
  );
});
