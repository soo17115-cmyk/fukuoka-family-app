/* talk.js — 통역 탭 (#tab-talk): 음성 통역 · 직접 입력 · 자주 쓰는 말 · 사진 번역 */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  var CSS = [
    '.fk-talk-wrap{display:flex;flex-direction:column;gap:14px;padding:12px 12px 120px}',
    '.fk-talk-mic{display:flex;flex-direction:column;gap:10px}',
    '.fk-talk-mic .btn{min-height:76px;font-size:22px;font-weight:700;width:100%}',
    '.fk-talk-mic .btn.fk-talk-listening{background:#d32f2f;color:#fff;border-color:#d32f2f}',
    '.fk-talk-live{min-height:28px;font-size:20px;color:#555;padding:4px 2px}',
    '.fk-talk-result{display:none}',
    '.fk-talk-result.show{display:block}',
    '.fk-talk-big{font-size:34px;line-height:1.35;font-weight:700;word-break:break-word;margin:6px 0}',
    '.fk-talk-small{font-size:18px;color:#666;word-break:break-word}',
    '.fk-talk-pron{font-size:19px;color:#1565c0;margin-top:4px}',
    '.fk-talk-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
    '.fk-talk-row .btn{flex:1 1 140px}',
    '.fk-talk-input{width:100%;box-sizing:border-box;font-size:20px;min-height:84px;padding:10px;border:2px solid #999;border-radius:12px;resize:vertical}',
    '.fk-talk-err{background:#fff3e0;border:2px solid #fb8c00;border-radius:12px;padding:12px;font-size:19px}',
    '.fk-talk-h{font-size:22px;font-weight:800;margin:6px 0 4px}',
    '.fk-talk-phrases{display:flex;flex-direction:column;gap:10px}',
    '.fk-talk-ph{display:block;width:100%;text-align:left;background:#fff;border:2px solid #ddd;border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit;color:inherit}',
    '.fk-talk-ph:active{background:#e3f2fd}',
    '.fk-talk-ph .ko{font-size:24px;font-weight:800}',
    '.fk-talk-ph .ja{font-size:20px;margin-top:2px}',
    '.fk-talk-ph .pr{font-size:17px;color:#1565c0;margin-top:2px}',
    '.fk-talk-full{position:fixed;inset:0;background:#fff;color:#000;z-index:9999;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:24px;box-sizing:border-box;text-align:center}',
    '.fk-talk-full .t{font-size:46px;font-weight:800;line-height:1.35;word-break:break-word}',
    '.fk-talk-full .s{font-size:20px;color:#555;margin-top:16px}',
    '.fk-talk-full .btn{margin-top:28px;min-width:200px}',
    '.fk-talk-photo-res .item{border-top:1px solid #eee;padding:8px 0}',
    '.fk-talk-photo-res .item b{font-size:21px}',
    '.fk-talk-huge{font-size:44px;line-height:1.3;font-weight:800;word-break:break-word;margin:8px 0;color:#000}',
    '.fk-talk-snd{margin-top:10px;font-size:18px}',
    '.fk-talk-snd .ok{color:#2e7d32;font-weight:700}',
    '.fk-talk-snd .bad{background:#ffebee;border:2px solid #e53935;border-radius:12px;padding:12px;font-size:19px;line-height:1.45}',
    '.fk-talk-snd .bad b{font-size:21px}',
    '.fk-talk-replay{display:block;width:100%;min-height:72px;font-size:26px;font-weight:800;margin-top:10px}',
    '.fk-talk-wv{background:#fff8e1;border:3px solid #f9a825;border-radius:14px;padding:14px;font-size:20px;line-height:1.45}',
    '.fk-talk-wv .btn{width:100%;margin-top:10px;min-height:60px;font-size:21px;font-weight:700}',
    '.fk-talk-full .snd{margin-top:14px;max-width:520px;text-align:left}'
  ].join('\n');

  function esc(s) {
    if (App.esc) return App.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { if (App.toast) App.toast(m); }
  function speak(t, lang) {
    try { if (App.speak) return Promise.resolve(App.speak(t, lang)); } catch (e) {}
    return Promise.resolve({ ok: false, reason: 'nosupport' });
  }
  function unlock() { try { if (App.unlockSpeech) App.unlockSpeech(); } catch (e) {} }
  function isWebView() { return App.isWebView ? App.isWebView() : /KAKAOTALK|; wv\)/i.test(navigator.userAgent || ''); }

  /* 소리 결과 안내: 소리가 안 났으면 이유와 할 일을 크게 */
  function soundHtml(r, lang) {
    if (!r) return '<span class="muted">🔊 소리 내는 중…</span>';
    if (r.ok) return '<span class="ok">🔊 소리 냈어요. 안 들리면 아래 [다시 듣기]를 누르세요.</span>';
    var h = '<div class="bad"><b>🔇 소리가 안 났어요</b><br>';
    if (r.reason === 'webview' || isWebView()) {
      h += '카톡 안에서는 소리가 안 나요. <b>크롬으로 열어 주세요.</b><br>';
    } else if (r.reason === 'nosupport') {
      h += '이 브라우저는 소리 읽기를 못 해요. <b>크롬으로 열어 주세요.</b><br>';
    }
    h += '① 폰 옆 <b>음량 버튼 ↑</b>을 누르고, <b>무음·진동 모드</b>를 꺼 주세요.<br>' +
      '② 아래 <b>[🔊 다시 듣기]</b>를 눌러 보세요.';
    var ja = (lang || 'ja-JP').indexOf('ja') === 0;
    if (r.reason !== 'webview' && r.reason !== 'nosupport') {
      h += '<br>③ 그래도 안 나면' + (r.hasVoice === false ? ' (이 폰에 ' + (ja ? '일본어' : '한국어') + ' 목소리가 없어요)' : '') +
        ': <b>설정 → 일반 → 텍스트 음성 변환(TTS) → 기본 엔진을 Google 음성 엔진으로 → ' + (ja ? '일본어' : '한국어') + ' 음성 데이터 설치</b>';
    }
    h += '<br><span class="muted" style="font-size:16px">그동안은 위 큰 글씨를 상대에게 보여 주세요.</span></div>';
    return h;
  }
  /* 말하고, 결과를 box에 표시. 다시 듣기 버튼(사용자 동작)으로 재시도 */
  function speakInto(box, text, lang) {
    if (box) box.innerHTML = soundHtml(null, lang);
    return speak(text, lang).then(function (r) {
      if (box) box.innerHTML = soundHtml(r, lang);
      return r;
    });
  }
  function chromeIntentUrl() {
    var u = location.href.replace(/^https?:\/\//, '');
    return 'intent://' + u + '#Intent;scheme=https;package=com.android.chrome;end';
  }
  function aiUrl() { return (App.config && App.config.aiWorkerUrl) || ''; }
  function aiHeaders() {
    var code = '';
    try { code = localStorage.getItem('fk_pw') || ''; } catch (e) {}
    return { 'Content-Type': 'application/json', 'X-Family-Code': code };
  }
  function gtUrl(text, from, to) {
    return 'https://translate.google.com/?sl=' + from + '&tl=' + to + '&text=' + encodeURIComponent(text || '') + '&op=translate';
  }
  function injectCss() {
    if (document.getElementById('fk-talk-css')) return;
    var st = document.createElement('style');
    st.id = 'fk-talk-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* 번역: AI 워커가 있으면 워커, 없으면 MyMemory → 실패 시 구글 번역(무료 주소) 한 번 더 */
  function fetchT(url, opt, ms) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    opt = opt || {};
    if (ctl) opt.signal = ctl.signal;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 9000);
    return fetch(url, opt).then(function (r) { clearTimeout(timer); return r; }, function (e) { clearTimeout(timer); throw e; });
  }
  function unent(t) { var d = document.createElement('textarea'); d.innerHTML = t; return d.value; }
  function viaMyMemory(text, from, to) {
    var q = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + from + '|' + to;
    return fetchT(q, {}, 9000).then(function (r) {
      if (!r.ok) throw new Error('mymemory ' + r.status);
      return r.json();
    }).then(function (j) {
      var t = j && j.responseData && j.responseData.translatedText;
      if (!t || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE/i.test(t)) throw new Error('bad result');
      t = unent(t).trim();
      // 번역이 안 되고 원문 그대로 돌아오는 경우
      if (!t || t === text.trim()) throw new Error('same');
      if (to === 'ja' && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(t)) throw new Error('not ja');
      return { translation: t, pron: '', via: 'mymemory' };
    });
  }
  function viaGoogle(text, from, to) {
    var q = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + from + '&tl=' + to + '&q=' + encodeURIComponent(text);
    return fetchT(q, {}, 8000).then(function (r) {
      if (!r.ok) throw new Error('gtx ' + r.status);
      return r.json();
    }).then(function (j) {
      var t = (j && j[0] || []).map(function (x) { return x && x[0] || ''; }).join('').trim();
      if (!t) throw new Error('empty');
      return { translation: t, pron: '', via: 'google' };
    });
  }
  function translate(text, from, to) {
    var url = aiUrl();
    if (url) {
      return fetchT(url, {
        method: 'POST',
        headers: aiHeaders(),
        body: JSON.stringify({ mode: 'text', text: text, from: from, to: to })
      }, 15000).then(function (r) {
        if (!r.ok) throw new Error('worker ' + r.status);
        return r.json();
      }).then(function (j) {
        if (!j || !j.translation) throw new Error('empty');
        return { translation: j.translation, pron: j.pron || '', via: 'ai' };
      }).catch(function () { return viaMyMemory(text, from, to); });
    }
    return viaMyMemory(text, from, to).catch(function () { return viaGoogle(text, from, to); });
  }

  function showFull(text, sub, sayLang) {
    var old = document.querySelector('.fk-talk-full');
    if (old && old._close) old._close(); else if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'fk-talk-full';
    el.innerHTML = '<div class="t">' + esc(text) + '</div>' +
      (sub ? '<div class="s">' + esc(sub) + '</div>' : '') +
      (sayLang ? '<button class="btn big" type="button" data-replay="1" style="margin-top:20px;min-width:240px;font-size:24px">🔊 다시 듣기</button>' +
        '<div class="fk-talk-snd snd"></div>' : '') +
      '<button class="btn primary big" type="button" data-close="1">닫기</button>';
    // 폰 뒤로 가기·Esc·닫기 버튼 모두 닫힘
    function onBack() { el.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') el._close(); }
    el._close = function () { onBack(); if (App.popBack) App.popBack(onBack); };
    el.querySelector('[data-close]').onclick = el._close;
    if (sayLang) {
      var sb = el.querySelector('.snd');
      el.querySelector('[data-replay]').onclick = function () { unlock(); speakInto(sb, text, sayLang); };
      el._snd = sb;
    }
    document.addEventListener('keydown', onKey);
    document.body.appendChild(el);
    if (App.pushBack) App.pushBack(onBack);
    return el;
  }

  function render() {
    var root = document.getElementById('tab-talk');
    if (!root) return;
    injectCss();
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var phrases = (App.data && App.data.phrases) || [];

    var h = '<div class="fk-talk-wrap">';
    if (isWebView()) {
      h += '<div class="fk-talk-wv" id="fk-talk-wv">⚠️ <b>카톡(앱 안) 화면에서는 말하기·소리가 안 될 수 있어요.</b><br>크롬으로 열어 주세요.' +
        '<a class="btn primary" id="fk-talk-wv-chrome" href="' + esc(chromeIntentUrl()) + '">크롬으로 열기</a>' +
        '<div class="muted" style="font-size:16px;margin-top:6px">안 열리면: 오른쪽 위 ⋮ → <b>다른 브라우저로 열기</b></div></div>';
    }
    if (SR) {
      h += '<div class="fk-talk-mic">' +
        '<button class="btn primary big" type="button" data-dir="ko">🇰🇷 한국어로 말하기 → 일본어</button>' +
        '<button class="btn big" type="button" data-dir="ja">🇯🇵 일본 사람 말 듣기 → 한국어</button>' +
        '</div><div class="fk-talk-live muted" aria-live="polite"></div>';
    }
    h += '<div class="card fk-talk-result" id="fk-talk-result"></div>';
    h += '<div class="card"><div class="fk-talk-h">⌨️ 직접 써서 번역</div>' +
      '<textarea class="fk-talk-input" id="fk-talk-text" placeholder="여기에 한국어(또는 일본어)를 쓰세요"></textarea>' +
      '<div class="fk-talk-row">' +
      '<button class="btn primary" type="button" id="fk-talk-go-ko">한국어 → 일본어</button>' +
      '<button class="btn" type="button" id="fk-talk-go-ja">일본어 → 한국어</button>' +
      '</div>' +
      (SR ? '' : '<div class="muted" style="margin-top:8px;font-size:16px">이 브라우저는 음성 인식을 지원하지 않아 입력칸만 보여요.</div>') +
      '</div>';

    // 사진 번역
    h += '<div class="card"><div class="fk-talk-h">📷 사진 번역</div>' +
      '<div style="font-size:18px">메뉴판·간판·발권기는 구글 번역 카메라가 제일 정확해요</div>' +
      '<div class="fk-talk-row">' +
      '<button class="btn primary" type="button" id="fk-talk-gt-cam">구글 번역 카메라 열기</button>' +
      '<button class="btn" type="button" id="fk-talk-lens">구글 렌즈 열기</button>' +
      '</div>' +
      (aiUrl() ? '<div class="fk-talk-row"><label class="btn" style="text-align:center;cursor:pointer">📸 사진 찍어 AI 번역' +
        '<input type="file" accept="image/*" capture="environment" id="fk-talk-photo" style="display:none"></label></div>' +
        '<div id="fk-talk-photo-res" class="fk-talk-photo-res"></div>' : '') +
      '</div>';

    // 자주 쓰는 말
    h += '<div class="fk-talk-h">💬 자주 쓰는 말 <span class="muted" style="font-size:15px">(인터넷 없어도 돼요)</span></div><div class="fk-talk-phrases">';
    phrases.forEach(function (p, i) {
      h += '<button type="button" class="fk-talk-ph" data-i="' + i + '">' +
        '<div class="ko">' + esc(p.ko) + '</div>' +
        '<div class="ja" lang="ja">' + esc(p.ja) + '</div>' +
        '<div class="pr">' + esc(p.pron) + '</div></button>';
    });
    if (!phrases.length) h += '<div class="muted">자주 쓰는 말이 아직 없어요.</div>';
    h += '</div></div>';
    root.innerHTML = h;

    var resEl = root.querySelector('#fk-talk-result');
    var liveEl = root.querySelector('.fk-talk-live');
    var txt = root.querySelector('#fk-talk-text');

    function showResult(src, from, res) {
      resEl.classList.add('show');
      if (from === 'ko') {
        resEl.innerHTML =
          '<div class="fk-talk-small">🇰🇷 ' + esc(src) + '</div>' +
          '<div class="fk-talk-huge" lang="ja" id="fk-talk-ja">' + esc(res.translation) + '</div>' +
          (res.pron ? '<div class="fk-talk-pron">' + esc(res.pron) + '</div>' : '') +
          '<div class="fk-talk-snd" id="fk-talk-snd"></div>' +
          '<button class="btn fk-talk-replay" type="button" data-act="again">🔊 다시 듣기</button>' +
          '<div class="fk-talk-row">' +
          '<button class="btn primary" type="button" data-act="show">상대에게 크게 보여주기</button></div>';
        var sndBox = resEl.querySelector('#fk-talk-snd');
        speakInto(sndBox, res.translation, 'ja-JP');
        resEl.querySelector('[data-act=again]').onclick = function () { unlock(); speakInto(sndBox, res.translation, 'ja-JP'); };
        resEl.querySelector('[data-act=show]').onclick = function () { showFull(res.translation, src, 'ja-JP'); };
      } else {
        resEl.innerHTML =
          '<div class="fk-talk-huge">' + esc(res.translation) + '</div>' +
          '<div class="fk-talk-small" lang="ja">🇯🇵 ' + esc(src) + '</div>' +
          '<div class="fk-talk-snd" id="fk-talk-snd"></div>' +
          '<button class="btn fk-talk-replay" type="button" data-act="again">🔊 한국어로 듣기</button>';
        var sndKo = resEl.querySelector('#fk-talk-snd');
        resEl.querySelector('[data-act=again]').onclick = function () { unlock(); speakInto(sndKo, res.translation, 'ko-KR'); };
      }
      resEl.scrollIntoView && resEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function showFail(src, from) {
      var to = from === 'ko' ? 'ja' : 'ko';
      resEl.classList.add('show');
      resEl.innerHTML = '<div class="fk-talk-err">' +
        (navigator.onLine === false ? '인터넷이 없어요. 아래 자주 쓰는 말을 써 주세요.' : '번역이 안 됐어요. 인터넷이 약하면 아래 자주 쓰는 말을 써 주세요.') +
        '</div><div class="fk-talk-small" style="margin-top:8px">' + esc(src) + '</div>' +
        '<div class="fk-talk-row"><a class="btn" target="_blank" rel="noopener" href="' + esc(gtUrl(src, from, to)) + '">구글 번역에서 열기</a></div>';
    }

    function doTranslate(text, from) {
      text = (text || '').trim();
      if (!text) { toast('먼저 말하거나 써 주세요'); return; }
      var to = from === 'ko' ? 'ja' : 'ko';
      resEl.classList.add('show');
      resEl.innerHTML = '<div class="fk-talk-small">' + esc(text) + '</div><div class="muted" style="font-size:20px">번역 중…</div>';
      if (navigator.onLine === false && !aiUrl()) { showFail(text, from); return; }
      translate(text, from, to).then(function (r) { showResult(text, from, r); })
        .catch(function () { showFail(text, from); });
    }
    App.talkTranslate = doTranslate; // 다른 곳에서 쓰거나 시험용

    root.querySelector('#fk-talk-go-ko').onclick = function () { unlock(); doTranslate(txt.value, 'ko'); };
    root.querySelector('#fk-talk-go-ja').onclick = function () { unlock(); doTranslate(txt.value, 'ja'); };

    // 음성 인식 (v3: 최종 결과가 안 와도 마지막 들은 말로 번역, 실패는 크게 안내)
    function recFail(msg, extra) {
      resEl.classList.add('show');
      resEl.innerHTML = '<div class="fk-talk-err" style="font-size:21px"><b>' + msg + '</b>' + (extra ? '<br>' + extra : '') +
        '</div><div class="muted" style="margin-top:8px;font-size:17px">또는 아래 입력칸에 써서 번역하거나, 자주 쓰는 말을 눌러 주세요.</div>';
      resEl.scrollIntoView && resEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (SR) {
      var rec = null;
      root.querySelectorAll('.fk-talk-mic .btn').forEach(function (b) {
        var label = b.textContent;
        b.onclick = function () {
          var dir = b.getAttribute('data-dir');
          if (rec) { var r0 = rec; try { r0.stop(); } catch (e) {} if (r0._forceEnd) setTimeout(r0._forceEnd, 2500); return; }
          // 버튼 누름(사용자 동작) 안에서 소리 엔진을 깨워 둔다 → 번역 뒤 자동 재생이 막히지 않음
          unlock();
          var finalText = '', lastInterim = '', errCode = '', ended = false, gotAny = false;
          var me = new SR();
          rec = me;
          me.lang = dir === 'ko' ? 'ko-KR' : 'ja-JP';
          me.interimResults = true;
          me.continuous = false;
          me.maxAlternatives = 1;
          b.classList.add('fk-talk-listening');
          b.textContent = dir === 'ko' ? '🎙️ 듣는 중… (말 끝나면 누르기)' : '🎙️ 일본어 듣는 중… (끝나면 누르기)';
          liveEl.textContent = '';
          me.onresult = function (ev) {
            gotAny = true;
            var fin = '', interim = '';
            // 안드로이드는 resultIndex가 엉키는 경우가 있어 전체를 다시 모은다
            for (var i = 0; i < ev.results.length; i++) {
              var r = ev.results[i];
              if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript;
            }
            if (fin) finalText = fin;
            if (interim) lastInterim = interim;
            liveEl.textContent = (finalText + (interim ? ' ' + interim : '')).trim();
          };
          me.onerror = function (ev) { errCode = (ev && ev.error) || 'unknown'; };
          function finish() {
            if (ended) return; ended = true;
            if (rec === me) rec = null;
            b.classList.remove('fk-talk-listening');
            b.textContent = label;
            var t = (finalText || lastInterim || '').trim();
            App.lastRec = { text: t, error: errCode, final: !!finalText };
            if (t) { txt.value = t; doTranslate(t, dir); return; }
            if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
              recFail('🎙️ 마이크를 쓸 수 없어요',
                isWebView() ? '카톡 안 화면에서는 마이크가 안 돼요. 위의 <b>[크롬으로 열기]</b>를 눌러 주세요.'
                  : '주소창 왼쪽 자물쇠 → 권한 → <b>마이크 허용</b>을 켜 주세요.');
            } else if (errCode === 'network') {
              recFail('📶 음성 인식에 인터넷이 필요해요', '와이파이·데이터를 확인해 주세요.');
            } else if (errCode === 'audio-capture') {
              recFail('🎙️ 마이크를 찾지 못했어요', '다른 앱(통화·녹음)이 마이크를 쓰고 있으면 닫아 주세요.');
            } else if (errCode === 'aborted') {
              liveEl.textContent = '';
            } else {
              recFail('👂 말소리를 못 알아들었어요', '버튼을 누르고 <b>폰에 입을 가까이</b> 대고 또박또박 다시 말해 주세요.');
            }
          }
          me._forceEnd = finish;
          me.onend = finish;
          // 안드로이드: onend가 아예 안 오는 경우 대비 — 15초 뒤 강제로 끝냄
          setTimeout(function () { if (!ended) { try { me.abort(); } catch (e) {} setTimeout(finish, 800); } }, 15000);
          try { me.start(); } catch (e) {
            ended = true; rec = null;
            b.classList.remove('fk-talk-listening'); b.textContent = label;
            recFail('🎙️ 음성 인식을 시작하지 못했어요', isWebView() ? '크롬으로 열어 주세요.' : '잠시 뒤 다시 눌러 주세요.');
          }
        };
      });
    }

    // 자주 쓰는 말
    root.querySelectorAll('.fk-talk-ph').forEach(function (b) {
      b.onclick = function () {
        var p = phrases[+b.getAttribute('data-i')];
        if (!p) return;
        unlock();
        var full = showFull(p.ja, p.ko + (p.pron ? ' · ' + p.pron : ''), 'ja-JP');
        speakInto(full && full._snd, p.ja, 'ja-JP');
      };
    });

    // 구글 번역 카메라 / 렌즈
    var isAndroid = /Android/i.test(navigator.userAgent);
    function openApp(intent, fallback) {
      if (isAndroid) {
        var t0 = Date.now();
        window.location.href = intent + ';S.browser_fallback_url=' + encodeURIComponent(fallback) + ';end';
        setTimeout(function () {
          if (document.visibilityState === 'visible' && Date.now() - t0 < 2500) window.open(fallback, '_blank');
        }, 1800);
      } else {
        window.open(fallback, '_blank');
      }
    }
    root.querySelector('#fk-talk-gt-cam').onclick = function () {
      openApp('intent://translate.google.com/#Intent;scheme=https;package=com.google.android.apps.translate',
        'https://translate.google.com/?sl=ja&tl=ko&op=images');
    };
    root.querySelector('#fk-talk-lens').onclick = function () {
      openApp('intent://lens.google.com/#Intent;scheme=https;package=com.google.ar.lens', 'https://lens.google.com/');
    };

    // AI 사진 번역 (워커 주소가 있을 때만)
    var photo = root.querySelector('#fk-talk-photo');
    if (photo) photo.onchange = function () {
      var f = photo.files && photo.files[0];
      photo.value = '';
      if (f) photoTranslate(f, root.querySelector('#fk-talk-photo-res'));
    };
  }

  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 1280, w = img.naturalWidth, h = img.naturalHeight;
        var s = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.round(w * s); c.height = Math.round(h * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.82).split(',')[1]);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }

  function photoTranslate(file, out) {
    if (!out) return;
    out.innerHTML = '<div class="muted" style="font-size:20px;margin-top:8px">사진 읽는 중…</div>';
    var pos = App.pos || {};
    shrink(file).then(function (b64) {
      return fetch(aiUrl(), {
        method: 'POST',
        headers: aiHeaders(),
        body: JSON.stringify({ mode: 'image', image: b64, lat: pos.lat || null, lng: pos.lng || null })
      });
    }).then(function (r) {
      if (!r.ok) throw new Error('worker ' + r.status);
      return r.json();
    }).then(function (j) { out.innerHTML = photoHtml(j || {}); bindPhoto(out); })
      .catch(function () {
        out.innerHTML = '<div class="fk-talk-err" style="margin-top:8px">사진 번역이 안 됐어요. 위의 구글 번역 카메라를 써 주세요.</div>';
      });
  }

  function photoHtml(j) {
    var h = '';
    if (j.summary) h += '<div style="font-size:20px;margin:8px 0">' + esc(j.summary) + '</div>';
    var items = Array.isArray(j.items) ? j.items : [];
    if (j.kind === 'menu') {
      var recs = Array.isArray(j.recommend) ? j.recommend : (Array.isArray(j.picks) ? j.picks : []);
      if (recs.length) {
        h += '<div class="fk-talk-h">👨‍👩‍👧 가족 추천</div>';
        recs.slice(0, 3).forEach(function (r) {
          var name = typeof r === 'string' ? r : (r.ko || r.name || '');
          var why = typeof r === 'string' ? '' : (r.why || r.reason || '');
          h += '<div class="item"><b>' + esc(name) + '</b>' + (why ? ' <span class="muted">' + esc(why) + '</span>' : '') + '</div>';
        });
      }
      h += '<div class="fk-talk-h">📋 메뉴</div>';
      items.forEach(function (it) {
        h += '<div class="item"><b>' + esc(it.ko || it.name || '') + '</b>' +
          (it.price ? ' · ' + esc(it.price) : '') +
          (it.ja ? '<div class="fk-talk-small" lang="ja">' + esc(it.ja) + '</div>' : '') +
          (it.desc ? '<div class="fk-talk-small">' + esc(it.desc) + '</div>' : '') + '</div>';
      });
      var o = j.order || {};
      if (o.ja) {
        h += '<div class="fk-talk-h">🗣️ 이렇게 주문하세요</div>' +
          '<div class="fk-talk-big" lang="ja" style="font-size:28px">' + esc(o.ja) + '</div>' +
          (o.pron ? '<div class="fk-talk-pron">' + esc(o.pron) + '</div>' : '') +
          (o.ko ? '<div class="fk-talk-small">' + esc(o.ko) + '</div>' : '') +
          '<div class="fk-talk-row"><button class="btn" type="button" data-say="' + esc(o.ja) + '">🔊 듣기</button>' +
          '<button class="btn primary" type="button" data-show="' + esc(o.ja) + '">보여주기</button></div>';
      }
    } else {
      var guide = Array.isArray(j.guide) ? j.guide : [];
      if (guide.length) h += '<div class="fk-talk-h">🧭 이렇게 가세요</div>';
      guide.forEach(function (g) {
        h += '<div class="item"><b>' + esc(typeof g === 'string' ? g : (g.ko || g.text || '')) + '</b></div>';
      });
      items.forEach(function (it) {
        var t = typeof it === 'string' ? it : (it.ko || it.text || '');
        var ja = typeof it === 'string' ? '' : (it.ja || '');
        h += '<div class="item"><b>' + esc(t) + '</b>' + (ja ? '<div class="fk-talk-small" lang="ja">' + esc(ja) + '</div>' : '') + '</div>';
      });
    }
    return h || '<div class="muted">읽을 글자를 찾지 못했어요.</div>';
  }

  function bindPhoto(out) {
    out.querySelectorAll('[data-say]').forEach(function (b) { b.onclick = function () { speak(b.getAttribute('data-say'), 'ja-JP'); }; });
    out.querySelectorAll('[data-show]').forEach(function (b) { b.onclick = function () { showFull(b.getAttribute('data-show')); }; });
  }

  if (typeof App.on === 'function') App.on('ready', render);
  else document.addEventListener('DOMContentLoaded', function () { if (typeof App.on === 'function') App.on('ready', render); });
})();
