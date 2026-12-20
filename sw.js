/* 후쿠오카 가족여행 서비스 워커 — 앱 파일: 네트워크 먼저 → 실패 시 캐시 / 지도 타일: 캐시 먼저 */
var CACHE = 'fk-v7';
var TILES = 'fk-tiles';
var TILE_MAX = 1500;
var LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';

var PRECACHE = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'config.js', 'data.enc.js',
  'js/app.js', 'js/map.js', 'js/phrases50.js', 'js/talk.js', 'js/onsen.js', 'js/transit.js', 'js/tools.js', 'js/reco.js', 'js/chat.js',
  'data/reco.json', // 추천 6개 메뉴: 인터넷이 없어도 열리게 미리 저장 (받을 때는 네트워크 먼저 → 실패하면 이 저장본)
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];
var LEAFLET_FILES = [
  LEAFLET + 'leaflet.css', LEAFLET + 'leaflet.js',
  LEAFLET + 'images/marker-icon.png', LEAFLET + 'images/marker-icon-2x.png', LEAFLET + 'images/marker-shadow.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    // 파일마다 따로 받는다. 하나가 없거나(404) 실패해도 나머지는 저장되고 설치는 끝까지 간다
    var own = PRECACHE.map(function (u) {
      return fetch(new Request(u, { cache: 'reload' })).then(function (r) { if (r && r.ok) return c.put(u, r); }).catch(function () {});
    });
    var ext = LEAFLET_FILES.map(function (u) {
      return fetch(u, { mode: 'cors' }).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {});
    });
    return Promise.all(own.concat(ext));
  }).catch(function () {}).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k.indexOf('fk-') === 0 && k !== CACHE && k !== TILES;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

var trimming = false;
function trimTiles() {
  if (trimming) return;
  trimming = true;
  caches.open(TILES).then(function (c) {
    return c.keys().then(function (keys) {
      // keys()는 넣은 순서대로 → 앞쪽이 오래된 것
      var extra = keys.length - TILE_MAX;
      if (extra <= 0) return;
      return Promise.all(keys.slice(0, extra).map(function (k) { return c.delete(k); }));
    });
  }).catch(function () {}).then(function () { trimming = false; });
}

function tileFirst(req) {
  return caches.open(TILES).then(function (c) {
    return c.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (r) {
        if (r && (r.ok || r.type === 'opaque')) {
          c.put(req, r.clone()).then(trimTiles).catch(function () {});
        }
        return r;
      });
    });
  });
}

function networkFirst(req) {
  return fetch(req).then(function (r) {
    if (r && r.ok) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
    }
    return r;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('index.html').then(function (h) { return h || caches.match('./'); });
      return Response.error();
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // 지도 타일
  if (/(^|\.)tile\.openstreetmap\.org$/.test(url.hostname)) { e.respondWith(tileFirst(req)); return; }

  // 같은 출처(앱 파일) · Leaflet
  if (url.origin === self.location.origin || req.url.indexOf(LEAFLET) === 0) {
    e.respondWith(networkFirst(req));
    return;
  }
  // 그 밖(nominatim, mymemory, google 등): 서비스 워커가 손대지 않음 → 그냥 네트워크
});
