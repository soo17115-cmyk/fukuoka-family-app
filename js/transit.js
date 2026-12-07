/* transit.js — 대중교통 정리(노선·환승·시간·요금·IC·JR 패스) + 구글맵/NAVITIME/Jorudan 연결
   공개 파일: 숙소 이름·주소·전화는 넣지 않는다. '숙소 근처역'은 화면에서 App.data.hotel로 계산한다.
   요금은 2026-12-07 공식 사이트 확인값. 확인 못 한 값은 null + '확인 필요'.
   제공: App.transitInfoHtml(dest), App.transitLinks(dest), App.openTransitSheet(dest), App.renderTransitList(el) */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  var CHECKED = '2026-12-07';

  /* ---------- 출처 ---------- */
  var S = {
    subway: 'https://subway.city.fukuoka.lg.jp/fare/futuken/',
    airportSubway: 'https://www.fukuoka-airport.jp/access/subway.html',
    airportShuttle: 'https://www.fukuoka-airport.jp/access/bus2.html',
    akeito: 'https://www.nishitetsu.jp/bus/rosen/akeito/',
    nishiFare: 'https://www.nishitetsu.jp/train/2026_unchin-kaitei-ninka/',
    nishiFarePdf: 'http://nishitetsu.jp/userfiles/page_contents/cfc1e21c413e84e9744f997466ff2d5e.pdf',
    tower: 'https://www.fukuokatower.co.jp/access/',
    jik: 'https://jik.nishitetsu.jp/',
    pass: 'https://www.jrkyushu.co.jp/korean/railpass/railpass.html',
    jrGuide: 'https://www.jrkyushu.co.jp/railway/kaitei/pdf/241217_unchinkaitei_guidebook.pdf',
    jrKaitei: 'https://www.jrkyushu.co.jp/railway/kaitei/',
    kamenoi: 'https://kamenoibus.com/scheduled_howto/',
    kamenoiFare: 'https://kamenoibus.com/scheduled/',
    nagaden: 'https://www.naga-den.com/pages/10/'
  };

  /* ---------- 위치 점 ---------- */
  var P = {
    airport: { lat: 33.58482, lng: 130.44429 },
    nakasu: { lat: 33.59473, lng: 130.40641 },
    tenjin: { lat: 33.59126, lng: 130.39863 },
    nishiTenjin: { lat: 33.58925, lng: 130.39942 },
    hakata: { lat: 33.59, lng: 130.42101 },
    dazaifu: { lat: 33.52131, lng: 130.53526 },
    dazaifuSt: { lat: 33.51849, lng: 130.53116 },
    ohori: { lat: 33.5894, lng: 130.37395 },
    ohoriSt: { lat: 33.59011, lng: 130.37876 },
    tower: { lat: 33.59327, lng: 130.35149 },
    momochi: { lat: 33.59487, lng: 130.35078 },
    beppu: { lat: 33.279616, lng: 131.500307 },
    kannawa: { lat: 33.31683, lng: 131.46873 },
    yufuin: { lat: 33.26261, lng: 131.35513 },
    nagasaki: { lat: 32.75239, lng: 129.86892 },
    canal: { lat: 33.58967, lng: 130.41114 }
  };
  function pt(p, r) { return { lat: p.lat, lng: p.lng, r: r }; }

  /* ---------- 구간 데이터 ----------
     fare.parts: [{label, a(어른 엔), c(아이 엔)}] — null이면 '확인 필요'
     to: 목적지 맞추기(좌표 반경 m / 이름 낱말), from: 지금 위치가 여기면 먼저 보여 줌 */
  var SEGS = [
    {
      id: 'air-in', day: '12/21', icon: '✈️',
      title: '공항(국제선) → 나카스카와바타역',
      route: [
        '국제선 1층 도착 로비 → 밖 버스 5번 승강장에서 무료 연락버스(国内線 連絡バス)',
        '국내선 쪽 지하철 1A·1B 출입구로 내려가기',
        '지하철 공항선 福岡空港역(출발역) → 中洲川端역 4정거장'
      ],
      transfer: '국내선 터미널(연락버스 → 지하철)',
      time: '약 30분 (연락버스 10~15분 + 지하철 약 9분)',
      fare: { parts: [{ label: '지하철 福岡空港→中洲川端 (2구간)', a: 260, c: 130 }, { label: '공항 연락버스', a: 0, c: 0 }] },
      ic: '지하철: 하야카켄·nimoca·SUGOCA·Suica 등 일본 교통카드, 터치 결제 신용카드 가능. 연락버스는 무료.',
      jr: '해당 없음 (지하철)',
      note: '일정표는 이날 점보 택시로 가는 계획이에요. 짐이 적으면 이 길이 가장 싸요.',
      need: ['연락버스 걸리는 시간(10~15분)은 공식 본문에서 직접 못 봄'],
      src: [S.subway, S.airportSubway, S.airportShuttle],
      to: { pts: [pt(P.nakasu, 400)], hotel: true }, from: [pt(P.airport, 2500)], fromOnly: true
    },
    {
      id: 'nk-tenjin', day: '12/21', icon: '🚇',
      title: '나카스카와바타 → 텐진 (지하철)',
      route: ['지하철 공항선 中洲川端역 → 天神역 1정거장 (姪浜 방면)'],
      transfer: '없음',
      time: '약 2분 (1정거장)',
      fare: { parts: [{ label: '지하철 1구간', a: 210, c: 110 }] },
      ic: '하야카켄·nimoca·SUGOCA·Suica 등 교통카드, 터치 결제 신용카드 가능 (카드 1장에 1명)',
      jr: '해당 없음 (지하철)',
      note: '걸어서도 갈 수 있는 거리예요(약 15분).',
      need: [],
      src: [S.subway],
      to: { pts: [pt(P.tenjin, 450), pt(P.nishiTenjin, 300), pt(P.nakasu, 200)], kw: ['텐진', '天神', '中洲川端'] }
    },
    {
      id: 'hakata-tenjin', day: '', icon: '🚇',
      title: '하카타역 → 텐진 (지하철)',
      route: ['지하철 공항선 博多역 → 天神역 3정거장 (姪浜 방면, 祇園·中洲川端 지나서)'],
      transfer: '없음',
      time: '약 5분 (3정거장)',
      fare: { parts: [{ label: '지하철 1구간', a: 210, c: 110 }] },
      ic: '교통카드·터치 결제 신용카드 가능',
      jr: '해당 없음 (지하철)',
      note: '',
      need: ['걸리는 분 수는 정거장 수로 잡은 대략 값'],
      src: [S.subway],
      to: { pts: [pt(P.tenjin, 450), pt(P.nishiTenjin, 300)], kw: ['텐진', '天神'] }, from: [pt(P.hakata, 700)], fromOnly: true
    },
    {
      id: 'nk-hakata', day: '12/22·12/23', icon: '🚇',
      title: '나카스카와바타 → 하카타역 (지하철)',
      route: ['지하철 공항선 中洲川端역 → 博多역 2정거장 (福岡空港행)', '이 역에는 하코자키선(貝塚행) 승강장도 있어요. 「空港線・福岡空港」 표지를 따라가세요.'],
      transfer: '없음',
      time: '약 4분 (2정거장)',
      fare: { parts: [{ label: '지하철 1구간', a: 210, c: 110 }] },
      ic: '교통카드·터치 결제 신용카드 가능',
      jr: '해당 없음 (지하철). 이른 아침(06:30·07:50)은 일정표대로 택시가 편해요.',
      note: '',
      need: [],
      src: [S.subway],
      to: { pts: [pt(P.hakata, 450)], kw: ['하카타역', '博多駅', '아뮤플라자', 'KITTE'] }
    },
    {
      id: 'dazaifu', day: '12/21', icon: '⛩️',
      title: '나카스카와바타 → 다자이후 (지하철 + 니시테츠)',
      route: [
        '지하철 공항선 中洲川端 → 天神 1정거장',
        '지하상가 따라 니시테츠 후쿠오카(텐진)역(西鉄福岡(天神))까지 걷기 약 7분',
        '니시테츠 天神大牟田線 특급·급행 → 西鉄二日市역',
        '西鉄二日市에서 太宰府線으로 갈아타 종점 太宰府역',
        '역 앞 참배길을 따라 텐만구까지 걷기'
      ],
      transfer: '天神(지하철→니시테츠, 걸어서) · 西鉄二日市(다자이후선)',
      time: '약 50분 (니시테츠 구간 약 30분)',
      fare: { parts: [{ label: '지하철 中洲川端→天神', a: 210, c: 110 }, { label: '니시테츠 天神→太宰府', a: 480, c: 240 }] },
      ic: '지하철·니시테츠 모두 nimoca·하야카켄·SUGOCA 등 교통카드 가능',
      jr: '해당 없음 (니시테츠는 JR 패스 안 됨)',
      note: '니시테츠 전철 요금은 2026-04-01에 올랐어요(옛 블로그의 ¥420은 틀린 값).',
      need: ['니시테츠 걸리는 시간·갈아타기 횟수는 열차마다 다름 (공식 시간표에서 확인 못 함)'],
      src: [S.nishiFare, S.nishiFarePdf, S.subway],
      to: { pts: [pt(P.dazaifu, 900), pt(P.dazaifuSt, 500)], kw: ['다자이후', '太宰府'] }
    },
    {
      id: 'dazaifu-ohori', day: '12/21', icon: '🌳',
      title: '다자이후 → 오호리 공원 (니시테츠 + 지하철)',
      route: [
        '니시테츠 太宰府역 → 西鉄二日市 갈아타기 → 西鉄福岡(天神)역',
        '지하상가 따라 지하철 天神역까지 걷기 약 7분',
        '지하철 공항선 天神 → 大濠公園 2정거장 (姪浜 방면)'
      ],
      transfer: '西鉄二日市 · 天神(니시테츠→지하철, 걸어서)',
      time: '약 55분 (일정표 기준)',
      fare: { parts: [{ label: '니시테츠 太宰府→天神', a: 480, c: 240 }, { label: '지하철 天神→大濠公園', a: 210, c: 110 }] },
      ic: '니시테츠·지하철 모두 교통카드 가능',
      jr: '해당 없음',
      note: '',
      need: [],
      src: [S.nishiFare, S.nishiFarePdf, S.subway],
      to: { pts: [pt(P.ohori, 800), pt(P.ohoriSt, 400)], kw: ['오호리', '大濠'] }, from: [pt(P.dazaifu, 3000)], fromOnly: true
    },
    {
      id: 'nk-ohori', day: '', icon: '🌳',
      title: '나카스카와바타 → 오호리코엔 (지하철)',
      route: ['지하철 공항선 中洲川端 → 大濠公園 3정거장 (天神·赤坂 지나서, 姪浜 방면)'],
      transfer: '없음',
      time: '약 6분 (3정거장)',
      fare: { parts: [{ label: '지하철 1구간', a: 210, c: 110 }] },
      ic: '교통카드·터치 결제 신용카드 가능',
      jr: '해당 없음',
      note: '',
      need: ['오호리코엔역 출구 번호는 현장 확인'],
      src: [S.subway],
      to: { pts: [pt(P.ohori, 800), pt(P.ohoriSt, 400)], kw: ['오호리', '大濠'] }
    },
    {
      id: 'tower', day: '12/21', icon: '🗼',
      title: '텐진 → 후쿠오카 타워·모모치 (버스)',
      route: [
        '텐진 버스센터 앞(天神バスセンター前) 1A 승강장',
        '니시테츠 버스 W1 또는 302번',
        '「TNC放送会館前」 또는 「福岡タワー南口」에서 내리기 (모모치 해변은 타워 뒤쪽)'
      ],
      transfer: '없음 (오호리 공원에서는 일정표대로 택시 약 10분)',
      time: '버스 약 15분',
      fare: { parts: [{ label: '니시테츠 버스', a: 260, c: null }] },
      ic: '니시테츠 버스: nimoca·하야카켄 등 교통카드 가능. 터치 결제 신용카드는 이 노선 확인 필요',
      jr: '해당 없음',
      note: '하카타역에서 갈 때: 하카타 버스터미널 6번 승강장 306번, 약 25분.',
      need: ['버스 아이 요금', '버스 어른 ¥260은 니시테츠 운임 검색(다른 창 12-07 조회)값 — 이 창에서 공식 재확인 못 함', 'W1·302 터치 결제 여부'],
      src: [S.tower, S.jik],
      to: { pts: [pt(P.tower, 500), pt(P.momochi, 500)], kw: ['후쿠오카 타워', '福岡タワー', '모모치', 'ももち'] }
    },
    {
      id: 'tower-back', day: '12/21', icon: '🏠',
      title: '후쿠오카 타워 → 텐진 → 나카스카와바타 (버스 + 지하철)',
      route: [
        '「福岡タワー南口」에서 302·W1번 (텐진 방면, 약 20분)',
        '지하철 공항선 天神 → 中洲川端 1정거장 (福岡空港 방면)'
      ],
      transfer: '天神(버스→지하철)',
      time: '약 35분',
      fare: { parts: [{ label: '니시테츠 버스', a: 260, c: null }, { label: '지하철 1구간', a: 210, c: 110 }] },
      ic: '버스·지하철 모두 교통카드 가능',
      jr: '해당 없음',
      note: '일정표는 이때 택시(약 20분)로 숙소에 가요. 아이가 지치면 택시가 나아요.',
      need: ['버스 아이 요금'],
      src: [S.tower, S.subway],
      to: { pts: [pt(P.nakasu, 400)], hotel: true }, from: [pt(P.tower, 1500)], fromOnly: true
    },
    {
      id: 'sonic', day: '12/22', icon: '🚄',
      title: '하카타 → 벳푸 (JR 특급 소닉)',
      route: ['JR 博多역 → JR 別府역 특급 소닉(ソニック), 갈아타기 없음'],
      transfer: '없음',
      time: '약 2시간 22분 (일정표 소닉 3호 07:00→09:22)',
      fare: { pass: true, parts: [{ label: '패스 없이 표를 살 때 (승차권+지정석 특급권)', a: null, c: null }] },
      ic: '특급은 JR 패스로 타요 (교통카드로 특급권은 못 삼)',
      jr: '✅ JR 북큐슈 패스로 탐. 지정석은 하카타역 발매기에서 미리 뽑기 (패스로 지정석 6번까지 무료)',
      note: '',
      need: ['패스 없이 살 때 博多→別府 요금 (2025-04 JR 규슈 인상 뒤 값을 공식 표에서 못 찾음)', '열차 시각은 일정표 값 — JR 규슈 예약 사이트에서 다시 보기'],
      src: [S.pass, S.jrKaitei],
      to: { pts: [pt(P.beppu, 1500)], kw: ['JR 벳푸', 'JR別府', '벳푸역'] }
    },
    {
      id: 'beppu-kannawa', day: '12/22', icon: '♨️',
      title: '벳푸역 → 칸나와(지옥 순례)',
      route: ['JR 別府역 → 칸나와(鉄輪) 지옥 지역: 가메노이 버스 또는 택시'],
      transfer: '없음',
      time: '약 20~25분 (일정표 메모)',
      fare: { parts: [{ label: '가메노이 버스', a: null, c: null }] },
      ic: '확인 필요',
      jr: '해당 없음 (버스)',
      note: '4명이면 택시도 괜찮아요(일정표 메모 약 ¥2,500).',
      need: ['버스 노선 번호·요금·교통카드 사용 여부 (가메노이 버스 공식 운임표 PDF를 읽지 못함)'],
      src: [S.kamenoiFare],
      to: { pts: [pt(P.kannawa, 1500)], kw: ['지옥', '地獄', '칸나와', '鉄輪'] }
    },
    {
      id: 'beppu-yufuin', day: '12/22', icon: '🚌',
      title: '벳푸 → 유후인 (가메노이 버스 36번)',
      route: [
        'JR 別府역 서쪽 출구(西口) 1번 승강장 36번, 행선 「ロープウェイ城島・湯布院」',
        '칸나와에서 탈 때: 칸나와 버스센터에서 5번·7번으로 별부역에 가서 36번으로 갈아타기 (공식 안내)',
        '종점 「由布院駅前」 하차'
      ],
      transfer: '칸나와 출발이면 JR 別府역 西口',
      time: '확인 필요 (일정표 메모 50~60분)',
      fare: { parts: [{ label: '가메노이 버스', a: null, c: null }] },
      ic: '확인 필요',
      jr: '버스라 패스 안 됨. JR로 가면(別府→大分→由布院) 패스로 탈 수 있지만 시간은 확인 필요',
      note: '1~2시간에 1대라 시각을 미리 보세요. 일정표는 칸나와 12:50 출발.',
      need: ['요금 (일정표 메모 ¥940은 공식 확인 못 함)', '걸리는 시간', '칸나와에서 바로 가는 편이 있는지', '교통카드 사용 여부'],
      src: [S.kamenoi, S.kamenoiFare],
      to: { pts: [pt(P.yufuin, 2500)], kw: ['유후인', '由布院', '湯布院', '긴린코', '金鱗湖', '유노쓰보', '湯の坪'] }
    },
    {
      id: 'yufuin-hakata', day: '12/22', icon: '🚄',
      title: '유후인 → 하카타 (JR 특급 유후인노모리)',
      route: ['JR 由布院역 → JR 博多역 특급 유후인노모리(ゆふいんの森), 전 좌석 지정석, 갈아타기 없음'],
      transfer: '없음',
      time: '약 2시간 14분 (일정표 4호 15:56→18:10)',
      fare: { pass: true, parts: [{ label: '패스 없이 (승차권+지정석, 공식 할인표에서 계산)', a: 6130, c: null }] },
      ic: '특급은 JR 패스로 타요',
      jr: '✅ JR 북큐슈 패스로 탐. 전석 지정석이라 지정석 꼭 미리 받기 (패스로 6번까지 무료)',
      note: '놓치면 다음 편 17:17→19:27 (일정표 메모).',
      need: ['패스 없이 아이 요금', '열차 시각은 일정표 값'],
      src: [S.pass, S.jrGuide],
      to: { pts: [pt(P.hakata, 450)], kw: ['하카타역', '博多駅'] }, from: [pt(P.yufuin, 6000)], fromOnly: true
    },
    {
      id: 'kamome', day: '12/23', icon: '🚄',
      title: '하카타 → 나가사키 (릴레이 카모메 + 신칸센 카모메)',
      route: [
        'JR 博多역 → 武雄温泉역 특급 릴레이 카모메(リレーかもめ)',
        '武雄温泉역에서 니시큐슈 신칸센 카모메(かもめ)로 갈아타기',
        'JR 長崎역 하차'
      ],
      transfer: '武雄温泉 (특급 → 신칸센)',
      time: '약 1시간 42분 (일정표 9호 08:12→09:54)',
      fare: { pass: true, parts: [{ label: '패스 없이 (승차권+지정석, 공식 할인표에서 계산)', a: 6490, c: null }] },
      ic: '특급·신칸센은 JR 패스로 타요',
      jr: '✅ JR 북큐슈 패스로 탐. 릴레이 카모메+카모메 갈아타기는 지정석 1번으로 셈',
      note: '',
      need: ['패스 없이 아이 요금', '武雄温泉 갈아타기 승강장(같은 승강장 맞은편인지) 현장 확인', '열차 시각은 일정표 값'],
      src: [S.pass, S.jrGuide],
      to: { pts: [pt(P.nagasaki, 450)], kw: ['나가사키역', '長崎駅'] }
    },
    {
      id: 'kamome-back', day: '12/23', icon: '🚄',
      title: '나가사키 → 하카타 (카모메 + 릴레이 카모메)',
      route: ['JR 長崎역 → 武雄温泉역 신칸센 카모메', '武雄温泉에서 릴레이 카모메로 갈아타기', 'JR 博多역 하차'],
      transfer: '武雄温泉 (신칸센 → 특급)',
      time: '약 1시간 36분 (일정표 60호 20:20→21:56)',
      fare: { pass: true, parts: [{ label: '패스 없이 (승차권+지정석, 공식 할인표에서 계산)', a: 6490, c: null }] },
      ic: '특급·신칸센은 JR 패스로 타요',
      jr: '✅ JR 북큐슈 패스로 탐 (갈아타기 포함 지정석 1번)',
      note: '놓치면 다음 편 22:10→23:41 (일정표 메모).',
      need: ['패스 없이 아이 요금', '열차 시각은 일정표 값'],
      src: [S.pass, S.jrGuide],
      to: { pts: [pt(P.hakata, 450)], kw: ['하카타역', '博多駅'] }, from: [pt(P.nagasaki, 8000)], fromOnly: true
    },
    {
      id: 'nagasaki-tram', day: '12/23', icon: '🚋',
      title: '나가사키 노면전차 (역 ↔ 글로버 가든·평화공원·데지마)',
      route: [
        '長崎駅前 정류장에서 노면전차 (1회 요금 똑같음)',
        '글로버 가든(大浦天主堂下)은 갈아타기 필요 (일정표: 新地中華街에서 갈아타기)',
        '평화공원(平和公園)은 長崎駅前에서 북쪽 방면'
      ],
      transfer: '글로버 가든 방면은 1번 (갈아타는 정류장 현장 확인)',
      time: '글로버 가든 약 20분 · 평화공원 약 25분 (일정표 메모)',
      fare: { parts: [{ label: '노면전차 1회 (균일)', a: 150, c: 80 }] },
      ic: '전국 교통카드(nimoca·SUGOCA·Suica 등)와 터치 결제 신용카드(리플 표시) 가능. 캐시리스면 2구간 안 110엔/60엔',
      jr: '해당 없음 (JR 패스 안 됨)',
      note: '운전사 부족으로 줄어든 편이 있어요(2026-02 공지). 4명이 여러 번 타면 1일 승차권도 생각해 보세요.',
      need: ['갈아탈 때 요금(캐시리스만 갈아타기 할인)', '1일 승차권 값', '계통(노선) 번호'],
      src: [S.nagaden],
      to: {
        pts: [{ lat: 32.73337, lng: 129.86906, r: 500 }, { lat: 32.77694, lng: 129.86396, r: 700 }, { lat: 32.74366, lng: 129.87255, r: 400 }],
        kw: ['글로버', 'グラバー', '평화공원', '平和公園', '원폭', '原爆', '데지마', '出島']
      }
    },
    {
      id: 'canal', day: '12/24', icon: '🛍️',
      title: '캐널시티 하카타 (걸어서)',
      route: ['하카타역 하카타구치(博多口)에서 서쪽으로 걷기', '숙소 쪽에서는 가와바타 상점가(지붕 있는 시장 골목)를 따라 걷기'],
      transfer: '없음',
      time: '걸어서 (아래 거리 참고)',
      fare: { parts: [{ label: '걸어서', a: 0, c: 0 }] },
      ic: '필요 없음',
      jr: '해당 없음',
      note: '지하철은 갈아타야 해서 오히려 느려요.',
      walkTo: P.canal,
      need: [],
      src: [],
      to: { pts: [pt(P.canal, 300)], kw: ['캐널시티', 'キャナルシティ'] }
    },
    {
      id: 'hakata-airport-bus', day: '12/24', icon: '🚌',
      title: '하카타역 → 공항 국제선 (직행버스)',
      route: ['하카타역 지쿠시구치(筑紫口) 승강장에서 니시테츠 버스 「福岡空港国際線」행', '국제선 6·7번 승강장 도착'],
      transfer: '없음',
      time: '확인 필요 (일정표 메모 15~25분)',
      fare: { parts: [{ label: '버스 (교통카드·터치 결제면 ¥380)', a: 400, c: null }] },
      ic: '교통카드·터치 결제 신용카드 가능 (하카타역에서 탈 때·내릴 때 모두 대기)',
      jr: '해당 없음 (버스)',
      note: '2025-04-26부터 하카타 버스터미널이 아니라 지쿠시구치에서 타요.',
      need: ['아이 요금', '걸리는 시간·배차 간격(시간표 PDF)'],
      src: [S.akeito],
      to: { pts: [pt(P.airport, 1500)], kw: ['공항', '空港'] }, from: [pt(P.hakata, 1000)]
    },
    {
      id: 'nk-airport', day: '', icon: '✈️',
      title: '나카스카와바타 → 공항 국제선 (지하철 + 연락버스)',
      route: [
        '지하철 공항선 中洲川端 → 福岡空港(종점) 4정거장 (福岡空港행)',
        '1A·2A 출입구로 1층 → 연락버스 1번 승강장에서 무료 셔틀 (国際線 連絡バス)',
        '국제선 터미널 출발 로비'
      ],
      transfer: '국내선 터미널(지하철 → 무료 셔틀)',
      time: '약 30분 (지하철 약 9분 + 셔틀 10~15분)',
      fare: { parts: [{ label: '지하철 2구간', a: 260, c: 130 }, { label: '공항 연락버스', a: 0, c: 0 }] },
      ic: '지하철 교통카드·터치 결제 가능, 셔틀 무료',
      jr: '해당 없음',
      note: '',
      need: ['셔틀 걸리는 시간은 공식 본문에서 직접 못 봄'],
      src: [S.subway, S.airportSubway, S.airportShuttle],
      to: { pts: [pt(P.airport, 1500)], kw: ['공항', '空港'] }
    },
    {
      id: 'home', day: '', icon: '🏠',
      title: '숙소로 돌아가기 (지하철)',
      route: ['가까운 지하철역 → 공항선을 타고 中洲川端역에서 내리기', '中洲川端: 텐진에서 1정거장, 하카타에서 2정거장, 오호리코엔에서 3정거장, 공항에서 4정거장'],
      transfer: '나나쿠마선·하코자키선 역이면 天神·中洲川端 쪽에서 갈아타기',
      time: '시내 대부분 15~30분',
      fare: { parts: [{ label: '지하철 1~2구간', a: 210, c: 110, a2: 260, c2: 130 }] },
      ic: '교통카드·터치 결제 신용카드 가능',
      jr: '해당 없음',
      note: '밤늦거나 아이가 지치면 택시 화면을 기사에게 보여 주세요.',
      homeCard: true,
      need: [],
      src: [S.subway],
      to: { hotel: true }
    }
  ];
  var BY_ID = {};
  SEGS.forEach(function (s) { BY_ID[s.id] = s; });

  /* ---------- 공통 ---------- */
  function esc(s) { return App.esc ? App.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function D() { return App.data || {}; }
  function hasLoc(p) { return p && isFinite(+p.lat) && isFinite(+p.lng) && (+p.lat !== 0 || +p.lng !== 0); }
  function dist(a, b) {
    if (App.dist) return App.dist(a, b);
    var R = 6371000, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function walkMin(m) { return App.walkMin ? App.walkMin(m) : Math.max(1, Math.round(m / 70)); }
  function fmtDist(m) { return App.fmtDist ? App.fmtDist(m) : (m < 1000 ? Math.round(m) + 'm' : (m / 1000).toFixed(1) + 'km'); }
  function rate() {
    var v = NaN;
    try { v = parseFloat(localStorage.getItem('fk_rate')); } catch (e) {}
    if (!(v > 0)) v = +((D().rate || {}).krwPerJpy);
    return v > 0 ? v : 9.3;
  }
  function yen(n) { return '¥' + Number(n).toLocaleString('ko-KR'); }
  function won(n) { return '약 ' + (Math.round(n * rate() / 10) * 10).toLocaleString('ko-KR') + '원'; }
  function money(n) {
    if (n == null) return '<span class="fk-tr-need">확인 필요</span>';
    if (n === 0) return '무료';
    return '<b>' + yen(n) + '</b> <span class="fk-tr-won">(' + won(n) + ')</span>';
  }

  /* 역 목록에서 가장 가까운 지하철역 */
  function nearestStation(p, subwayOnly) {
    var best = null, bd = Infinity;
    (D().stations || []).forEach(function (s) {
      if (!hasLoc(s)) return;
      if (subwayOnly && !/공항선|하코자키선|나나쿠마선/.test(s.line || '')) return;
      var d = dist(p, s);
      if (d < bd) { bd = d; best = s; }
    });
    return best ? { st: best, d: bd } : null;
  }
  function homeStation() {
    var h = D().hotel;
    return hasLoc(h) ? nearestStation(h, true) : null;
  }

  /* ---------- 목적지 → 구간 고르기 ---------- */
  function matchTo(seg, dest) {
    var to = seg.to || {};
    if (to.hotel && hasLoc(D().hotel) && dist(D().hotel, dest) <= 300) return true;
    if (to.pts && to.pts.some(function (p) { return dist(p, dest) <= p.r; })) return true;
    var name = String(dest.name || '') + ' ' + String(dest.nameJa || '');
    if (to.kw && to.kw.some(function (k) { return name.indexOf(k) >= 0; })) {
      // 이름이 맞아도 좌표가 멀면(예: 나나쿠마선 '別府' 역) 넘김
      if (!to.pts) return true;
      return to.pts.some(function (p) { return dist(p, dest) <= Math.max(p.r * 4, 3000); });
    }
    return false;
  }
  function fromHere(seg) {
    if (!seg.from || !hasLoc(App.pos)) return false;
    return seg.from.some(function (p) { return dist(p, App.pos) <= p.r; });
  }
  function segsFor(dest) {
    if (!hasLoc(dest)) return [];
    var list = SEGS.filter(function (s) { return matchTo(s, dest); });
    var here = list.filter(fromHere);
    var normal = list.filter(function (s) { return !s.fromOnly; });
    var out = here.concat(normal.filter(function (s) { return here.indexOf(s) < 0; }));
    return out.slice(0, 2);
  }

  /* ---------- 카드 HTML ---------- */
  function fareRows(seg) {
    var f = seg.fare || {}, h = '';
    if (f.pass) h += '<div class="fk-tr-pass">🎫 JR 북큐슈 패스로 타요 (추가 요금 없음)</div>';
    var sumA = 0, sumC = 0, okA = true, okC = true, n = 0;
    (f.parts || []).forEach(function (p) {
      n++;
      var a = money(p.a), c = money(p.c);
      if (p.a2 != null) a += ' ~ ' + money(p.a2);
      if (p.c2 != null) c += ' ~ ' + money(p.c2);
      h += '<div class="fk-tr-fare"><div class="fk-tr-fl">' + esc(p.label) + '</div>' +
        '<div>어른 ' + a + '</div><div>아이 ' + c + '</div></div>';
      if (p.a == null) okA = false; else sumA += p.a;
      if (p.c == null) okC = false; else sumC += p.c;
    });
    var paid = (f.parts || []).filter(function (p) { return p.a; }).length;
    if (!f.pass && paid > 1) {
      h += '<div class="fk-tr-sum">합계 (1명 편도) · 어른 ' + (okA ? money(sumA) : '<span class="fk-tr-need">확인 필요</span>') +
        ' · 아이 ' + (okC ? money(sumC) : '<span class="fk-tr-need">확인 필요</span>') + '</div>';
    }
    return h;
  }
  function homeLine(seg) {
    if (!seg.homeCard) return '';
    var hs = homeStation();
    if (!hs) return '';
    return '<div class="fk-tr-home">🏠 숙소 근처역: <b>' + esc(hs.st.name) + '</b> <span lang="ja">(' + esc(hs.st.nameJa) + ')</span> · 역에서 걸어서 약 ' + walkMin(hs.d) + '분</div>';
  }
  function walkLine(seg) {
    if (!seg.walkTo) return '';
    var rows = [];
    if (hasLoc(App.pos)) { var d1 = dist(App.pos, seg.walkTo); rows.push('지금 위치에서 ' + fmtDist(d1) + ' · 걸어서 약 ' + walkMin(d1) + '분'); }
    if (hasLoc(D().hotel)) { var d2 = dist(D().hotel, seg.walkTo); rows.push('숙소에서 ' + fmtDist(d2) + ' · 걸어서 약 ' + walkMin(d2) + '분'); }
    var d3 = dist(P.hakata, seg.walkTo); rows.push('하카타역에서 ' + fmtDist(d3) + ' · 걸어서 약 ' + walkMin(d3) + '분');
    return '<div class="fk-tr-row"><span class="fk-tr-k">거리</span><span>' + rows.map(esc).join('<br>') + ' <small>(직선거리 계산)</small></span></div>';
  }
  function cardHtml(seg, open) {
    var h = '<div class="fk-tr-card">' +
      '<div class="fk-tr-title">' + esc(seg.icon || '🚇') + ' ' + esc(seg.title) + (seg.day ? ' <span class="fk-tr-day">' + esc(seg.day) + '</span>' : '') + '</div>' +
      homeLine(seg) +
      '<ol class="fk-tr-route">' + seg.route.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
      '<div class="fk-tr-row"><span class="fk-tr-k">갈아타기</span><span>' + esc(seg.transfer) + '</span></div>' +
      '<div class="fk-tr-row"><span class="fk-tr-k">시간</span><span>' + esc(seg.time) + '</span></div>' +
      walkLine(seg) +
      '<div class="fk-tr-fares">' + fareRows(seg) + '</div>' +
      '<div class="fk-tr-row"><span class="fk-tr-k">교통카드</span><span>' + esc(seg.ic) + '</span></div>' +
      '<div class="fk-tr-row"><span class="fk-tr-k">JR 패스</span><span>' + esc(seg.jr) + '</span></div>' +
      (seg.note ? '<div class="fk-tr-note">💡 ' + esc(seg.note) + '</div>' : '') +
      (seg.need && seg.need.length ? '<div class="fk-tr-needbox">⚠️ 확인 필요: ' + seg.need.map(esc).join(' / ') + '</div>' : '');
    h += '<div class="fk-tr-src">확인 ' + esc(CHECKED) + (seg.src.length ? ' · 출처 ' + seg.src.map(function (u, i) {
      return '<a href="' + esc(u) + '" target="_blank" rel="noopener">[' + (i + 1) + '] ' + esc(u.replace(/^https?:\/\//, '').split('/')[0]) + '</a>';
    }).join(' ') : ' · 걸어서 가는 길') + '</div>';
    h += '</div>';
    return h;
  }

  /* 요금 단위 설명 (한 번만) */
  function rateLine() {
    return '<div class="fk-tr-rate">원 = 엔 × ' + esc(String(rate())) + ' (도구 탭 환율) · 아이 = 만 6~11세 (만 1~5세는 어른과 함께면 대부분 무료)</div>';
  }

  /* ---------- 공개 함수 ---------- */
  App.transitInfoHtml = function (dest) {
    try {
      var list = segsFor(dest || {});
      if (!list.length) return '';
      injectCss();
      return '<div class="fk-tr-wrap"><div class="fk-tr-h">🚇 대중교통 정리</div>' + list.map(function (s) { return cardHtml(s); }).join('') + rateLine() + '</div>';
    } catch (e) { console.error('[transit]', e); return ''; }
  };

  /* Jorudan에 넣을 역 이름: 'JR博多駅' → '博多', '西鉄太宰府駅' → '太宰府' */
  function jaStation(s) {
    var n = String(s.nameJa || '').replace(/^JR\s*/, '').replace(/駅$/, '').replace(/（/g, '(').replace(/）/g, ')');
    if (/^西鉄/.test(n) && n.indexOf('福岡') < 0) n = n.replace(/^西鉄/, '');
    return n;
  }
  function placeKey(p) {
    var ns = nearestStation(p, false);
    if (ns && ns.d <= 700) return jaStation(ns.st);
    return String(p.nameJa || p.name || '').replace(/\s*\(.*\)$/, '');
  }
  App.transitLinks = function (dest) {
    dest = dest || {};
    var hasD = hasLoc(dest), pos = hasLoc(App.pos) ? App.pos : null;
    var g = 'https://www.google.com/maps/dir/?api=1' +
      (pos ? '&origin=' + (+pos.lat).toFixed(6) + ',' + (+pos.lng).toFixed(6) : '') +
      '&destination=' + (hasD ? (+dest.lat).toFixed(6) + ',' + (+dest.lng).toFixed(6) : encodeURIComponent(dest.nameJa || dest.name || '')) +
      '&travelmode=transit';
    var originBase = pos || (hasLoc(D().hotel) ? D().hotel : null);
    var from = originBase ? placeKey(originBase) : '';
    var to = hasD ? placeKey(dest) : String(dest.nameJa || dest.name || '');
    // Jorudan: nori.cgi?eki1=&eki2= (2026-12-07 크롬에서 열려 출발역 후보가 나오는 것 확인)
    var j = 'https://www.jorudan.co.jp/norikae/cgi/nori.cgi?eki1=' + encodeURIComponent(from) + '&eki2=' + encodeURIComponent(to);
    // NAVITIME: 확실한 경로 딥링크를 확인 못 해서 경로 검색 첫 화면 + 목적지 이름(복사해 붙여넣기)
    var n = 'https://www.navitime.co.jp/transfer/';
    return { google: g, navitime: n, navitimeSearch: 'https://www.navitime.co.jp/freeword/?keyword=' + encodeURIComponent(to), jorudan: j, from: from, to: to };
  };

  function copyText(t) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).catch(function () {}); return true; }
    } catch (e) {}
    return false;
  }

  App.openTransitSheet = function (dest) {
    dest = dest || {};
    injectCss();
    var L = App.transitLinks(dest);
    var info = App.transitInfoHtml(dest);
    var h = '<div class="fk-tr-sheet">' +
      '<div class="fk-tr-dest">' + esc(dest.name || dest.nameJa || '목적지') + '</div>' +
      (dest.nameJa && dest.nameJa !== dest.name ? '<div class="fk-tr-destja" lang="ja">' + esc(dest.nameJa) + '</div>' : '') +
      '<div class="fk-tr-btns">' +
      '<a class="btn primary fk-tr-big" href="' + esc(L.google) + '" target="_blank" rel="noopener">🚇 구글맵 대중교통으로 가기</a>' +
      '<div class="fk-tr-two">' +
      '<a class="btn fk-tr-nv" href="' + esc(L.navitime) + '" target="_blank" rel="noopener" data-copy="' + esc(L.to) + '">NAVITIME</a>' +
      '<a class="btn" href="' + esc(L.jorudan) + '" target="_blank" rel="noopener">Jorudan</a>' +
      '</div>' +
      '<div class="fk-tr-hint">NAVITIME는 누르면 도착지 이름(<span lang="ja">' + esc(L.to) + '</span>)이 복사돼요. 경로 검색 칸에 붙여 넣으세요.</div>' +
      '</div>' +
      (info || '<div class="fk-tr-none">이곳은 미리 정리한 교통 구간이 없어요. 위 구글맵 버튼을 쓰세요.</div>') +
      '</div>';
    var el = App.sheet ? App.sheet(h) : null;
    if (!el) { window.open(L.google, '_blank'); return; }
    var nv = el.querySelector('.fk-tr-nv');
    if (nv) nv.addEventListener('click', function () {
      if (copyText(nv.getAttribute('data-copy') || '') && App.toast) App.toast('도착지 이름을 복사했어요');
    });
  };

  /* 도구·일정 탭용 전체 목록 */
  App.renderTransitList = function (el) {
    if (!el) return;
    injectCss();
    var hs = homeStation();
    var h = '<div class="fk-tr-list"><div class="fk-tr-h">🚇 교통 정리 (모든 구간)</div>' +
      '<div class="fk-tr-sumcard">' +
      '<div><b>🎫 JR 북큐슈 패스 3일권</b>: 어른 ' + money(15000) + ' / 아이 ' + money(7500) + ' · 연속 3일 · 소닉·유후인노모리·릴레이 카모메·니시큐슈 신칸센 카모메 탈 수 있음 · 지정석 6번까지 무료 (12/22 벳푸·유후인, 12/23 나가사키)</div>' +
      '<div><b>💳 교통카드</b>: 후쿠오카 지하철·니시테츠·나가사키 전차는 하야카켄·nimoca·SUGOCA·Suica 등 일본 교통카드 가능. 한국 교통카드는 안 돼요. 지하철은 터치 결제 신용카드도 됨(카드 1장에 1명).</div>' +
      '<div><b>🚇 후쿠오카 지하철</b>: 1구간(3km까지) 어른 ' + money(210) + ' / 아이 ' + money(110) + ' · 2구간(7km까지) ' + money(260) + ' / ' + money(130) + '</div>' +
      (hs ? '<div><b>🏠 숙소 근처역</b>: ' + esc(hs.st.name) + ' <span lang="ja">(' + esc(hs.st.nameJa) + ')</span> · 걸어서 약 ' + walkMin(hs.d) + '분</div>' : '') +
      '<div class="fk-tr-src">확인 ' + CHECKED + ' · <a href="' + S.pass + '" target="_blank" rel="noopener">JR 규슈</a> · <a href="' + S.subway + '" target="_blank" rel="noopener">후쿠오카시 지하철</a></div>' +
      '</div>';
    SEGS.forEach(function (s) {
      h += '<details class="fk-tr-det"><summary>' + esc(s.icon || '🚇') + ' ' + esc(s.title) + (s.day ? ' <span class="fk-tr-day">' + esc(s.day) + '</span>' : '') + '</summary>' + cardHtml(s) + '</details>';
    });
    h += rateLine() + '</div>';
    el.innerHTML = h;
  };

  /* ---------- 스타일 ---------- */
  var CSS = [
    '.fk-tr-wrap,.fk-tr-list,.fk-tr-sheet{font-size:18px;line-height:1.5;overflow-wrap:anywhere;word-break:keep-all}',
    '.fk-tr-wrap{margin-top:12px}',
    '.fk-tr-h{font-size:22px;font-weight:800;margin:6px 0 8px}',
    '.fk-tr-card{background:#f5f9ff;border:2px solid #cfe0f5;border-radius:14px;padding:12px;margin:10px 0;min-width:0}',
    '.fk-tr-title{font-size:20px;font-weight:800;line-height:1.35}',
    '.fk-tr-day{display:inline-block;font-size:16px;font-weight:700;background:#1565c0;color:#fff;border-radius:8px;padding:0 8px;margin-left:4px;vertical-align:middle}',
    '.fk-tr-route{margin:8px 0;padding-left:24px}',
    '.fk-tr-route li{margin:4px 0}',
    '.fk-tr-row{display:flex;gap:10px;margin:6px 0;align-items:flex-start}',
    '.fk-tr-k{flex:0 0 78px;font-weight:800;color:#1565c0}',
    '.fk-tr-row>span:last-child{flex:1 1 auto;min-width:0}',
    '.fk-tr-fares{background:#fff;border-radius:10px;padding:8px 10px;margin:8px 0}',
    '.fk-tr-fare{padding:4px 0;border-bottom:1px dashed #ddd}',
    '.fk-tr-fare:last-child{border-bottom:0}',
    '.fk-tr-fl{font-weight:700;color:#333}',
    '.fk-tr-won{color:#555;font-size:17px}',
    '.fk-tr-sum{margin-top:6px;font-weight:700;color:#2e7d32}',
    '.fk-tr-pass{font-weight:800;color:#2e7d32;margin-bottom:4px}',
    '.fk-tr-need{display:inline-block;background:#fff3e0;color:#e65100;border-radius:6px;padding:0 6px;font-weight:700}',
    '.fk-tr-needbox{background:#fff3e0;border-radius:10px;padding:8px 10px;margin:8px 0;font-size:17px}',
    '.fk-tr-note{margin:8px 0}',
    '.fk-tr-home{background:#e8f5e9;border-radius:10px;padding:6px 10px;margin:8px 0}',
    '.fk-tr-src{font-size:15px;color:#666;margin-top:6px}',
    '.fk-tr-src a{color:#1565c0;margin-right:6px;word-break:break-all}',
    '.fk-tr-rate{font-size:16px;color:#555;margin:8px 0}',
    '.fk-tr-dest{font-size:26px;font-weight:800;margin-top:6px;padding-right:44px}',
    '.fk-tr-destja{font-size:19px;color:#333}',
    '.fk-tr-btns{display:flex;flex-direction:column;gap:8px;margin:12px 0}',
    '.fk-tr-btns .btn{min-height:56px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:20px;font-weight:800;text-decoration:none;box-sizing:border-box;min-width:0}',
    '.fk-tr-big{font-size:21px}',
    '.fk-tr-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.fk-tr-hint{font-size:16px;color:#555}',
    '.fk-tr-none{font-size:18px;color:#555;margin:10px 0}',
    '.fk-tr-sumcard{background:#e3f2fd;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px}',
    '.fk-tr-det{border:2px solid #cfe0f5;border-radius:14px;margin:8px 0;background:#fff}',
    '.fk-tr-det summary{min-height:56px;display:flex;align-items:center;flex-wrap:wrap;gap:4px;padding:8px 12px;font-size:19px;font-weight:800;cursor:pointer;list-style:none}',
    '.fk-tr-det summary::-webkit-details-marker{display:none}',
    '.fk-tr-det summary::after{content:"▼";margin-left:auto;font-size:14px;color:#1565c0}',
    '.fk-tr-det[open] summary::after{content:"▲"}',
    '.fk-tr-det .fk-tr-card{margin:0 8px 8px;border:0}',
    '.fk-tr-det .fk-tr-card>.fk-tr-title{display:none}',
    '.fk-tr-planbtn{margin-top:8px}'
  ].join('\n');
  function injectCss() {
    if (document.getElementById('fk-tr-css')) return;
    var st = document.createElement('style');
    st.id = 'fk-tr-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  App._transitSegs = SEGS; // 시험용
  if (typeof App.on === 'function') App.on('ready', injectCss);
})();
