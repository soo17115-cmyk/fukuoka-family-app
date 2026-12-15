/* talk.js — 통역 탭 (#tab-talk) v6
   양방향 음성 통역 · 큰 글씨 + 한글 읽는 법 · 직접 입력 · 사진 번역 · 자주 쓰는 말 50(오프라인 카드)
   - js/phrases50.js(window.FK_PHRASES50)를 이 파일보다 먼저 불러오면 카드 50개가 보인다. 없어도 죽지 않는다. */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  var CSS = [
    '.fk-talk-wrap{display:flex;flex-direction:column;gap:14px;padding:12px 12px 120px;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}',
    '.fk-talk-wrap>*{min-width:0;max-width:100%;box-sizing:border-box}',
    '.fk-talk-mic{display:flex;flex-direction:column;gap:10px}',
    '.fk-talk-mic .btn{min-height:76px;font-size:22px;font-weight:700;width:100%;white-space:normal;line-height:1.25;padding:10px 12px;box-sizing:border-box}',
    '.fk-talk-mic .btn[data-dir=ja]{border-width:3px}',
    '.fk-talk-mic .btn.fk-talk-listening{background:#d32f2f;color:#fff;border-color:#d32f2f}',
    '.fk-talk-live{min-height:28px;font-size:20px;color:#555;padding:4px 2px}',
    '.fk-talk-result{display:none}',
    '.fk-talk-result.show{display:block}',
    '.fk-talk-big{font-size:34px;line-height:1.35;font-weight:700;word-break:break-word;margin:6px 0}',
    '.fk-talk-small{font-size:18px;color:#666;word-break:break-word}',
    '.fk-talk-pron{font-size:26px;line-height:1.4;font-weight:800;color:#1565c0;margin-top:2px;word-break:keep-all;overflow-wrap:anywhere}',
    '.fk-talk-pronlab{font-size:16px;font-weight:700;color:#1565c0;margin-top:10px}',
    '.fk-talk-note{font-size:16px;color:#666;margin-top:4px}',
    '.fk-talk-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
    '.fk-talk-row .btn{flex:1 1 140px;box-sizing:border-box}',
    '.fk-talk-input{width:100%;box-sizing:border-box;font-size:20px;min-height:84px;padding:10px;border:2px solid #999;border-radius:12px;resize:vertical}',
    '.fk-talk-err{background:#fff3e0;border:2px solid #fb8c00;border-radius:12px;padding:12px;font-size:19px}',
    '.fk-talk-h{font-size:22px;font-weight:800;margin:6px 0 4px}',
    '.fk-talk-off{display:none;background:#ffebee;border:3px solid #e53935;border-radius:14px;padding:14px;font-size:20px;font-weight:700;line-height:1.45}',
    '.fk-talk-off.show{display:block}',
    '.fk-talk-chips{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0}',
    '.fk-talk-chips .chip{min-height:56px;font-size:19px;padding:8px 16px;font-family:inherit}',
    '.fk-talk-phrases{display:flex;flex-direction:column;gap:10px}',
    '.fk-talk-ph{display:block;width:100%;box-sizing:border-box;min-height:56px;text-align:left;background:#fff;border:2px solid #ddd;border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit;color:inherit}',
    '.fk-talk-ph:active{background:#e3f2fd}',
    '.fk-talk-ph.on{border-color:#1565c0;background:#e3f2fd}',
    '.fk-talk-ph .ct{font-size:15px;color:#777}',
    '.fk-talk-ph .ko{font-size:24px;font-weight:800;word-break:keep-all}',
    '.fk-talk-ph .ja{font-size:20px;margin-top:2px;word-break:break-word}',
    '.fk-talk-ph .pr{font-size:17px;color:#1565c0;margin-top:2px}',
    '.fk-talk-det{border:3px solid #1565c0;border-radius:14px;padding:14px;background:#f5faff}',
    '.fk-talk-det .btn{min-height:60px;font-size:21px}',
    '.fk-talk-full{position:fixed;inset:0;background:#fff;color:#000;z-index:9999;display:flex;overflow-y:auto;padding:24px;box-sizing:border-box;text-align:center}',
    '.fk-talk-full .in{margin:auto;width:100%;display:flex;flex-direction:column;align-items:center}',
    '.fk-talk-full .t{font-size:46px;font-weight:800;line-height:1.35;word-break:break-word;overflow-wrap:anywhere;max-width:100%}',
    '.fk-talk-full .t.l2{font-size:38px}',
    '.fk-talk-full .t.l3{font-size:32px}',
    '.fk-talk-full .p{font-size:26px;font-weight:800;color:#1565c0;margin-top:14px;line-height:1.4;max-width:100%}',
    '.fk-talk-full .s{font-size:20px;color:#555;margin-top:16px;max-width:100%}',
    '.fk-talk-full .btn{margin-top:28px;min-width:200px}',
    '.fk-talk-photo-res .item{border-top:1px solid #eee;padding:8px 0}',
    '.fk-talk-photo-res .item b{font-size:21px}',
    '.fk-talk-huge{font-size:44px;line-height:1.3;font-weight:800;word-break:break-word;overflow-wrap:anywhere;margin:8px 0;color:#000}',
    '.fk-talk-huge.l2{font-size:36px}',
    '.fk-talk-huge.l3{font-size:30px}',
    '.fk-talk-snd{margin-top:10px;font-size:18px}',
    '.fk-talk-snd .ok{color:#2e7d32;font-weight:700}',
    '.fk-talk-snd .bad{background:#ffebee;border:2px solid #e53935;border-radius:12px;padding:12px;font-size:19px;line-height:1.45}',
    '.fk-talk-snd .bad b{font-size:21px}',
    '.fk-talk-replay{display:flex;width:100%;box-sizing:border-box;min-height:72px;font-size:26px;font-weight:800;margin-top:10px}',
    '.fk-talk-wv{background:#fff8e1;border:3px solid #f9a825;border-radius:14px;padding:14px;font-size:20px;line-height:1.45}',
    '.fk-talk-wv .btn{width:100%;margin-top:10px;min-height:60px;font-size:21px;font-weight:700;box-sizing:border-box}',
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

  /* ───────────── 가나 → 한글 읽는 법 ─────────────
     히라가나·가타카나를 한글 발음으로 바꾼다. 한자·숫자·영문은 그대로 둔다.
     - 요음(きゃ·しゃ·ちょ …), 촉음(っ → ㅅ 받침), 발음(ん → ㄴ 받침), 장음(ー, おう·うう → 길게 끄는 소리는 뺌)
     - 표기는 앱의 기존 읽는 법과 같게: か=카, た=타, つ=츠 (예: とうきょう → 토쿄) */
  var K2H = {}, K2V = {};
  (function () {
    var rows = [
      ['あいうえお', '아이우에오'], ['かきくけこ', '카키쿠케코'], ['がぎぐげご', '가기구게고'],
      ['さしすせそ', '사시스세소'], ['ざじずぜぞ', '자지즈제조'], ['たちつてと', '타치츠테토'],
      ['だぢづでど', '다지즈데도'], ['なにぬねの', '나니누네노'], ['はひふへほ', '하히후헤호'],
      ['ばびぶべぼ', '바비부베보'], ['ぱぴぷぺぽ', '파피푸페포'], ['まみむめも', '마미무메모'],
      ['らりるれろ', '라리루레로'], ['ぁぃぅぇぉ', '아이우에오']
    ];
    var i, j;
    for (i = 0; i < rows.length; i++) {
      for (j = 0; j < 5; j++) { K2H[rows[i][0].charAt(j)] = rows[i][1].charAt(j); K2V[rows[i][0].charAt(j)] = 'aiueo'.charAt(j); }
    }
    var etc = [['や', '야', 'a'], ['ゆ', '유', 'u'], ['よ', '요', 'o'], ['ゃ', '야', 'a'], ['ゅ', '유', 'u'], ['ょ', '요', 'o'],
      ['わ', '와', 'a'], ['ゎ', '와', 'a'], ['を', '오', 'o'], ['ゔ', '부', 'u'], ['ゐ', '이', 'i'], ['ゑ', '에', 'e']];
    for (i = 0; i < etc.length; i++) { K2H[etc[i][0]] = etc[i][1]; K2V[etc[i][0]] = etc[i][2]; }
  })();
  /* 외래어에 쓰는 가타카나 조합 (히라가나로 바꾼 뒤 찾는다) */
  var KCOMBO = {
    'ふぁ': '화', 'ふぃ': '휘', 'ふぇ': '훼', 'ふぉ': '훠', 'ふゅ': '휴',
    'てぃ': '티', 'でぃ': '디', 'とぅ': '투', 'どぅ': '두', 'てゅ': '튜', 'でゅ': '듀',
    'うぃ': '위', 'うぇ': '웨', 'うぉ': '워', 'ゔぁ': '바', 'ゔぃ': '비', 'ゔぇ': '베', 'ゔぉ': '보',
    'つぁ': '차', 'つぇ': '체', 'つぉ': '초'
  };
  var SMALLV = { 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o', 'ゃ': 'a', 'ゅ': 'u', 'ょ': 'o' };
  var KPUNC = { '。': '. ', '、': ', ', '？': '?', '！': '!', '・': ' ', '　': ' ', '「': '"', '」': '"', '〜': '~' };

  function hgChar(cho, jung, jong) { return String.fromCharCode(0xAC00 + (cho * 21 + jung) * 28 + (jong || 0)); }
  function hgCho(ch) { return Math.floor((ch.charCodeAt(0) - 0xAC00) / 588); }
  /* 앞 글자에 받침 붙이기 (ㄴ=4, ㅅ=19). 못 붙이면 false */
  function addJong(out, jong) {
    if (!out.length) return false;
    var last = out[out.length - 1];
    var c = last.charCodeAt(last.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 === 0) {
      out[out.length - 1] = last.slice(0, -1) + String.fromCharCode(c + jong);
      return true;
    }
    return false;
  }
  function isKanjiCh(c) { return /[㐀-鿿豈-﫿々〆]/.test(c); }
  function isKataCh(c) { var n = c.charCodeAt(0); return n >= 0x30A1 && n <= 0x30FA; }
  function toHira(c) {
    var n = c.charCodeAt(0);
    return (n >= 0x30A1 && n <= 0x30F6) ? String.fromCharCode(n - 0x60) : c;
  }

  function kanaToHangul(str) {
    var s = String(str == null ? '' : str)
      .replace(/こん(にち|ばん)は/g, 'こん$1わ')      // 인사말의 は는 '와'
      .replace(/では(?=あり|な|ござ)/g, 'でわ');       // ではありません
    var out = [], lastV = '', lastK = '', prev = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i), h = toHira(c), nx = i + 1 < s.length ? toHira(s.charAt(i + 1)) : '';
      var prevType = prev ? (isKanjiCh(prev) ? 'kanji' : (isKataCh(prev) ? 'kata' : '')) : '';
      if (c === 'ー' || c === 'ｰ') {                 // 장음 기호: 앞이 가나면 뺀다 (prev는 그대로 둬서 'カードは'의 は를 조사로 읽게 함)
        if (!lastV) out.push(c);
        continue;
      }
      prev = c;
      if (h === 'っ') { addJong(out, 19); lastV = ''; lastK = h; continue; }   // 촉음 → ㅅ 받침
      if (h === 'ん') { if (!addJong(out, 4)) out.push('응'); lastV = ''; lastK = h; continue; }   // ん → ㄴ 받침
      // 한자·가타카나 낱말 바로 뒤의 は·へ는 조사(와·에)로 읽는다
      if ((c === 'は' || c === 'へ') && (prevType === 'kanji' || prevType === 'kata')) {
        out.push(c === 'は' ? '와' : '에'); lastV = c === 'は' ? 'a' : 'e'; lastK = c; continue;
      }
      if (KCOMBO[h + nx]) { out.push(KCOMBO[h + nx]); lastV = SMALLV[nx] || ''; lastK = nx; prev = s.charAt(i + 1); i++; continue; }
      // 요음: い단 + ゃゅょ(ぇ)
      if (K2V[h] === 'i' && K2H[h] && hgCho(K2H[h]) !== 11 && (nx === 'ゃ' || nx === 'ゅ' || nx === 'ょ' || nx === 'ぇ')) {
        var plain = (h === 'ち' || h === 'じ' || h === 'ぢ');   // 차·추·초 / 자·주·조
        var jung = nx === 'ゃ' ? (plain ? 0 : 2) : nx === 'ゅ' ? (plain ? 13 : 17) : nx === 'ょ' ? (plain ? 8 : 12) : (plain ? 5 : 7);
        out.push(hgChar(hgCho(K2H[h]), jung));
        lastV = SMALLV[nx]; lastK = nx; prev = s.charAt(i + 1); i++; continue;
      }
      if (K2H[h]) {
        // 장음: お단·う단 뒤의 う는 길게 끄는 소리라 뺀다 (조사 の·を 뒤는 새 낱말일 수 있어 그대로 둠)
        if (h === 'う' && (lastV === 'o' || lastV === 'u') && lastK !== 'の' && lastK !== 'を') continue;
        out.push(K2H[h]); lastV = K2V[h] || ''; lastK = h; continue;
      }
      out.push(KPUNC[c] != null ? KPUNC[c] : c);      // 한자·숫자·영문·문장부호는 그대로
      lastV = ''; lastK = '';
    }
    return out.join('').replace(/[ \t]+/g, ' ').replace(/^\s+|\s+$/g, '');
  }

  /* 로마자(헵번식) → 한글. 구글 무료 번역이 주는 일본어 읽기를 한글로 바꿀 때 쓴다 */
  var R2K = {};
  (function () {
    function row(c, kana) { for (var i = 0; i < 5; i++) R2K[c + 'aiueo'.charAt(i)] = kana.charAt(i); }
    row('', 'あいうえお'); row('k', 'かきくけこ'); row('g', 'がぎぐげご'); row('s', 'さしすせそ'); row('z', 'ざじずぜぞ');
    row('t', 'たちつてと'); row('d', 'だぢづでど'); row('n', 'なにぬねの'); row('h', 'はひふへほ'); row('b', 'ばびぶべぼ');
    row('p', 'ぱぴぷぺぽ'); row('m', 'まみむめも'); row('r', 'らりるれろ');
    var one = { ya: 'や', yu: 'ゆ', yo: 'よ', wa: 'わ', wo: 'を', shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ',
      sha: 'しゃ', shu: 'しゅ', sho: 'しょ', she: 'しぇ', cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', che: 'ちぇ',
      ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
      wi: 'うぃ', we: 'うぇ', va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ' };
    var k;
    for (k in one) if (one.hasOwnProperty(k)) R2K[k] = one[k];
    var ys = { ky: 'き', gy: 'ぎ', ny: 'に', hy: 'ひ', by: 'び', py: 'ぴ', my: 'み', ry: 'り' };
    for (k in ys) if (ys.hasOwnProperty(k)) { R2K[k + 'a'] = ys[k] + 'ゃ'; R2K[k + 'u'] = ys[k] + 'ゅ'; R2K[k + 'o'] = ys[k] + 'ょ'; }
  })();
  function romajiToHangul(rm) {
    var s = String(rm == null ? '' : rm).toLowerCase()
      .replace(/[āâ]/g, 'a').replace(/[īî]/g, 'ii').replace(/[ūû]/g, 'u').replace(/[ēê]/g, 'e').replace(/[ōô]/g, 'o')
      .replace(/([a-z0-9])-(?=[a-z])/g, '$1');
    var out = '', i = 0, m, n;
    while (i < s.length) {
      var c = s.charAt(i);
      if (c < 'a' || c > 'z') { if (c !== "'") out += c; i++; continue; }
      if ('aiueo'.indexOf(c) < 0 && c !== 'n' && (s.charAt(i + 1) === c || s.substr(i, 3) === 'tch')) { out += 'っ'; i++; continue; }   // 겹자음 → 촉음
      m = '';
      for (n = 3; n >= 1; n--) { if (R2K[s.substr(i, n)]) { m = s.substr(i, n); break; } }
      if (m) { out += R2K[m]; i += m.length; continue; }
      if (c === 'n' || (c === 'm' && 'bpm'.indexOf(s.charAt(i + 1)) >= 0)) { out += 'ん'; i++; continue; }
      out += c; i++;
    }
    var h = kanaToHangul(out);
    if (/[a-z]/.test(h)) return '';       // 못 바꾼 로마자가 남으면 쓰지 않는다
    // 띄어 나온 조사(와·오·가·니·데·노·모·토·에·카)는 앞말에 붙인다: '샤신 오' → '샤신오'
    return h.replace(/([가-힣]) (와|오|가|니|데|노|모|토|에|카)(?=[ ?.!,]|$)/g, '$1$2');
  }
  App.kanaToHangul = kanaToHangul;       // 시험용
  App.romajiToHangul = romajiToHangul;   // 시험용

  function hasHangul(s) { return /[가-힣]/.test(s || ''); }
  function hasKanji(s) { return /[㐀-鿿豈-﫿々〆]/.test(s || ''); }
  function isRough(p) { return hasKanji(p) || /[0-9０-９]/.test(p || ''); }
  var NOTE_ROUGH = '한자·숫자는 🔊 듣기로 확인하세요.';
  var NOTE_AUTO = '자동으로 만든 읽는 법이에요. 🔊 듣기와 다르면 소리를 따라 하세요.';
  /* 읽는 법 정하기: ① 서버·카드가 준 발음 ② 구글이 준 로마자 ③ 가나→한글 변환 */
  function pronFor(ja, given, romaji) {
    if (given && hasHangul(given)) return { text: given, auto: false, rough: false };
    var r = romaji ? romajiToHangul(romaji) : '';
    if (r && hasHangul(r)) return { text: r, auto: true, rough: isRough(r) };
    var k = kanaToHangul(ja);
    return { text: hasHangul(k) ? k : '', auto: true, rough: isRough(k) || !hasHangul(k) };
  }
  function sizeCls(t) { var n = String(t || '').length; return n > 26 ? ' l3' : (n > 14 ? ' l2' : ''); }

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
      if (to === 'ja' && !/[぀-ヿ一-鿿]/.test(t)) throw new Error('not ja');
      return { translation: t, pron: '', via: 'mymemory' };
    });
  }
  /* 구글 무료 주소: 번역 + 읽기(로마자). 마지막 줄 [null, null, 번역문 읽기, 원문 읽기] */
  function gtxCall(text, from, to) {
    var q = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&dt=rm&sl=' + from + '&tl=' + to + '&q=' + encodeURIComponent(text);
    return fetchT(q, {}, 8000).then(function (r) {
      if (!r.ok) throw new Error('gtx ' + r.status);
      return r.json();
    }).then(function (j) {
      var rows = (j && j[0]) || [], t = '', tgtRm = '', srcRm = '';
      for (var i = 0; i < rows.length; i++) {
        var x = rows[i];
        if (!x) continue;
        if (x[0]) t += x[0];
        else { if (typeof x[2] === 'string') tgtRm = x[2]; if (typeof x[3] === 'string') srcRm = x[3]; }
      }
      return { text: t.trim(), tgtRm: tgtRm, srcRm: srcRm };
    });
  }
  function viaGoogle(text, from, to) {
    return gtxCall(text, from, to).then(function (g) {
      if (!g.text) throw new Error('empty');
      return { translation: g.text, pron: '', romaji: to === 'ja' ? g.tgtRm : '', via: 'google' };
    });
  }
  /* 일본어 문장의 읽기(로마자)만 받아 오기 — 한자가 섞여 읽는 법을 못 만들 때 */
  function romajiOf(ja) {
    return gtxCall(ja, 'ja', 'ko').then(function (g) {
      if (!g.srcRm) throw new Error('no rm');
      return g.srcRm;
    });
  }
  function translate(text, from, to) {
    var url = aiUrl();
    if (url) {
      // 서버 응답: { translation, pron(일본어일 때 한글 발음), remaining }
      return fetchT(url, {
        method: 'POST',
        headers: aiHeaders(),
        body: JSON.stringify({ mode: 'text', text: text, from: from, to: to })
      }, 15000).then(function (r) {
        if (!r.ok) throw new Error('worker ' + r.status);
        return r.json();
      }).then(function (j) {
        if (!j || !j.translation) throw new Error('empty');
        return { translation: String(j.translation), pron: typeof j.pron === 'string' ? j.pron : '', via: 'ai' };
      }).catch(function () { return viaMyMemory(text, from, to); })
        .catch(function () { return viaGoogle(text, from, to); });
    }
    return viaMyMemory(text, from, to).catch(function () { return viaGoogle(text, from, to); });
  }

  /* 전체 화면으로 보여주기. pron(읽는 법)은 있으면 파란 큰 글씨로 */
  function showFull(text, sub, sayLang, pron) {
    var old = document.querySelector('.fk-talk-full');
    if (old && old._close) old._close(); else if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'fk-talk-full';
    var isJa = (sayLang && sayLang.indexOf('ja') === 0) || /[぀-ヿ]/.test(text || '');
    el.innerHTML = '<div class="in"><div class="t' + sizeCls(text) + '"' + (isJa ? ' lang="ja"' : '') + '>' + esc(text) + '</div>' +
      (pron ? '<div class="p">' + esc(pron) + '</div>' : '') +
      (sub ? '<div class="s">' + esc(sub) + '</div>' : '') +
      (sayLang ? '<button class="btn big" type="button" data-replay="1" style="margin-top:20px;min-width:240px;font-size:24px">🔊 다시 듣기</button>' +
        '<div class="fk-talk-snd snd"></div>' : '') +
      '<button class="btn primary big" type="button" data-close="1">닫기</button></div>';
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

  /* 카드 목록: phrases50.js의 50개 + App.data.phrases 중 겹치지 않는 것 */
  function normKey(s) { return String(s == null ? '' : s).replace(/[\s　。、．.，,？?！!・~〜·\/]/g, '').toLowerCase(); }
  function buildCards() {
    var out = [], seen = {};
    function add(p, defCat) {
      if (!p || !p.ja || !p.ko) return;
      var kj = 'j' + normKey(p.ja), kk = 'k' + normKey(p.ko);
      if (seen[kj] || seen[kk]) return;
      seen[kj] = 1; seen[kk] = 1;
      out.push({ cat: String(p.cat || defCat), ko: String(p.ko), ja: String(p.ja), pron: String(p.pron || '') });
    }
    var base = Array.isArray(window.FK_PHRASES50) ? window.FK_PHRASES50 : [];
    var extra = (App.data && Array.isArray(App.data.phrases)) ? App.data.phrases : [];
    var i;
    for (i = 0; i < base.length; i++) add(base[i], '그 밖에');
    for (i = 0; i < extra.length; i++) add(extra[i], base.length ? '그 밖에' : '자주 쓰는 말');
    return out;
  }

  var netBound = false;
  function setOffBand(on) {
    var el = document.getElementById('fk-talk-off');
    if (el) el.className = 'fk-talk-off' + (on ? ' show' : '');
  }

  function render() {
    var root = document.getElementById('tab-talk');
    if (!root) return;
    injectCss();
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var cards = buildCards();
    var hasBase = Array.isArray(window.FK_PHRASES50) && window.FK_PHRASES50.length > 0;
    var cats = [], ci;
    for (ci = 0; ci < cards.length; ci++) if (cats.indexOf(cards[ci].cat) < 0) cats.push(cards[ci].cat);
    var curCat = '전체';

    var h = '<div class="fk-talk-wrap">';
    if (isWebView()) {
      h += '<div class="fk-talk-wv" id="fk-talk-wv">⚠️ <b>카톡(앱 안) 화면에서는 말하기·소리가 안 될 수 있어요.</b><br>크롬으로 열어 주세요.' +
        '<a class="btn primary" id="fk-talk-wv-chrome" href="' + esc(chromeIntentUrl()) + '">크롬으로 열기</a>' +
        '<div class="muted" style="font-size:16px;margin-top:6px">안 열리면: 오른쪽 위 ⋮ → <b>다른 브라우저로 열기</b></div></div>';
    }
    if (SR) {
      h += '<div class="fk-talk-mic">' +
        '<button class="btn primary big" type="button" data-dir="ko">🎤 한국어로 말하기 → 일본어</button>' +
        '<button class="btn big" type="button" data-dir="ja">🎤 <span lang="ja">日本語で話す</span> → 한국어</button>' +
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

    // 인터넷 없음 띠 + 자주 쓰는 말 (오프라인 카드)
    h += '<div class="fk-talk-off' + (navigator.onLine === false ? ' show' : '') + '" id="fk-talk-off" role="status">' +
      '📵 인터넷이 없어요. 아래 카드에서 골라 보여 주세요</div>';
    h += '<div class="fk-talk-h" id="fk-talk-cards-h">💬 자주 쓰는 말' + (hasBase ? ' ' + cards.length : '') +
      ' <span class="muted" style="font-size:15px">(인터넷 없어도 됨)</span></div>';
    if (cats.length > 1) {
      h += '<div class="fk-talk-chips" id="fk-talk-chips"><button type="button" class="chip on" data-cat="전체">전체</button>';
      for (ci = 0; ci < cats.length; ci++) h += '<button type="button" class="chip" data-cat="' + esc(cats[ci]) + '">' + esc(cats[ci]) + '</button>';
      h += '</div>';
    }
    h += '<div class="fk-talk-phrases" id="fk-talk-phrases"></div></div>';
    root.innerHTML = h;

    var resEl = root.querySelector('#fk-talk-result');
    var liveEl = root.querySelector('.fk-talk-live');
    var txt = root.querySelector('#fk-talk-text');
    var listEl = root.querySelector('#fk-talk-phrases');
    var offEl = root.querySelector('#fk-talk-off');
    var resSeq = 0;

    function scrollTo(el) { try { if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }

    if (!netBound) {
      netBound = true;
      window.addEventListener('offline', function () { setOffBand(true); });
      window.addEventListener('online', function () { setOffBand(false); });
    }
    function goCards() { setOffBand(true); scrollTo(offEl); }

    /* 읽는 법 칸 HTML. 한자가 남으면 구글 읽기로 한 번 더 채운다(fillPron) */
    function pronHtml(p) {
      return '<div class="fk-talk-pronlab">읽는 법</div>' +
        '<div class="fk-talk-pron" data-pron="1">' + esc(p.text || '…') + '</div>' +
        '<div class="fk-talk-note" data-note="1">' + (p.rough ? NOTE_ROUGH : (p.auto ? NOTE_AUTO : '')) + '</div>';
    }
    function fillPron(box, ja, p, onDone) {
      if (!p.auto || !p.rough || navigator.onLine === false) return;
      var seq = resSeq;
      romajiOf(ja).then(function (rm) {
        var t = romajiToHangul(rm);
        if (!t || !hasHangul(t) || seq !== resSeq) return;
        var pe = box.querySelector('[data-pron]'), ne = box.querySelector('[data-note]');
        if (pe) pe.textContent = t;
        if (ne) ne.textContent = isRough(t) ? NOTE_ROUGH : NOTE_AUTO;
        if (onDone) onDone(t);
      }).catch(function () {});
    }

    function showResult(src, from, res) {
      resSeq++;
      resEl.classList.add('show');
      if (from === 'ko') {
        var p = pronFor(res.translation, res.pron, res.romaji);
        var curPron = p.text;
        resEl.innerHTML =
          '<div class="fk-talk-small">🇰🇷 ' + esc(src) + '</div>' +
          '<div class="fk-talk-huge' + sizeCls(res.translation) + '" lang="ja" id="fk-talk-ja">' + esc(res.translation) + '</div>' +
          pronHtml(p) +
          (res.via === 'card' ? '<div class="fk-talk-note">📦 인터넷 없이 카드에서 찾았어요.</div>' : '') +
          '<div class="fk-talk-snd" id="fk-talk-snd"></div>' +
          '<button class="btn fk-talk-replay" type="button" data-act="again">🔊 다시 듣기</button>' +
          '<div class="fk-talk-row">' +
          '<button class="btn primary" type="button" data-act="show">전체 화면으로 보여주기</button></div>';
        var sndBox = resEl.querySelector('#fk-talk-snd');
        speakInto(sndBox, res.translation, 'ja-JP');
        resEl.querySelector('[data-act=again]').onclick = function () { unlock(); speakInto(sndBox, res.translation, 'ja-JP'); };
        resEl.querySelector('[data-act=show]').onclick = function () { showFull(res.translation, src, 'ja-JP', curPron); };
        fillPron(resEl, res.translation, p, function (t) { curPron = t; });
      } else {
        resEl.innerHTML =
          '<div class="fk-talk-huge' + sizeCls(res.translation) + '">' + esc(res.translation) + '</div>' +
          '<div class="fk-talk-small" lang="ja">🇯🇵 ' + esc(src) + '</div>' +
          '<div class="fk-talk-snd" id="fk-talk-snd"></div>' +
          '<button class="btn fk-talk-replay" type="button" data-act="again">🔊 한국어로 듣기</button>';
        var sndKo = resEl.querySelector('#fk-talk-snd');
        speakInto(sndKo, res.translation, 'ko-KR');   // 일본어 → 한국어도 바로 읽어 준다
        resEl.querySelector('[data-act=again]').onclick = function () { unlock(); speakInto(sndKo, res.translation, 'ko-KR'); };
      }
      scrollTo(resEl);
    }

    /* 인터넷이 없을 때: 쓴 말이 카드와 같으면 카드로 바로 보여 준다 */
    function findCard(text, from) {
      var k = normKey(text);
      if (!k) return null;
      for (var i = 0; i < cards.length; i++) {
        if (normKey(from === 'ko' ? cards[i].ko : cards[i].ja) === k) return cards[i];
      }
      return null;
    }

    function showFail(src, from) {
      var to = from === 'ko' ? 'ja' : 'ko';
      var off = navigator.onLine === false;
      var c = findCard(src, from);
      if (c) {
        if (off) setOffBand(true);
        if (from === 'ko') showResult(src, 'ko', { translation: c.ja, pron: c.pron, via: 'card' });
        else showResult(src, 'ja', { translation: c.ko, pron: '', via: 'card' });
        return;
      }
      resSeq++;
      resEl.classList.add('show');
      resEl.innerHTML = '<div class="fk-talk-err">' +
        (off ? '인터넷이 없어요. 아래 카드에서 골라 보여 주세요.' : '번역이 안 됐어요. 인터넷이 약하면 아래 카드에서 골라 보여 주세요.') +
        '</div><div class="fk-talk-small" style="margin-top:8px">' + esc(src) + '</div>' +
        '<div class="fk-talk-row"><button class="btn primary" type="button" data-act="cards">👇 카드에서 고르기</button>' +
        (off ? '' : '<a class="btn" target="_blank" rel="noopener" href="' + esc(gtUrl(src, from, to)) + '">구글 번역에서 열기</a>') + '</div>';
      resEl.querySelector('[data-act=cards]').onclick = goCards;
      // 띠를 보이고 카드 쪽으로 내려간다
      goCards();
    }

    function doTranslate(text, from) {
      text = (text || '').trim();
      if (!text) { toast('먼저 말하거나 써 주세요'); return; }
      var to = from === 'ko' ? 'ja' : 'ko';
      resEl.classList.add('show');
      resEl.innerHTML = '<div class="fk-talk-small">' + esc(text) + '</div><div class="muted" style="font-size:20px">번역 중…</div>';
      if (navigator.onLine === false) { showFail(text, from); return; }
      translate(text, from, to).then(function (r) { setOffBand(false); showResult(text, from, r); })
        .catch(function () { showFail(text, from); });
    }
    App.talkTranslate = doTranslate; // 다른 곳에서 쓰거나 시험용

    root.querySelector('#fk-talk-go-ko').onclick = function () { unlock(); doTranslate(txt.value, 'ko'); };
    root.querySelector('#fk-talk-go-ja').onclick = function () { unlock(); doTranslate(txt.value, 'ja'); };

    // 음성 인식 (v3: 최종 결과가 안 와도 마지막 들은 말로 번역, 실패는 크게 안내)
    function recFail(msg, extra) {
      resSeq++;
      resEl.classList.add('show');
      resEl.innerHTML = '<div class="fk-talk-err" style="font-size:21px"><b>' + msg + '</b>' + (extra ? '<br>' + extra : '') +
        '</div><div class="muted" style="margin-top:8px;font-size:17px">또는 아래 입력칸에 써서 번역하거나, 자주 쓰는 말 카드를 눌러 주세요.</div>';
      scrollTo(resEl);
    }
    if (SR) {
      var rec = null;
      root.querySelectorAll('.fk-talk-mic .btn').forEach(function (b) {
        var label = b.innerHTML;
        b.onclick = function () {
          var dir = b.getAttribute('data-dir');
          if (rec) { var r0 = rec; try { r0.stop(); } catch (e) {} if (r0._forceEnd) setTimeout(r0._forceEnd, 2500); return; }
          // 버튼 누름(사용자 동작) 안에서 소리 엔진을 깨워 둔다 → 번역 뒤 자동 재생이 막히지 않음
          unlock();
          var finalText = '', lastInterim = '', errCode = '', ended = false;
          var me = new SR();
          rec = me;
          me.lang = dir === 'ko' ? 'ko-KR' : 'ja-JP';
          me.interimResults = true;
          me.continuous = false;
          me.maxAlternatives = 1;
          b.classList.add('fk-talk-listening');
          b.innerHTML = dir === 'ko' ? '🎙️ 듣는 중… (말 끝나면 누르기)'
            : '🎙️ <span lang="ja">聞いています…</span> 일본어 듣는 중 <span lang="ja">(終わったら押す)</span>';
          liveEl.textContent = '';
          me.onresult = function (ev) {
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
            b.innerHTML = label;
            var t = (finalText || lastInterim || '').trim();
            App.lastRec = { text: t, error: errCode, final: !!finalText, dir: dir };
            if (t) { txt.value = t; doTranslate(t, dir); return; }
            if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
              recFail('🎙️ 마이크를 쓸 수 없어요',
                isWebView() ? '카톡 안 화면에서는 마이크가 안 돼요. 위의 <b>[크롬으로 열기]</b>를 눌러 주세요.'
                  : '주소창 왼쪽 자물쇠 → 권한 → <b>마이크 허용</b>을 켜 주세요.');
            } else if (errCode === 'network') {
              recFail('📶 음성 인식에 인터넷이 필요해요', '와이파이·데이터를 확인해 주세요. 인터넷이 없으면 아래 카드를 쓰세요.');
              goCards();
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
            b.classList.remove('fk-talk-listening'); b.innerHTML = label;
            recFail('🎙️ 음성 인식을 시작하지 못했어요', isWebView() ? '크롬으로 열어 주세요.' : '잠시 뒤 다시 눌러 주세요.');
          }
        };
      });
    }

    // 자주 쓰는 말 카드: 분류 칩으로 거르고, 누르면 그 자리에서 크게 펼친다
    function closeDetail() {
      var d = listEl.querySelector('.fk-talk-det');
      if (d) d.parentNode.removeChild(d);
      var on = listEl.querySelector('.fk-talk-ph.on');
      if (on) on.classList.remove('on');
    }
    function openCard(btn, p) {
      var wasOn = btn.classList.contains('on');
      closeDetail();
      if (wasOn) return;                       // 같은 카드를 다시 누르면 접는다
      unlock();
      btn.classList.add('on');
      var pr = pronFor(p.ja, p.pron, '');
      var d = document.createElement('div');
      d.className = 'fk-talk-det';
      d.innerHTML = '<div class="fk-talk-small">' + esc(p.ko) + '</div>' +
        '<div class="fk-talk-huge' + sizeCls(p.ja) + '" lang="ja">' + esc(p.ja) + '</div>' +
        pronHtml(pr) +
        '<div class="fk-talk-snd"></div>' +
        '<div class="fk-talk-row">' +
        '<button class="btn" type="button" data-act="say">🔊 듣기</button>' +
        '<button class="btn primary" type="button" data-act="show">전체 화면으로 보여주기</button></div>';
      btn.parentNode.insertBefore(d, btn.nextSibling);
      var snd = d.querySelector('.fk-talk-snd');
      d.querySelector('[data-act=say]').onclick = function () { unlock(); speakInto(snd, p.ja, 'ja-JP'); };
      d.querySelector('[data-act=show]').onclick = function () {
        unlock();
        var full = showFull(p.ja, p.ko, 'ja-JP', pr.text);
        speakInto(full && full._snd, p.ja, 'ja-JP');
      };
      speakInto(snd, p.ja, 'ja-JP');
      try { if (btn.scrollIntoView) btn.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    }
    function drawCards() {
      var s = '', n = 0;
      for (var i = 0; i < cards.length; i++) {
        var p = cards[i];
        if (curCat !== '전체' && p.cat !== curCat) continue;
        n++;
        s += '<button type="button" class="fk-talk-ph" data-i="' + i + '">' +
          (curCat === '전체' && cats.length > 1 ? '<div class="ct">' + esc(p.cat) + '</div>' : '') +
          '<div class="ko">' + esc(p.ko) + '</div>' +
          '<div class="ja" lang="ja">' + esc(p.ja) + '</div>' +
          '<div class="pr">' + esc(p.pron || kanaToHangul(p.ja)) + '</div></button>';
      }
      if (!n) s = '<div class="muted">자주 쓰는 말이 아직 없어요.</div>';
      listEl.innerHTML = s;
      listEl.querySelectorAll('.fk-talk-ph').forEach(function (b) {
        b.onclick = function () {
          var p = cards[+b.getAttribute('data-i')];
          if (p) openCard(b, p);
        };
      });
    }
    drawCards();
    var chipBox = root.querySelector('#fk-talk-chips');
    if (chipBox) chipBox.querySelectorAll('.chip').forEach(function (cb) {
      cb.onclick = function () {
        curCat = cb.getAttribute('data-cat');
        chipBox.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === cb); });
        drawCards();
      };
    });
    App.talkCards = cards;   // 시험용: 합쳐진 카드 목록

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
        var op = o.pron || kanaToHangul(o.ja);
        h += '<div class="fk-talk-h">🗣️ 이렇게 주문하세요</div>' +
          '<div class="fk-talk-big" lang="ja" style="font-size:30px">' + esc(o.ja) + '</div>' +
          (hasHangul(op) ? '<div class="fk-talk-pron">' + esc(op) + '</div>' : '') +
          (o.ko ? '<div class="fk-talk-small">' + esc(o.ko) + '</div>' : '') +
          '<div class="fk-talk-row"><button class="btn" type="button" data-say="' + esc(o.ja) + '">🔊 듣기</button>' +
          '<button class="btn primary" type="button" data-show="' + esc(o.ja) + '" data-pron="' + esc(hasHangul(op) ? op : '') + '">보여주기</button></div>';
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
    out.querySelectorAll('[data-show]').forEach(function (b) {
      b.onclick = function () { showFull(b.getAttribute('data-show'), '', '', b.getAttribute('data-pron') || ''); };
    });
  }

  if (typeof App.on === 'function') App.on('ready', render);
  else document.addEventListener('DOMContentLoaded', function () { if (typeof App.on === 'function') App.on('ready', render); });
})();
