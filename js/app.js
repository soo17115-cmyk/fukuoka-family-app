/* 후쿠오카 가족여행 — 셸(잠금·탭·공용 API). 일반 script, 전역 window.App */
(function () {
  'use strict';

  var TABS = ['map', 'plan', 'reco', 'talk', 'tools'];
  var handlers = {};
  var readyFired = false;

  var App = window.App = window.App || {};
  App.config = Object.assign({ aiWorkerUrl: '' }, window.FK_CONFIG || {});
  App.data = null;
  App.pos = App.pos || null;
  App.tab = null;

  /* ---------- localStorage (모두 try/catch) ---------- */
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  App.lsGet = lsGet; App.lsSet = lsSet;

  /* ---------- 이벤트 ---------- */
  App.on = function (evt, fn) {
    (handlers[evt] = handlers[evt] || []).push(fn);
    // 이미 ready가 지난 뒤 등록하면 바로 한 번 불러 준다
    if (evt === 'ready' && readyFired) {
      setTimeout(function () { try { fn(App.data); } catch (e) { console.error(e); } }, 0);
    }
  };
  App.emit = function (evt, payload) {
    if (evt === 'ready') readyFired = true;
    (handlers[evt] || []).slice().forEach(function (fn) {
      try { fn(payload); } catch (e) { console.error('[App] ' + evt + ' 처리 오류', e); }
    });
  };

  /* ---------- 유틸 ---------- */
  App.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  App.dist = function (a, b) {
    if (!a || !b) return NaN;
    var R = 6371000, rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  };
  App.fmtDist = function (m) {
    if (m == null || isNaN(m)) return '';
    if (m < 1000) return (Math.round(m / 10) * 10) + 'm';
    return (m / 1000).toFixed(1) + 'km';
  };
  App.walkMin = function (m) {
    if (m == null || isNaN(m)) return 0;
    return Math.max(1, Math.round(m / 70));
  };

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  App.toast = function (msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2600);
  };

  /* ---------- 읽어 주기 ---------- */
  App.speak = function (text, lang) {
    lang = lang || 'ja-JP';
    if (!('speechSynthesis' in window)) { App.toast('이 폰은 소리 읽기를 지원하지 않아요'); return; }
    try {
      var ss = window.speechSynthesis;
      ss.cancel();
      var u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = lang; u.rate = 0.9;
      var pref = lang.slice(0, 2);
      var v = (ss.getVoices() || []).filter(function (x) { return x.lang && x.lang.replace('_', '-').indexOf(pref) === 0; });
      if (v.length) u.voice = v.filter(function (x) { return x.lang.replace('_', '-') === lang; })[0] || v[0];
      ss.speak(u);
    } catch (e) { App.toast('소리 읽기에 실패했어요'); }
  };

  /* ---------- 아래 시트 ---------- */
  var sheetOpen = false;
  var ignorePop = 0;
  function hideSheet() {
    var wrap = document.getElementById('sheetWrap');
    if (!wrap || !sheetOpen) return;
    sheetOpen = false;
    wrap.classList.remove('open');
    setTimeout(function () { if (!sheetOpen) { wrap.hidden = true; document.getElementById('sheet').innerHTML = ''; } }, 230);
    App.emit('sheet', false);
  }
  App.sheet = function (html) {
    var wrap = document.getElementById('sheetWrap');
    var el = document.getElementById('sheet');
    el.innerHTML = '<div class="sheet-grip"></div>' +
      '<button type="button" class="sheet-close" aria-label="닫기">✕</button>' + (html || '');
    el.scrollTop = 0;
    el.querySelector('.sheet-close').addEventListener('click', App.closeSheet);
    if (!sheetOpen) {
      sheetOpen = true;
      wrap.hidden = false;
      try { history.pushState({ fkSheet: 1 }, ''); } catch (e) {}
      // 다음 프레임에 열어야 올라오는 움직임이 보인다
      requestAnimationFrame(function () { requestAnimationFrame(function () { wrap.classList.add('open'); }); });
      App.emit('sheet', true);
    }
    return el;
  };
  App.closeSheet = function () {
    if (!sheetOpen) return;
    hideSheet();
    try { if (history.state && history.state.fkSheet) { ignorePop++; history.back(); } } catch (e) {}
  };
  /* 전체 화면(택시·크게 보여주기)도 폰 뒤로 가기로 닫히게: 열 때 pushBack(닫는 함수), 버튼으로 닫을 때 popBack(같은 함수) */
  var backStack = [];
  App.pushBack = function (fn) {
    backStack.push(fn);
    try { history.pushState({ fkOv: 1 }, ''); } catch (e) {}
  };
  App.popBack = function (fn) {
    var i = backStack.indexOf(fn);
    if (i < 0) return;
    backStack.splice(i, 1);
    try { if (history.state && history.state.fkOv) { ignorePop++; history.back(); } } catch (e) {}
  };
  window.addEventListener('popstate', function () {
    if (ignorePop > 0) { ignorePop--; return; }
    if (backStack.length) { try { backStack.pop()(); } catch (e) {} return; }
    if (sheetOpen) hideSheet();
  }); // 폰 뒤로 가기 = 전체 화면 → 시트 순서로 닫기

  /* ---------- 탭 ---------- */
  App.showTab = function (id) {
    if (TABS.indexOf(id) < 0) id = 'map';
    TABS.forEach(function (t) {
      var sec = document.getElementById('tab-' + t);
      if (sec) sec.classList.toggle('active', t === id);
    });
    var btns = document.querySelectorAll('#tabbar button[data-tab]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === id;
      btns[i].classList.toggle('on', on);
      if (on) btns[i].setAttribute('aria-current', 'page'); else btns[i].removeAttribute('aria-current');
    }
    App.tab = id;
    lsSet('fk_tab', id);
    if (id !== 'map') window.scrollTo(0, 0);
    App.emit('tab', id);
  };

  /* ---------- 암호 풀기 (build-data.mjs와 같은 방식) ---------- */
  function b64(s) {
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function canDecrypt() {
    return !!(window.crypto && window.crypto.subtle && window.TextEncoder && window.TextDecoder);
  }
  function decrypt(enc, pw) {
    var subtle = window.crypto.subtle;
    return subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return subtle.deriveKey(
          { name: 'PBKDF2', salt: b64(enc.salt), iterations: 150000, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      })
      .then(function (key) { return subtle.decrypt({ name: 'AES-GCM', iv: b64(enc.iv) }, key, b64(enc.ct)); })
      .then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
  }
  function ctTag(enc) { return String(enc.ct || '').slice(0, 32); }
  function cachedData() {
    var s = lsGet('fk_data');
    if (!s) return null;
    try { return JSON.parse(s); } catch (e) { return null; }
  }
  function saveData(enc, pw, data) {
    lsSet('fk_data', JSON.stringify(data));
    lsSet('fk_ct', ctTag(enc));
    lsSet('fk_pw', pw);
  }

  /* ---------- 잠금 화면 ---------- */
  var code = '';
  var busy = false;
  function lockMsg(t, err) {
    var m = document.getElementById('lockMsg');
    m.textContent = t;
    m.classList.toggle('err', !!err);
  }
  function drawDots() {
    var d = document.querySelectorAll('#lockDots span');
    for (var i = 0; i < d.length; i++) d[i].classList.toggle('on', i < code.length);
  }
  function wrong() {
    var dots = document.getElementById('lockDots');
    dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
    if (navigator.vibrate) { try { navigator.vibrate(200); } catch (e) {} }
    lockMsg('비밀번호가 달라요', true);
    setTimeout(function () { code = ''; drawDots(); }, 350);
  }
  function tryCode() {
    var enc = window.APP_ENC;
    if (!enc || !canDecrypt()) {
      var c = cachedData();
      if (c && lsGet('fk_pw') === code) { openApp(c); return; }
      lockMsg(enc ? '이 화면에서는 열 수 없어요 (https 주소로 열어 주세요)' : '인터넷에 연결한 뒤 다시 열어 주세요', true);
      code = ''; drawDots();
      return;
    }
    busy = true;
    lockMsg('여는 중…');
    var pw = code;
    decrypt(enc, pw).then(function (data) {
      busy = false;
      saveData(enc, pw, data);
      openApp(data);
    }, function () {
      busy = false;
      wrong();
    });
  }
  function keyPress(k) {
    if (busy) return;
    if (k === 'del') { code = code.slice(0, -1); drawDots(); return; }
    if (code.length >= 4) return;
    code += k;
    drawDots();
    if (code.length === 4) setTimeout(tryCode, 120);
  }
  function showLock(msg, err) {
    document.getElementById('lock').hidden = false;
    lockMsg(msg || '비밀번호 4자리를 눌러 주세요', err);
    code = ''; drawDots();
  }

  /* ---------- 앱 열기 ---------- */
  function openApp(data) {
    App.data = data;
    document.getElementById('lock').hidden = true;
    document.getElementById('app').hidden = false;
    document.getElementById('tabbar').hidden = false;
    document.getElementById('homeBtn').hidden = false;
    var last = lsGet('fk_tab');
    App.showTab(TABS.indexOf(last) >= 0 ? last : 'map'); // 첫 실행은 지도
    App.emit('ready', data);
    // 모듈이 ready에서 화면을 만든 뒤 현재 탭을 한 번 더 알려 준다 (Leaflet invalidateSize용)
    setTimeout(function () { App.emit('tab', App.tab); }, 60);
  }

  function start() {
    var enc = window.APP_ENC;
    var pw = lsGet('fk_pw');
    var cached = cachedData();

    // 1) 새 판이 아니면(암호문 같음) 저장본으로 바로 연다
    if (enc && pw && cached && lsGet('fk_ct') === ctTag(enc)) { openApp(cached); return; }
    // 2) 암호문이 없거나 이 브라우저가 풀 수 없으면 저장본으로 연다
    if (!enc || !canDecrypt()) {
      if (cached) { openApp(cached); return; }
      showLock(enc ? '이 화면에서는 열 수 없어요 (https 주소로 열어 주세요)' : '인터넷에 연결한 뒤 다시 열어 주세요', true);
      return;
    }
    // 3) 비밀번호가 저장돼 있으면 새 판을 자동으로 푼다
    if (pw) {
      lockMsg('여는 중…');
      busy = true;
      decrypt(enc, pw).then(function (data) {
        busy = false;
        saveData(enc, pw, data);
        openApp(data);
      }, function () {
        busy = false;
        lsDel('fk_pw');
        showLock('비밀번호가 바뀌었어요. 새 비밀번호를 눌러 주세요');
      });
      return;
    }
    // 4) 처음: 키패드
    showLock();
  }

  /* ---------- 연결 ---------- */
  function wire() {
    document.getElementById('keypad').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-k]');
      if (b) keyPress(b.getAttribute('data-k'));
    });
    document.addEventListener('keydown', function (e) {
      if (!document.getElementById('lock').hidden) {
        if (/^[0-9]$/.test(e.key)) keyPress(e.key);
        else if (e.key === 'Backspace') keyPress('del');
      } else if (e.key === 'Escape') App.closeSheet();
    });
    document.getElementById('tabbar').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tab]');
      if (b) App.showTab(b.getAttribute('data-tab'));
    });
    document.getElementById('sheetBg').addEventListener('click', App.closeSheet);
    // 숙소로: map.js가 직접 처리하면 App.homeHandled = true 로 두고, 아니면 여기서 처리
    document.getElementById('homeBtn').addEventListener('click', function () {
      if (App.homeHandled) return;
      if (typeof App.goTo === 'function' && App.data && App.data.hotel) App.goTo(App.data.hotel);
      else App.toast('지도 준비 중이에요. 잠시 뒤 다시 눌러 주세요');
    });
    start();
  }

  // 다른 모듈(map/talk/tools)이 App.on('ready')를 먼저 등록하도록 DOM 준비 뒤 시작
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else setTimeout(wire, 0);
})();
