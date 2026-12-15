/* reco.js — 추천 탭(#tab-reco): 면세 안내 · 맛집 · 여행지 · 선물·특산품 · 일본에서 싼 것 · 한국에서 못 사는 것
   데이터: data/reco.json 을 직접 받아 localStorage fk_reco 에 저장(오프라인 대비). 비밀번호 잠금과 상관없는 공개 데이터.
   화면은 잠금이 풀린 뒤('ready')에만 그린다. 옛 목록(맛집·볼거리 60곳)은 tools.js의 App.recoLegacy(type, 자리)로 불러 쓴다.
   일반 script, 전역 window.App */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  var LS_MENU = 'fk_reco_menu', LS_BOUGHT = 'fk_bought', LS_RECO = 'fk_reco';
  var DEFAULT_MENUS = [
    { id: 'must', title: '꼭 살 것 (가족 4명)' }, { id: 'taxfree', title: '면세 안내' }, { id: 'food', title: '맛집' }, { id: 'spots', title: '여행지' },
    { id: 'gifts', title: '선물·특산품' }, { id: 'cheap', title: '일본에서 싼 것' }, { id: 'only', title: '한국에서 못 사는 것' }
  ];
  var ICON = { must: '🛍️', taxfree: '🧾', food: '🍜', spots: '🗺️', gifts: '🎁', cheap: '💴', only: '⭐' };
  var LEGACY_TITLE = { food: '맛집 전체 목록', sight: '볼거리 전체 목록' };

  /* ---------- 공용 ---------- */
  function esc(s) {
    if (App.esc) return App.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function hasLoc(p) { return !!p && isFinite(+p.lat) && isFinite(+p.lng) && (+p.lat !== 0 || +p.lng !== 0) && p.lat !== '' && p.lat != null; }
  function toast(m, ms) { if (App.toast) App.toast(m, ms); }
  function okReco(r) { return !!r && typeof r === 'object' && Array.isArray(r.menus) && r.menus.length > 0; }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } }

  /* ---------- 스타일 (style.css는 다른 담당이라 여기서 직접 붙인다) ---------- */
  function addStyle() {
    if (document.getElementById('recoStyle')) return;
    var st = document.createElement('style');
    st.id = 'recoStyle';
    st.textContent =
      '.rc-menu{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 14px}' +
      '.rc-menu button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:86px;padding:8px 4px;' +
        'border:2px solid var(--line,#d6dbe4);border-radius:16px;background:var(--surface,#fff);color:var(--navy,#1b2a4a);' +
        'font-size:.8em;font-weight:800;line-height:1.25;text-align:center;word-break:keep-all;cursor:pointer;touch-action:manipulation}' +
      '.rc-menu button .rc-ic{font-size:1.6em;line-height:1}' +
      '.rc-menu button.on{background:var(--navy,#1b2a4a);border-color:var(--navy,#1b2a4a);color:#fff}' +
      '.rc-menu button:active{transform:scale(.98)}' +
      '.rc-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 12px;margin:4px 0 10px}' +
      '.rc-head h2{margin:0;font-size:1.3em;color:var(--navy,#1b2a4a)}' +
      '.rc-prog{font-weight:800;color:var(--ok,#15803d);white-space:nowrap}' +
      '.rc-tipbox{background:#fff7d6;border:2px solid #f2c94c;border-radius:14px;padding:12px 14px;margin:0 0 14px;font-weight:700;word-break:keep-all}' +
      '.rc-group{font-size:1.1em;font-weight:800;color:var(--navy,#1b2a4a);margin:18px 0 8px;padding-left:10px;border-left:6px solid var(--primary,#c8102e)}' +
      '.rc-card{display:flex;gap:12px;align-items:flex-start}' +
      '.rc-card .rc-body{flex:1 1 0;min-width:0}' +
      '.rc-name{font-size:1.15em;font-weight:800;color:var(--navy,#1b2a4a);word-break:keep-all}' +
      '.rc-tip{background:#eef4ff;border-radius:12px;padding:8px 12px;margin-top:8px;font-size:.92em;word-break:keep-all}' +
      '.rc-tip b{color:var(--accent,#1d4ed8)}' +
      '.rc-chk{flex:0 0 64px;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:84px;padding:4px 0 0;border:0;background:transparent;' +
        'font-size:.7em;font-weight:800;color:var(--ink-2,#374151);cursor:pointer;touch-action:manipulation}' +
      '.rc-chk .rc-box{width:56px;height:56px;border:3px solid var(--navy,#1b2a4a);border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;' +
        'font-size:2em;font-weight:900;color:#fff;line-height:1}' +
      '.rc-chk.on .rc-box{background:var(--ok,#15803d);border-color:var(--ok,#15803d)}' +
      '.rc-chk.on{color:var(--ok,#15803d)}' +
      '.rc-card.bought .rc-body{opacity:.5}' +
      '.rc-card.bought .rc-name{text-decoration:line-through}' +
      '.rc-div{margin:20px 0 10px;font-weight:800;color:var(--muted,#5b6474);border-top:2px dashed var(--line,#d6dbe4);padding-top:12px}' +
      '.rc-step{display:flex;gap:12px;align-items:flex-start}' +
      '.rc-step .rc-num{flex:0 0 48px;height:48px;border-radius:50%;background:var(--primary,#c8102e);color:#fff;font-size:1.3em;font-weight:900;display:flex;align-items:center;justify-content:center}' +
      '.rc-step .rc-st{font-size:1.15em;font-weight:800;color:var(--navy,#1b2a4a);word-break:keep-all}' +
      '.rc-step .rc-sx{margin-top:4px;word-break:keep-all}' +
      '.rc-notes{margin:6px 0 0;padding-left:1.2em}.rc-notes li{margin:8px 0;word-break:keep-all}' +
      '.rc-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}' +
      '.rc-btns .btn{flex:1 1 130px}' +
      '.rc-btns .btn.rc-sm{flex:0 0 auto;padding:10px 14px;font-size:.85em}' +
      '.rc-src{font-size:.85em;color:var(--muted,#5b6474);margin:14px 0 0;word-break:break-all}' +
      '.rc-src a{display:inline-block;padding:6px 0;margin-right:12px}' +
      '.rc-more{margin:20px 0 0;padding-top:14px;border-top:1px solid var(--line,#d6dbe4)}' +
      '.rc-more .btn{width:100%;margin:0 0 10px}' +
      '.rc-back{width:100%;margin:0 0 12px;justify-content:flex-start}' +
      '.rc-meta{font-size:.9em;color:var(--ink-2,#374151);margin-top:6px;word-break:keep-all}.rc-meta b{color:var(--ink,#111827)}' +
      '.rc-note{font-size:.92em;color:var(--ink-2,#374151);margin-top:6px;word-break:keep-all}' +
      '.rc-ja{font-size:.9em;color:var(--ink-2,#374151);margin-top:2px}' +
      '.rc-tag{display:inline-block;padding:2px 10px;border-radius:12px;background:#eef1f6;font-size:.8em;font-weight:700}' +
      '.rc-empty{color:var(--muted,#5b6474);padding:18px 4px}' +
      '.rc-h3{font-size:1.15em;font-weight:800;margin:0 0 6px;color:var(--navy,#1b2a4a)}' +
      '.rc-bar{height:12px;border-radius:6px;background:#e5e9f1;overflow:hidden}.rc-bar>i{display:block;height:100%;background:var(--ok,#15803d)}' +
      '.rc-say{text-align:center;padding:48px 0 4px}.rc-say .j{font-size:2em;font-weight:800;line-height:1.35;color:#000;word-break:break-word}' +
      '.rc-say .p{font-size:1.1em;font-weight:700;color:var(--accent,#1d4ed8);margin-top:12px}.rc-say .k{color:var(--muted,#5b6474);margin-top:6px}' +
      '.rc-say .btn{width:100%;margin-top:16px}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- 상태 ---------- */
  var menuId = lsGet(LS_MENU) || 'food';
  var view = '';                 // '' = 추천 메뉴, 'trip'|'food'|'sight' = 옛 전체 목록
  var bought = {};
  try { var b0 = JSON.parse(lsGet(LS_BOUGHT) || '{}'); if (b0 && typeof b0 === 'object') bought = b0; } catch (e) {}
  var itemReg = [];              // 버튼 ↔ 항목
  var fetchState = '';           // '' 아직 · 'wait' 받는 중 · 'fail' 못 받음 · 'ok'

  /* ---------- 데이터: 직접 받고(fetch) 폰에 저장, 못 받으면 저장본 ---------- */
  var reco = null, isReady = false;
  function cachedReco() {
    try { var r = JSON.parse(lsGet(LS_RECO) || 'null'); return okReco(r) ? r : null; } catch (e) { return null; }
  }
  function getReco() { return reco || (reco = cachedReco()); }
  function loadReco() {
    if (fetchState === 'wait' || typeof fetch !== 'function') return;
    fetchState = 'wait';
    var done = function (r) {
      if (okReco(r)) {
        fetchState = 'ok';
        var s = '';
        try { s = JSON.stringify(r); } catch (e) {}
        var changed = !reco || s !== lsGet(LS_RECO);
        reco = r;
        if (s) lsSet(LS_RECO, s);
        if (isReady && changed && !view) safeRender();
      } else {
        fetchState = 'fail';
        if (isReady && !getReco() && !view) safeRender();
      }
    };
    try {
      fetch('data/reco.json', { cache: 'no-cache' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(done, function () { done(null); });
    } catch (e) { done(null); }
  }
  App.reloadReco = loadReco;

  /* ---------- 길찾기 주소 (설계서 v2) ---------- */
  function destOf(it, kind) {
    var w = it.where || {};
    if (w.mapQuery) return String(w.mapQuery);
    if (hasLoc(w)) return (+w.lat) + ',' + (+w.lng);
    if (hasLoc(it)) return (+it.lat) + ',' + (+it.lng);
    var s = w.nameJa || w.addrJa || w.name || '';
    if (!s && kind !== 'shop') s = it.nameJa || it.name || ''; // 맛집·여행지는 이름이 곧 갈 곳
    return String(s || '');
  }
  function dirUrl(dest) {
    var h = App.data && App.data.hotel;
    return 'https://www.google.com/maps/dir/?api=1' +
      (hasLoc(h) ? '&origin=' + (+h.lat) + ',' + (+h.lng) : '') +
      '&destination=' + encodeURIComponent(dest) + '&travelmode=transit';
  }
  App.recoDirUrl = dirUrl;

  /* ---------- 카드 ---------- */
  function itemKey(menu, it, i) { return String(it.id || (menu.id + ':' + i)); }
  function canBuy(menu, it) {
    if (it.buy === true) return true;
    if (menu.kind !== 'shop' || it.buy === false) return false;
    // shop 메뉴인데 buy 표시가 하나도 없으면(데이터에서 빠뜨림) 전부 체크 대상으로 본다
    return !arr(menu.items).some(function (x) { return x && x.buy === true; });
  }
  function meta(label, text) { return text ? '<div class="rc-meta"><b>' + label + '</b> ' + esc(text) + '</div>' : ''; }
  function card(menu, it, i) {
    var kind = menu.kind === 'shop' ? 'shop' : 'place';
    var key = itemKey(menu, it, i);
    var buy = canBuy(menu, it), on = buy && !!bought[key];
    var w = it.where || {};
    var ri = itemReg.push({ it: it, key: key }) - 1;
    var h = '<div class="card rc-card' + (on ? ' bought' : '') + '">';
    if (buy) {
      h += '<button type="button" class="rc-chk' + (on ? ' on' : '') + '" data-rc="buy" data-i="' + ri + '" aria-pressed="' + on + '" aria-label="' + esc(it.name || '') + ' 샀어요">' +
        '<span class="rc-box" aria-hidden="true">' + (on ? '✓' : '') + '</span><span>샀어요</span></button>';
    }
    h += '<div class="rc-body"><div class="rc-name">' + esc(it.name || '') + '</div>' +
      (it.nameJa ? '<div class="rc-ja" lang="ja">' + esc(it.nameJa) + '</div>' : '') +
      (kind === 'shop' && it.group ? '<div style="margin-top:6px"><span class="rc-tag">' + esc(it.group) + '</span></div>' : '') +
      (it.desc ? '<div class="rc-note">' + esc(it.desc) + '</div>' : '');
    var wn = w.name || '';
    if (wn && (kind === 'shop' || wn !== it.name)) {
      h += '<div class="rc-meta"><b>' + (kind === 'shop' ? '사는 곳' : '가는 곳') + '</b> ' + esc(wn) +
        (w.nameJa ? ' <span lang="ja" class="muted">' + esc(w.nameJa) + '</span>' : '') + '</div>';
    }
    h += meta('가격', it.price) + meta('시간', it.hours) + meta('쉬는 날', it.closed) +
      (it.tip ? '<div class="rc-tip"><b>팁</b> ' + esc(it.tip) + '</div>' : '');
    var btns = '';
    if (it.say && it.say.ja) {
      btns += '<button type="button" class="btn" data-rc="say" data-i="' + ri + '">🗣️ ' + (kind === 'shop' ? '이렇게 말해요' : '주문하는 말') + '</button>';
    }
    var dest = destOf(it, kind);
    if (dest) btns += '<a class="btn primary" target="_blank" rel="noopener" href="' + esc(dirUrl(dest)) + '">🧭 길찾기</a>';
    var loc = hasLoc(w) ? w : hasLoc(it) ? it : null;
    if (loc && typeof App.goTo === 'function') btns += '<button type="button" class="btn rc-sm" data-rc="map" data-i="' + ri + '">앱 지도</button>';
    if (btns) h += '<div class="rc-btns">' + btns + '</div>';
    return h + '</div></div>';
  }

  /* ---------- 메뉴 종류별 ---------- */
  function placeHtml(menu) {
    var items = arr(menu.items), groups = [], by = {};
    items.forEach(function (it, i) {
      if (!it) return;
      var g = it.group || '';
      if (!by[g]) { by[g] = []; groups.push(g); }
      by[g].push([it, i]);
    });
    // 그룹 없는 것을 맨 앞에
    groups.sort(function (a, b) { return (a === '' ? 0 : 1) - (b === '' ? 0 : 1); });
    var h = '';
    groups.forEach(function (g) {
      if (g) h += '<h3 class="rc-group">' + esc(g) + '</h3>';
      by[g].forEach(function (x) { h += card(menu, x[0], x[1]); });
    });
    if (!items.length) h += '<div class="rc-empty">아직 목록이 없어요.</div>';
    return h;
  }
  function shopCount(menu) {
    var n = 0, total = 0;
    arr(menu.items).forEach(function (it, i) {
      if (!it || !canBuy(menu, it)) return;
      total++;
      if (bought[itemKey(menu, it, i)]) n++;
    });
    return { n: n, total: total };
  }
  function shopHtml(menu) {
    var todo = '', done = '', nDone = 0;
    arr(menu.items).forEach(function (it, i) {
      if (!it) return;
      if (canBuy(menu, it) && bought[itemKey(menu, it, i)]) { done += card(menu, it, i); nDone++; }
      else todo += card(menu, it, i);
    });
    if (!arr(menu.items).length) return '<div class="rc-empty">아직 목록이 없어요.</div>';
    /* v6: groups가 있으면(꼭 살 것) 사람별로 묶어서 보여 준다 */
    if (arr(menu.groups).length) {
      todo = '';
      var seen = {};
      arr(menu.groups).concat(['']).forEach(function (g) {
        var part = '';
        arr(menu.items).forEach(function (it, i) {
          if (!it || seen[i]) return;
          if (g !== '' && it.group !== g) return;
          seen[i] = 1;
          if (canBuy(menu, it) && bought[itemKey(menu, it, i)]) return;
          part += card(menu, it, i);
        });
        if (part) todo += (g ? '<h3 class="rc-group">' + esc(g) + '</h3>' : '') + part;
      });
    }
    var notes = arr(menu.notes).length ? '<div class="card"><h3 class="rc-h3">알아둘 것</h3><ul class="rc-notes">' +
      arr(menu.notes).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>' : '';
    return todo + (nDone ? '<div class="rc-div">산 것 ' + nDone + '개</div>' + done : '') + notes;
  }
  function guideHtml(menu) {
    var h = '';
    arr(menu.steps).forEach(function (s, i) {
      s = s || {};
      h += '<div class="card rc-step"><div class="rc-num" aria-hidden="true">' + (i + 1) + '</div><div class="rc-body">' +
        '<div class="rc-st">' + esc(s.title || '') + '</div>' + (s.text ? '<div class="rc-sx">' + esc(s.text) + '</div>' : '') + '</div></div>';
    });
    if (arr(menu.notes).length) {
      h += '<div class="card"><h3 class="rc-h3">알아둘 것</h3><ul class="rc-notes">' +
        arr(menu.notes).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';
    }
    if (arr(menu.items).length) {
      h += '<h3 class="rc-group">면세 되는 대표 매장</h3>';
      arr(menu.items).forEach(function (it, i) { if (it) h += card(menu, it, i); });
    }
    return h;
  }
  function footHtml(menu, reco) {
    var src = arr(menu.sources).map(safeUrl).filter(Boolean);
    var chk = menu.checked || (reco && reco.checked) || '';
    if (!src.length && !chk) return '';
    var h = '<div class="rc-src">';
    if (src.length) {
      h += '<div><b>출처</b></div>' + src.map(function (u) {
        return '<a target="_blank" rel="noopener" href="' + esc(u) + '">' + esc(host(u)) + '</a>';
      }).join('');
    }
    if (chk) h += '<div>확인한 날짜 ' + esc(chk) + ' · 가격·시간·제도는 바뀔 수 있어요</div>';
    return h + '</div>';
  }
  function legacyBtns(id) {
    if (typeof App.recoLegacy !== 'function') return '';
    var d = App.data || {}, places = arr(d.places), h = '';
    function n(type) { return places.filter(function (p) { return (p.type || 'food') === type; }).length; }
    if (id === 'food') {
      if (n('food')) h += '<button type="button" class="btn" data-rc="legacy" data-mode="food">🍽️ 맛집 전체 목록 보기 (' + n('food') + '곳)</button>';
    } else if (id === 'spots') {
      if (n('sight')) h += '<button type="button" class="btn" data-rc="legacy" data-mode="sight">🏮 볼거리 전체 목록 보기 (' + n('sight') + '곳)</button>';
    }
    return h ? '<div class="rc-more">' + h + '</div>' : '';
  }

  /* ---------- 그리기 ---------- */
  function root() { return document.getElementById('tab-reco'); }
  function render() {
    var el = root();
    if (!el) return;
    addStyle();
    wire(el);
    if (view && typeof App.recoLegacy === 'function') { renderLegacy(el); return; }
    view = '';
    itemReg = [];
    var reco = getReco();
    if (!reco && !fetchState) loadReco();
    var menus = reco ? reco.menus.filter(function (m) { return m && m.id; }) : DEFAULT_MENUS;
    var cur = menus.filter(function (m) { return m.id === menuId; })[0] ||
      menus.filter(function (m) { return m.id === 'food'; })[0] || menus[0];
    var h = '<div class="rc-menu" role="tablist" aria-label="추천 메뉴">';
    menus.forEach(function (m, i) {
      var on = m === cur;
      h += '<button type="button" role="tab" aria-selected="' + on + '" class="' + (on ? 'on' : '') + '" data-rc="menu" data-id="' + esc(m.id) + '">' +
        '<span class="rc-ic" aria-hidden="true">' + (ICON[m.id] || '📌') + '</span><span>' + esc(m.title || (DEFAULT_MENUS[i] || {}).title || m.id) + '</span></button>';
    });
    h += '</div><div id="recoBody">';
    if (!reco) {
      h += '<div class="rc-empty">' + (fetchState === 'wait' ? '추천 목록을 불러오는 중…' : '추천 목록을 불러오지 못했어요') + '</div>';
    } else {
      var c = cur.kind === 'shop' ? shopCount(cur) : null;
      h += '<div class="rc-head"><h2>' + esc(cur.title || '') + '</h2>' +
        (c && c.total ? '<span class="rc-prog" id="recoProg">' + c.n + ' / ' + c.total + ' 샀어요</span>' : '') + '</div>';
      if (c && c.total) h += '<div class="rc-bar" style="margin:0 0 14px"><i style="width:' + Math.round(c.n / c.total * 100) + '%"></i></div>';
      if (cur.tip) h += '<div class="rc-tipbox">💡 ' + esc(cur.tip) + '</div>';
      h += cur.kind === 'guide' ? guideHtml(cur) : cur.kind === 'shop' ? shopHtml(cur) : placeHtml(cur);
      if (cur.kind === 'shop' && c && c.total) h += '<div class="muted" style="margin-top:6px">샀어요 표시는 이 폰에만 저장돼요.</div>';
      h += footHtml(cur, reco);
    }
    h += legacyBtns(cur.id) + '</div>';
    el.innerHTML = h;
  }

  /* 옛 전체 목록 (tools.js가 그린다) */
  function closeLegacy() { view = ''; render(); window.scrollTo(0, 0); }
  function renderLegacy(el) {
    el.innerHTML = '<button type="button" class="btn rc-back" data-rc="back">← 추천으로</button>' +
      '<div id="recoLegacy"></div>';
    App.recoLegacy(view, el.querySelector('#recoLegacy'));
  }
  function openLegacy(mode) {
    if (typeof App.recoLegacy !== 'function' || !LEGACY_TITLE[mode]) return;
    view = mode;
    render();
    window.scrollTo(0, 0);
    if (typeof App.pushBack === 'function') App.pushBack(closeLegacy); // 폰 '뒤로'로도 추천으로 돌아오게
  }

  /* 주문하는 말: 큰 글씨로 보여 주고 일본어로 읽어 준다 (통역 탭에 공용 함수가 생기면 그것을 쓴다) */
  function showSay(s) {
    if (typeof App.showPhrase === 'function') { App.showPhrase({ ko: s.ko || '', ja: s.ja || '', pron: s.pron || '' }); return; }
    var say = function () { if (typeof App.speak === 'function') { try { App.speak(s.ja, 'ja-JP'); } catch (e) {} } };
    if (typeof App.sheet === 'function') {
      var el = App.sheet('<div class="rc-say"><div class="j" lang="ja">' + esc(s.ja || '') + '</div>' +
        (s.pron ? '<div class="p">' + esc(s.pron) + '</div>' : '') + (s.ko ? '<div class="k">' + esc(s.ko) + '</div>' : '') +
        '<button type="button" class="btn primary" data-say="1">🔊 다시 듣기</button>' +
        '<div class="k" style="font-size:.85em">가게 직원에게 이 화면을 보여 주세요.</div></div>');
      var b = el && el.querySelector && el.querySelector('[data-say]');
      if (b) b.addEventListener('click', say);
    }
    say();
  }

  /* ---------- 눌림 ---------- */
  function wire(el) {
    if (el._recoBound) return;
    el._recoBound = true;
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rc]');
      if (!b || !el.contains(b)) return;
      var act = b.getAttribute('data-rc');
      var r = itemReg[+b.getAttribute('data-i')];
      if (act === 'menu') {
        menuId = b.getAttribute('data-id');
        lsSet(LS_MENU, menuId);
        render();
      } else if (act === 'buy' && r) {
        if (bought[r.key]) delete bought[r.key]; else bought[r.key] = true;
        if (!lsSet(LS_BOUGHT, JSON.stringify(bought))) toast('이 폰에 저장하지 못했어요');
        render();
        toast(bought[r.key] ? '샀어요로 표시했어요. 목록 아래로 내려갔어요' : '샀어요 표시를 풀었어요');
      } else if (act === 'say' && r) {
        showSay(r.it.say || {});
      } else if (act === 'map' && r) {
        var it = r.it, w = it.where || {}, loc = hasLoc(w) ? w : it;
        if (typeof App.goTo === 'function') {
          App.goTo({ name: w.name || it.name || '', nameJa: w.nameJa || it.nameJa || '', addrJa: w.addrJa || it.addrJa || '', lat: +loc.lat, lng: +loc.lng });
        }
      } else if (act === 'legacy') {
        openLegacy(b.getAttribute('data-mode'));
      } else if (act === 'back') {
        if (typeof App.popBack === 'function') App.popBack(closeLegacy);
        closeLegacy();
      }
    });
  }

  /* ---------- 연결 ---------- */
  App.renderRecoMenu = render;   // tools.js는 이 함수가 있으면 #tab-reco를 직접 그리지 않는다
  function safeRender() { try { render(); } catch (e) { console.error('[reco]', e); } }
  loadReco(); // 공개 데이터라 잠금 전에 미리 받아 둔다. 화면은 ready 뒤에만 그린다
  if (typeof App.on === 'function') {
    App.on('ready', function () { isReady = true; safeRender(); });
    window.addEventListener('online', function () { if (!reco || fetchState === 'fail') loadReco(); });
  }
})();
