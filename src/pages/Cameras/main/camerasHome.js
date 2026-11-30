/**
 * Cameras 메인 — 화면 연출 모듈 (담당: 정준혁)
 * 확정 시안(HTML 시안 v54)의 스크롤·전환 연출을 그대로 옮겼다. CamerasPage 가 마크업을 그리고, 이 모듈이 움직임을 붙인다.
 *  - Hero 영상 패럴랙스 · 줄 단위 글자 등장 · 부드러운 휠 스크롤
 *  - The Lineup: 대괄호가 벌어지는 물결형 스크롤 + 손글씨 모델명 드로잉
 *  - All Cameras 사진 무리(깊이별 패럴랙스·마우스 반대 방향) → Why Polaroid 사진이 커지며 키워드 스텝 전환
 *  - How to choose 카테고리 전환 · 떠 있는 버튼 · All Cameras 페이지(필터·Explore/List view)와 페이지 전환
 * 주소(#all-cameras) 이동은 React Router 가 맡고(nav), 이 모듈은 화면 전환(swapTo)만 한다.
 * 페이지를 떠나면 destroy() 로 창에 단 이벤트·관찰자·애니메이션 루프를 모두 걷는다.
 */

export function initCamerasHome(root, { asset, SCRIPT, links, nav }) {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => root.querySelector('#' + id);
  // 정리용: 창에 단 이벤트·타이머·관찰자를 모아 두었다가 페이지를 떠날 때 한 번에 걷는다
  const offs = [];
  const on = (t, type, fn, opt) => { t.addEventListener(type, fn, opt); offs.push(() => t.removeEventListener(type, fn, opt)); };
  let alive = true;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const U = () => innerWidth / 1920;

  /* ───────── 데이터 ───────── */
  const WORKS = [
    { name: 'Now', type: 'Everyday', film: 'Beginner', href: links.now, img: asset('work-now') },
    { name: 'Now+', type: 'App Control', film: 'Intermediate', href: links.nowPlus, img: asset('work-nowplus') },
    { name: 'Flip', type: 'Point &amp; Shoot', film: 'Beginner', href: links.flip, img: asset('work-flip') },
  ];
  const PRINTS = [
    asset('p-mother'), asset('p-xmas'), asset('p-snowfall'), asset('p-bubble'), asset('p-grandma'), asset('p-melon'),
    asset('p-sisters'), asset('p-apples'), asset('p-snowtree'), asset('p-sneakers'), asset('p-poodles'), asset('p-dog'),
    asset('p-snow'), asset('p-night'), asset('p-jump'), asset('p-beach'), asset('p-snowman'), asset('p-tentdog'),
    asset('p-tram'), asset('p-snowplay'), asset('p-cat'), asset('p-brick'), asset('p-balloons'), asset('p-pup'),
    asset('p-cap'), asset('p-cake'), asset('p-hood'), asset('p-swing'), asset('p-dance'),
  ];
  // 레퍼런스 12열 격자 배치를 옮긴 자리 (x, y, 폭 — 1920 기준). 큰 사진은 앞, 작은 사진은 뒤(느리게, 흐리게)
  const GRID = [
    [-130, 120, 457, 1.0], [497, 520, 143, .55], [810, 260, 300, .8], [1280, 40, 300, .8], [1750, 300, 143, .55],
    [-130, 820, 300, .8], [340, 1180, 143, .55], [653, 900, 300, .8], [1123, 700, 143, .55], [1436, 980, 457, 1.0],
    [27, 1560, 143, .55], [80, 1960, 457, 1.0], [1360, 1990, 300, .8], [560, 2420, 143, .55], [1700, 2400, 143, .55],
    [1550, 560, 143, .55], [1830, 820, 143, .55], [900, 1310, 143, .55], [-110, 1880, 143, .55], [1720, 1820, 300, .8],
    [1210, 2560, 143, .55], [-120, 2600, 300, .8], [1480, 2440, 457, 1.0], [380, 2650, 300, .8], [880, 2280, 143, .55],
    [80, 3050, 143, .55], [600, 3080, 143, .55], [1700, 3100, 143, .55], [1240, 2900, 143, .55],
  ];
  const VISION = [
    { word: 'Moment', text: '셔터를 누르는 순간, 사진은 이미 카메라 밖으로 나오고 있어요. 폴라로이드는 찍고 나서 고르고 지우는 대신, 지금 눈앞의 장면에 집중하게 만들어요. 필름 한 팩은 8장. 한 장 한 장이 소중하니까 더 오래 보고, 더 신중하게 누르게 되죠. 그리고 몇 분 동안 흐릿한 화면 위로 색이 천천히 떠오르는 걸 함께 지켜보는 시간. 그 기다림까지 폴라로이드가 남기는 순간의 일부예요.' },
    { word: 'Tangible', text: '스마트폰 속 사진은 쌓일수록 다시 꺼내 보지 않게 되지만, 폴라로이드는 손에 쥐어지는 한 장으로 남아요. 원본이 하나뿐이라 복사본도, 되돌리기도 없어요. 친구에게 건네고, 다이어리에 붙이고, 냉장고 문에 꽂아 두는 동안 사진에는 조금씩 손때가 묻고 이야기가 쌓여요. 화면이 아니라 손으로 기억하는 사진. 그게 폴라로이드가 오래 사랑받는 이유예요.' },
    { word: 'Playful', text: '폴라로이드에는 정해진 정답이 없어요. 한 장에 두 장면을 겹치는 더블 노출, 빛으로 그림을 그리는 라이트 페인팅, 렌즈 앞에 씌우는 컬러 필터까지. 설정이 조금 어긋나도, 빛이 예상보다 강해도, 그 결과가 오히려 가장 마음에 드는 한 장이 되곤 해요. 다이얼 하나로 모드를 바꾸는 Mod처럼, 실험을 위해 만든 카메라도 있어요. 실수마저 작품이 되니까 찍을수록 더 재밌어져요.' },
    { word: 'Analog', text: '폴라로이드 사진은 화면이 아니라 빛과 화학이 만들어요. 필름 안의 현상액이 퍼지며 색이 자리 잡는 동안, 그날의 날씨와 온도에 따라 색감이 조금씩 달라져요. 따뜻한 날엔 따뜻하게, 추운 날엔 푸르스름하게. 같은 장면을 찍어도 똑같은 사진은 두 번 나오지 않아요. 필터로는 흉내 낼 수 없는 이 불완전함이 폴라로이드다움이에요.' },
  ];
  // 카테고리별 캡션(라벨 + 모델)과 설명: Figma 카테고리 프레임(purpose~Budget) 문구·줄바꿈 그대로. <b> = 강조 표시(굵기는 Regular로 통일), ls = 자간(u)
  const COMPARE = links.compare;
  const STEPS = [
    { t: 'Purpose', img: asset('p-bubble'), cap: [['기록용', 'Now|Go|Flip'], ['작품용', 'Mod|I-2|Now+']],
      ls: -0.48, desc: '<b>여행</b>과 <b>일상</b>을 기록하고 싶다면 셔터만 누르면 되는 <b>자동 카메라</b>로<br>충분해요. 사진으로 무언가를 만들어 보고 싶다면 <b>크리에이티브 모드</b>나 <b>수동 조작</b>이 있는 카메라를 골라 보세요.' },
    { t: 'Portability', img: asset('p-beach'), cap: [['추천', 'Go Gen 3']],
      ls: -0.48, desc: 'GO Gen 3는 약 252g으로, 약 448g인 Now의 <b>절반</b> 정도예요.<br>매일 주머니에 넣고 다닐 거라면 Go, 가방에 넣고 다닌다면 Now나<br>Flip도 충분해요' },
    { t: 'Photo Size', img: asset('p-melon'), cap: [['클래식', 'Now|Now+|Flip|I-2|Mod'], ['미니', 'Go']],
      ls: -1, desc: '클래식 정사각형 사진(약 7.9×7.9cm)은 <b>i-Type·600 필름</b>으로,<br>작은 사진(약 4.7×4.6cm)은 <b>Go 필름</b>으로 찍어요. 벽에 걸거나<br>앨범에 모은다면 클래식, 지갑이나 폰 케이스에 꽂는다면 미니가<br>잘 맞아요.' },
    { t: 'Focus', img: asset('p-grandma'), cap: [['', 'Now|Flip|I-2']],
      ls: -1, desc: '가까운 인물 사진이 많다면 초점 방식을 보세요. Now는 <b>두 개의 렌즈</b>,<br>Flip은 소리로 거리를 재는 <b>네 개의 렌즈</b>, I-2는 LiDAR로 계속 초점을<br>맞추는 렌즈를 써요. 어두운 곳이 많다면 Flip이나 I-2가 든든해요.' },
    { t: 'Creative Tools', img: asset('p-night'), cap: [['추천', 'Mod|I-2|Now+']],
      ls: -1, desc: '한 장에 두 장면을 겹치는 <b>더블 노출</b>은 거의 모든 모델에 있어요.<br>그 이상을 원한다면, 다이얼로 <b>네 가지 모드</b>를 바꾸는 Mod 앱으로<br><b>조리개</b>를 정하는 Now+, <b>셔터와 조리개</b>를 모두 직접 다루는 I-2를 보세요.' },
    { t: 'App', img: asset('p-jump'), cap: [['추천', 'Now+|Flip']],
      ls: -1, desc: 'Now+와 Flip은 <b>앱</b>과 연결해 <b>원격 촬영</b>과 <b>수동 설정</b>을 할 수 있어요. 앱과 연결되지 않는 카메라로 찍은 사진도 앱으로 스캔해 <b>공유</b>할 수 있어요.' },
    { t: 'Budget', img: asset('p-apples'), cap: 'link',
      ls: -1, desc: '카메라 값만큼 중요한 건 계속 드는 <b>필름 값</b>이에요.한 팩 8장 기준 장당<br>비용과, 카메라와 필름으로 처음 시작하는 데드는 <b>총 비용</b>을 <b>비교</b>해 보세요.' },
  ];

  /* ───────── 손글씨 모델명 (보내준 손글씨 이미지를 벡터로 따고, 쓰는 순서대로 획을 정리한 데이터) ───────── */
  const SCRIPT_KEY = { 'Now': 'now', 'Now+': 'nowplus', 'Flip': 'flip' };
  let wsId = 0;
  function scriptSVG(name) {
    const k = SCRIPT_KEY[name]; const g = SCRIPT[k];
    if (!g) return name;
    const id = `ws${wsId++}`;
    // 획마다 자기 몫의 잉크만 드러낸다 → 굵은 펜 마스크가 이웃 글자(예: N 옆의 o)를 미리 비추지 않는다
    let defs = '', inks = '';
    g.strokes.forEach((st, i) => {
      if (st.fast || !st.fill) return;
      defs += `<mask id="${id}-${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${g.w}" height="${g.h}"><path class="ws-mask" data-i="${i}" d="${st.d}" pathLength="1" stroke-width="${g.sw}" /></mask>`;
      inks += `<path class="ws-ink" d="${st.fill}" fill-rule="evenodd" mask="url(#${id}-${i})" />`;
    });
    return `<span class="sr">${name}</span><svg class="ws" data-ws="${k}" viewBox="0 0 ${g.w} ${g.h}" aria-hidden="true"><defs>${defs}</defs>${inks}</svg>`;
  }

  // 사이트 안 주소('/'로 시작)는 새로고침 없이 이동, 바깥 주소는 새 창
  const ext = (h) => (h.startsWith('/') ? ' data-internal' : ' target="_blank" rel="noopener"');

  /* ───────── 마크업 생성 ───────── */
  ['worksList', 'gridField', 'vWords', 'vTexts', 'pList', 'pInfo', 'pMedia', 'wvTerms', 'wvGrid', 'wvList'].forEach((id) => { $(id).innerHTML = ''; });
  const worksList = $('worksList');
  WORKS.forEach((w) => {
    worksList.insertAdjacentHTML('beforeend', `
      <a class="work" href="${w.href}" data-pill="${w.name}" data-href="${w.href}"${ext(w.href)}>
        <div class="work-wrap">
          <div class="work-title"><span class="bk l">[</span><h3>${scriptSVG(w.name)}</h3><span class="bk r">]</span></div>
          <div class="work-fig"><div class="work-media">${w.img ? `<img src="${w.img}" alt="Polaroid ${w.name}" />` : '<span>IMAGE</span>'}</div>
          <div class="work-cap"><span>${w.type}</span><span>${w.film}</span></div></div>
        </div>
      </a>`);
  });
  const gridField = $('gridField');
  const gis = GRID.map(([x, y, w, depth], i) => {
    const el = document.createElement('div');
    el.className = 'gi ' + (depth >= .8 ? 'front' : 'back');
    el.style.cssText = `--x:${x};--y:${y};--w:${w}`;
    el.innerHTML = `<div class="gi-in"><img src="${PRINTS[i % PRINTS.length]}" alt="" /></div>`;
    gridField.appendChild(el);
    return { el, depth, inner: el.firstElementChild };
  });
  const vWords = $('vWords');
  const vTexts = $('vTexts');
  VISION.forEach((v, i) => {
    vWords.insertAdjacentHTML('beforeend', `<span class="v-word" style="--k:${i}"><span class="vw-in">${v.word}</span></span>`);
    vTexts.insertAdjacentHTML('beforeend', `<p class="v-text rv" data-rv-manual>${v.text}</p>`);
  });
  const pList = $('pList');
  const pMedia = $('pMedia');
  // Figma 줄바꿈: Purpose / Portability ⏎ Photo Size / Focus ⏎ Creative Tools / App / Budget
  const P_BREAK = new Set([2, 4]);
  pList.innerHTML = STEPS.map((s, i) => `${P_BREAK.has(i) ? '<br>' : i ? ' ' : ''}<span class="p-item" data-i="${i}" tabindex="0">${i && !P_BREAK.has(i) ? '/ ' : ''}${s.t}</span>`).join('');
  const pInfo = $('pInfo');
  const capHTML = (cap) => cap === 'link'
    ? `<a href="${COMPARE}">Find &amp; Compare</a>`
    : cap.map(([lb, models]) => `<span class="grp">${lb ? `<span class="lb">${lb}</span>` : ''}<span>${models.split('|').join('<span class="bar">|</span>')}</span></span>`).join('');
  pInfo.innerHTML = STEPS.map((s) => `<div class="p-step"><div class="p-cap"><div class="cap-in">${capHTML(s.cap)}</div></div><div class="p-desc" style="--ls:${s.ls}"><p class="desc-in">${s.desc}</p></div></div>`).join('');
  STEPS.forEach((s) => pMedia.insertAdjacentHTML('beforeend', `<img src="${s.img}" alt="" />`));

  /* ───────── 줄 단위 리빌: 글을 줄로 나눠 각 줄이 아래에서 올라오게 ───────── */
  function splitLines(el) {
    if (!el.getClientRects().length) return; // 화면에 그려지지 않는 상태(숨김)에서는 재지 않는다
    if (!el.dataset.src) el.dataset.src = el.innerHTML;
    const tmp = document.createElement('div');
    tmp.innerHTML = el.dataset.src;
    const parts = [];
    tmp.childNodes.forEach((n) => {
      if (n.nodeName === 'BR') parts.push({ br: true });
      else if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((w) => w && parts.push({ t: w }));
      else parts.push({ t: n.outerHTML, html: true });
    });
    el.innerHTML = parts.map((p) => (p.br ? '<br>' : /^\s+$/.test(p.t) ? ' ' : `<span class="w">${p.t}</span>`)).join('');
    const lines = [];
    let lastTop = null;
    el.querySelectorAll('.w, br').forEach((w) => {
      if (w.tagName === 'BR') { lastTop = null; return; }
      const top = w.offsetTop;
      if (lastTop === null || Math.abs(top - lastTop) > 4) { lines.push([]); lastTop = top; }
      lines[lines.length - 1].push(w.innerHTML);
    });
    el.innerHTML = lines.map((ws, i) => `<span class="rv-line" style="--i:${i}"><span>${ws.join(' ')}</span></span>`).join('');
  }
  const rvEls = [...root.querySelectorAll('[data-rv], [data-rv-manual]')];
  var rvLines = [];
  function collectLines() { rvLines = [...root.querySelectorAll('[data-rv] .rv-line')].map((el) => ({ el, p: el.parentElement, on: el.classList.contains('is-in') })); }
  const splitAll = () => { rvEls.forEach(splitLines); collectLines(); };
  splitAll();
  // 줄 단위 등장: 각 줄의 윗변이 화면 90% 높이를 넘으면 올라온다. 한꺼번에 들어오면 줄마다 120ms씩 늦게, 화면 아래로 다시 내려가면 초기화
  collectLines();
  function rvFrame() {
    const vh = innerHeight, now = performance.now();
    for (const s of rvLines) {
      const r = s.el.getBoundingClientRect();
      if (!s.on && r.top < vh * 0.9 && r.bottom > 0) {
        const at = Math.max(now, (s.p._rvLast || 0) + 120);
        s.p._rvLast = at;
        s.el.style.setProperty('--d', `${Math.round(at - now)}ms`);
        s.el.classList.add('is-in'); s.on = true;
      } else if (s.on && r.top > vh) {
        s.el.style.setProperty('--d', '0ms');
        s.el.classList.remove('is-in'); s.on = false;
      }
    }
  }
  let rT = 0;
  on(window, 'resize', () => { clearTimeout(rT); rT = setTimeout(() => { splitAll(); measure(); }, 150); });

  /* ───────── 인트로: 위 띠(로고)가 올라가고, 잘려 있던 영상 자리가 화면 가득 열린다 ───────── */
  const openRaf = requestAnimationFrame(() => root.classList.add('opened'));
  const introT = setTimeout(() => { root.classList.remove('intro'); }, REDUCE ? 0 : 1500);
  offs.push(() => { cancelAnimationFrame(openRaf); clearTimeout(introT); });

  /* ───────── 부드러운 스크롤 ───────── */
  const TAU = 160;
  let cur = scrollY, target = scrollY, lastSet = scrollY, smoothing = false, lastT = 0;
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  const clampY = (v) => Math.max(0, Math.min(maxScroll(), v));
  const scrollToY = (y) => { if (REDUCE) { scrollTo(0, y); return; } cur = scrollY; target = clampY(y); smoothing = true; };
  if (!REDUCE) {
    on(window, 'wheel', (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      if (!smoothing) { cur = scrollY; target = scrollY; }
      target = clampY(target + e.deltaY * unit); smoothing = true;
    }, { passive: false });
    on(window, 'scroll', () => { if (Math.abs(scrollY - lastSet) > 2) { cur = target = scrollY; smoothing = false; } }, { passive: true });
  }
  root.querySelectorAll('a[href^="#"]').forEach((a) => on(a, 'click', (e) => {
    if (a.dataset.go || view !== 'home') return;
    const el = root.querySelector(a.getAttribute('href')); if (!el) return;
    e.preventDefault(); scrollToY(el.getBoundingClientRect().top + scrollY);
  }));

  /* ───────── 스크롤 연동 장면 ───────── */
  const heroMedia = $('heroMedia');
  const heroClip = $('heroClip');
  const aboutImg = $('aboutImg');
  const aboutTrack = $('aboutTrack');
  const works = [...root.querySelectorAll('.work')].map((a) => ({ a, wrap: a.querySelector('.work-wrap'), title: a.querySelector('.work-title'), h3: a.querySelector('h3'), l: a.querySelector('.bk.l'), r: a.querySelector('.bk.r'), media: a.querySelector('.work-media'), fig: a.querySelector('.work-fig') }));
  const gridSec = $('lifestyle');
  const gridBtn = $('gridBtn');
  const vision = $('vision');
  const vImg = $('vImg');
  const vImgPic = vImg.querySelector('img');
  const vUi = $('vUi');
  const wordEls = [...vWords.children];
  const textEls = [...vTexts.children];
  let wordX = [];
  let vActive = -1;
  function measure() {
    if (!wordEls[0].offsetParent) return; // 메인 화면이 숨겨져 있으면 다음에 다시 잰다
    // 단어 사이 간격: 레퍼런스(약 232u)보다 살짝 넓게
    const uu = innerWidth / 1920;
    const gap = 280 * uu;
    vWords.style.gap = `${gap}px`;
    wordX = wordEls.map((w) => w.offsetLeft);
    // 보조카피는 섹션에 처음 들어왔을 때의 자리(Tangible 아래)에 고정된다
    const copyX = wordEls.length > 1 ? wordX[1] - wordX[0] : wordEls[0].offsetWidth + gap; // 처음 화면의 Tangible 시작점
    textEls.forEach((t) => { t.style.left = `${copyX.toFixed(1)}px`; });
  }

  function scene(y) {
    const vh = innerHeight, u = U();
    // Hero: 영상 자리가 스크롤보다 느리게 움직인다
    // Hero: 영상 자리가 스크롤보다 느리게 움직인다
    heroMedia.style.transform = `translate3d(0, ${(Math.min(y, vh) * 0.25).toFixed(1)}px, 0)`;

    // About 사진 안쪽 패럴랙스
    const bigL = root.querySelector('.big .rv-line');
    if (bigL) { const th = Math.round(bigL.getBoundingClientRect().bottom - aboutTrack.getBoundingClientRect().top); if (th > 0 && aboutTrack._th !== th) { aboutTrack._th = th; aboutTrack.style.height = th + 'px'; } }
    const ar = aboutImg.parentElement.getBoundingClientRect();
    aboutImg.style.transform = `translate3d(0, ${-clamp01((vh - ar.top) / (vh + ar.height)) * 15}%, 0)`;

    // Works (레퍼런스 물결형): 제목이 아래에서 올라오면 대괄호가 벌어지고 사진이 커진다.
    // 제목이 화면 위쪽(20%)에 닿는 순간이 최대이고, 계속 내리면 대괄호가 다시 모이고 사진도 다시 작아진다
    const sstep = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
    works.forEach((w, i) => {
      const r = w.title.getBoundingClientRect();
      const tt = r.top / vh;
      const up = sstep((0.9 - tt) / 0.7);      // 화면 90% → 20%: 벌어짐·커짐
      const dnB = sstep((0.2 - tt) / 1.6);     // 대괄호는 사진과 따로, 훨씬 긴 거리(160%)에 걸쳐 천천히 다시 모인다
      const dnI = sstep((0.2 - tt) / 0.9);     // 사진은 화면에 더 오래 남으니 더 길게 줄어든다
      const e = up * (1 - dnB);
      const spread = (r.width - w.h3.offsetWidth) / 2 - 60 * u;
      w.l.style.transform = `translate3d(${(-e * spread * 0.92).toFixed(1)}px,0,0)`;
      w.r.style.transform = `translate3d(${(e * spread * 0.92).toFixed(1)}px,0,0)`;
      w.h3.style.letterSpacing = `${(-0.03 + e * 0.03).toFixed(4)}em`;
      w.wrap.style.transform = `translate3d(0, ${((1 - up) * 90 * u).toFixed(1)}px, 0)`;
      // 사진 크기: 55% ↔ 100% 사이를 제목 위치에 따라 쉬지 않고 오간다 (머무는 구간 없음)
      const sc = 0.55 + 0.45 * up * (1 - dnI);
      w.fig.style.transform = `scale(${sc.toFixed(4)})`;
      const top0 = w.fig.getBoundingClientRect().top; // transform-origin 이 윗변이라 윗변 위치는 크기와 무관
      const next = works[i + 1];
      const mBottom = top0 + w.media.offsetHeight * sc;
      const limit = next ? next.title.getBoundingClientRect().top - 40 * u : Infinity;
      const cut = Math.max(0, Math.min(w.media.offsetHeight, (mBottom - limit) / sc));
      w.media.style.clipPath = cut > 0 ? `inset(0 0 ${cut.toFixed(1)}px 0)` : '';
    });

    // Our Lifestyle: 제목은 고정된 채 작아지고, 사진은 깊이에 따라 다른 속도로 떠오르며 선명해진다
    const gr = gridSec.getBoundingClientRect();
    const gp = clamp01(-gr.top / vh);
    gridBtn.style.transform = `scale(${1 - gp * 0.4})`;
    gis.forEach(({ el, depth }) => {
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2 - (parseFloat(el.dataset.ty) || 0);
      const travel = (mid - vh / 2);
      const ty = -travel * (1 - depth) * 0.6;
      el.dataset.ty = ty;
      el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
      const vis = clamp01((vh * 1.05 - (r.top)) / (vh * 0.55));
      el.style.opacity = (vis * (0.35 + depth * 0.65)).toFixed(3);
    });

    // Advanced: 작은 사진(300×390)이 화면 가득 커진 뒤, 단어 줄이 가로로 흐른다
    const vr = vision.getBoundingClientRect();
    const vlen = vision.offsetHeight - vh;
    const vp = clamp01(-vr.top / vlen);
    const grow = clamp01(vp / 0.22);
    const ge = 1 - Math.pow(1 - grow, 3);
    // 레퍼런스: 사진이 원본 비율을 유지한 채 커지며 위로 올라가 화면을 덮는다 (화면 비율로 억지로 늘리지 않음)
    const lerp = (a, b, t) => a + (b - a) * t;
    const cw = 300 * u, ch = 346.2 * u, wx = 17.8 * u, wy = 19 * u, ww = 264.8 * u, wh = 251.4 * u; // Figma image 543 비율의 폴라로이드 프레임과 사진 창
    const sMax = Math.max(innerWidth / ww, (vh * 1.3) / wh) * 1.002; // 정사각 창이 화면 폭을 덮을 때까지 (세로로 남는 만큼 배경이 흐른다)
    const sc = lerp(1, sMax, ge);
    const tx = lerp((innerWidth - cw) / 2, (innerWidth - ww * sMax) / 2 - wx * sMax, ge); // 가로는 항상 가운데
    const ty = lerp((vh - ch) / 2, -wy * sMax, ge);                                      // 세로는 사진 윗변이 화면 위에 닿을 때까지 올라간다
    // 글자는 고정, 배경 사진은 스크롤 방향으로 천천히 흐른다 (사진 아래쪽 여유만큼)
    const drift = clamp01((vp - 0.22) / 0.78) * Math.max(0, wh * sMax - vh); // 사진 아랫부분(남자 상체)까지 끝까지 흘러간다
    vImg.style.transform = `translate3d(${tx.toFixed(1)}px, ${(ty - drift).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
    vImg.style.boxShadow = ge > 0.98 ? 'none' : '';
    vImgPic.style.transform = `scale(${(1.06 - ge * 0.06).toFixed(4)})`;
    // All Cameras: 인화 사진이 제목 쪽으로 올라오면 자연스럽게 사라진다
    const cardTop = vImg.getBoundingClientRect().top, tTop = gridBtn.getBoundingClientRect().top;
    gridBtn.style.opacity = vr.top <= 0 ? '0' : clamp01((cardTop - tTop) / (vh * 0.4)).toFixed(3); // 한 번 덮이면 다시 나타나지 않게
    vImg.style.setProperty('--dim', ge.toFixed(3));
    vUi.classList.toggle('on', ge >= 0.99); // 인화 사진이 화면을 (눈으로 보기에) 다 채운 순간 키워드가 나온다
    const wp = clamp01((vp - 0.22) / 0.74);
    // 스크롤 트리거 스텝 슬라이드: 구간마다 단어 줄은 멈춰 있고, 경계를 넘는 순간 다음 단어가 왼쪽 칸으로 한 번에 미끄러져 온다
    const anchor = 340 * u; // 지금 단어가 서는 왼쪽 칸 — 레퍼런스 'Design integrity'의 시작점 (처음엔 WHY POLAROID)
    const step = Math.min(wordEls.length - 1, Math.floor(wp * wordEls.length));
    const tf = `translate3d(${(anchor - (wordX[step] || 0)).toFixed(1)}px,0,0)`;
    if (vWords.style.transform !== tf) vWords.style.transform = tf;
    const act = step;
    if (act !== vActive) {
      vActive = act;
      // 왼쪽 칸의 키워드만 흰색, 그 키워드의 보조카피가 나온다
      wordEls.forEach((w, i) => w.classList.toggle('on', i === act));
      textEls.forEach((t, i) => t.classList.toggle('in', i === act));
    }
  }

  /* ───────── 떠 있는 버튼: 보고 있는 섹션 이름으로 바뀐다 ───────── */
  const pill = $('pill');
  const pillLabel = $('pillLabel');
  const pillLink = $('pillLink');
  const pillTargets = [...root.querySelectorAll('[data-pill]')];
  let pillText = '';
  function pillFrame() {
    if (pill.classList.contains('gone')) return;
    const probe = innerHeight * 0.6;
    let hit = null;
    for (const el of pillTargets) { const r = el.getBoundingClientRect(); if (r.top <= probe && r.bottom > probe) hit = el; }
    const label = hit ? hit.dataset.pill : '';
    pill.classList.toggle('on', !!label && !root.classList.contains('intro'));
    if (label && label !== pillText) {
      pillText = label;
      const old = pillLabel.querySelector('span:not(.out)');
      const nu = document.createElement('span'); nu.textContent = label; nu.style.transform = 'translateY(110%)';
      pillLabel.appendChild(nu);
      requestAnimationFrame(() => { nu.style.transform = ''; if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 450); } });
      pillLink.href = hit.id === 'lifestyle' ? '#all-cameras' : hit.dataset.href || (hit.id ? '#' + (hit.nextElementSibling?.id || hit.id) : '#works');
      if (hit.id === 'lifestyle') pillLink.dataset.go = 'works'; else delete pillLink.dataset.go;
      // 사이트 안 주소(카메라 상세)는 새로고침 없이 React Router 로 이동
      if (pillLink.getAttribute('href').startsWith('/')) pillLink.dataset.internal = ''; else delete pillLink.dataset.internal;
    }
  }

  /* ───────── All Cameras 사진: 마우스 위치를 따라 깊이별로 살짝 움직인다 (레퍼런스: 큰 사진은 많이, 작은 사진은 적게) ───────── */
  let view = 'home';
  const mouse = { tx: 0, ty: 0, x: 0, y: 0 };
  on(window, 'pointermove', (e) => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  function mouseFrame() {
    if (REDUCE) return;
    const gr = gridSec.getBoundingClientRect();
    if (gr.bottom < 0 || gr.top > innerHeight) return;
    mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08;
    const amp = 46 * U();
    gis.forEach(({ inner, depth }) => { inner.style.transform = `translate3d(${(-mouse.x * amp * depth).toFixed(2)}px, ${(-mouse.y * amp * depth * 0.7).toFixed(2)}px, 0)`; }); // 마우스 반대 방향
  }

  /* ───────── All Cameras 페이지 데이터 ───────── */
  const CAMS = [
    { id: 'now', name: 'Now', level: 'Beginner', film: 'i‑Type/600', tags: ['Beginner'], href: links.now, img: asset('cam-now'), alt: asset('cam3q-now'), size: ['60%', '57%'], cov: [0.863, 0.552] },
    { id: 'now-plus', name: 'Now+', level: 'Beginner', film: 'i‑Type/600', tags: ['Beginner'], href: links.nowPlus, img: asset('cam-now-plus'), alt: asset('cam3q-now-plus'), cov: [0.874, 0.628] },
    { id: 'go', name: 'Go', level: 'Beginner', film: 'Go Film', tags: ['Beginner'], href: links.go, img: asset('cam-go'), alt: asset('cam3q-go'), capw: 440, cov: [0.89, 0.67] },
    { id: 'mod', name: 'MOD', level: 'Beginner', film: 'i‑Type', tags: ['Beginner'], href: links.mod, img: asset('cam-mod'), alt: asset('cam3q-mod'), cov: [0.867, 0.554] },
    { id: 'flip', name: 'Flip', level: 'Intermediate', film: 'i‑Type/600', tags: ['Intermediate'], href: links.flip, img: asset('cam-flip'), alt: asset('cam3q-flip'), cov: [0.896, 0.744] },
    { id: 'i2', name: 'I-2', level: 'Advanced', film: 'i‑Type/600', tags: ['Advanced'], href: links.i2, img: asset('cam-i2'), alt: asset('cam3q-i2'), size: ['70%', '50%'], cov: [0.866, 0.706] },
  ];
  const FILTERS = ['Beginner', 'Intermediate', 'Advanced'];
  // 레퍼런스 줄 구성: 2개(6+6) → 3개(4+4+4) → 1개(12) 반복. 2개 줄은 왼쪽 정사각, 오른쪽 가로형
  const ROWS = [[6, 6], [4, 4, 4], [12]];
  const RATIO = { '6a': '1 / 1', '6b': '927 / 642', 4: '1 / 1', 12: '16 / 9' };
  const wv = $('worksView');
  const wvTerms = $('wvTerms');
  const wvGrid = $('wvGrid');
  const wvList = $('wvList');
  const wvFilter = $('wvFilter');
  const wlPrev = $('wlPrev');
  const vt = $('vt');
  let activeFilter = null;
  const pad2 = (n) => String(n).padStart(2, '0');
  const ALL_LABEL = `All Cameras<sup>(${pad2(CAMS.length)})</sup>`;
  wvTerms.innerHTML = `<span class="term all" data-f="" tabindex="0">${ALL_LABEL}</span>` +
    FILTERS.map((f, i) => `<span class="term-x" style="--i:${i}"><span> / <span class="term" data-f="${f}" tabindex="0">${f}<sup>(${String(CAMS.filter((c) => c.tags.includes(f)).length).padStart(2, '0')})</sup></span></span></span>`).join('');
  function renderWorks() {
    const list = CAMS.filter((c) => !activeFilter || c.tags.includes(activeFilter));
    let html = '', k = 0, r = 0;
    while (k < list.length) {
      const row = ROWS[r % ROWS.length].slice(0, list.length - k);
      const spans = row.length === 1 ? [12] : row.length === 2 ? [6, 6] : row;
      spans.forEach((span, j) => {
        const c = list[k++];
        const ratio = span === 6 ? RATIO[j === 0 ? '6a' : '6b'] : RATIO[span];
        html += `<a class="wc" href="${c.href}"${ext(c.href)} style="--span:${span};--ratio:${ratio}">
          <div class="wc-media"><div class="wc-zoom" style="${c.size ? `--mw:${c.size[0]};--mh:${c.size[1]};` : ''}${c.capw ? `--capw:calc(${c.capw} * var(--u));` : ''}"><img class="f" src="${c.img}" data-cov="${c.cov[0]}" alt="Polaroid ${c.name} 카메라 정면" /><img class="q" src="${c.alt}" data-cov="${c.cov[1]}" alt="Polaroid ${c.name} 카메라 측면" /></div></div>
          <div class="wc-meta"><span>${c.name}</span><span class="r"><span class="roll"><span>${c.level}</span><span>View camera</span></span></span></div>
        </a>`;
      });
      r++;
    }
    wvGrid.innerHTML = html;
    // 호버 전후 카메라가 같은 크기로 보이게: 사진 틀이 아니라 '카메라가 실제로 차지하는 면적'(불투명 픽셀)을 같게 맞춘다
    // 3/4 사진은 사선 구도라 틀 안의 빈 공간이 많아서, 틀 면적만 맞추면 카메라가 작아 보인다
    wvGrid.querySelectorAll('.wc-zoom').forEach((z) => {
      const f = z.querySelector('.f'), q = z.querySelector('.q');
      const fit = () => {
        if (!f.naturalWidth || !q.naturalWidth || !f.offsetWidth) return;
        const fc = +f.dataset.cov || 1, qc = +q.dataset.cov || 1;
        let k = Math.sqrt((f.offsetWidth * f.offsetHeight * fc) / (q.naturalWidth * q.naturalHeight * qc));
        k = Math.min(k, (z.offsetWidth * 0.9) / q.naturalWidth, (z.offsetHeight * 0.86) / q.naturalHeight, (innerWidth / 1920 * 640) / q.naturalWidth); // 카드 밖으로 넘치지 않게
        q.style.width = `${((q.naturalWidth * k) / z.offsetWidth) * 100}%`;
        q.style.maxWidth = 'none'; q.style.maxHeight = 'none';
      };
      [f, q].forEach((im) => (im.complete ? fit() : im.addEventListener('load', fit)));
      z._fit = fit;
    });
    wvList.innerHTML = `<div class="wl wl-head" aria-hidden="true"><span>Model</span><span class="s"></span><span class="s">Difficulty</span><span class="go"></span></div>` + list.map((c) => `<a class="wl" href="${c.href}"${ext(c.href)} data-img="${c.img}"><span>${c.name}</span><span class="s"></span><span class="s"><span class="roll"><span>${c.level}</span><span>View camera</span></span></span><span class="go">→</span></a>`).join('');
    wvList.querySelectorAll('.wl').forEach((row) => {
      row.addEventListener('pointerenter', () => { wlPrev.querySelector('img').src = row.dataset.img; wlPrev.classList.add('on'); });
      row.addEventListener('pointerleave', () => wlPrev.classList.remove('on'));
    });
    wvTerms.classList.toggle('filtered', !!activeFilter);
    updateTitle();
    wvTerms.querySelectorAll('.term').forEach((t) => t.classList.toggle('on', !!activeFilter && t.dataset.f === activeFilter));
  }
  const lp = { tx: 0, ty: 0, x: 0, y: 0 };
  on(window, 'pointermove', (e) => { lp.tx = e.clientX; lp.ty = e.clientY; }, { passive: true });
  // 카드 위에서 작은 사진이 커서를 따라오고, 목록 보기에서는 카메라 카드가 커서를 따라온다
  function worksFrame() {
    lp.x += (lp.tx - lp.x) * 0.14; lp.y += (lp.ty - lp.y) * 0.14;
    wlPrev.style.translate = `${(lp.x + 30).toFixed(1)}px ${(lp.y - wlPrev.offsetHeight / 2).toFixed(1)}px`;
  }
  renderWorks();

  function updateTitle() {
    const all = wvTerms.querySelector('.term.all');
    const open = wv.classList.contains('open');
    all.innerHTML = !open && activeFilter ? `${activeFilter}<sup>(${pad2(CAMS.filter((c) => c.tags.includes(activeFilter)).length)})</sup>` : ALL_LABEL;
  }
  // Filters: 올리면 + 가 나타나고, 누르면 분류가 한 줄씩 올라오며 Close × 로 바뀐다
  function setFilterOpen(open) {
    wv.classList.toggle('open', open);
    wvFilter.setAttribute('aria-expanded', open);
    updateTitle();
    if (open) requestAnimationFrame(() => requestAnimationFrame(() => wv.classList.add('shown')));
    else wv.classList.remove('shown');
  }
  on(wvFilter, 'click', () => setFilterOpen(!wv.classList.contains('open')));
  on(wvTerms, 'click', (e) => {
    const t = e.target.closest('.term'); if (!t) return;
    activeFilter = t.dataset.f || null;
    renderWorks(); setFilterOpen(false);
  });
  on(wvTerms, 'keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('term')) e.target.click(); });
  vt.querySelectorAll('button').forEach((b) => on(b, 'click', () => {
    vt.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    wvGrid.hidden = b.dataset.v !== 'grid'; wvList.hidden = b.dataset.v !== 'list';
  }));

  /* ───────── 페이지 전환 ───────── */
  const mainEl = $('camTop');
  const pt = $('pt');
  let busy = false;
  let homeY = 0; // All Cameras로 들어가기 직전 메인 페이지 스크롤 위치
  let worksY = 0; // All Cameras 페이지에서 보던 위치 (뒤로 가기 때 브라우저가 먼저 스크롤을 옮겨도 이 값으로 고정)
  const header = () => document.querySelector('header[data-tone]'); // 공통 SiteHeader
  function swapTo(next) {
    if (busy || next === view) return;
    busy = true;
    const toWorks = next === 'works';
    const hd = REDUCE ? null : header();
    let hdHide = null;
    const incoming = toWorks ? wv : mainEl;
    const outgoing = toWorks ? mainEl : wv;
    smoothing = false;
    if (toWorks) { activeFilter = null; renderWorks(); setFilterOpen(false); }
    const backY = toWorks ? 0 : homeY;
    const clearPt = () => { pt.classList.add('instant'); pt.classList.remove('run', 'out'); void pt.offsetWidth; pt.classList.remove('instant'); };
    const finish = () => {
      if (!alive) return;
      clearPt();
      if (!toWorks) pill.classList.remove('gone');
      outgoing.hidden = true;
      incoming.classList.remove('view-in', 'up', 'full');
      outgoing.classList.remove('view-old');
      view = next;
      incoming.scrollTop = 0;
      if (!toWorks) { splitAll(); measure(); } // 메인으로 돌아오면 줄 나눔과 단어 위치를 다시 잰다
      scrollTo(0, backY); cur = target = lastSet = backY;
      vt.classList.remove('gone'); vt.classList.toggle('on', toWorks);
      // 헤더: 전환 동안 감춰 둔 상태에서 끊김 없이 위에서 아래로 내려오며 나타난다
      if (toWorks && hd && !REDUCE) {
        const show = hd.animate([{ opacity: 0, transform: 'translate3d(0, -100%, 0)' }, { opacity: 1, transform: 'translate3d(0, 0, 0)' }], { duration: 900, easing: 'cubic-bezier(.23, 1, .32, 1)' });
        hdHide?.cancel();
        show.onfinish = show.oncancel = () => { delete hd.dataset.historyTheme; }; // 색 고정을 풀어 다시 배경을 보고 정하게
      }
      busy = false;
    };
    if (REDUCE) { incoming.hidden = false; wvGrid.querySelectorAll('.wc-zoom').forEach((z) => z._fit && z._fit()); finish(); return; }
    if (!toWorks) {
      // 역재생: (들어올 때) 아래→위, 좁은 창 → 전체  ⇒  (돌아갈 때) 전체 → 좁은 창, 위→아래
      const sy = worksY;
      vt.classList.add('gone'); vt.classList.remove('on');   // Explore 버튼은 그 자리에서 바로 감춘다
      outgoing.classList.add('view-out');
      outgoing.scrollTop = sy;                       // 보던 위치 그대로 고정한 채 내려간다
      mainEl.style.transition = 'none';
      mainEl.classList.add('view-old');              // 메인은 들어갈 때 밀려 올라갔던 자리에서 시작
      incoming.hidden = false;
      splitAll(); measure();
      scrollTo(0, backY); cur = target = lastSet = backY;
      view = next; scene(backY);          // 메인 연출을 바로 이 위치 기준으로 맞춰 두고 계속 움직이게
      void mainEl.offsetWidth; mainEl.style.transition = '';
      pt.classList.add('run');
      setTimeout(() => outgoing.classList.add('narrow'), 60);
      setTimeout(() => { outgoing.classList.add('down'); mainEl.classList.remove('view-old'); pt.classList.add('out'); }, 300);
      setTimeout(() => {
        if (!alive) return;
        outgoing.hidden = true; outgoing.classList.remove('view-out', 'narrow', 'down'); outgoing.scrollTop = 0;
        clearPt();
        vt.classList.remove('gone');
        pill.classList.remove('gone'); pillFrame();   // 메인 버튼은 덮던 페이지가 다 빠진 뒤 아래에서 올라온다
        busy = false;
      }, 1350);
      return;
    }
    pill.classList.add('gone'); pill.classList.remove('on');   // 메인 버튼은 그 자리에서 바로 감춘다
    // 헤더: 화면이 어두워지는 동안 같이 서서히 감춘다 (전환 중 색이 흰색↔검정으로 바뀌다가 툭 사라지던 것 방지)
    if (hd) hdHide = hd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease', fill: 'forwards' });
    pt.classList.add('run');
    incoming.classList.add('view-in');   // 화면 아래(시작 위치)에 먼저 둔 뒤에 보이게 한다
    incoming.hidden = false;
    wvGrid.querySelectorAll('.wc-zoom').forEach((z) => z._fit && z._fit());
    void incoming.offsetWidth;
    setTimeout(() => { incoming.classList.add('up'); outgoing.classList.add('view-old'); }, 260);
    setTimeout(() => {
      incoming.classList.add('full');
      // 새 화면(밝은 배경)이 다 덮은 뒤, 헤더가 보이기 전에 미리 검정 글자로 바꿔 둔다 (공통 헤더의 색 지정 속성 사용)
      if (alive && hd) hd.dataset.historyTheme = 'light';
    }, 1150);
    setTimeout(finish, 1500);
  }
  const goWorks = () => { if (busy || view !== 'home') return; homeY = scrollY; nav.toWorks(); };
  root.querySelectorAll('[data-go="works"]').forEach((a) => on(a, 'click', (e) => { e.preventDefault(); goWorks(); }));
  on(pillLink, 'click', (e) => { if (pillLink.dataset.go) { e.preventDefault(); goWorks(); } });
  // 사이트 안 링크는 새로고침 없이 이동
  on(root, 'click', (e) => { const a = e.target.closest('a[data-internal]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); nav.go(a.getAttribute('href')); });
  // ← : 메인에서 들어왔으면 브라우저 뒤로 가기, 주소로 바로 들어왔으면 메인으로 전환
  on($('wvBack'), 'click', () => { if (!wvList.hidden) { vt.querySelector('[data-v="grid"]').click(); scrollTo(0, 0); cur = target = lastSet = 0; return; } nav.back(); });
  if (location.hash === '#all-cameras') { mainEl.hidden = true; wv.hidden = false; view = 'works'; vt.classList.add('on'); }

  /* ───────── 매 프레임 ───────── */
  function frame(t) {
    const dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
    if (smoothing) {
      cur += (target - cur) * (1 - Math.exp(-dt / TAU));
      if (Math.abs(target - cur) < 0.4) { cur = target; smoothing = false; }
      lastSet = Math.round(cur); scrollTo(0, cur);
    }
    if (view === 'home') { scene(smoothing ? cur : scrollY); pillFrame(); mouseFrame(); rvFrame(); }
    else { pill.classList.remove('on'); worksFrame(); if (!busy) worksY = scrollY; }
    if (alive) requestAnimationFrame(frame);
  }
  measure();
  document.fonts?.ready.then(() => { if (alive) { splitAll(); measure(); } });
  let fT; document.fonts && on(document.fonts, 'loadingdone', () => { clearTimeout(fT); fT = setTimeout(() => { splitAll(); measure(); }, 120); });
  requestAnimationFrame(frame);

  /* ───────── How it works: 올리거나 누르면 그 항목이 검정으로, 사진이 바뀐다 ───────── */
  const pItems = [...pList.querySelectorAll('.p-item')];
  const pImgs = [...pMedia.querySelectorAll('img')];
  const pSteps = [...pInfo.children];
  const setStep = (i) => { [pItems, pImgs, pSteps].forEach((g) => g.forEach((el, k) => el.classList.toggle('on', k === i))); };
  pItems.forEach((p, i) => { on(p, 'pointerenter', () => setStep(i)); on(p, 'click', () => setStep(i)); on(p, 'focus', () => setStep(i)); });
  setStep(0);

  /* ───────── Works: 손글씨 모델명 드로잉 ───────── */
  root.querySelectorAll('.work-title .ws').forEach((svg) => {
    const g = SCRIPT[svg.dataset.ws];
    const ps = [...svg.querySelectorAll('.ws-mask')];
    const WRITE = 950, RETRACE = 6, LIFT = 0;
    const total = g.strokes.reduce((a, st) => a + (st.fast ? st.len / RETRACE : st.len), 0);
    let anims = [], drawn = false;
    const reset = () => { anims.forEach((a) => a.cancel()); anims = []; ps.forEach((p) => { p.style.strokeDashoffset = '1'; p.style.strokeDasharray = ''; }); };
    const play = () => { reset(); let t = 120;
      g.strokes.forEach((st, i) => { if (st.lift) t += LIFT;
        const dur = Math.max(16, (WRITE * (st.fast ? st.len / RETRACE : st.len)) / total);
        const pth = svg.querySelector(`.ws-mask[data-i="${i}"]`);
        if (!pth) { t += dur; return; } // 되짚는 획은 시간만 흐른다
        // 획 길이에 비례한 시간 + 선형 → 단어 전체가 일정한 속도로 써진다
        const an = pth.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: dur, delay: t, easing: 'linear', fill: 'both' });
        an.onfinish = () => { pth.style.strokeDasharray = 'none'; }; // 다 쓴 획은 점선 처리를 풀어 외곽을 매끈하게
        anims.push(an); t += dur; }); };
    if (REDUCE) { ps.forEach((p) => (p.style.strokeDashoffset = '0')); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.6 && !drawn) { drawn = true; play(); }
      else if (!e.isIntersecting && drawn) { drawn = false; reset(); }
    }, { threshold: [0, 0.6] });
    io.observe(svg);
    offs.push(() => { io.disconnect(); reset(); });
  });

  return {
    swapTo,
    destroy() {
      alive = false;
      offs.forEach((f) => f());
      clearTimeout(rT); clearTimeout(fT);
    },
  };
}
