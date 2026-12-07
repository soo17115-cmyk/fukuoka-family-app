/* 후쿠오카 가족앱 · 지도·내 위치·길 안내·택시 화면 (map.js)
   일반 script, 전역 window.App 사용. CSS는 여기서 <style>로 주입(클래스 접두사 fk-map-). */
(function () {
  'use strict';

  var App = window.App = window.App || {};

  /* ---------- 공용 함수 (app.js에 없을 때 쓰는 안전한 대체) ---------- */
  if (typeof App.on !== 'function') {
    var _ev = {};
    App.on = function (e, f) { (_ev[e] = _ev[e] || []).push(f); };
    App.emit = function (e, p) { (_ev[e] || []).forEach(function (f) { try { f(p); } catch (x) { console.error(x); } }); };
  }
  function emit(e, p) { if (typeof App.emit === 'function') App.emit(e, p); }

  function esc(s) {
    if (typeof App.esc === 'function') return App.esc(s == null ? '' : s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dist(a, b) {
    if (typeof App.dist === 'function') return App.dist(a, b);
    var R = 6371000, r = Math.PI / 180;
    var dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function fmtDist(m) {
    if (typeof App.fmtDist === 'function') return App.fmtDist(m);
    return m < 1000 ? Math.round(m / 10) * 10 + 'm' : (m / 1000).toFixed(1) + 'km';
  }
  function walkMin(m) {
    if (typeof App.walkMin === 'function') return App.walkMin(m);
    return Math.max(1, Math.round(m / 70));
  }
  function toast(msg) {
    if (typeof App.toast === 'function') return App.toast(msg);
    console.log('[toast]', msg);
  }
  function showTab(id) { if (typeof App.showTab === 'function') App.showTab(id); }

  // 시트: app.js의 App.sheet가 있으면 그것을, 없으면 간단한 대체 시트
  var fbSheet = null;
  function sheet(html) {
    if (typeof App.sheet === 'function') return App.sheet(html);
    if (!fbSheet) {
      fbSheet = document.createElement('div');
      fbSheet.className = 'fk-map-fbsheet';
      document.body.appendChild(fbSheet);
    }
    fbSheet.innerHTML = '<button type="button" class="fk-map-fbclose" data-fk-close="1">✕</button>' + html;
    fbSheet.hidden = false;
    return fbSheet;
  }
  function closeSheet() {
    if (typeof App.closeSheet === 'function') return App.closeSheet();
    if (fbSheet) fbSheet.hidden = true;
  }

  function okPt(p) {
    return p && isFinite(+p.lat) && isFinite(+p.lng) && !(+p.lat === 0 && +p.lng === 0);
  }
  function D() { return App.data || {}; }
  function rate() {
    var r = NaN;
    try { r = parseFloat(localStorage.getItem('fk_rate')); } catch (e) {}
    if (!(r > 0)) r = +(D().rate && D().rate.krwPerJpy);
    if (!(r > 0)) r = 9.3;
    return r;
  }
  function minTxt(m) { var n = walkMin(m); return n >= 60 ? Math.floor(n / 60) + '시간 ' + (n % 60 ? (n % 60) + '분' : '') : n + '분'; }
  function comma(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ---------- 클릭 연결(버튼마다 함수 등록, 문서 한 곳에서 처리) ---------- */
  var acts = {}, actN = 0;
  function act(fn) {
    var id = 'a' + (++actN);
    acts[id] = fn;
    if (actN % 400 === 0) { // 오래된 것 정리
      Object.keys(acts).forEach(function (k) { if (+k.slice(1) < actN - 400) delete acts[k]; });
    }
    return id;
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var c = t.closest('[data-fk-close]');
    if (c && fbSheet && fbSheet.contains(c)) { closeSheet(); return; }
    var b = t.closest('[data-fk-act]');
    if (!b) return;
    var f = acts[b.getAttribute('data-fk-act')];
    if (f) { e.preventDefault(); f(b); }
  });

  /* ---------- CSS 주입 ---------- */
  var CSS = [
    '.fk-map-top{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));left:10px;right:10px;z-index:1000;display:flex;flex-direction:column;gap:8px;pointer-events:none}',
    '.fk-map-top>*{pointer-events:auto}',
    '.fk-map-toprow{display:flex;gap:8px}',
    '.fk-map-bigbtn{flex:1 1 0;min-width:0;min-height:60px;padding:8px 10px;border:0;border-radius:16px;background:#fff;color:#111827;font-size:19px;font-weight:800;line-height:1.2;box-shadow:0 4px 14px rgba(17,24,39,.22);cursor:pointer;touch-action:manipulation;word-break:keep-all}',
    '.fk-map-bigbtn:active{transform:scale(.97)}',
    '.fk-map-bigbtn.here{background:#1b2a4a;color:#fff}',
    '.fk-map-locbtn{align-self:flex-end;min-height:56px;padding:0 16px;border:2px solid #1d4ed8;border-radius:28px;background:#fff;color:#1d4ed8;font-size:17px;font-weight:800;box-shadow:0 3px 10px rgba(17,24,39,.2);cursor:pointer;touch-action:manipulation}',
    '.fk-map-locbtn.on{background:#1d4ed8;color:#fff}',
    '.fk-map-me{position:relative;width:40px;height:40px}',
    '.fk-map-dot{position:absolute;left:11px;top:11px;width:18px;height:18px;border-radius:50%;background:#1d72f3;border:3px solid #fff;box-shadow:0 0 0 2px rgba(29,114,243,.35),0 1px 4px rgba(0,0,0,.4)}',
    '.fk-map-arrow{position:absolute;left:0;top:0;width:40px;height:40px;transform-origin:50% 50%;display:none}',
    '.fk-map-arrow::before{content:"";position:absolute;left:12px;top:-6px;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:16px solid #1d72f3;filter:drop-shadow(0 0 1px #fff)}',
    '.fk-map-me.hasdir .fk-map-arrow{display:block}',
    '.fk-map-pin{position:relative;width:36px;height:48px}',
    '.fk-map-pin::before{content:"";position:absolute;left:3px;top:0;width:30px;height:30px;border-radius:50% 50% 50% 0;background:#d61f2c;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45)}',
    '.fk-map-pin::after{content:"";position:absolute;left:13px;top:10px;width:10px;height:10px;border-radius:50%;background:#fff}',
    '.fk-map-emo{font-size:26px;line-height:34px;width:38px;height:38px;text-align:center;background:#fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,.35);border:2px solid #c8102e}',
    '.fk-map-small{font-size:15px;line-height:24px;width:28px;height:28px;text-align:center;background:#fff;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,.35)}',
    '.fk-map-small.st{border:2px solid #1d4ed8}',
    '.fk-map-card{position:absolute;left:12px;right:12px;top:150px;z-index:1001;background:#fff;border:3px solid #c8102e;border-radius:18px;padding:16px;box-shadow:0 8px 26px rgba(0,0,0,.28);font-size:19px;line-height:1.5}',
    '.fk-map-card h3{margin:0 0 6px;font-size:23px}',
    '.fk-map-card ol{margin:6px 0 10px;padding-left:24px}',
    '.fk-map-card .fk-map-row2{display:flex;gap:8px}',
    '.fk-map-sh{font-size:20px;line-height:1.45}',
    '.fk-map-sh h2{margin:4px 0 2px;font-size:25px;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere}',
    '.fk-map-ja{color:#374151;font-size:18px;margin:0 0 6px}',
    '.fk-map-sub{color:#5b6474;font-size:16px}',
    '.fk-map-dist{font-size:22px;font-weight:800;margin:6px 0 10px}',
    '.fk-map-ways{display:flex;flex-direction:column;gap:8px;margin:8px 0}',
    '.fk-map-way{display:flex;gap:10px;align-items:flex-start;background:#f3f5f9;border-radius:14px;padding:10px 12px}',
    '.fk-map-way .ic{font-size:26px;line-height:1.2;flex:0 0 auto}',
    '.fk-map-way b{font-size:20px}',
    '.fk-map-btns{display:flex;flex-direction:column;gap:10px;margin:12px 0 4px}',
    '.fk-map-btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:60px;width:100%;padding:10px 16px;border:0;border-radius:16px;font-size:20px;font-weight:800;line-height:1.25;text-align:center;text-decoration:none;cursor:pointer;touch-action:manipulation;word-break:keep-all;box-sizing:border-box}',
    '.fk-map-btn:active{transform:scale(.98)}',
    '.fk-map-btn.walk{background:#15803d;color:#fff}',
    '.fk-map-btn.transit{background:#1d4ed8;color:#fff}',
    '.fk-map-btn.taxi{background:#facc15;color:#111827}',
    '.fk-map-btn.plain{background:#fff;color:#1b2a4a;border:2px solid #1b2a4a}',
    '.fk-map-btn.home{background:#c8102e;color:#fff}',
    '.fk-map-list{display:flex;flex-direction:column;gap:8px;margin:8px 0}',
    '.fk-map-item{display:block;width:100%;text-align:left;min-height:60px;padding:10px 14px;border:2px solid #d6dbe4;border-radius:14px;background:#fff;color:#111827;font-size:19px;line-height:1.35;cursor:pointer;touch-action:manipulation;overflow-wrap:anywhere}',
    '.fk-map-item:active{background:#eef1f8}',
    '.fk-map-item small{display:block;color:#5b6474;font-size:15px;margin-top:2px}',
    '.fk-map-item .r{float:right;color:#1d4ed8;font-weight:800;font-size:16px;margin-left:8px}',
    '.fk-map-input{width:100%;min-height:60px;padding:10px 14px;border:3px solid #1b2a4a;border-radius:14px;font-size:20px;box-sizing:border-box;background:#fff}',
    '.fk-map-h{font-size:16px;font-weight:800;color:#5b6474;margin:14px 0 4px}',
    '.fk-map-addr{font-size:22px;font-weight:700;background:#fff8d6;border-radius:12px;padding:10px 12px;margin:6px 0;line-break:anywhere;word-break:break-all}',
    '.fk-map-note{font-size:14px;color:#6b7280;margin:6px 0}',
    '.fk-map-gmbtn{display:flex;align-items:center;justify-content:center;width:100%;box-sizing:border-box;margin:12px 0 4px;text-decoration:none;text-align:center;word-break:keep-all;overflow-wrap:anywhere}',
    '.fk-map-load{color:#5b6474;font-size:17px}',
    '.fk-map-taxi{position:fixed;inset:0;z-index:5000;background:#fff;color:#000;display:flex;flex-direction:column;padding:calc(18px + env(safe-area-inset-top,0px)) 18px calc(18px + env(safe-area-inset-bottom,0px));overflow-y:auto;font-family:"Hiragino Sans","Noto Sans JP","Yu Gothic","Meiryo",sans-serif}',
    '.fk-map-taxi .ask{font-size:clamp(28px,8.5vw,52px);font-weight:900;line-height:1.25;margin:0 0 18px;border-bottom:4px solid #000;padding-bottom:12px}',
    '.fk-map-taxi .nja{font-size:clamp(32px,10vw,64px);font-weight:900;line-height:1.2;margin:0 0 16px;line-break:anywhere;word-break:break-all}',
    '.fk-map-taxi .aja{font-size:clamp(36px,11.5vw,76px);font-weight:900;line-height:1.25;margin:0 0 16px;line-break:anywhere;word-break:break-all}',
    '.fk-map-taxi .ko{font-size:20px;color:#333;margin:0 0 8px}',
    '.fk-map-taxi .sp{flex:1 1 auto}',
    '.fk-map-taxi .close{min-height:72px;width:100%;border:0;border-radius:18px;background:#000;color:#fff;font-size:26px;font-weight:900;cursor:pointer;margin-top:12px}',
    '.fk-map-fbsheet{position:fixed;left:0;right:0;bottom:0;max-height:85vh;overflow-y:auto;z-index:1500;background:#fff;border-radius:20px 20px 0 0;padding:14px 16px 24px;box-shadow:0 -6px 24px rgba(0,0,0,.2)}',
    '.fk-map-fbclose{float:right;width:52px;height:52px;border:0;border-radius:50%;background:#eef1f6;font-size:20px}',
    '.fk-map-fail{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;font-size:20px;color:#374151;background:#e5e7eb}'
  ].join('\n');
  function injectCss() {
    if (document.getElementById('fk-map-css')) return;
    var st = document.createElement('style');
    st.id = 'fk-map-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ---------- Nominatim (1초 1회 제한) ---------- */
  var nomLast = 0, nomChain = Promise.resolve();
  function nominatim(path, params) {
    var qs = Object.keys(params).map(function (k) {
      return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
    }).join('&');
    var url = 'https://nominatim.openstreetmap.org/' + path + '?' + qs;
    var p = nomChain.then(function () {
      var wait = Math.max(0, nomLast + 1100 - Date.now());
      return new Promise(function (r) { setTimeout(r, wait); });
    }).then(function () {
      nomLast = Date.now();
      var ctl = window.AbortController ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
      return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
        clearTimeout(tm);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }, function (e) { clearTimeout(tm); throw e; });
    });
    nomChain = p.catch(function () {});
    return p;
  }
  function online() { return navigator.onLine !== false; }

  function areaName(a) {
    if (!a) return '';
    var parts = [a.city || a.town || a.village, a.city_district || a.ward, a.suburb, a.quarter, a.neighbourhood];
    var out = [];
    parts.forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
    return out.join(' ');
  }
  function jaAddress(j) {
    if (!j) return '';
    var a = j.address || {};
    var parts = [a.province || a.state, a.city || a.town || a.village || a.county, a.city_district || a.ward,
      a.suburb, a.quarter, a.neighbourhood];
    var out = [];
    parts.forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
    var s = out.join('');
    if (a.house_number) s += a.house_number;
    if (!s && j.display_name) {
      s = j.display_name.split(',').map(function (x) { return x.trim(); })
        .filter(function (x) { return x && x !== '日本' && !/^\d{3}-?\d{4}$/.test(x); })
        .reverse().join('');
    }
    return s;
  }
  function reverse(lat, lng, lang) {
    return nominatim('reverse', { format: 'jsonv2', lat: lat.toFixed(6), lon: lng.toFixed(6), zoom: 16, addressdetails: 1, 'accept-language': lang });
  }
  function reverseFull(lat, lng, lang) { // 번지까지
    return nominatim('reverse', { format: 'jsonv2', lat: lat.toFixed(6), lon: lng.toFixed(6), zoom: 18, addressdetails: 1, 'accept-language': lang });
  }

  /* ---------- 역 ---------- */
  App.nearestStations = function (lat, lng, n) {
    var st = (D().stations || []).filter(okPt);
    var here = { lat: +lat, lng: +lng };
    return st.map(function (s) {
      var o = {}; for (var k in s) o[k] = s[k];
      o.d = dist(here, { lat: +s.lat, lng: +s.lng });
      return o;
    }).sort(function (a, b) { return a.d - b.d; }).slice(0, n || 2);
  };
  function stName(s) { return (s.name || '') + (/역$/.test(s.name || '') ? '' : '역'); }

  /* ---------- 상태 ---------- */
  var map = null, meMarker = null, accCircle = null, destMarker = null, line = null;
  var placeLayer = null, stationLayer = null, hotelMarker = null;
  var watchId = null, firstFix = false, following = false, locBtn = null, card = null;
  var gpsHeading = null, compassHeading = null, curDest = null, inited = false;
  App.pos = App.pos || null;

  var HAKATA = [33.5902, 130.4207];

  /* ---------- 초기화 ---------- */
  function init() {
    if (inited) return;
    inited = true;
    injectCss();
    var tab = document.getElementById('tab-map');
    var el = document.getElementById('map');
    if (!el && tab) { el = document.createElement('div'); el.id = 'map'; tab.appendChild(el); }
    if (!el) return;

    if (!window.L) {
      el.innerHTML = '<div class="fk-map-fail">지도를 불러오지 못했어요.<br>인터넷이 되는 곳에서 앱을 한 번 다시 열어 주세요.<br>아래 버튼으로 길 안내는 계속 쓸 수 있어요.</div>';
    } else {
      buildMap(el);
    }
    buildOverlay(el);
    startWatch();
    startCompass();
    App.on('tab', function (id) {
      if (id === 'map' && map) setTimeout(function () { map.invalidateSize(); }, 30);
    });
  }

  function buildMap(el) {
    var h = D().hotel;
    var c = okPt(h) ? [+h.lat, +h.lng] : HAKATA;
    map = L.map(el, { zoomControl: false, attributionControl: true }).setView(c, 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(map);
    L.control.zoom({ position: 'bottomleft' }).addTo(map);
    map.on('dragstart', function () { setFollow(false); });

    // 숙소
    if (okPt(h)) {
      hotelMarker = L.marker([+h.lat, +h.lng], {
        icon: L.divIcon({ className: '', html: '<div class="fk-map-emo">🏠</div>', iconSize: [38, 38], iconAnchor: [19, 19] }),
        zIndexOffset: 500, title: h.name || '숙소'
      }).addTo(map);
      hotelMarker.on('click', function () { App.goTo(h); });
    }
    // 추천 장소 (줌 14 이상)
    placeLayer = L.layerGroup();
    (D().places || []).filter(okPt).forEach(function (p) {
      var emo = p.type === 'food' ? '🍜' : '⭐';
      var m = L.marker([+p.lat, +p.lng], {
        icon: L.divIcon({ className: '', html: '<div class="fk-map-small">' + emo + '</div>', iconSize: [28, 28], iconAnchor: [14, 14] }),
        title: p.name || ''
      });
      m.bindPopup(function () {
        return '<div style="font-size:17px;min-width:170px"><b>' + esc(p.name) + '</b>' +
          (p.nameJa ? '<br><span style="color:#555">' + esc(p.nameJa) + '</span>' : '') +
          (p.desc ? '<br><span style="font-size:15px">' + esc(p.desc) + '</span>' : '') +
          '<br><button type="button" class="fk-map-btn plain" style="min-height:48px;font-size:17px;margin-top:8px" data-fk-act="' +
          act(function () { map.closePopup(); App.goTo(p); }) + '">🧭 여기로 길 안내</button></div>';
      });
      placeLayer.addLayer(m);
    });
    // 역 (줌 15 이상)
    stationLayer = L.layerGroup();
    (D().stations || []).filter(okPt).forEach(function (s) {
      var m = L.marker([+s.lat, +s.lng], {
        icon: L.divIcon({ className: '', html: '<div class="fk-map-small st">🚇</div>', iconSize: [28, 28], iconAnchor: [14, 14] }),
        title: stName(s)
      });
      m.bindPopup(function () {
        return '<div style="font-size:17px"><b>' + esc(stName(s)) + '</b> ' + esc(s.nameJa || '') +
          '<br><span style="font-size:15px">' + esc(s.line || '') + '</span>' +
          '<br><button type="button" class="fk-map-btn plain" style="min-height:48px;font-size:17px;margin-top:8px" data-fk-act="' +
          act(function () { map.closePopup(); App.goTo(stDest(s)); }) + '">🧭 여기로 길 안내</button></div>';
      });
      stationLayer.addLayer(m);
    });
    function zoomLayers() {
      var z = map.getZoom();
      if (z >= 14) { if (!map.hasLayer(placeLayer)) placeLayer.addTo(map); } else if (map.hasLayer(placeLayer)) map.removeLayer(placeLayer);
      if (z >= 15) { if (!map.hasLayer(stationLayer)) stationLayer.addTo(map); } else if (map.hasLayer(stationLayer)) map.removeLayer(stationLayer);
    }
    map.on('zoomend', zoomLayers);
    zoomLayers();
  }

  function stDest(s) {
    return { name: stName(s), nameJa: (s.nameJa || '') + (/駅$/.test(s.nameJa || '') ? '' : '駅'), addrJa: s.addrJa || '', lat: +s.lat, lng: +s.lng };
  }

  function buildOverlay(el) {
    var box = document.createElement('div');
    box.className = 'fk-map-top';
    box.innerHTML =
      '<div class="fk-map-toprow">' +
      '<button type="button" class="fk-map-bigbtn here" id="fk-map-here">🙋 지금 여기 어디야?</button>' +
      '<button type="button" class="fk-map-bigbtn" id="fk-map-find">🔎 어디 갈까?</button>' +
      '</div>' +
      '<button type="button" class="fk-map-locbtn" id="fk-map-loc">📍 내 위치</button>';
    el.appendChild(box);
    if (window.L && L.DomEvent) { L.DomEvent.disableClickPropagation(box); L.DomEvent.disableScrollPropagation(box); }
    box.querySelector('#fk-map-here').addEventListener('click', whereAmI);
    box.querySelector('#fk-map-find').addEventListener('click', openSearch);
    locBtn = box.querySelector('#fk-map-loc');
    locBtn.addEventListener('click', function () {
      askCompassPermission();
      if (App.pos) {
        setFollow(true);
        if (map) map.setView([App.pos.lat, App.pos.lng], Math.max(map.getZoom(), 16));
      } else {
        toast('내 위치를 찾는 중이에요…');
        setFollow(true);
        restartWatch();
      }
    });
  }

  function setFollow(on) {
    following = !!on;
    if (locBtn) locBtn.classList.toggle('on', following);
  }

  /* ---------- 내 위치 ---------- */
  function startWatch() {
    if (!('geolocation' in navigator)) { showCard('nosupport'); return; }
    if (window.isSecureContext === false) { showCard('insecure'); return; }
    watchId = navigator.geolocation.watchPosition(onPos, onPosErr, { enableHighAccuracy: true, maximumAge: 5000 });
  }
  function restartWatch() {
    hideCard();
    if (watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    startWatch();
  }
  // 권한이 나중에 켜지면 자동으로 다시 시작
  try {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
        st.onchange = function () { if (st.state === 'granted' && inited) restartWatch(); };
      }).catch(function () {});
    }
  } catch (e) {}

  function onPos(p) {
    var c = p.coords;
    var h = (c.heading != null && isFinite(c.heading) && (c.speed == null || c.speed > 0.5)) ? c.heading : null;
    gpsHeading = h;
    App.pos = { lat: c.latitude, lng: c.longitude, acc: c.accuracy, heading: heading(), t: p.timestamp || Date.now() };
    hideCard();
    drawMe();
    if (map) {
      if (!firstFix) {
        firstFix = true;
        if (!curDest) map.setView([App.pos.lat, App.pos.lng], Math.max(map.getZoom(), 16));
      } else if (following) {
        map.panTo([App.pos.lat, App.pos.lng]);
      }
      if (curDest && line) line.setLatLngs([[App.pos.lat, App.pos.lng], [curDest.lat, curDest.lng]]);
    }
    emit('pos', App.pos);
  }
  function onPosErr(err) {
    if (err && err.code === 1) showCard('denied');
    else if (!App.pos) showCard('fail');
  }

  function heading() {
    if (gpsHeading != null) return gpsHeading;
    if (compassHeading != null) return compassHeading;
    return null;
  }

  function drawMe() {
    if (!map || !App.pos || !window.L) return;
    var ll = [App.pos.lat, App.pos.lng];
    if (!meMarker) {
      meMarker = L.marker(ll, {
        icon: L.divIcon({ className: '', html: '<div class="fk-map-me"><div class="fk-map-arrow"></div><div class="fk-map-dot"></div></div>', iconSize: [40, 40], iconAnchor: [20, 20] }),
        zIndexOffset: 1000, interactive: false, keyboard: false
      }).addTo(map);
      accCircle = L.circle(ll, { radius: App.pos.acc || 30, color: '#1d72f3', weight: 1, fillColor: '#1d72f3', fillOpacity: 0.12, interactive: false }).addTo(map);
    } else {
      meMarker.setLatLng(ll);
      accCircle.setLatLng(ll);
      accCircle.setRadius(App.pos.acc || 30);
    }
    drawArrow();
  }
  function drawArrow() {
    if (!meMarker) return;
    var el = meMarker.getElement && meMarker.getElement();
    if (!el) return;
    var me = el.querySelector('.fk-map-me'), ar = el.querySelector('.fk-map-arrow');
    var h = heading();
    if (h == null) { me.classList.remove('hasdir'); return; }
    me.classList.add('hasdir');
    ar.style.transform = 'rotate(' + Math.round(h) + 'deg)';
  }

  /* 나침반: webkitCompassHeading(아이폰) 또는 절대 방위 alpha(안드로이드) */
  var compassOn = false, lastCompass = 0;
  function onOrient(e) {
    var h = null;
    if (e.webkitCompassHeading != null && isFinite(e.webkitCompassHeading)) h = e.webkitCompassHeading;
    else if (e.alpha != null && (e.absolute || e.type === 'deviceorientationabsolute')) {
      var ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      h = (360 - e.alpha + ang) % 360;
    }
    if (h == null) return;
    compassHeading = h;
    var now = Date.now();
    if (now - lastCompass < 120) return;
    lastCompass = now;
    if (App.pos && gpsHeading == null) { App.pos.heading = h; drawArrow(); }
  }
  function startCompass() {
    if (compassOn) return;
    if ('ondeviceorientationabsolute' in window) {
      window.addEventListener('deviceorientationabsolute', onOrient);
      compassOn = true;
    } else if ('DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', onOrient);
      compassOn = true;
    }
  }
  function askCompassPermission() {
    if (compassOn) return;
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (r) {
        if (r === 'granted') { window.addEventListener('deviceorientation', onOrient); compassOn = true; }
      }).catch(function () {});
    }
  }

  /* 위치 안내 카드 */
  function showCard(kind) {
    var host = map ? map.getContainer() : document.getElementById('map');
    if (!host) return;
    if (!card) {
      card = document.createElement('div');
      card.className = 'fk-map-card';
      host.appendChild(card);
      if (window.L && L.DomEvent) { L.DomEvent.disableClickPropagation(card); L.DomEvent.disableScrollPropagation(card); }
    }
    var title = '위치 권한을 켜 주세요';
    var body = '<ol><li>크롬 주소창 왼쪽 <b>자물쇠(또는 ⚙)</b>를 누르기</li><li><b>권한</b> → <b>위치</b> → <b>허용</b></li><li>휴대폰 위쪽을 내려서 <b>위치(GPS)</b>가 켜져 있는지 보기</li></ol>';
    if (kind === 'fail') { title = '내 위치를 못 찾고 있어요'; body = '<p style="margin:4px 0">휴대폰 <b>위치(GPS)</b>가 켜져 있는지 봐 주세요. 건물 안이면 창가나 밖으로 나가면 잘 잡혀요.</p>' + body; }
    if (kind === 'nosupport') { title = '이 브라우저는 위치를 못 써요'; body = '<p style="margin:4px 0">크롬으로 이 앱을 열어 주세요.</p>'; }
    if (kind === 'insecure') { title = '위치를 쓸 수 없는 주소예요'; body = '<p style="margin:4px 0">https:// 주소로 앱을 열어 주세요.</p>'; }
    card.innerHTML = '<h3>📍 ' + esc(title) + '</h3>' + body +
      '<div class="fk-map-row2"><button type="button" class="fk-map-btn transit" data-fk-act="' + act(function () { restartWatch(); }) + '">다시 시도</button>' +
      '<button type="button" class="fk-map-btn plain" data-fk-act="' + act(hideCard) + '">닫기</button></div>';
    card.hidden = false;
  }
  function hideCard() { if (card) card.hidden = true; }

  /* ---------- 지금 여기 어디야? ---------- */
  function whereAmI() {
    if (!App.pos) {
      sheet('<div class="fk-map-sh"><h2>🙋 지금 여기 어디야?</h2><p>내 위치를 아직 못 찾았어요.</p>' +
        '<p class="fk-map-sub">위치 권한이 꺼져 있으면: 크롬 주소창 왼쪽 자물쇠 → 권한 → 위치 허용</p>' +
        '<div class="fk-map-btns"><button type="button" class="fk-map-btn transit" data-fk-act="' +
        act(function () { closeSheet(); restartWatch(); toast('내 위치를 찾는 중이에요…'); }) + '">📍 다시 찾기</button></div></div>');
      return;
    }
    var p = { lat: App.pos.lat, lng: App.pos.lng };
    var h = D().hotel, html = '<div class="fk-map-sh"><h2>🙋 지금 여기는</h2>';
    html += '<div id="fk-map-area" class="fk-map-dist">' + (online() ? '<span class="fk-map-load">동네 이름 찾는 중…</span>' : '<span class="fk-map-load">인터넷이 안 돼서 동네 이름은 못 불러와요</span>') + '</div>';
    html += '<div class="fk-map-sub">정확도 약 ' + esc(fmtDist(App.pos.acc || 0)) + '</div>';

    var sts = App.nearestStations(p.lat, p.lng, 2);
    if (sts.length) {
      html += '<div class="fk-map-h">🚇 가까운 역</div><div class="fk-map-list">';
      sts.forEach(function (s) {
        html += '<button type="button" class="fk-map-item" data-fk-act="' + act(function () { App.goTo(stDest(s)); }) + '">' +
          '<span class="r">걸어서 ' + walkMin(s.d * 1.3) + '분</span><b>' + esc(stName(s)) + '</b> ' + esc(s.nameJa || '') +
          '<small>' + esc(s.line || '') + ' · ' + esc(fmtDist(s.d)) + '</small></button>';
      });
      html += '</div>';
    }
    if (okPt(h)) {
      var hd = dist(p, { lat: +h.lat, lng: +h.lng });
      html += '<div class="fk-map-h">🏠 숙소까지</div>';
      html += '<div class="fk-map-way"><span class="ic">🏠</span><div><b>' + esc(fmtDist(hd)) + ' · 걸어서 약 ' + walkMin(hd * 1.3) + '분</b>' +
        (hd > 2000 ? '<br>🚕 <b>택시 추천</b> (약 ' + comma(taxiFare(hd * 1.3)) + '엔)' : '') + '</div></div>';
      html += '<div class="fk-map-btns"><button type="button" class="fk-map-btn home" data-fk-act="' + act(function () { App.goTo(h); }) + '">🏠 숙소로 길 안내</button></div>';
    }
    html += '<div class="fk-map-h">🇯🇵 지금 주소 (일본어 · 택시용)</div><div id="fk-map-jaaddr">' +
      (online() ? '<span class="fk-map-load">주소 찾는 중…</span>' : '<span class="fk-map-load">인터넷이 되면 보여 드려요</span>') + '</div>';
    html += '</div>';
    sheet(html);
    if (!online()) return;

    var token = {};
    whereAmI.token = token;
    reverse(p.lat, p.lng, 'ko').then(function (j) {
      if (whereAmI.token !== token) return;
      var n = areaName(j && j.address);
      if (!n) throw new Error('no name');
      setHtml('fk-map-area', '📍 ' + esc(n));
    }).catch(function () {
      return reverse(p.lat, p.lng, 'ja').then(function (j) {
        if (whereAmI.token !== token) return;
        var n = areaName(j && j.address);
        setHtml('fk-map-area', n ? '📍 ' + esc(n) : '<span class="fk-map-load">동네 이름을 못 찾았어요</span>');
      });
    }).catch(function () {
      if (whereAmI.token === token) setHtml('fk-map-area', '<span class="fk-map-load">동네 이름을 못 불러왔어요</span>');
    }).then(function () {
      return reverseFull(p.lat, p.lng, 'ja');
    }).then(function (j) {
      if (whereAmI.token !== token) return;
      var a = jaAddress(j);
      if (!a) throw new Error('no addr');
      setHtml('fk-map-jaaddr', '<div class="fk-map-addr" lang="ja">' + esc(a) + '</div>' +
        '<button type="button" class="fk-map-btn taxi" data-fk-act="' +
        act(function () { App.showTaxi({ name: '지금 내 위치', nameJa: '', addrJa: a, askJa: '今ここにいます', lat: p.lat, lng: p.lng }); }) +
        '">🚕 이 주소 크게 보여주기</button>');
    }).catch(function () {
      if (whereAmI.token === token) setHtml('fk-map-jaaddr', '<span class="fk-map-load">주소를 못 불러왔어요</span>');
    });
  }
  function setHtml(id, html) { var e = document.getElementById(id); if (e) e.innerHTML = html; }

  /* ---------- 검색 ---------- */
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s・·\-_.()（）]/g, ''); }
  function localCands() {
    var d = D(), out = [], seen = {};
    function add(x, kind) {
      if (!x || !okPt(x) || !(x.name || x.nameJa)) return;
      var key = (x.name || x.nameJa) + '|' + (+x.lat).toFixed(4);
      if (seen[key]) return; seen[key] = 1;
      out.push({ p: x, kind: kind });
    }
    if (d.hotel) add(d.hotel, '🏠 숙소');
    (d.places || []).forEach(function (p) { add(p, p.type === 'food' ? '🍜 맛집' : '⭐ 추천'); });
    (d.days || []).forEach(function (day) {
      (day.items || []).forEach(function (it) { if (it.place) add(it.place, '📅 ' + (day.label || day.date || '일정')); });
    });
    (d.stations || []).forEach(function (s) { if (okPt(s)) add(stDest(s), '🚇 역 · ' + (s.line || '')); });
    return out;
  }
  function localSearch(q) {
    var nq = norm(q);
    if (!nq) return [];
    return localCands().filter(function (c) {
      var p = c.p;
      var hay = norm(p.name) + '|' + norm(p.nameJa) + '|' + norm((p.cats || []).join(' '));
      return hay.indexOf(nq) >= 0;
    }).slice(0, 12);
  }
  function itemHtml(dest, sub) {
    var dd = App.pos ? dist(App.pos, dest) : null;
    return '<button type="button" class="fk-map-item" data-fk-act="' + act(function () { App.goTo(dest); }) + '">' +
      (dd != null ? '<span class="r">' + esc(fmtDist(dd)) + '</span>' : '') +
      '<b>' + esc(dest.name || dest.nameJa) + '</b>' + (dest.nameJa && dest.name ? ' <span lang="ja">' + esc(dest.nameJa) + '</span>' : '') +
      (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>';
  }
  var searchTimer = null, searchSeq = 0;
  function openSearch() {
    sheet('<div class="fk-map-sh"><h2>🔎 어디 갈까?</h2>' +
      '<input type="search" class="fk-map-input" id="fk-map-q" placeholder="가게·역·동네 이름 (한국어/일본어)" autocomplete="off" enterkeyhint="search">' +
      '<div id="fk-map-local"></div><div id="fk-map-remote"></div><div id="fk-map-gm"></div>' +
      '<p class="fk-map-note">예: 이치란, 캐널시티, 텐진, 太宰府</p></div>');
    var inp = document.getElementById('fk-map-q');
    if (!inp) return;
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 250);
    inp.addEventListener('input', function () { runSearch(inp.value, false); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); runSearch(inp.value, true); } });
  }
  /* 구글맵 검색 링크 — 지금 위치가 규슈 안이면 구글맵이 알아서 근처부터 찾고,
     위치가 없거나 한국에 있으면 '福岡'을 붙여 후쿠오카 근처로 찾게 함 (v2) */
  function inKyushu(p) { return p && p.lat > 30.9 && p.lat < 34.3 && p.lng > 128.9 && p.lng < 132.2; }
  function gmapsSearch(q) {
    var qq = q;
    if (!inKyushu(App.pos) && !/福岡|후쿠오카|fukuoka/i.test(q)) qq = q + ' 福岡';
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(qq);
  }
  function gmBtnHtml(q) {
    return '<a class="btn primary fk-map-gmbtn" href="' + esc(gmapsSearch(q)) + '" target="_blank" rel="noopener">🗺️ 구글맵에서 “' + esc(q) + '” 찾기</a>';
  }
  function runSearch(q, now) {
    q = (q || '').trim();
    var seq = ++searchSeq;
    var loc = localSearch(q);
    setHtml('fk-map-local', loc.length ? '<div class="fk-map-h">우리 여행 목록</div><div class="fk-map-list">' +
      loc.map(function (c) { return itemHtml(c.p, c.kind); }).join('') + '</div>' : '');
    setHtml('fk-map-gm', q.length >= 2 ? gmBtnHtml(q) : '');
    clearTimeout(searchTimer);
    if (q.length < 2) { setHtml('fk-map-remote', ''); return; }
    if (!online()) { setHtml('fk-map-remote', '<p class="fk-map-note">인터넷이 안 돼서 지도 검색은 못 해요. 우리 여행 목록만 보여요.</p>'); return; }
    setHtml('fk-map-remote', '<p class="fk-map-load">지도에서 찾는 중…</p>');
    searchTimer = setTimeout(function () {
      nominatim('search', {
        format: 'jsonv2', q: q, countrycodes: 'jp', 'accept-language': 'ko',
        viewbox: '129.8,34.1,131.2,33.0', bounded: 0, limit: 8, addressdetails: 0
      }).then(function (arr) {
        if (seq !== searchSeq) return;
        var seenR = {};
        arr = (arr || []).filter(function (r) {
          if (!isFinite(+r.lat) || !isFinite(+r.lon)) return false;
          var k = (r.name || '') + '|' + (+r.lat).toFixed(3) + '|' + (+r.lon).toFixed(3);
          if (seenR[k]) return false; seenR[k] = 1; return true;
        });
        if (!arr.length) {
          setHtml('fk-map-remote', /[가-힣]/.test(q)
            ? '<p class="fk-map-note">지도 검색 결과가 없어요. 일본어 이름으로 다시 찾거나 아래 구글맵 버튼을 누르세요.</p>'
            : '<p class="fk-map-note">지도 검색 결과가 없어요. 다른 이름으로 찾거나 아래 구글맵 버튼을 누르세요.</p>');
          return;
        }
        setHtml('fk-map-remote', '<div class="fk-map-h">지도 검색 결과</div><div class="fk-map-list">' +
          arr.map(function (r) {
            var parts = (r.display_name || '').split(',').map(function (x) { return x.trim(); });
            var dest = { name: r.name || parts[0] || q, nameJa: '', addrJa: '', lat: +r.lat, lng: +r.lon };
            return itemHtml(dest, parts.slice(1, 4).join(', '));
          }).join('') + '</div>');
      }).catch(function () {
        if (seq === searchSeq) setHtml('fk-map-remote', '<p class="fk-map-note">지도 검색이 안 돼요. 잠시 뒤 다시 해 보세요.</p>');
      });
    }, now ? 0 : 700);
  }

  /* ---------- 택시 요금 ---------- */
  function taxiFare(m) { // 첫 1.6km 약 700엔, 이후 약 290m당 100엔
    if (m <= 1600) return 700;
    return 700 + Math.ceil((m - 1600) / 290) * 100;
  }

  /* ---------- 길 안내 ---------- */
  function gmaps(dest, mode) {
    var u = 'https://www.google.com/maps/dir/?api=1';
    if (App.pos) u += '&origin=' + App.pos.lat.toFixed(6) + ',' + App.pos.lng.toFixed(6);
    u += '&destination=' + (+dest.lat).toFixed(6) + ',' + (+dest.lng).toFixed(6) + '&travelmode=' + mode;
    return u;
  }

  App.goTo = function (dest) {
    if (!dest) return;
    showTab('map');
    if (!okPt(dest)) {
      var q = dest.addrJa || dest.nameJa || dest.name || '';
      sheet('<div class="fk-map-sh"><h2>' + esc(dest.name || dest.nameJa || '목적지') + '</h2>' +
        (dest.nameJa ? '<p class="fk-map-ja" lang="ja">' + esc(dest.nameJa) + '</p>' : '') +
        '<p>이 장소는 지도 좌표가 없어요. 구글맵에서 이름으로 찾아 볼게요.</p><div class="fk-map-btns">' +
        '<a class="fk-map-btn transit" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) + '">🗺 구글맵에서 찾기</a>' +
        (dest.addrJa || dest.nameJa ? '<button type="button" class="fk-map-btn taxi" data-fk-act="' + act(function () { App.showTaxi(dest); }) + '">🚕 택시 기사에게 보여주기</button>' : '') +
        '</div></div>');
      return;
    }
    var D2 = { lat: +dest.lat, lng: +dest.lng };
    curDest = { lat: D2.lat, lng: D2.lng, dest: dest };
    setFollow(false);

    if (map && window.L) {
      setTimeout(function () { map.invalidateSize(); }, 30);
      if (destMarker) map.removeLayer(destMarker);
      if (line) { map.removeLayer(line); line = null; }
      destMarker = L.marker([D2.lat, D2.lng], {
        icon: L.divIcon({ className: '', html: '<div class="fk-map-pin"></div>', iconSize: [36, 48], iconAnchor: [18, 46] }),
        zIndexOffset: 900, title: dest.name || ''
      }).addTo(map);
      var padB = Math.round(window.innerHeight * 0.45);
      if (App.pos) {
        line = L.polyline([[App.pos.lat, App.pos.lng], [D2.lat, D2.lng]], { color: '#d61f2c', weight: 5, opacity: 0.85, dashArray: '10 10', interactive: false }).addTo(map);
        setTimeout(function () {
          map.fitBounds(L.latLngBounds([[App.pos.lat, App.pos.lng], [D2.lat, D2.lng]]),
            { paddingTopLeft: [40, 150], paddingBottomRight: [40, padB], maxZoom: 17 });
        }, 60);
      } else {
        setTimeout(function () { map.setView([D2.lat, D2.lng], 16); }, 60);
      }
    }

    var h = '<div class="fk-map-sh"><h2>📍 ' + esc(dest.name || dest.nameJa || '목적지') + '</h2>';
    if (dest.nameJa && dest.nameJa !== dest.name) h += '<p class="fk-map-ja" lang="ja">' + esc(dest.nameJa) + '</p>';
    var far = false, btnWalk, btnTransit, btnTaxi;

    if (App.pos) {
      var d = dist(App.pos, D2), road = d * 1.3;
      far = d > 3000;
      h += '<div class="fk-map-dist">여기서 ' + esc(fmtDist(d)) + '</div><div class="fk-map-ways">';
      // 도보
      h += '<div class="fk-map-way"><span class="ic">🚶</span><div><b>걸어서 약 ' + minTxt(road).trim() + '</b>' +
        (road > 2500 ? '<br><span class="fk-map-sub">좀 멀어요. 아이와 함께면 지하철·택시가 편해요.</span>' : '') + '</div></div>';
      // 지하철
      var a = App.nearestStations(App.pos.lat, App.pos.lng, 1)[0];
      var b = App.nearestStations(D2.lat, D2.lng, 1)[0];
      var sub;
      if (!a || !b) sub = '<b>지하철</b><br><span class="fk-map-sub">역 정보가 없어요. 아래 대중교통 버튼으로 확인하세요.</span>';
      else if (a.name === b.name || d <= 1000) sub = '<b>걸어가는 게 나아요</b><br><span class="fk-map-sub">가까운 역이 같거나 아주 가까워요.</span>';
      else sub = '<b>' + esc(stName(a)) + ' → ' + esc(stName(b)) + '</b><br>' +
        '<span class="fk-map-sub">' + esc(stName(a)) + '까지 걸어서 ' + walkMin(a.d * 1.3) + '분 · ' + esc(a.line || '') + '<br>' +
        '내려서 목적지까지 걸어서 ' + walkMin(b.d * 1.3) + '분 · ' + esc(b.line || '') +
        (b.d > 1500 ? '<br>목적지가 역에서 멀어요. 내려서 택시나 버스를 타는 게 편해요.' : '') + '</span>';
      h += '<div class="fk-map-way"><span class="ic">🚇</span><div>' + sub + '</div></div>';
      // 택시
      var fare = taxiFare(road), krw = Math.round(fare * rate() / 100) * 100;
      h += '<div class="fk-map-way"><span class="ic">🚕</span><div><b>택시 약 ' + comma(fare) + '엔</b> <span class="fk-map-sub">(≈' + comma(krw) + '원)</span></div></div>';
      h += '</div><p class="fk-map-note">※ 직선거리로 계산한 대략 안내예요. 실제 길·시간·요금은 구글맵과 다를 수 있어요.</p>';
    } else {
      h += '<p><b>내 위치를 아직 못 찾았어요.</b><br><span class="fk-map-sub">구글맵이 지금 위치에서 길을 찾아 줘요.</span></p>';
      var nb = App.nearestStations(D2.lat, D2.lng, 1)[0];
      if (nb) h += '<div class="fk-map-way"><span class="ic">🚇</span><div><b>가까운 역: ' + esc(stName(nb)) + '</b><br><span class="fk-map-sub">역에서 걸어서 ' + walkMin(nb.d * 1.3) + '분 · ' + esc(nb.line || '') + '</span></div></div>';
    }

    btnWalk = '<a class="fk-map-btn walk" target="_blank" rel="noopener" href="' + esc(gmaps(D2, 'walking')) + '">🚶 걸어서 길 안내 시작</a>';
    btnTransit = '<a class="fk-map-btn transit" target="_blank" rel="noopener" href="' + esc(gmaps(D2, 'transit')) + '">🚇 대중교통 길 안내 시작</a>';
    btnTaxi = '<button type="button" class="fk-map-btn taxi" data-fk-act="' + act(function () { App.showTaxi(dest); }) + '">🚕 택시 기사에게 보여주기</button>';
    h += '<div class="fk-map-btns">' + (far ? btnTransit + btnWalk : btnWalk + btnTransit) + btnTaxi + '</div></div>';
    sheet(h);
  };

  /* ---------- 택시 기사에게 보여주는 화면 ---------- */
  var wakeLock = null, taxiEl = null;
  function lockWake() {
    try {
      if (navigator.wakeLock && navigator.wakeLock.request) {
        navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; }).catch(function () {});
      }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () {
    if (taxiEl && document.visibilityState === 'visible') lockWake();
  });
  function taxiBack() { closeTaxi(true); }
  function closeTaxi(fromBack) {
    if (taxiEl) {
      taxiEl.remove(); taxiEl = null;
      if (fromBack !== true && App.popBack) App.popBack(taxiBack);
    }
    if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; }
    document.removeEventListener('keydown', taxiKey);
  }
  function taxiKey(e) { if (e.key === 'Escape') closeTaxi(); }

  App.showTaxi = function (dest) {
    if (!dest) return;
    injectCss();
    closeTaxi();
    taxiEl = document.createElement('div');
    taxiEl.className = 'fk-map-taxi';
    taxiEl.setAttribute('role', 'dialog');
    taxiEl.setAttribute('aria-modal', 'true');
    taxiEl.setAttribute('lang', 'ja');
    var nameJa = dest.nameJa || '';
    taxiEl.innerHTML =
      '<div class="ask">' + esc(dest.askJa || 'ここまでお願いします') + '</div>' +
      (nameJa ? '<div class="nja">' + esc(nameJa) + '</div>' : '') +
      '<div class="aja" id="fk-map-taxi-addr">' + (dest.addrJa ? esc(dest.addrJa) : (okPt(dest) && online() ? '<span style="font-size:22px;color:#666">住所を確認中…</span>' : '')) + '</div>' +
      (dest.name ? '<div class="ko" lang="ko">' + esc(dest.name) + '</div>' : '') +
      '<div class="sp"></div>' +
      '<button type="button" class="close" lang="ko">닫기</button>';
    document.body.appendChild(taxiEl);
    if (App.pushBack) App.pushBack(taxiBack); // 폰 뒤로 가기 = 닫기
    taxiEl.querySelector('.close').addEventListener('click', closeTaxi);
    document.addEventListener('keydown', taxiKey);
    lockWake();

    // 일본어 주소가 없으면 좌표로 찾아서 채움
    if (!dest.addrJa && okPt(dest) && online()) {
      var mine = taxiEl;
      reverseFull(+dest.lat, +dest.lng, 'ja').then(function (j) {
        if (taxiEl !== mine) return;
        var a = jaAddress(j);
        var el = document.getElementById('fk-map-taxi-addr');
        if (el) el.innerHTML = a ? esc(a) : '';
        if (!nameJa && j && j.name && el) {
          var n = document.createElement('div'); n.className = 'nja'; n.textContent = j.name;
          el.parentNode.insertBefore(n, el);
        }
      }).catch(function () {
        var el = document.getElementById('fk-map-taxi-addr');
        if (el && taxiEl === mine) el.innerHTML = '';
      });
    }
  };

  /* ---------- 시작 ---------- */
  App.on('ready', init);
  if (App.ready === true || App.isReady === true) init();
})();
