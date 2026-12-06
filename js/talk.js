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
    '.fk-talk-photo-res .item b{font-size:21px}'
  ].join('\n');

  function esc(s) {
    if (App.esc) return App.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { if (App.toast) App.toast(m); }
  function speak(t, lang) { try { if (App.speak) App.speak(t, lang); } catch (e) {} }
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

  /* 번역: AI 워커가 있으면 워커, 없으면 MyMemory */
  function translate(text, from, to) {
    var url = aiUrl();
    if (url) {
      return fetch(url, {
        method: 'POST',
        headers: aiHeaders(),
        body: JSON.stringify({ mode: 'text', text: text, from: from, to: to })
      }).then(function (r) {
        if (!r.ok) throw new Error('worker ' + r.status);
        return r.json();
      }).then(function (j) {
        if (!j || !j.translation) throw new Error('empty');
        return { translation: j.translation, pron: j.pron || '' };
      });
    }
    var q = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + from + '|' + to;
    return fetch(q).then(function (r) {
      if (!r.ok) throw new Error('mymemory ' + r.status);
      return r.json();
    }).then(function (j) {
      var t = j && j.responseData && j.responseData.translatedText;
      if (!t || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(t)) throw new Error('bad result');
      // MyMemory가 HTML 엔티티로 줄 때가 있음
      var d = document.createElement('textarea');
      d.innerHTML = t;
      return { translation: d.value, pron: '' };
    });
  }

  function showFull(text, sub) {
    var old = document.querySelector('.fk-talk-full');
    if (old && old._close) old._close(); else if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'fk-talk-full';
    el.innerHTML = '<div class="t">' + esc(text) + '</div>' +
      (sub ? '<div class="s">' + esc(sub) + '</div>' : '') +
      '<button class="btn primary big" type="button">닫기</button>';
    // 폰 뒤로 가기·Esc·닫기 버튼 모두 닫힘
    function onBack() { el.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') el._close(); }
    el._close = function () { onBack(); if (App.popBack) App.popBack(onBack); };
    el.querySelector('button').onclick = el._close;
    document.addEventListener('keydown', onKey);
    document.body.appendChild(el);
    if (App.pushBack) App.pushBack(onBack);
  }

  function render() {
    var root = document.getElementById('tab-talk');
    if (!root) return;
    injectCss();
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var phrases = (App.data && App.data.phrases) || [];

    var h = '<div class="fk-talk-wrap">';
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
          '<div class="fk-talk-small">' + esc(src) + '</div>' +
          '<div class="fk-talk-big" lang="ja">' + esc(res.translation) + '</div>' +
          (res.pron ? '<div class="fk-talk-pron">' + esc(res.pron) + '</div>' : '') +
          '<div class="fk-talk-row">' +
          '<button class="btn" type="button" data-act="again">🔊 다시 듣기</button>' +
          '<button class="btn primary" type="button" data-act="show">상대에게 보여주기</button></div>';
        speak(res.translation, 'ja-JP');
        resEl.querySelector('[data-act=again]').onclick = function () { speak(res.translation, 'ja-JP'); };
        resEl.querySelector('[data-act=show]').onclick = function () { showFull(res.translation); };
      } else {
        resEl.innerHTML =
          '<div class="fk-talk-big">' + esc(res.translation) + '</div>' +
          '<div class="fk-talk-small" lang="ja">' + esc(src) + '</div>' +
          '<div class="fk-talk-row"><button class="btn" type="button" data-act="again">🔊 한국어로 듣기</button></div>';
        resEl.querySelector('[data-act=again]').onclick = function () { speak(res.translation, 'ko-KR'); };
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

    root.querySelector('#fk-talk-go-ko').onclick = function () { doTranslate(txt.value, 'ko'); };
    root.querySelector('#fk-talk-go-ja').onclick = function () { doTranslate(txt.value, 'ja'); };

    // 음성 인식
    if (SR) {
      var rec = null, active = null;
      root.querySelectorAll('.fk-talk-mic .btn').forEach(function (b) {
        b.onclick = function () {
          var dir = b.getAttribute('data-dir');
          if (rec) { try { rec.stop(); } catch (e) {} return; }
          try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
          var finalText = '';
          rec = new SR();
          rec.lang = dir === 'ko' ? 'ko-KR' : 'ja-JP';
          rec.interimResults = true;
          rec.continuous = false;
          rec.maxAlternatives = 1;
          active = b;
          var label = b.textContent;
          b.classList.add('fk-talk-listening');
          b.textContent = dir === 'ko' ? '🎙️ 듣는 중… (누르면 끝)' : '🎙️ 일본어 듣는 중… (누르면 끝)';
          liveEl.textContent = '';
          rec.onresult = function (ev) {
            var interim = '';
            for (var i = ev.resultIndex; i < ev.results.length; i++) {
              var r = ev.results[i];
              if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
            }
            liveEl.textContent = finalText + interim;
          };
          rec.onerror = function (ev) {
            var e = ev && ev.error;
            if (e === 'not-allowed' || e === 'service-not-allowed') toast('마이크 권한을 허용해 주세요');
            else if (e === 'network') toast('음성 인식에 인터넷이 필요해요');
            else if (e === 'no-speech') toast('말소리가 안 들렸어요');
          };
          rec.onend = function () {
            b.classList.remove('fk-talk-listening');
            b.textContent = label;
            rec = null; active = null;
            var t = (finalText || liveEl.textContent || '').trim();
            if (t) { txt.value = t; doTranslate(t, dir); }
          };
          try { rec.start(); } catch (e) {
            b.classList.remove('fk-talk-listening'); b.textContent = label; rec = null;
            toast('음성 인식을 시작하지 못했어요');
          }
        };
      });
    }

    // 자주 쓰는 말
    root.querySelectorAll('.fk-talk-ph').forEach(function (b) {
      b.onclick = function () {
        var p = phrases[+b.getAttribute('data-i')];
        if (!p) return;
        speak(p.ja, 'ja-JP');
        showFull(p.ja, p.ko + (p.pron ? ' · ' + p.pron : ''));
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
