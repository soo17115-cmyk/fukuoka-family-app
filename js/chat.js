/* 후쿠오카 가족여행 — Claude 대화창 (v4 2026-12-07)
   - 모든 화면 왼쪽 아래 'Claude' 버튼(🏠 숙소로와 같은 줄, 반대쪽) → 전체 화면 대화창
   - 서버: App.config.aiWorkerUrl + '/chat', '/status' · 헤더 X-Family-Code = localStorage fk_pw
   - 기간: Asia/Tokyo 12/20 시험일, 12/21~24 열림 (window.FK_CHAT_NOW 로 시각 바꿔 시험)
   - 기록: 이 폰 localStorage fk_chat_log 만 (사진은 작은 썸네일만, 저장 실패하면 '📷 사진' 표시만) */
(function () {
  'use strict';
  var App = window.App;
  if (!App) return;

  var K_LOG = 'fk_chat_log', K_WHO = 'fk_chat_who', K_TTS = 'fk_chat_tts';
  var WHO = ['아빠', '엄마', '서진', '유나'];
  var MAX_LOG = 100;     // 폰에 남기는 말풍선 수
  var SEND_TURNS = 10;   // 서버로 보내는 최근 말 수
  var TIMEOUT = 60000;

  function lsGet(k) { return App.lsGet ? App.lsGet(k) : null; }
  function lsSet(k, v) { return App.lsSet ? App.lsSet(k, v) : false; }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return App.esc ? App.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  /* ---------- 기간 (Asia/Tokyo = UTC+9, 서머타임 없음) ---------- */
  function nowMs() { return typeof window.FK_CHAT_NOW === 'number' ? window.FK_CHAT_NOW : Date.now(); }
  function tokyoDate(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  }
  /* → 'test' | 'open' | 'closed' */
  function period() {
    var t = tokyoDate(nowMs());
    if (t.y !== 2026 || t.m !== 12) return 'closed';
    if (t.d === 20) return 'test';
    if (t.d >= 21 && t.d <= 24) return 'open';
    return 'closed';
  }
  App.chatPeriod = period; // 시험용

  function baseUrl() {
    var u = String((App.config && App.config.aiWorkerUrl) || '').trim();
    return u.replace(/\/+$/, '');
  }
  function headers(json) {
    var h = { 'X-Family-Code': lsGet('fk_pw') || '' };
    if (json) h['Content-Type'] = 'application/json';
    return h;
  }

  /* ---------- 기록 ---------- */
  function loadLog() {
    try { var a = JSON.parse(lsGet(K_LOG) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  var log = [];
  function saveLog() {
    if (log.length > MAX_LOG) log = log.slice(log.length - MAX_LOG);
    var s = JSON.stringify(log);
    if (lsSet(K_LOG, s)) return;
    // 용량 초과: 오래된 썸네일부터 지우고 다시
    for (var i = 0; i < log.length; i++) {
      if (log[i].img) {
        delete log[i].img;
        if (lsSet(K_LOG, JSON.stringify(log))) return;
      }
    }
    while (log.length > 10) {
      log = log.slice(Math.floor(log.length / 2));
      if (lsSet(K_LOG, JSON.stringify(log))) return;
    }
  }

  /* ---------- 스타일 ---------- */
  function injectStyle() {
    if (document.getElementById('fk-chat-style')) return;
    var css = [
      '#fk-chat-fab{position:fixed;z-index:510;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(var(--tabbar-h,72px) + env(safe-area-inset-bottom,0px) + 14px);min-height:64px;padding:0 20px;border:0;border-radius:32px;background:#1b2a4a;color:#fff;font-size:21px;font-weight:800;box-shadow:0 6px 18px rgba(27,42,74,.35);cursor:pointer;touch-action:manipulation;font-family:inherit}',
      '#fk-chat-fab:active{transform:scale(.97)}',
      /* 지도 확대·축소 버튼(왼쪽 아래)이 Claude 버튼에 가리지 않게 위로 올림 */
      '#tab-map .leaflet-bottom.leaflet-left{bottom:calc(env(safe-area-inset-bottom,0px) + 92px)}',
      '.fk-chat{position:fixed;inset:0;z-index:900;background:#f6f7fb;display:flex;flex-direction:column;height:100%;height:100dvh;font-size:20px;color:#111827;overflow:hidden}',
      '.fk-chat[hidden]{display:none}',
      '.fk-chat *{box-sizing:border-box}',
      '.fk-chat-head{flex:none;background:#1b2a4a;color:#fff;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px;display:flex;align-items:center;gap:6px}',
      '.fk-chat-title{flex:1;min-width:0;font-weight:800;font-size:21px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.fk-chat-hb{min-height:56px;min-width:56px;padding:0 10px;border:2px solid rgba(255,255,255,.55);border-radius:14px;background:transparent;color:#fff;font-size:17px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap;touch-action:manipulation}',
      '.fk-chat-hb.on{background:#fff;color:#1b2a4a;border-color:#fff}',
      '.fk-chat-who{flex:none;background:#fff;border-bottom:1px solid #d6dbe4;padding:8px 10px}',
      '.fk-chat-who-l{font-size:17px;font-weight:700;color:#374151;margin:0 0 6px}',
      '.fk-chat-who-g{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}',
      '.fk-chat-who-g button{min-height:56px;border:2px solid #d6dbe4;border-radius:14px;background:#fff;color:#111827;font-size:20px;font-weight:800;cursor:pointer;font-family:inherit;padding:0}',
      '.fk-chat-who-g button.on{background:#1b2a4a;border-color:#1b2a4a;color:#fff}',
      '.fk-chat-who.need .fk-chat-who-g button{border-color:#c8102e}',
      '.fk-chat-band{flex:none;padding:6px 12px;font-size:17px;font-weight:700;line-height:1.4}',
      '.fk-chat-band.test{background:#fff4c2;color:#6b4e00}',
      '.fk-chat-rem{flex:none;padding:4px 12px;font-size:16px;color:#5b6474;text-align:right;min-height:0}',
      '.fk-chat-rem:empty{display:none}',
      '.fk-chat-list{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:12px 10px 16px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}',
      '.fk-chat-empty{color:#5b6474;font-size:19px;line-height:1.6;padding:8px 6px}',
      '.fk-chat-msg{max-width:88%;padding:10px 14px;border-radius:18px;font-size:21px;line-height:1.55;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere}',
      '.fk-chat-msg.u{align-self:flex-end;background:#1b2a4a;color:#fff;border-bottom-right-radius:6px}',
      '.fk-chat-msg.a{align-self:flex-start;background:#fff;border:1px solid #d6dbe4;border-bottom-left-radius:6px}',
      '.fk-chat-msg.s{align-self:stretch;max-width:none;background:#fdecee;border:2px solid #c8102e;color:#7f1d1d;font-size:19px;font-weight:700}',
      '.fk-chat-msg.wait{color:#5b6474;font-style:italic}',
      '.fk-chat-msg .who{display:block;font-size:15px;font-weight:700;opacity:.8;margin-bottom:2px}',
      '.fk-chat-msg img{display:block;max-width:160px;max-height:160px;border-radius:10px;margin:4px 0}',
      '.fk-chat-msg .ph{display:inline-block;font-size:17px;opacity:.9}',
      '.fk-chat-say{margin-top:6px;min-height:44px;padding:0 12px;border:1px solid #d6dbe4;border-radius:12px;background:#f6f7fb;color:#1b2a4a;font-size:17px;font-weight:700;cursor:pointer;font-family:inherit}',
      '.fk-chat-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}',
      '.fk-chat-act button{min-height:56px;padding:0 14px;border:0;border-radius:14px;background:#1b2a4a;color:#fff;font-size:18px;font-weight:800;cursor:pointer;font-family:inherit}',
      '.fk-chat-foot{flex:none;background:#fff;border-top:1px solid #d6dbe4;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px))}',
      '.fk-chat-lock{padding:14px 12px;border-radius:16px;background:#eef1f8;color:#1b2a4a;font-size:21px;font-weight:800;text-align:center;line-height:1.5}',
      '.fk-chat-lock small{display:block;font-size:17px;font-weight:600;color:#374151;margin-top:4px}',
      '.fk-chat-pend{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:17px;color:#374151}',
      '.fk-chat-pend img{width:56px;height:56px;object-fit:cover;border-radius:10px;border:1px solid #d6dbe4}',
      '.fk-chat-pend button{min-height:48px;min-width:48px;border:1px solid #d6dbe4;border-radius:12px;background:#fff;font-size:18px;cursor:pointer;font-family:inherit}',
      '.fk-chat-in{display:block;width:100%;min-height:56px;max-height:30vh;resize:none;padding:12px 14px;border:2px solid #d6dbe4;border-radius:14px;font-size:20px;font-family:inherit;line-height:1.4;color:#111827;background:#fff}',
      '.fk-chat-in:focus{outline:none;border-color:#1b2a4a}',
      '.fk-chat-live{font-size:17px;color:#1d4ed8;min-height:0;margin:4px 2px 0}',
      '.fk-chat-live:empty{display:none}',
      '.fk-chat-btns{display:grid;grid-template-columns:1fr 1fr 1.2fr;gap:8px;margin-top:8px}',
      '.fk-chat-btns button{min-height:56px;min-width:0;padding:0 6px;border:2px solid #1b2a4a;border-radius:14px;background:#fff;color:#1b2a4a;font-size:19px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.fk-chat-btns .send{background:#c8102e;border-color:#c8102e;color:#fff}',
      '.fk-chat-btns button:disabled{opacity:.45;cursor:default}',
      '.fk-chat-btns .listen{background:#1d4ed8;border-color:#1d4ed8;color:#fff}',
      '.fk-chat input[type=file]{display:none}',
      '@media (max-width:380px){.fk-chat-hb{padding:0 7px;font-size:16px}.fk-chat-title .ic{display:none}.fk-chat-head{gap:5px;padding-left:8px;padding-right:8px}}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'fk-chat-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- 화면 만들기 ---------- */
  var root, listEl, inEl, liveEl, pendEl, footEl, remEl, bandEl, whoBox, ttsBtn, micBtn, photoBtn, sendBtn, fileEl;
  var pending = null;   // {b64, thumb}
  var sending = false;
  var remaining = null; // {chat, photo}
  var serverClosed = false;
  var isOpen = false;

  function build() {
    injectStyle();
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'fk-chat-fab';
    fab.textContent = '💬 Claude';
    fab.setAttribute('aria-label', 'Claude에게 물어보기');
    fab.onclick = open;
    var home = document.getElementById('homeBtn');
    fab.hidden = home ? home.hidden : false;
    document.body.appendChild(fab);
    // 숙소로 버튼이 보일 때만 같이 보이게 (잠금 화면에서는 숨김)
    if (home && window.MutationObserver) {
      new MutationObserver(function () { fab.hidden = home.hidden; }).observe(home, { attributes: true, attributeFilter: ['hidden'] });
    }

    root = document.createElement('div');
    root.className = 'fk-chat';
    root.id = 'fk-chat';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Claude 대화창');
    root.innerHTML =
      '<div class="fk-chat-head">' +
        '<button type="button" class="fk-chat-hb" data-a="close" aria-label="닫기">✕</button>' +
        '<div class="fk-chat-title"><span class="ic">💬 </span>Claude</div>' +
        '<button type="button" class="fk-chat-hb" data-a="tts" aria-label="대답 읽기 켬/끔"></button>' +
        '<button type="button" class="fk-chat-hb" data-a="clear">🗑 지우기</button>' +
      '</div>' +
      '<div class="fk-chat-who"><p class="fk-chat-who-l">누가 말해요?</p><div class="fk-chat-who-g">' +
        WHO.map(function (w) { return '<button type="button" data-who="' + esc(w) + '" aria-pressed="false">' + esc(w) + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="fk-chat-band" hidden></div>' +
      '<div class="fk-chat-rem" aria-live="polite"></div>' +
      '<div class="fk-chat-list" aria-live="polite"></div>' +
      '<div class="fk-chat-foot"></div>';
    document.body.appendChild(root);

    listEl = root.querySelector('.fk-chat-list');
    footEl = root.querySelector('.fk-chat-foot');
    remEl = root.querySelector('.fk-chat-rem');
    bandEl = root.querySelector('.fk-chat-band');
    whoBox = root.querySelector('.fk-chat-who');
    ttsBtn = root.querySelector('[data-a=tts]');

    root.querySelector('[data-a=close]').onclick = close;
    root.querySelector('[data-a=clear]').onclick = clearLog;
    ttsBtn.onclick = function () {
      var on = lsGet(K_TTS) !== '1';
      lsSet(K_TTS, on ? '1' : '0');
      if (on && App.unlockSpeech) App.unlockSpeech();
      if (!on) { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {} }
      drawTts();
      App.toast(on ? '대답을 소리로 읽어 줄게요' : '대답 읽기를 껐어요');
    };
    whoBox.querySelectorAll('button[data-who]').forEach(function (b) {
      b.onclick = function () {
        lsSet(K_WHO, b.getAttribute('data-who'));
        drawWho();
      };
    });
    drawTts();
    drawWho();
  }

  function drawTts() {
    var on = lsGet(K_TTS) === '1';
    ttsBtn.textContent = on ? '🔊 읽기 켬' : '🔇 읽기 끔';
    ttsBtn.classList.toggle('on', on);
    ttsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function curWho() { var w = lsGet(K_WHO); return WHO.indexOf(w) >= 0 ? w : ''; }
  function drawWho() {
    var w = curWho();
    whoBox.classList.remove('need');
    whoBox.querySelectorAll('button[data-who]').forEach(function (b) {
      var on = b.getAttribute('data-who') === w;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 잠금 사유: '' 이면 열림 */
  function lockReason() {
    if (!baseUrl()) return 'ready';
    if (serverClosed || period() === 'closed') return 'closed';
    return '';
  }

  function drawFoot() {
    var why = lockReason();
    var p = period();
    bandEl.hidden = !(p === 'test' && !why);
    if (!bandEl.hidden) { bandEl.className = 'fk-chat-band test'; bandEl.textContent = '🧪 오늘은 시험일이에요 (정식은 12/21~24)'; }
    if (why) { inEl = liveEl = pendEl = micBtn = photoBtn = sendBtn = fileEl = null; stopMic(); }
    if (why === 'ready') {
      footEl.innerHTML = '<div class="fk-chat-lock">🛠️ 준비 중이에요<small>Claude 대화는 아직 연결 전이에요. 통역 탭은 지금도 쓸 수 있어요.</small></div>';
      return;
    }
    if (why === 'closed') {
      footEl.innerHTML = '<div class="fk-chat-lock">🔒 여행 기간에만 열려요 (12/21~24)<small>통역 탭과 자주 쓰는 말은 언제나 쓸 수 있어요.</small></div>';
      return;
    }
    footEl.innerHTML =
      '<div class="fk-chat-pend" hidden></div>' +
      '<textarea class="fk-chat-in" rows="1" placeholder="궁금한 것을 써 주세요" aria-label="질문 입력"></textarea>' +
      '<div class="fk-chat-live" aria-live="polite"></div>' +
      '<div class="fk-chat-btns">' +
        '<button type="button" data-a="mic">🎤 말하기</button>' +
        '<button type="button" data-a="photo">📷 사진</button>' +
        '<button type="button" class="send" data-a="send">보내기 ➤</button>' +
      '</div>' +
      '<input type="file" accept="image/*" class="fk-chat-file">';
    inEl = footEl.querySelector('.fk-chat-in');
    liveEl = footEl.querySelector('.fk-chat-live');
    pendEl = footEl.querySelector('.fk-chat-pend');
    micBtn = footEl.querySelector('[data-a=mic]');
    photoBtn = footEl.querySelector('[data-a=photo]');
    sendBtn = footEl.querySelector('[data-a=send]');
    fileEl = footEl.querySelector('.fk-chat-file');
    sendBtn.onclick = function () { send(); };
    photoBtn.onclick = function () { fileEl.click(); };
    fileEl.onchange = function () {
      var f = fileEl.files && fileEl.files[0];
      fileEl.value = '';
      if (f) attachPhoto(f);
    };
    micBtn.onclick = mic;
    inEl.addEventListener('input', grow);
    inEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && window.matchMedia && window.matchMedia('(pointer:fine)').matches) {
        e.preventDefault(); send();
      }
    });
    drawPending();
    setBusy(sending);
  }
  function grow() {
    if (!inEl) return;
    inEl.style.height = 'auto';
    inEl.style.height = Math.min(inEl.scrollHeight + 4, window.innerHeight * 0.3) + 'px';
  }
  function setBusy(b) {
    sending = b;
    if (sendBtn) { sendBtn.disabled = b; sendBtn.textContent = b ? '기다려요…' : '보내기 ➤'; }
    if (photoBtn) photoBtn.disabled = b;
    if (micBtn) micBtn.disabled = b;
  }
  function drawRemaining() {
    if (!remaining || typeof remaining.chat !== 'number') { remEl.textContent = ''; return; }
    remEl.textContent = '오늘 남은 질문 ' + Math.max(0, remaining.chat) + '번' +
      (typeof remaining.photo === 'number' ? ' · 사진 ' + Math.max(0, remaining.photo) + '장' : '');
  }

  /* ---------- 말풍선 ---------- */
  function msgHtml(m) {
    var body = '';
    if (m.role === 'user') {
      body += '<span class="who">' + esc(m.who || '') + '</span>';
      if (m.photo) body += (m.img ? '<img alt="보낸 사진" src="' + esc(m.img) + '">' : '') + '<span class="ph">📷 사진</span>' + (m.text ? '\n' : '');
      body += esc(m.text || '');
      return '<div class="fk-chat-msg u">' + body + '</div>';
    }
    return '<div class="fk-chat-msg a"><span class="who">Claude</span>' + esc(m.text || '') +
      '<div><button type="button" class="fk-chat-say" data-say="1">🔊 듣기</button></div></div>';
  }
  function drawList() {
    if (!log.length) {
      listEl.innerHTML = '<div class="fk-chat-empty">여행 중에 궁금한 걸 물어보세요.<br>예) “지금 근처에 아이랑 먹을 라멘집 있어?” · “이 간판 무슨 뜻이야?”(📷 사진)</div>';
    } else {
      listEl.innerHTML = log.map(msgHtml).join('');
      var says = listEl.querySelectorAll('[data-say]');
      var ai = log.filter(function (m) { return m.role !== 'user'; });
      says.forEach(function (b, i) {
        b.onclick = function () { if (App.unlockSpeech) App.unlockSpeech(); App.speak(ai[i].text, 'ko-KR'); };
      });
    }
    scrollEnd();
  }
  function scrollEnd() { setTimeout(function () { listEl.scrollTop = listEl.scrollHeight; }, 0); }
  var noteEl = null, waitEl = null;
  function clearNote() { if (noteEl && noteEl.parentNode) noteEl.parentNode.removeChild(noteEl); noteEl = null; }
  /* 오류·안내 말풍선 (기록에는 안 남김) */
  function note(html, actions) {
    clearNote();
    noteEl = document.createElement('div');
    noteEl.className = 'fk-chat-msg s';
    noteEl.setAttribute('role', 'alert');
    noteEl.innerHTML = html + (actions && actions.length ? '<div class="fk-chat-act">' + actions.map(function (a, i) { return '<button type="button" data-i="' + i + '">' + esc(a[0]) + '</button>'; }).join('') + '</div>' : '');
    if (actions) noteEl.querySelectorAll('.fk-chat-act button').forEach(function (b) { b.onclick = actions[+b.getAttribute('data-i')][1]; });
    var emp = listEl.querySelector('.fk-chat-empty');
    if (emp) emp.remove();
    listEl.appendChild(noteEl);
    scrollEnd();
  }
  function goTalk() { close(); if (App.showTab) App.showTab('talk'); }
  function offlineNote() {
    note('📶 인터넷이 필요해요.<br>인터넷 없이도 <b>통역 탭의 자주 쓰는 말</b>은 쓸 수 있어요.', [['🗣️ 통역 탭으로', goTalk]]);
  }

  /* ---------- 열기·닫기 ---------- */
  function open() {
    if (!root) build();
    log = loadLog();
    root.hidden = false;
    isOpen = true;
    if (App.pushBack) App.pushBack(closeByBack);
    drawWho(); drawTts(); drawFoot(); drawList(); drawRemaining();
    if (!lockReason()) {
      if (navigator.onLine === false) offlineNote();
      fetchStatus();
    }
  }
  function closeByBack() { hide(); }
  function hide() {
    if (!root) return;
    root.hidden = true;
    isOpen = false;
    stopMic();
  }
  function close() {
    hide();
    if (App.popBack) App.popBack(closeByBack);
  }
  App.openChat = open;
  App.closeChat = close;

  function clearLog() {
    if (!log.length) { App.toast('지울 대화가 없어요'); return; }
    if (!window.confirm('이 폰의 Claude 대화를 모두 지울까요?')) return;
    log = [];
    lsDel(K_LOG);
    clearNote();
    drawList();
    App.toast('대화를 지웠어요');
  }

  /* ---------- 서버 ---------- */
  function fetchStatus() {
    var u = baseUrl();
    if (!u) return;
    fetch(u + '/status', { headers: headers(false) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j || {} }; });
    }).then(function (x) {
      if (x.j.remaining) { remaining = x.j.remaining; drawRemaining(); }
      if (x.j.open === false || x.j.error === 'closed') { serverClosed = true; if (isOpen) { drawFoot(); } }
      else if (x.j.open === true && serverClosed) { serverClosed = false; if (isOpen) drawFoot(); }
    }).catch(function () {});
  }

  function buildHistory(lastImage) {
    // 오류로 못 보낸 말은 이미 기록에서 뺐으므로 그대로 최근 10개
    var arr = log.slice(-SEND_TURNS);
    while (arr.length && arr[0].role !== 'user') arr.shift(); // 첫 말은 사람이어야 함
    return arr.map(function (m, i) {
      var o = { role: m.role === 'user' ? 'user' : 'assistant', text: m.text || (m.photo ? '(사진)' : '') };
      if (i === arr.length - 1 && m.role === 'user' && lastImage) o.image = lastImage;
      return o;
    });
  }

  function send(textOverride) {
    if (sending || lockReason()) return;
    var who = curWho();
    var text = String(textOverride != null ? textOverride : (inEl ? inEl.value : '')).trim();
    if (!text && !pending) { App.toast('물어볼 말을 쓰거나 🎤를 눌러 주세요'); if (inEl) inEl.focus(); return; }
    if (!who) {
      whoBox.classList.add('need');
      App.toast('누가 말하는지 먼저 눌러 주세요');
      if (textOverride != null && inEl) inEl.value = text;
      return;
    }
    if (navigator.onLine === false) { if (inEl) inEl.value = text; offlineNote(); return; }
    if (App.unlockSpeech && lsGet(K_TTS) === '1') App.unlockSpeech();

    var photo = pending;
    var m = { role: 'user', who: who, text: text, t: nowMs() };
    if (photo) { m.photo = true; if (photo.thumb) m.img = photo.thumb; }
    log.push(m);
    var body = { who: who, messages: buildHistory(photo ? photo.b64 : null) };
    if (App.pos && typeof App.pos.lat === 'number' && typeof App.pos.lng === 'number') { body.lat = App.pos.lat; body.lng = App.pos.lng; }
    if (inEl) { inEl.value = ''; grow(); }
    pending = null; drawPending();
    clearNote();
    drawList();
    waitEl = document.createElement('div');
    waitEl.className = 'fk-chat-msg a wait';
    waitEl.textContent = 'Claude가 생각하는 중…';
    listEl.appendChild(waitEl);
    scrollEnd();
    setBusy(true);

    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, TIMEOUT);
    App.lastChatRequest = body; // 시험용
    fetch(baseUrl() + '/chat', { method: 'POST', headers: headers(true), body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j || {} }; });
      })
      .then(function (x) {
        clearTimeout(timer);
        var j = x.j;
        if (j.remaining) { remaining = j.remaining; drawRemaining(); }
        if (x.status >= 200 && x.status < 300 && typeof j.reply === 'string' && !j.error) {
          done();
          log.push({ role: 'assistant', text: j.reply, t: nowMs() });
          saveLog();
          drawList();
          if (lsGet(K_TTS) === '1') App.speak(j.reply, 'ko-KR');
          return;
        }
        var code = j.error || (x.status === 401 ? 'code' : x.status === 403 ? 'closed' : x.status === 429 ? 'limit' : 'upstream');
        fail(code, j.message);
      })
      .catch(function (e) {
        clearTimeout(timer);
        fail(e && e.name === 'AbortError' ? 'timeout' : 'network');
      });

    function done() {
      setBusy(false);
      if (waitEl && waitEl.parentNode) waitEl.parentNode.removeChild(waitEl);
      waitEl = null;
    }
    // 못 보낸 말은 기록에서 빼고 입력칸·사진을 되돌려 다시 보낼 수 있게
    function fail(code, msg) {
      done();
      var i = log.indexOf(m);
      if (i >= 0) log.splice(i, 1);
      saveLog();
      drawList();
      if (code !== 'closed' && code !== 'code') {
        if (inEl) { inEl.value = text; grow(); }
        if (photo && code !== 'photo_limit') { pending = photo; drawPending(); }
      }
      App.lastChatError = code; // 시험용
      if (code === 'closed') {
        serverClosed = true; drawFoot();
        note('🔒 여행 기간에만 열려요 (12/21~24)');
      } else if (code === 'limit') {
        note('🙏 오늘 질문을 다 썼어요. 내일 다시 열려요.<br>그동안 통역 탭은 계속 쓸 수 있어요.', [['🗣️ 통역 탭으로', goTalk]]);
      } else if (code === 'photo_limit') {
        note('📷 오늘 사진 질문은 다 썼어요. 글이나 🎤 말로는 계속 물어볼 수 있어요.');
      } else if (code === 'code') {
        note('🔑 가족 비밀번호를 다시 넣어야 해요.<br>아래 버튼을 누르고 비밀번호 4자리를 다시 눌러 주세요.', [['🔑 비밀번호 다시 넣기', function () {
          lsDel('fk_pw');
          location.reload();
        }]]);
      } else if (code === 'network') {
        offlineNote();
      } else if (code === 'timeout') {
        note('⏳ 대답이 너무 오래 걸려요. 보내기를 다시 눌러 주세요.');
      } else if (code === 'bad') {
        note('😅 보낸 내용을 읽지 못했어요. 조금 짧게 다시 보내 주세요.');
      } else {
        note('😥 Claude가 잠깐 대답을 못 했어요. 조금 뒤 보내기를 다시 눌러 주세요.' + (msg ? '<br><small>' + esc(String(msg).slice(0, 120)) + '</small>' : ''));
      }
    }
  }

  /* ---------- 사진 ---------- */
  function readImg(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { resolve({ img: img, url: url }); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }
  function draw(img, max, q) {
    var w = img.naturalWidth, h = img.naturalHeight;
    var s = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // 투명 PNG도 흰 바탕
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  }
  function attachPhoto(file) {
    if (remaining && remaining.photo === 0) { note('📷 오늘 사진 질문은 다 썼어요. 글이나 🎤 말로는 계속 물어볼 수 있어요.'); return; }
    App.toast('사진 줄이는 중…', 1500);
    readImg(file).then(function (x) {
      var big = draw(x.img, 1280, 0.8).split(',')[1];
      var thumb = '';
      try { thumb = draw(x.img, 160, 0.6); } catch (e) {}
      URL.revokeObjectURL(x.url);
      pending = { b64: big, thumb: thumb };
      drawPending();
      if (inEl && !inEl.value) inEl.placeholder = '사진 질문 (안 써도 돼요)';
    }).catch(function () {
      App.toast('사진을 읽지 못했어요. 다른 사진으로 해 주세요');
    });
  }
  function drawPending() {
    if (!pendEl) return;
    if (!pending) { pendEl.hidden = true; pendEl.innerHTML = ''; if (inEl) inEl.placeholder = '궁금한 것을 써 주세요'; return; }
    pendEl.hidden = false;
    pendEl.innerHTML = (pending.thumb ? '<img alt="고른 사진" src="' + esc(pending.thumb) + '">' : '') +
      '<span style="flex:1">📷 사진을 같이 보내요</span><button type="button" aria-label="사진 빼기">✕</button>';
    pendEl.querySelector('button').onclick = function () { pending = null; drawPending(); };
  }
  App.chatAttach = attachPhoto; // 시험용

  /* ---------- 마이크 (talk.js 방식: 최종 결과 없으면 마지막 중간 결과) ---------- */
  var rec = null;
  function stopMic() { if (rec) { var r = rec; try { r.stop(); } catch (e) {} if (r._forceEnd) setTimeout(r._forceEnd, 2500); } }
  function mic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { note('🎤 이 브라우저는 말로 입력이 안 돼요. 크롬으로 열거나 글로 써 주세요.'); return; }
    if (rec) { stopMic(); return; }
    if (App.unlockSpeech) App.unlockSpeech();
    var finalText = '', lastInterim = '', errCode = '', ended = false;
    var me = new SR();
    rec = me;
    me.lang = 'ko-KR';
    me.interimResults = true;
    me.continuous = false;
    me.maxAlternatives = 1;
    micBtn.classList.add('listen');
    micBtn.textContent = '🎙️ 듣는 중…';
    liveEl.textContent = '말해 주세요. 끝나면 🎙️를 한 번 더 눌러도 돼요';
    me.onresult = function (ev) {
      var fin = '', interim = '';
      for (var i = 0; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript;
      }
      if (fin) finalText = fin;
      if (interim) lastInterim = interim;
      var live = (finalText + (interim ? ' ' + interim : '')).trim();
      liveEl.textContent = live;
      if (inEl) inEl.value = live;
    };
    me.onerror = function (ev) { errCode = (ev && ev.error) || 'unknown'; };
    function finish() {
      if (ended) return; ended = true;
      if (rec === me) rec = null;
      if (micBtn) { micBtn.classList.remove('listen'); micBtn.textContent = '🎤 말하기'; }
      if (liveEl) liveEl.textContent = '';
      var t = (finalText || lastInterim || '').trim();
      App.lastRec = { text: t, error: errCode, final: !!finalText };
      if (!isOpen) return;
      if (t) { if (inEl) inEl.value = t; send(t); return; }
      if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
        note('🎤 마이크를 쓸 수 없어요.<br>주소창 왼쪽 자물쇠 → 권한 → <b>마이크 허용</b>을 켜 주세요.');
      } else if (errCode === 'network') {
        offlineNote();
      } else if (errCode === 'audio-capture') {
        note('🎤 마이크를 찾지 못했어요. 통화·녹음 앱을 닫고 다시 눌러 주세요.');
      } else if (errCode !== 'aborted') {
        note('👂 말소리를 못 알아들었어요. 폰에 입을 가까이 대고 다시 말해 주세요.');
      }
    }
    me._forceEnd = finish;
    me.onend = finish;
    setTimeout(function () { if (!ended) { try { me.abort(); } catch (e) {} setTimeout(finish, 800); } }, 15000);
    try { me.start(); } catch (e) {
      ended = true; rec = null;
      micBtn.classList.remove('listen'); micBtn.textContent = '🎤 말하기';
      liveEl.textContent = '';
      note('🎤 말로 입력을 시작하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
    }
  }

  window.addEventListener('online', function () { if (isOpen) { clearNote(); fetchStatus(); } });

  App.on('ready', function () { if (!root) build(); });
})();
