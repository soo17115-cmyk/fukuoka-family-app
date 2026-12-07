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

  /* ---------- 읽어 주기 (v3: 갤럭시 크롬 소리 안 나는 문제 대응) ----------
     App.speak(text, lang) → Promise<{ok, started, reason, hasVoice}>
       reason: 'nosupport' | 'webview' | 'error' | 'timeout' | ''
     - 목소리 목록이 처음엔 비어 있으므로 voiceschanged를 기다린다(최대 1.5초)
     - cancel() 바로 뒤 speak()는 안드로이드 크롬에서 조용히 버려지므로 잠깐 쉬고 말한다
     - utterance는 전역에 붙잡아 둔다(크롬이 GC로 onend를 잃는 버그)
     - 오래 조용하면 paused 상태가 되므로 resume()을 먼저 부른다
     - onstart가 4초 안에 안 오면 '소리 안 남'으로 본다 */
  var ssKeep = window.__fkUtter = window.__fkUtter || [];
  var voicesCache = [];
  var voicesWait = null;
  App.isWebView = function () {
    var ua = navigator.userAgent || '';
    return /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua) || /; wv\)/.test(ua);
  };
  App.isKakao = function () { return /KAKAOTALK/i.test(navigator.userAgent || ''); };
  function loadVoices(ms) {
    if (!('speechSynthesis' in window)) return Promise.resolve([]);
    var ss = window.speechSynthesis;
    var now = [];
    try { now = ss.getVoices() || []; } catch (e) {}
    if (now.length) { voicesCache = now; return Promise.resolve(now); }
    if (voicesWait) return voicesWait;
    voicesWait = new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return; done = true;
        try { voicesCache = ss.getVoices() || []; } catch (e) {}
        voicesWait = null;
        resolve(voicesCache);
      }
      try { ss.addEventListener('voiceschanged', finish, { once: true }); } catch (e) { ss.onvoiceschanged = finish; }
      setTimeout(finish, ms || 1500);
    });
    return voicesWait;
  }
  App.loadVoices = loadVoices;
  function pickVoice(voices, lang) {
    var pref = lang.slice(0, 2).toLowerCase();
    var norm = function (x) { return String(x.lang || '').replace('_', '-').toLowerCase(); };
    var v = voices.filter(function (x) { return norm(x).indexOf(pref) === 0; });
    if (!v.length) return null;
    var exact = v.filter(function (x) { return norm(x) === lang.toLowerCase(); });
    var list = exact.length ? exact : v;
    // 기기 안 목소리(localService)를 먼저 — 인터넷 약해도 나옴
    return list.filter(function (x) { return x.localService; })[0] || list[0];
  }
  App.hasVoice = function (lang) { return !!pickVoice(voicesCache, lang || 'ja-JP'); };

  /* 사용자 버튼 누름 안에서 한 번 불러 두면 이후 비동기 speak도 막히지 않는다 */
  var unlocked = false;
  App.unlockSpeech = function () {
    if (!('speechSynthesis' in window)) return;
    var ss = window.speechSynthesis;
    try { ss.resume(); } catch (e) {}
    loadVoices();
    if (unlocked) return;
    unlocked = true;
    try {
      var u = new SpeechSynthesisUtterance(' ');
      u.volume = 0; u.rate = 2;
      ssKeep.push(u); if (ssKeep.length > 6) ssKeep.shift();
      ss.speak(u);
    } catch (e) {}
  };

  App.lastSpeak = null; // 시험·화면 표시용
  App.speak = function (text, lang) {
    lang = lang || 'ja-JP';
    text = String(text || '').trim();
    var res = { ok: false, started: false, reason: '', hasVoice: false, lang: lang };
    App.lastSpeak = res;
    if (!text) { res.reason = 'error'; return Promise.resolve(res); }
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
      res.reason = App.isWebView() ? 'webview' : 'nosupport';
      return Promise.resolve(res);
    }
    var ss = window.speechSynthesis;
    var busy = false;
    try { busy = ss.speaking || ss.pending; if (busy) ss.cancel(); } catch (e) {}
    return loadVoices(1500).then(function (voices) {
      return new Promise(function (resolve) {
        var settled = false;
        function done(ok, reason) {
          if (settled) return; settled = true;
          res.ok = ok; res.reason = reason || '';
          clearInterval(keep);
          resolve(res);
        }
        var t0 = Date.now();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = lang; u.rate = 0.9; u.volume = 1;
        var v = pickVoice(voices, lang);
        res.hasVoice = !!v;
        if (v) u.voice = v;
        ssKeep.push(u); if (ssKeep.length > 6) ssKeep.shift();
        u.onstart = function () { res.started = true; };
        // 시작 신호 없이 곧바로 끝나면(일본어 목소리 없음 등) 소리가 안 난 것
        u.onend = function () {
          var ok = res.started || (Date.now() - t0 > 600);
          done(ok, ok ? '' : 'silent');
        };
        u.onerror = function (ev) {
          var e = ev && ev.error;
          if (e === 'interrupted' || e === 'canceled') { done(res.started, res.started ? '' : 'interrupted'); return; }
          done(false, 'error:' + (e || '?'));
        };
        // 크롬: 15초 넘게 말하면 멈추는 버그 → 말하는 동안 resume
        var keep = setInterval(function () { try { if (ss.speaking && ss.paused) ss.resume(); } catch (e) {} }, 5000);
        setTimeout(function () {
          try { ss.resume(); } catch (e) {}
          t0 = Date.now();
          try { ss.speak(u); } catch (e) { done(false, 'error:' + e.message); return; }
          // 4초 안에 시작 신호가 없으면 소리가 안 난 것으로 본다
          setTimeout(function () {
            if (settled || res.started) return;
            var sp = false; try { sp = ss.speaking; } catch (e) {}
            if (sp) { res.started = true; return; } // onstart를 안 주는 엔진(삼성 TTS 등)
            done(false, 'timeout');
          }, 4000);
          // 아주 긴 문장 대비 최종 안전장치
          setTimeout(function () { done(res.started, res.started ? '' : 'timeout'); }, 30000);
        }, busy ? 120 : 30);
      });
    });
  };
  // 목소리 목록 미리 받기
  try { loadVoices(3000); } catch (e) {}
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
