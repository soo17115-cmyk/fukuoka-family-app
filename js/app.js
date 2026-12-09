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


  /* ---------- 홈 화면에 추가하는 법 (v5) ----------
     홈 화면 앱으로 연 게 아니면 잠금 해제 뒤 처음 한 번 큰 카드로 보여 준다.
     [알겠어요](또는 닫기)로 닫으면 fk_install_seen 저장 → 다시 강제로 띄우지 않는다.
     다시 볼 때: App.showInstallGuide() */
  function isStandalone() {
    try { if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true; } catch (e) {}
    return navigator.standalone === true;
  }
  App.isStandalone = isStandalone;
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  /* 폰 그림: 누를 곳 ①에 빨간 동그라미, 메뉴에서 누를 줄 ②에 빨간 테두리 */
  function phoneSvg(o) {
    var W = 240, H = 330, top = o.bar === 'top', esc = App.esc;
    var barY = top ? 20 : H - 64, barH = 44, iy = barY + barH / 2;
    var rowH = 38, mw = 172, mh = o.menu.length * rowH + 8;
    var mx = Math.min(Math.max(o.iconX - mw + 22, 14), W - mw - 14);
    var my = top ? barY + barH + 8 : barY - mh - 12;
    var s = '<svg class="ig-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.alt) + '">' +
      '<rect x="3" y="3" width="' + (W - 6) + '" height="' + (H - 6) + '" rx="28" fill="#ffffff" stroke="#1b2a4a" stroke-width="5"/>' +
      '<rect x="12" y="' + barY + '" width="' + (W - 24) + '" height="' + barH + '" rx="10" fill="#eef1f6"/>';
    if (top) {
      s += '<rect x="22" y="' + (barY + 9) + '" width="' + (W - 84) + '" height="26" rx="13" fill="#ffffff" stroke="#d6dbe4"/>' +
        '<text x="34" y="' + (barY + 27) + '" font-size="12" fill="#5b6474">' + esc(o.title) + '</text>' +
        '<g fill="#374151"><circle cx="' + o.iconX + '" cy="' + (iy - 7) + '" r="2.4"/><circle cx="' + o.iconX + '" cy="' + iy + '" r="2.4"/><circle cx="' + o.iconX + '" cy="' + (iy + 7) + '" r="2.4"/></g>';
    } else {
      s += '<rect x="12" y="20" width="' + (W - 24) + '" height="32" rx="10" fill="#eef1f6"/>' +
        '<text x="' + (W / 2) + '" y="41" font-size="12" fill="#5b6474" text-anchor="middle">' + esc(o.title) + '</text>' +
        '<text x="26" y="' + (iy + 6) + '" font-size="18" fill="#9aa3b2">‹   ›</text>' +
        '<g transform="translate(' + o.iconX + ',' + iy + ')" fill="none" stroke="#1d4ed8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M-7 -3 h-3 v14 h20 v-14 h-3"/><path d="M0 5 v-17 M-5 -7 l5 -5 l5 5"/></g>';
    }
    var cy = top ? my + mh + 16 : 66;
    for (var k = 0; k < 3; k++) s += '<rect x="24" y="' + (cy + k * 22) + '" width="' + (k % 2 ? 120 : 170) + '" height="10" rx="5" fill="#eef1f6"/>';
    s += '<circle cx="' + o.iconX + '" cy="' + iy + '" r="21" fill="none" stroke="#e11d48" stroke-width="4"/>' +
      '<circle cx="' + (o.iconX - 21) + '" cy="' + (iy - 19) + '" r="11" fill="#e11d48"/><text x="' + (o.iconX - 21) + '" y="' + (iy - 14.5) + '" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">1</text>' +
      '<rect x="' + mx + '" y="' + my + '" width="' + mw + '" height="' + mh + '" rx="12" fill="#ffffff" stroke="#b6bdc9" stroke-width="1.5"/>';
    o.menu.forEach(function (t, i) {
      var ry = my + 4 + i * rowH;
      if (i === o.hi) {
        s += '<rect x="' + (mx + 4) + '" y="' + (ry + 2) + '" width="' + (mw - 8) + '" height="' + (rowH - 4) + '" rx="9" fill="#ffe4e9" stroke="#e11d48" stroke-width="3"/>' +
          '<circle cx="' + (mx + 4) + '" cy="' + (ry + 4) + '" r="11" fill="#e11d48"/><text x="' + (mx + 4) + '" y="' + (ry + 8.5) + '" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">2</text>';
      }
      s += '<text x="' + (mx + 18) + '" y="' + (ry + 24) + '" font-size="14" font-weight="' + (i === o.hi ? 800 : 400) + '" fill="' + (i === o.hi ? '#111827' : '#7b8494') + '">' + esc(t) + '</text>';
    });
    return s + '</svg>';
  }
  function installPart(kind) {
    if (kind === 'ios') {
      return '<div class="ig-how"><span class="ig-dev">아이폰</span>사파리 아래 <b>공유 버튼</b> → <b>홈 화면에 추가</b></div>' +
        phoneSvg({ bar: 'bottom', iconX: 120, title: '사파리', menu: ['복사', '홈 화면에 추가', '즐겨찾기 추가'], hi: 1, alt: '사파리 아래 가운데 공유 버튼을 누르고 홈 화면에 추가를 누릅니다' }) +
        '<p class="ig-note">마지막에 오른쪽 위 <b>추가</b>를 누르면 끝이에요. 크롬·카톡에서 열었다면 사파리로 열어서 해 주세요.</p>';
    }
    return '<div class="ig-how"><span class="ig-dev">갤럭시</span>크롬 오른쪽 위 <b>점 세 개(⋮)</b> → <b>홈 화면에 추가</b></div>' +
      phoneSvg({ bar: 'top', iconX: 206, title: '크롬', menu: ['새 탭', '홈 화면에 추가', '설정'], hi: 1, alt: '크롬 오른쪽 위 점 세 개를 누르고 홈 화면에 추가를 누릅니다' }) +
      '<p class="ig-note">마지막에 <b>설치</b>(또는 추가)를 누르면 끝이에요.</p>';
  }
  var installOpen = false;
  App.showInstallGuide = function () {
    var first = isIOS() ? 'ios' : 'android', other = first === 'ios' ? 'android' : 'ios';
    var el = App.sheet('<div class="ig">' +
      '<h2 class="ig-title">홈 화면에 추가하는 법</h2>' +
      '<p class="ig-p">한 번만 해 두면 홈 화면 아이콘으로 앱처럼 크게 열리고, 인터넷이 없어도 일정·추천 목록이 열려요.</p>' +
      installPart(first) +
      '<details class="ig-other"><summary>' + (other === 'ios' ? '아이폰은 이렇게' : '갤럭시는 이렇게') + '</summary>' + installPart(other) + '</details>' +
      '<button type="button" class="btn primary block" id="igOk">알겠어요</button></div>');
    installOpen = true;
    el.querySelector('#igOk').addEventListener('click', function () { lsSet('fk_install_seen', '1'); App.closeSheet(); });
    return el;
  };
  // ✕·바깥·뒤로 가기로 닫아도 '봤음'으로 적는다 (다시 강제로 띄우지 않기)
  App.on('sheet', function (open) {
    if (!open && installOpen) { installOpen = false; lsSet('fk_install_seen', '1'); }
  });
  function maybeInstallGuide() {
    if (isStandalone() || lsGet('fk_install_seen') || App.isKakao()) return;
    if (sheetOpen || document.hidden) return; // 다른 카드가 떠 있으면 이번에는 넘어간다(다음에 열 때 다시)
    App.showInstallGuide();
  }

  /* ---------- 앱 열기 ---------- */
  var openedOnce = false;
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
    if (!openedOnce) { openedOnce = true; setTimeout(maybeInstallGuide, 700); }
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
