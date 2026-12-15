/* tools.js — 일정 탭(#tab-plan) · 추천 탭(#tab-reco) · 도구 탭(#tab-tools) */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  var VERSION = 'v6 2026-12-15';

  var CSS = [
    '.fk-tools-wrap{display:flex;flex-direction:column;gap:14px;padding:12px 12px 120px}',
    '.fk-tools-h{font-size:22px;font-weight:800;margin:4px 0}',
    '.fk-tools-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
    '.fk-tools-row .btn{flex:1 1 130px}',
    '.fk-tools-days{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}',
    '.fk-tools-days .btn{min-width:0;white-space:normal;word-break:keep-all;min-height:64px;font-size:17px;padding:4px 2px;line-height:1.2}',
    '.fk-tools-days .btn.on{background:#1565c0;color:#fff;border-color:#1565c0}',
    '.fk-tools-time{font-size:30px;font-weight:800;color:#1565c0;line-height:1.1}',
    '.fk-tools-title{font-size:22px;font-weight:800;margin-top:2px}',
    '.fk-tools-note{font-size:18px;color:#555;margin-top:4px;white-space:pre-wrap}',
    '.fk-tools-ja{font-size:18px;color:#333;margin-top:2px}',
    '.fk-tools-flight{background:#e3f2fd;border-radius:12px;padding:10px 12px;font-size:19px;font-weight:700}',
    '.fk-tools-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.fk-tools-seg .btn{min-height:60px;font-size:21px}',
    '.fk-tools-seg .btn.on{background:#1565c0;color:#fff;border-color:#1565c0}',
    '.fk-tools-chips{flex-wrap:wrap;padding-bottom:4px}', /* 옆으로 숨은 칩은 못 찾으므로 줄바꿈 */
    '.fk-tools-dist{font-size:18px;font-weight:700;color:#2e7d32}',
    '.fk-tools-kid{display:inline-block;background:#fff3e0;border-radius:8px;padding:0 6px;font-size:16px;margin-left:6px}',
    '.fk-tools-meta{font-size:17px;color:#444;margin-top:4px}',
    '.fk-tools-calc input{width:100%;box-sizing:border-box;font-size:34px;font-weight:800;padding:8px 10px;border:2px solid #999;border-radius:12px;text-align:right}',
    '.fk-tools-calc label{display:block;font-size:18px;margin:10px 0 4px}',
    '.fk-tools-quick{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}',
    '.fk-tools-quick .btn{min-height:52px;font-size:18px}',
    '.fk-tools-rate{display:flex;align-items:center;gap:8px;font-size:18px;margin-top:12px}',
    '.fk-tools-rate input{width:110px;font-size:22px;padding:6px;border:2px solid #999;border-radius:10px;text-align:right}',
    '.fk-tools-em{display:flex;flex-direction:column;gap:8px}',
    '.fk-tools-em a{display:flex;flex-wrap:wrap;gap:2px 10px;justify-content:space-between;align-items:center;min-height:64px;padding:8px 16px;border-radius:14px;color:#fff;font-size:21px;font-weight:800;text-decoration:none;background:#ef6c00}',
    '.fk-tools-em a.red{background:#c62828}',
    '.fk-tools-em a span{font-size:19px;font-weight:700;white-space:nowrap;margin-left:auto}', /* 번호는 한 줄로 */
    '.fk-tools-help{font-size:17px;background:#ffebee;border-radius:12px;padding:10px;margin-top:10px;line-height:1.5}',
    '.fk-tools-ol{font-size:18px;line-height:1.55;padding-left:22px;margin:4px 0}',
    /* v6: 항공편·숙소·온천 후보 */
    '.fk-tools-fl{display:flex;flex-direction:column;gap:8px;margin-top:6px}',
    '.fk-tools-fl div{background:#e3f2fd;border-radius:12px;padding:10px 12px;font-size:19px;font-weight:700;line-height:1.4;word-break:keep-all}',
    '.fk-tools-fl small{display:block;font-size:16px;font-weight:600;color:#1565c0}',
    '.fk-tools-how{font-size:18px;line-height:1.55;padding-left:22px;margin:8px 0 0}',
    '.fk-tools-how li{margin:4px 0;word-break:keep-all}',
    '.fk-on details{border:2px solid #d7dde8;border-radius:14px;margin-top:10px;background:#fff}',
    '.fk-on summary{list-style:none;cursor:pointer;padding:12px;min-height:56px;display:flex;flex-direction:column;gap:2px}',
    '.fk-on summary::-webkit-details-marker{display:none}',
    '.fk-on-name{font-size:22px;font-weight:800}',
    '.fk-on-name span{font-size:17px;font-weight:600;color:#555;margin-left:6px}',
    '.fk-on-badge{display:inline-block;align-self:flex-start;background:#fff3e0;color:#a04a00;border-radius:8px;padding:1px 8px;font-size:16px;font-weight:700}',
    '.fk-on-sum{font-size:18px;color:#333;line-height:1.45;word-break:keep-all}',
    '.fk-on-open{font-size:16px;color:#1565c0;font-weight:700}',
    '.fk-on details[open] .fk-on-open{display:none}',
    '.fk-on-in{padding:0 12px 12px}',
    '.fk-on-sub{font-size:19px;font-weight:800;margin:12px 0 4px;color:#1b2a4a}',
    '.fk-on-way{border-top:1px dashed #c5cbd6;padding:8px 0;font-size:18px;line-height:1.5;word-break:keep-all}',
    '.fk-on-way b{display:block;font-size:19px}',
    '.fk-on-way i{font-style:normal;color:#c62828;font-weight:700}',
    '.fk-on-fam{background:#e8f5e9;border-radius:10px;padding:8px 10px;font-size:18px;font-weight:700;margin-top:6px}',
    '.fk-on-tips{font-size:18px;line-height:1.5;padding-left:22px;margin:4px 0}',
    '.fk-on-src{font-size:15px;color:#666;margin-top:10px;line-height:1.5}'
  ].join('\n');

  function esc(s) {
    if (App.esc) return App.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { if (App.toast) App.toast(m); }
  function D() { return App.data || {}; }
  function hasLoc(p) { return p && isFinite(+p.lat) && isFinite(+p.lng) && (+p.lat !== 0 || +p.lng !== 0); }
  function dist(a, b) {
    if (App.dist) return App.dist(a, b);
    var R = 6371000, r = Math.PI / 180;
    var dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function fmtDist(m) { return App.fmtDist ? App.fmtDist(m) : (m < 1000 ? Math.round(m) + 'm' : (m / 1000).toFixed(1) + 'km'); }
  function walkMin(m) { return App.walkMin ? App.walkMin(m) : Math.max(1, Math.round(m / 70)); }
  function telHref(p) { return 'tel:' + String(p || '').replace(/[^\d+]/g, ''); }
  function goTo(p) {
    if (typeof App.goTo === 'function') App.goTo(p);
    else if (hasLoc(p)) window.open('https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lng + '&travelmode=walking', '_blank');
    else toast('지도를 아직 못 불러왔어요');
  }
  function showTaxi(p) {
    if (typeof App.showTaxi === 'function') { App.showTaxi(p); return; }
    var el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;background:#fff;color:#000;z-index:9999;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:24px;text-align:center';
    el.innerHTML = '<div style="font-size:30px;font-weight:800">ここまでお願いします</div>' +
      '<div style="font-size:40px;font-weight:800;margin-top:20px">' + esc(p.nameJa || p.name) + '</div>' +
      '<div style="font-size:28px;margin-top:12px">' + esc(p.addrJa || '') + '</div>' +
      '<button class="btn primary big" type="button" style="margin-top:28px;min-width:200px">닫기</button>';
    el.querySelector('button').onclick = function () { el.remove(); };
    document.body.appendChild(el);
  }
  function injectCss() {
    if (document.getElementById('fk-tools-css')) return;
    var st = document.createElement('style');
    st.id = 'fk-tools-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* 장소 버튼에 쓰는 공용: 버튼 data-place 인덱스 → 객체 */
  var placeReg = [];
  function regPlace(p) { placeReg.push(p); return placeReg.length - 1; }
  function placeBtns(p, goLabel, withTransit) {
    var i = regPlace(p);
    return '<div class="fk-tools-row"><button class="btn primary" type="button" data-go="' + i + '">🧭 ' + esc(goLabel || '길 안내') + '</button>' +
      '<button class="btn" type="button" data-taxi="' + i + '">🚕 택시</button></div>' +
      (withTransit ? '<div class="fk-tools-row"><button class="btn" type="button" data-tr="' + i + '">🚇 대중교통으로 가기</button></div>' : '');
  }
  /* 대중교통: transit.js가 있으면 정리 시트, 없으면 구글맵 대중교통 길찾기 */
  function goTransit(p) {
    if (typeof App.openTransitSheet === 'function') { App.openTransitSheet(p); return; }
    if (!hasLoc(p)) { toast('위치 정보가 없는 곳이에요'); return; }
    var o = (App.pos && hasLoc(App.pos)) ? '&origin=' + App.pos.lat + ',' + App.pos.lng : '';
    window.open('https://www.google.com/maps/dir/?api=1' + o + '&destination=' + p.lat + ',' + p.lng + '&travelmode=transit', '_blank');
  }
  function bindPlaces(root) {
    root.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { goTo(placeReg[+b.getAttribute('data-go')]); }; });
    root.querySelectorAll('[data-taxi]').forEach(function (b) { b.onclick = function () { showTaxi(placeReg[+b.getAttribute('data-taxi')]); }; });
    root.querySelectorAll('[data-tr]').forEach(function (b) { b.onclick = function () { goTransit(placeReg[+b.getAttribute('data-tr')]); }; });
  }

  function hotelCard(withTaxiBig) {
    var ht = D().hotel;
    if (!ht) return '';
    var i = regPlace(ht);
    return '<div class="card"><div class="fk-tools-h">🏨 ' + esc(ht.name) + '</div>' +
      '<div class="fk-tools-ja" lang="ja">' + esc(ht.nameJa) + '</div>' +
      '<div class="fk-tools-ja" lang="ja">' + esc(ht.addrJa) + '</div>' +
      '<div class="fk-tools-meta">체크인 ' + esc(ht.checkin || '') + ' · 체크아웃 ' + esc(ht.checkout || '') + '</div>' +
      '<div class="fk-tools-row">' +
      (ht.phone ? '<a class="btn" href="' + esc(telHref(ht.phone)) + '">📞 호스트 전화</a>' : '') +
      '<button class="btn primary" type="button" data-go="' + i + '">🧭 길 안내</button></div>' +
      (hasLoc(ht) ? '<div class="fk-tools-row"><a class="btn" target="_blank" rel="noopener" href="' + esc(gmDir(ht.lat + ',' + ht.lng)) + '">🗺️ 구글 지도로 길찾기</a></div>' : '') +
      (withTaxiBig ? '<div class="fk-tools-row"><button class="btn big" type="button" data-taxi="' + i + '">🚕 택시 기사에게 보여주기</button></div>' : '') +
      '<div class="fk-tools-title" style="font-size:19px;margin-top:12px">🔑 체크인 방법</div><ol class="fk-tools-how">' +
      '<li>체크인은 12/21 ' + esc(ht.checkin || '15:00') + '부터, 체크아웃은 12/24 ' + esc(ht.checkout || '10:00') + '까지예요.</li>' +
      '<li>집 한 채를 통째로 쓰는 숙소라 프런트가 없어요. 들어가는 방법은 예약 사이트 메시지로 온 안내를 따라요.</li>' +
      '<li>문 번호는 이 앱에 넣지 않았어요. 아빠 폰의 예약 메시지에서 봐요.</li>' +
      '<li>일찍 도착하면 짐은 숙소에 물어본 답대로 맡기고, 안 되면 하카타역 짐 보관소·코인로커를 써요.</li>' +
      '<li>길을 모르면 위 "택시 기사에게 보여주기"로 주소를 보여 줘요.</li></ol>' +
      '</div>';
  }

  /* 구글 지도 길찾기 주소: 지금 위치(없으면 구글이 알아서) → 목적지 */
  function gmDir(dest, origin) {
    return 'https://www.google.com/maps/dir/?api=1' + (origin ? '&origin=' + encodeURIComponent(origin) : '') +
      '&destination=' + encodeURIComponent(dest) + '&travelmode=transit';
  }
  /* v6: 항공편 카드 (암호화 데이터의 flights) */
  function flightCard() {
    var fl = D().flights || [];
    if (!fl.length) return '';
    var h = '<div class="card"><div class="fk-tools-h">✈️ 비행기</div><div class="fk-tools-fl">';
    fl.forEach(function (f, i) {
      var md = String(f.date || '').slice(5).replace('-', '/');
      h += '<div><small>' + (i === 0 ? '가는 날 ' : i === fl.length - 1 ? '오는 날 ' : '') + esc(md) + '</small>' + esc(f.text || '') + '</div>';
    });
    return h + '</div><div class="fk-tools-meta">출발 2시간 30분 전까지 공항에 가요. 시각은 항공권 기준이에요.</div></div>';
  }
  /* v6: 온천 당일치기 후보 (js/onsen.js, 공개 정보) */
  function onsenCard() {
    var o = window.FK_ONSEN;
    if (!o || !Array.isArray(o.list) || !o.list.length) return '';
    var h = '<div class="card fk-on" id="fk-onsen"><div class="fk-tools-h">♨️ 온천 당일치기 후보</div>' +
      '<div class="fk-tools-meta">' + esc(o.note || '') + '</div>';
    o.list.forEach(function (s) {
      h += '<details><summary><div class="fk-on-name">' + esc(s.rank) + '. ' + esc(s.name) + '<span lang="ja">' + esc(s.nameJa) + '</span></div>' +
        (s.badge ? '<div class="fk-on-badge">' + esc(s.badge) + '</div>' : '') +
        '<div class="fk-on-sum">' + esc(s.sum || '') + '</div><div class="fk-on-open">▼ 눌러서 가는 법·요금 보기</div></summary><div class="fk-on-in">' +
        '<div class="fk-on-sub">🚆 하카타역에서 가는 법</div>';
      (s.ways || []).forEach(function (w) {
        h += '<div class="fk-on-way"><b>' + esc(w.how) + '</b>⏱ ' + esc(w.time) + '<br>💴 ' + esc(w.fare) + '<br><i>예약</i> ' + esc(w.book) + '</div>';
      });
      if (s.family) h += '<div class="fk-on-fam">👨‍👩‍👧‍👦 ' + esc(s.family) + '</div>';
      h += '<div class="fk-tools-row"><a class="btn primary" target="_blank" rel="noopener" href="' + esc(gmDir(s.mapQuery, '博多駅')) + '">🧭 하카타역에서 길찾기</a></div>' +
        '<div class="fk-on-sub">♨️ 당일 입욕 되는 곳</div>';
      (s.baths || []).forEach(function (b) {
        h += '<div class="fk-on-way"><b>' + esc(b.name) + ' <span lang="ja" style="font-weight:600;color:#555">' + esc(b.nameJa) + '</span></b>' +
          '💴 ' + esc(b.price) + '<br>🕒 ' + esc(b.hours) + '<br>쉬는 날: ' + esc(b.closed) + (b.memo ? '<br>' + esc(b.memo) : '') +
          '<div class="fk-tools-row"><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.mapQuery || b.nameJa) + '">📍 지도에서 보기</a></div></div>';
      });
      if ((s.tips || []).length) h += '<div class="fk-on-sub">💡 알아둘 것</div><ul class="fk-on-tips">' + s.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      h += '</div></details>';
    });
    if (o.pass) h += '<div class="fk-tools-note" style="margin-top:10px">🎫 ' + esc(o.pass) + '</div>';
    h += '<div class="fk-on-src">확인한 날짜 ' + esc(o.checked || '') + ' · JR큐슈·니시테츠 버스·각 온천 공식 안내 기준. 시각·요금·쉬는 날은 바뀔 수 있으니 가기 전날 다시 확인해요.</div></div>';
    return h;
  }

  /* ---------------- 일정 ---------------- */
  var planDay = null;
  function renderPlan() {
    var root = document.getElementById('tab-plan');
    if (!root) return;
    var days = D().days || [];
    if (planDay == null) {
      var t = todayStr(), idx = 0;
      days.forEach(function (d, i) { if (d.date === t) idx = i; });
      planDay = idx;
    }
    var hasOnsen = !!(window.FK_ONSEN && window.FK_ONSEN.list);
    var h = '<div class="fk-tools-wrap">' + flightCard() + hotelCard(true);
    if (hasOnsen) h += '<button class="btn" type="button" id="fk-go-onsen">♨️ 온천 당일치기 후보 3곳 보기 (맨 아래)</button>';
    h += '<div class="fk-tools-days">';
    days.forEach(function (d, i) {
      h += '<button class="btn' + (i === planDay ? ' on' : '') + '" type="button" data-day="' + i + '">' + esc(d.label || d.date) + '</button>';
    });
    h += '</div>';
    var day = days[planDay];
    if (day) {
      h += '<div class="fk-tools-h">' + esc(day.label || day.date) + ' ' + esc(day.title || '') + '</div>';
      (D().flights || []).forEach(function (f) {
        if (f.date === day.date) h += '<div class="fk-tools-flight">✈️ ' + esc(f.text) + '</div>';
      });
      (day.items || []).forEach(function (it) {
        h += '<div class="card"><div class="fk-tools-time">' + esc(it.time || '') + '</div>' +
          '<div class="fk-tools-title">' + esc(it.title || '') + '</div>' +
          (it.note ? '<div class="fk-tools-note">' + esc(it.note) + '</div>' : '') +
          (hasLoc(it.place) ? '<div class="fk-tools-ja" lang="ja">' + esc(it.place.nameJa || it.place.name || '') + '</div>' + placeBtns(it.place, null, true) : '') +
          '</div>';
      });
      if (!(day.items || []).length) h += '<div class="muted">이 날 일정이 비어 있어요.</div>';
    } else {
      h += '<div class="muted">일정이 아직 없어요.</div>';
    }
    h += onsenCard();
    h += '</div>';
    root.innerHTML = h;
    var goOn = root.querySelector('#fk-go-onsen'), onEl = root.querySelector('#fk-onsen');
    if (goOn && onEl) goOn.onclick = function () { onEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    root.querySelectorAll('[data-day]').forEach(function (b) {
      b.onclick = function () { planDay = +b.getAttribute('data-day'); renderPlan(); };
    });
    bindPlaces(root);
  }

  /* ---------------- 추천 ---------------- */
  var FOOD_CATS = ['라멘', '모츠나베', '야타이', '스시', '야키토리', '멘타이코', '디저트', '아이 좋아하는 곳'];
  var SIGHT_CATS = ['온천', '아이들', '쇼핑', '야경', '신사', '비 오는 날', '근교 당일치기'];
  var recoType = 'food', recoCat = '전체', lastSort = 0;

  /* 옛 추천 목록(맛집·볼거리 60곳). #tab-reco를 스스로 덮어쓰지 않고 받은 자리(recoEl)에만 그린다.
     추천 탭 6개 메뉴(reco.js)가 App.recoLegacy('food'|'sight', 자리)로 부른다. reco.js가 없으면 #tab-reco 전체에 그린다. */
  var recoEl = null;
  function recoAlive() { return !!recoEl && document.body.contains(recoEl); }
  App.recoLegacy = function (type, mountEl) {
    if (type === 'food' || type === 'sight') { if (type !== recoType) recoCat = '전체'; recoType = type; }
    recoEl = mountEl || document.getElementById('tab-reco');
    injectCss();
    try { renderReco(); } catch (e) { console.error('[tools] 추천 목록', e); }
    return recoEl;
  };
  function renderReco() {
    var root = recoEl;
    if (!recoAlive()) return;
    lastSort = Date.now();
    var all = (D().places || []).filter(function (p) { return (p.type || 'food') === recoType; });
    var cats = (recoType === 'food' ? FOOD_CATS : SIGHT_CATS).slice();
    all.forEach(function (p) { (p.cats || []).forEach(function (c) { if (cats.indexOf(c) < 0) cats.push(c); }); });
    var list = recoCat === '전체' ? all : all.filter(function (p) {
      if ((p.cats || []).indexOf(recoCat) >= 0) return true;
      return (recoCat === '아이 좋아하는 곳' || recoCat === '아이들') && p.kids;
    });

    var base = null, baseNote = '';
    if (App.pos && hasLoc(App.pos)) base = App.pos;
    else if (hasLoc(D().hotel)) { base = D().hotel; baseNote = '지금 위치를 몰라서 숙소 기준 거리예요.'; }
    var rows = list.map(function (p) { return { p: p, d: base && hasLoc(p) ? dist(base, p) : Infinity }; });
    rows.sort(function (a, b) { return a.d - b.d; });

    var h = '<div class="fk-tools-wrap"><div class="fk-tools-seg">' +
      '<button class="btn' + (recoType === 'food' ? ' on' : '') + '" type="button" data-type="food">🍜 맛집</button>' +
      '<button class="btn' + (recoType === 'sight' ? ' on' : '') + '" type="button" data-type="sight">🗺️ 여행지</button></div>';
    h += '<div class="chips fk-tools-chips">';
    ['전체'].concat(cats).forEach(function (c) {
      h += '<button class="chip' + (c === recoCat ? ' on' : '') + '" type="button" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    });
    h += '</div>';
    if (baseNote) h += '<div class="muted fk-tools-nopos" style="font-size:15px">' + esc(baseNote) + '</div>';
    rows.forEach(function (r) {
      var p = r.p;
      h += '<div class="card fk-tools-place">' +
        '<div class="fk-tools-title">' + esc(p.name) + (p.kids ? '<span class="fk-tools-kid">👶 아이 좋아함</span>' : '') + '</div>' +
        '<div class="fk-tools-ja" lang="ja">' + esc(p.nameJa || '') + '</div>' +
        (isFinite(r.d) ? '<div class="fk-tools-dist">' + esc(fmtDist(r.d)) + ' · 걸어서 ' + walkMin(r.d) + '분</div>' : '') +
        (p.desc ? '<div class="fk-tools-note">' + esc(p.desc) + '</div>' : '') +
        (p.menu ? '<div class="fk-tools-meta">🍽️ ' + esc(p.menu) + '</div>' : '') +
        (p.price ? '<div class="fk-tools-meta">💴 ' + esc(p.price) + '</div>' : '') +
        (p.hours ? '<div class="fk-tools-meta">🕒 ' + esc(p.hours) + '</div>' : '') +
        (hasLoc(p) ? placeBtns(p, '여기로 길 안내') : '') +
        '</div>';
    });
    if (!rows.length) h += '<div class="muted">이 분류에는 아직 없어요.</div>';
    h += '</div>';
    root.innerHTML = h;
    root.querySelectorAll('[data-type]').forEach(function (b) {
      b.onclick = function () { recoType = b.getAttribute('data-type'); recoCat = '전체'; renderReco(); };
    });
    root.querySelectorAll('[data-cat]').forEach(function (b) {
      b.onclick = function () { recoCat = b.getAttribute('data-cat'); renderReco(); };
    });
    bindPlaces(root);
  }

  /* ---------------- 도구 ---------------- */
  function getRate() {
    var v = NaN;
    try { v = parseFloat(localStorage.getItem('fk_rate')); } catch (e) {}
    if (!(v > 0)) v = +((D().rate || {}).krwPerJpy) || 9.3;
    return v;
  }
  function num(s) { var v = parseFloat(String(s || '').replace(/[^\d.]/g, '')); return isFinite(v) ? v : NaN; }
  function fmt(n) { return isFinite(n) ? Math.round(n).toLocaleString('ko-KR') : ''; }

  function renderTools() {
    var root = document.getElementById('tab-tools');
    if (!root) return;
    var rate = getRate();
    var h = '<div class="fk-tools-wrap">';

    // 환율 계산기
    h += '<div class="card fk-tools-calc"><div class="fk-tools-h">💴 엔화 계산기</div>' +
      '<label for="fk-tools-jpy">엔 (¥)</label><input id="fk-tools-jpy" inputmode="decimal" placeholder="0">' +
      '<label for="fk-tools-krw">원 (₩)</label><input id="fk-tools-krw" inputmode="decimal" placeholder="0">' +
      '<div class="fk-tools-quick">';
    [500, 1000, 3000, 5000, 10000].forEach(function (y) {
      h += '<button class="btn" type="button" data-yen="' + y + '">' + y.toLocaleString('ko-KR') + '엔</button>';
    });
    h += '<button class="btn" type="button" data-yen="0">지우기</button></div>' +
      '<div class="fk-tools-rate">1엔 = <input id="fk-tools-rate" inputmode="decimal" value="' + esc(rate) + '"> 원</div></div>';

    // 긴급 연락처
    h += '<div class="card"><div class="fk-tools-h">🚨 긴급 연락처</div><div class="fk-tools-em">';
    (D().emergency || []).forEach(function (e) {
      var red = /^(110|119)$/.test(String(e.phone).trim());
      h += '<a class="' + (red ? 'red' : '') + '" href="' + esc(telHref(e.phone)) + '">' + esc(e.name) + '<span>📞 ' + esc(e.phone) + '</span></a>';
    });
    h += '</div><div class="fk-tools-help">경찰 110 / 구급·화재 119는 일본어로 말해야 해요.<br>' +
      '구급차: <b lang="ja">救急車をお願いします</b> (큐-큐-샤 오 오네가이시마스)<br>' +
      '도와주세요: <b lang="ja">助けてください</b> (타스케테 쿠다사이)<br>' +
      '한국어 통역이 필요하면 총영사관에 먼저 전화하세요.</div></div>';

    // 숙소
    h += hotelCard(true);

    // 교통 정리 (transit.js가 있을 때만)
    if (typeof App.renderTransitList === 'function') h += '<div class="card" id="fk-tools-transit"></div>';

    // 앱 정보
    h += '<div class="card"><div class="fk-tools-h">ℹ️ 앱 정보</div>' +
      '<div class="fk-tools-meta">버전 ' + esc(VERSION) + '</div>' +
      '<div class="fk-tools-title" style="font-size:19px;margin-top:10px">📍 위치 권한 켜는 법</div><ol class="fk-tools-ol">' +
      '<li>크롬 주소창 왼쪽 자물쇠(또는 설정) 아이콘을 누르세요.</li>' +
      '<li>"권한" → "위치"를 "허용"으로 바꾸세요.</li>' +
      '<li>폰 설정에서 위치(GPS)도 켜져 있는지 보세요.</li></ol>' +
      '<div class="fk-tools-title" style="font-size:19px;margin-top:10px">📲 홈 화면에 설치</div><ol class="fk-tools-ol">' +
      '<li>크롬 오른쪽 위 ⋮ 메뉴를 누르세요.</li>' +
      '<li>"홈 화면에 추가"(또는 "앱 설치")를 누르세요.</li>' +
      '<li>"설치"를 누르면 홈 화면 아이콘으로 바로 열려요.</li></ol>' +
      '<div class="fk-tools-row"><button class="btn" type="button" onclick="App.showInstallGuide&&App.showInstallGuide()">그림으로 보기 (갤럭시·아이폰)</button></div>' +
      '<div class="fk-tools-row"><button class="btn" type="button" id="fk-tools-refresh">🔄 데이터 다시 받기</button></div></div>';

    h += '</div>';
    root.innerHTML = h;
    bindPlaces(root);
    var trEl = root.querySelector('#fk-tools-transit');
    if (trEl) { try { App.renderTransitList(trEl); } catch (e) { console.error('[tools] 교통 정리', e); trEl.remove(); } }

    var jpy =root.querySelector('#fk-tools-jpy'), krw = root.querySelector('#fk-tools-krw'), rateIn = root.querySelector('#fk-tools-rate');
    var lastEdit = 'jpy';
    function fromJpy() { lastEdit = 'jpy'; var v = num(jpy.value); krw.value = isFinite(v) ? fmt(v * rate) : ''; }
    function fromKrw() { lastEdit = 'krw'; var v = num(krw.value); jpy.value = isFinite(v) ? fmt(v / rate) : ''; }
    jpy.oninput = fromJpy;
    krw.oninput = fromKrw;
    rateIn.oninput = function () {
      var v = parseFloat(rateIn.value);
      if (!(v > 0)) return;
      rate = v;
      try { localStorage.setItem('fk_rate', String(v)); } catch (e) {}
      if (lastEdit === 'jpy') fromJpy(); else fromKrw();
    };
    root.querySelectorAll('[data-yen]').forEach(function (b) {
      b.onclick = function () {
        var y = +b.getAttribute('data-yen');
        jpy.value = y ? y.toLocaleString('ko-KR') : '';
        if (!y) krw.value = ''; else fromJpy();
      };
    });

    root.querySelector('#fk-tools-refresh').onclick = function () {
      toast('새로 받는 중…');
      var done = function () { location.reload(); };
      try {
        var jobs = [];
        if ('serviceWorker' in navigator) {
          jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
            return Promise.all(rs.map(function (r) { return r.update().catch(function () {}); }));
          }));
        }
        if (navigator.onLine === false) { toast('인터넷이 없어서 지금은 못 받아요'); return; }
        Promise.all(jobs).then(done, done);
        setTimeout(done, 5000);
      } catch (e) { done(); }
    };
  }

  function renderAll() {
    injectCss();
    placeReg = [];
    renderPlan();
    if (!recoAlive() && typeof App.renderRecoMenu !== 'function') recoEl = document.getElementById('tab-reco'); // reco.js가 없을 때만 직접
    renderReco();
    renderTools();
  }

  // 위치가 바뀌면 추천 목록 다시 정렬 (30초에 한 번 이하)
  // 단, 숙소 기준으로 그려 둔 상태에서 처음 위치를 받으면 바로 다시 정렬
  function onPos() {
    var noPosYet = !!document.querySelector('#tab-reco .fk-tools-nopos');
    if (!noPosYet && Date.now() - lastSort < 30000) return;
    renderReco();
  }
  // 추천 탭을 다시 열 때도 30초가 지났으면 지금 위치로 다시 정렬
  function onTab(id) {
    if (id === 'reco' && App.pos && Date.now() - lastSort >= 30000) renderReco();
  }

  if (typeof App.on === 'function') {
    App.on('ready', renderAll);
    App.on('pos', onPos);
    App.on('tab', onTab);
  }
})();
