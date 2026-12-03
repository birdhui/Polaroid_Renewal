import { asset12, asset14, asset15, asset18, asset29, asset30, asset31 } from './storyAssets.js';
export function initHistoryStory(root) {
 let disposed = false;
 const controller = new AbortController();
 const timers = new Set();
 let frameId = null;
 const listen = (target, type, listener, options = {}) => target.addEventListener(type, listener, { ...options, signal: controller.signal });
 const addEventListener = (type, listener, options) => listen(window, type, listener, options);
 const requestAnimationFrame = callback => { frameId = window.requestAnimationFrame(callback); return frameId; };
 const setTimeout = (callback, delay) => { const id = window.setTimeout(() => { timers.delete(id); if (!disposed) callback(); }, delay); timers.add(id); return id; };
 const clearTimeout = id => { window.clearTimeout(id); timers.delete(id); };
 // #story의 문서 기준 위치는 layout()에서 한 번만 재서 저장한다. (매 프레임 getBoundingClientRect를 부르면 강제 레이아웃이 생김)
 let storyTopY = 0;
 const storyTop = () => storyTopY;

const CH = [
  { year: 1937, img: asset12, hl: '편광 기술에서 시작된 혁신의 역사',
    bd: '1937년, 에드윈 랜드는 편광 기술을 기반으로 폴라로이드 코퍼레이션을 출범시켰습니다.<br>빛을 연구하던 작은 시작은 훗날 사진의 역사를 바꾸는 혁신으로 이어졌습니다.' },
  { year: 1943, img: asset29, hl: '작은 바램에서 시작된 순간을 담는 새로운 방식',
    bd: '“찍은 사진을 왜 바로 볼 수 없나요?” 딸의 질문에서 영감을 얻은 에드윈 랜드는 촬영한 사진을<br>그 자리에서 볼 수 있는 새로운 방식을 구상했습니다. 그렇게 즉석사진을 향한 폴라로이드의 여정이 시작됐습니다.' },
  { year: 1948, img: asset14, hl: '폴라로이드 즉석사진의 탄생',
    bd: '1947년 즉석사진 기술을 공개한 데 이어, 이듬해 첫 상용 카메라인 랜드 카메라 모델 95를 선보였습니다.<br>촬영한 자리에서 사진을 확인할 수 있는, 즉석사진의 시대가 열린 것입니다.' },
  { year: 1981, img: asset15, hl: '사람들의 일상으로 이어진 즉석사진의 혁신',
    bd: '1972년, 필름을 분리할 필요 없는 SX-70이 등장 후 One Stop과 600시리즈는 즉석사진의 경험을 넓혔습니다.<br>폴라로이드는 일상의 추억을 남기는 카메라이자, 예술가들의 표현 도구로 자리 잡았습니다.' },
  { year: 2008, img: asset30, hl: '시대의 변화 속 멈춰 선 폴라로이드',
    bd: '디지털 사진의 확산 속에서 폴라로이드는 2001년 파산보호를 신청하고 2008년 즉석필름 생산을 중단했습니다.<br>오랜 시간 이어온 폴라로이드 즉석사진의 미래는 불확실해졌습니다.' },
  { year: 2017, img: asset31, hl: '한 장의 사진을 포기하지 않은 사람들',
    bd: '2008년, ‘임파서블 프로젝트’는 네덜란드의 마지막 폴라로이드 필름 공장을 되살리고 필름 재개발에 도전했습니다.<br>그 노력은 2017년 ‘폴라로이드 오리지널스’의 출범으로 이어졌습니다.' },
  { year: 2026, img: asset18, hl: '다시 쓰는 폴라로이드 역사 그리고 NOW',
    bd: '2020년, 폴라로이드는 본래의 이름으로 돌아와 ‘Now’를 선보였습니다.<br>사진을 기다리는 설렘과 한 장의 추억을 남기는 감성은 오늘날에도 이어지고 있습니다.' }
];
const n = CH.length;
const header = root.closest('main')?.previousElementSibling;
const els = new Map();                   // 매 프레임 반복되는 querySelector를 줄이기 위해 찾은 요소를 저장
const $ = id => {
  if (id === 'gnb') return header;
  let el = els.get(id);
  if (!el) { el = root.querySelector(`#${id}`); if (el) els.set(id, el); }
  return el;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const bellAt = (x, c, w) => Math.exp(-Math.pow((x - c) / w, 2));
const B = reduced ? 0 : 1;               // 블러 사용 여부
/* 휴대폰·태블릿(터치 기기, 폭 600 미만): CSS filter:blur 를 쓰지 않는다 (랜딩과 같은 기준).
   모바일 사파리는 매 프레임 값이 바뀌는 filter:blur 층을 그때마다 다시 그려야 해서, 화면 가득한 연도 섹션·큰 글자에 블러가 걸리는 구간에서 버벅였음.
   글자는 text-shadow 로 같은 흐림을 흉내 내고(textBlur), 글자가 아닌 것(연도 섹션 전체·사진)은 흐림 없이 투명도·크기 변화만 남긴다. */
const LITE = matchMedia('(pointer: coarse)').matches || innerWidth < 600;
const tbColor = new WeakMap();
function textBlur(el, px) {
  const s = el.style;
  if (!LITE) { s.filter = px > 0.05 ? `blur(${px.toFixed(2)}px)` : 'none'; return; }
  if (!(px > 0.05)) { if (s.textShadow) { s.color = ''; s.textShadow = ''; } return; }
  let c = tbColor.get(el);
  if (!c) {                                    // 원래 글자색을 한 번만 읽어 둠
    const was = s.color; s.color = '';
    c = (getComputedStyle(el).color.match(/[\d.]+/g) || [255, 255, 255]).map(Number); if (c.length < 4) c[3] = 1;
    s.color = was; tbColor.set(el, c);
  }
  const [r, g, b, a] = c, k = Math.min(1, px / 5);
  s.color = `rgba(${r},${g},${b},${(a * (1 - 0.92 * k)).toFixed(3)})`;
  s.textShadow = `0 0 ${px.toFixed(2)}px rgba(${r},${g},${b},${(a * (0.45 + 0.55 * k)).toFixed(3)})`;
}
/* 레이아웃 기준 화면 높이: 휴대폰은 스크롤할 때 주소창이 접혔다 펴지며 innerHeight 가 계속 바뀌는데, 그때마다 layout() 을 다시 하면
   전체 길이(약 20화면)가 한꺼번에 늘었다 줄고 장면 위치가 통째로 밀려 화면이 튀고 떨렸음 (주소창 80px → 길이 약 1,900px 변화).
   그래서 터치 기기에서는 CSS 100vh 와 같은 '가장 큰 화면 높이'를 기준으로 쓰고, 폭은 그대로이고 높이만 조금 바뀐 resize 는 무시한다. */
const COARSE = matchMedia('(pointer: coarse)').matches;
const vhProbe = document.createElement('i');
vhProbe.setAttribute('aria-hidden', 'true');
vhProbe.style.cssText = `position:absolute;left:0;top:0;width:0;height:${window.CSS?.supports?.('height', '100lvh') ? '100lvh' : '100vh'};visibility:hidden;pointer-events:none`;
root.appendChild(vhProbe);
const viewH = () => (COARSE ? Math.max(innerHeight, vhProbe.offsetHeight || 0) : innerHeight);
let U = 1, vh = viewH(), vw = innerWidth;

/* ================= DOM 생성 ================= */
// Since + 연도는 한 자리에 고정하고, 숫자만 다이얼처럼 굴러가며 바뀐다.
$('titles').innerHTML = `<div class="ch on title-fixed"><p class="since">The Polaroid Story</p><i class="rule" aria-hidden="true"></i><p class="year" id="titleYear" aria-label="${CH[0].year}"></p></div>`;
// 오른쪽: 연도마다 제목·본문·이미지를 한 프레임(블록)으로 묶어 세로로 이어 붙이고, 스크롤에 맞춰 자연스럽게 위로 흘러감
// 본문 줄바꿈(<br>)을 숨기는 화면에서도 문장이 붙지 않도록 <br> 앞에 띄어쓰기를 둔다.
$('track').innerHTML = CH.map((c, i) => `<article class="blk${i ? '' : ' on'}" data-year="${c.year}"><h3 class="hl">${c.hl}</h3><p class="bd">${c.bd.replace(/<br>/g, ' <br>')}</p><div class="pic" data-year="${c.year}"><img src="${c.img}" alt="${c.year}년 아카이브 사진" decoding="async"></div></article>`).join('');
const blocks = [...$('track').children];
let blockTops = [];
/* 연도 전환 (참고: ILKW about 히스토리 연도 흐름).
   앞 두 자리('19')는 제자리에 두고 뒤 두 자리만 스크롤에 맞춰 넘어간다. 1981 → 2008처럼 앞자리가 바뀔 때는 네 자리가 함께 넘어간다.
   진행도는 오른쪽 다음 블록이 올라오는 정도와 같은 값이라, 다음 블록이 자리를 잡는 순간 다음 연도도 함께 자리를 잡는다.
   ILKW처럼 화면 아래 먼 곳에서 올라오지 않고, 숫자 높이의 절반 정도 아래에서 흐린 채 올라와 선명해진다.
   이전 숫자는 먼저 위로 넘어가며 흐려지고 다음 숫자는 뒤이어 들어오므로 두 숫자가 또렷하게 겹쳐 보이지 않는다. 왼쪽 정렬. */
function yearFX(host) {
  const pres = [...new Set(CH.map(c => String(c.year).slice(0, 2)))], sufs = [...new Set(CH.map(c => String(c.year).slice(2)))];
  host.innerHTML = `<span class="yfx-pre" aria-hidden="true">${pres.map(p => `<span data-p="${p}">${p}</span>`).join('')}</span>`
    + `<span class="yfx-suf" aria-hidden="true">${sufs.map(x => `<span data-s="${x}">${x}</span>`).join('')}</span>`;
  const P = new Map([...host.querySelectorAll('[data-p]')].map(e => [e.dataset.p, e]));
  const S = new Map([...host.querySelectorAll('[data-s]')].map(e => [e.dataset.s, e]));
  const all = [...P.values(), ...S.values()];
  let pw = {}, last = '';
  const put = (e, o, y, b, left) => {
    if (!e) return;
    e.style.visibility = o > 0.004 ? 'visible' : 'hidden';
    e.style.opacity = o.toFixed(3);
    e.style.transform = `translate3d(0,${y.toFixed(2)}%,0)`;
    textBlur(e, b);
    if (left !== undefined) e.style.left = left + 'px';
  };
  // q: 0 → 1 (이전 → 다음). 나가는 숫자는 0~0.6, 들어오는 숫자는 0.4~1 구간에서 움직임
  const outS = q => { const k = clamp(q / 0.6), e = k * k * (3 - 2 * k); return [1 - e, -58 * e, 6 * B * e]; };
  const inS = q => { const k = clamp((q - 0.4) / 0.6), e = k * k * (3 - 2 * k); return [e, 58 * (1 - e), 8 * B * (1 - e)]; };
  return {
    measure() { P.forEach((e, k) => { pw[k] = e.offsetWidth; }); last = ''; },
    render(pos) {
      const n = CH.length, a = Math.max(0, Math.min(n - 1, Math.floor(pos))), q = a >= n - 1 ? 0 : pos - a;
      const key = a + ':' + q.toFixed(4);
      if (key === last) return;
      last = key;
      const from = String(CH[a].year), to = String(CH[Math.min(n - 1, a + 1)].year);
      const fp = from.slice(0, 2), fs = from.slice(2), tp = to.slice(0, 2), ts = to.slice(2);
      all.forEach(e => { e.style.visibility = 'hidden'; });
      const o = outS(q), i = inS(q);
      if (q < 1e-4 || from === to) { put(P.get(fp), 1, 0, 0); put(S.get(fs), 1, 0, 0, pw[fp] || 0); return; }
      if (fp === tp) {
        put(P.get(fp), 1, 0, 0);
        put(S.get(fs), ...o, pw[fp] || 0);
        if (ts !== fs) put(S.get(ts), ...i, pw[tp] || 0);
      } else {                                              // 1981 → 2008: 네 자리가 함께
        put(P.get(fp), ...o); put(S.get(fs), ...o, pw[fp] || 0);
        put(P.get(tp), ...i); if (S.get(ts) !== S.get(fs)) put(S.get(ts), ...i, pw[tp] || 0);
      }
    }
  };
}
const titleFX = yearFX($('titleYear'));
// 웹폰트(Outfit)가 늦게 도착하면 숫자 폭이 달라지므로 다시 잰다
if (document.fonts) listen(document.fonts, 'loadingdone', () => { if (!disposed) { titleFX.measure(); dirty = true; } });
$('dial').setAttribute('aria-valuemin', 0); $('dial').setAttribute('aria-valuemax', n - 1);
$('dial').setAttribute('aria-valuenow', 0); $('dial').setAttribute('aria-valuetext', CH[0].year + '년');   // 첫 연도도 스크린리더에 값이 전달되도록

/* 왼쪽 조리개 휠 — 메인(Landing) 조리개 목차와 같은 디자인·인터랙션.
   원통(초점 링)에 감긴 눈금: 연도 1칸 = 눈금 5개(연도 눈금 + 작은 눈금 4개), 처음·마지막 연도 바깥은 눈금 9개.
   가운데가 가장 크고 위·아래로 갈수록 짧아지고 옅어지며, 연도 글자도 링을 따라 함께 돌아감 */
const W_STEP = 5, W_EXT = 9;
const ticks = [];
$('ticks').replaceChildren();   // 개발 모드(StrictMode·HMR)에서 다시 실행될 때 이전 눈금·연도가 남아 겹치지 않도록 비우고 시작
for (let t = -W_EXT; t <= (n - 1) * W_STEP + W_EXT; t++) {
  const el = document.createElement('i');
  el.className = 'tk';
  $('ticks').appendChild(el);
  ticks.push({ el, t, major: t % W_STEP === 0 && t >= 0 && t <= (n - 1) * W_STEP });
}
const wLinks = CH.map((c, k) => { const a = document.createElement('a'); a.dataset.k = k; a.textContent = c.year; $('ticks').appendChild(a); return a; });
let WU = 1, WH = 1;                                   // 링 단위(휠 박스 높이 / 1080) · 휠 박스 높이
let wActive = 0, wAutoSec = 0, wPos = 0, wVel = 0;    // 가운데 연도 · 스프링으로 따라가는 링 위치
let peek = 0, peekT = 0, wDrag = null, wMoved = false, wNav = null;
const photos = [...root.querySelectorAll('#heroFrame .ph')].map(el => {
  const d = el.dataset;
  return { el, x: +d.x, y: +d.y, w: +d.w, h: +d.h, rot: +d.rot, fx: +d.fx, fy: +d.fy, frot: +d.frot, start: +d.start, card: el.querySelector('.card'), img: el.querySelector('img') };
});

/* ================= 레이아웃 · 타임라인 =================
   하나의 고정 무대(#story) 안에서 스크롤 위치(px)로 장면을 전환한다. 단위 k = 화면 높이
   0 ─ Hero(연도) ─ 1.4k ─ Film ─ 4.4k ─ 질문 ─ F0 ─ 플래시 ─ Why 쓰기·머물기 ─ 퇴장 ─ chStart ─ 연도 7개 ─ Q0 ─ 인용 ─ C0 ─ 클로징 ─ END */
let F0, flashLen, whyLen, introLen, chStart, WS, WE, step, Q0, QLEN, C0, END;
function layout() {
  vh = viewH(); vw = innerWidth;
  U = vw <= 820 ? vw / 820 : Math.min(vw / 1920, vh / 1080);
  const k = vh;
  // Since 1937 → 폴라로이드 사진 4장이 천천히 현상되듯 나타남 → 긴 페이지처럼 위로 올라가며 Film 등장
  RELEASE = 2.6;
  FILM_A = RELEASE + 0.9; FILM_B = RELEASE + 4.1; FILM_OUT = RELEASE + 3.6;
  F0 = (RELEASE + 5.2) * k; flashLen = 1.3 * k; whyLen = 1.5 * k; introLen = 1.3 * k; step = 0.9 * k;
  // Why 문구는 스크롤을 내리는 만큼 서서히 진해지고(WS→WE, 약 1.1화면), 조금 머문 뒤(whyLen 끝) 흐려지며 다음으로 넘어감
  WS = F0 + flashLen * 0.9; WE = F0 + flashLen + 1.0 * k;
  chStart = F0 + flashLen + whyLen + introLen;
  Q0 = chStart + (n - 1) * step + 0.5 * k; QLEN = 2.6 * k;
  C0 = Q0 + k + QLEN; END = C0 + 1.6 * k;
  $('story').style.height = (END + vh) + 'px';
  storyTopY = $('story').getBoundingClientRect().top + scrollY;
  WH = $('dial').clientHeight || 1; WU = WH / 1080;   // 링 단위 = 휠 박스 높이 / 1080 (메인 조리개와 같은 기준)
  const mobile = vw <= 820;
  photos.forEach(p => {
    const w = p.w * U, h = p.h * U;
    let left = p.x * U, top = p.y * U;
    if (mobile) {
      // 모바일: 네 장이 모인 줄 전체(가로 약 1096px)를 화면 폭에 맞춰 줄이고, 문구 아래에 둔다
      const s = Math.min(1, (vw - 24) / (1096 * U));
      const cx = p.x + p.w / 2 - 955, cy = p.y + p.h / 2 - 665;
      const ww = p.w * U * s, hh = p.h * U * s;
      left = vw / 2 + cx * U * s - ww / 2; top = vh * 0.58 + cy * U * s - hh / 2;
      Object.assign(p.el.style, { left: left + 'px', top: top + 'px', width: ww + 'px', height: hh + 'px' });
      return;
    }
    Object.assign(p.el.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
  });
  const row = $('row');                 // 텍스트+이미지 행을 정수 px로 중앙 배치
  const colR = row.querySelector('.col-r');
  if (mobile) {
    row.style.transform = 'none'; row.style.left = '72px';
    const top = 90;
    row.style.top = top + 'px';
    // 모바일은 왼쪽(제목·연도) 아래에 오른쪽 블록이 오므로, 지나간 블록이 위로 올라가 제목·연도·헤더를 덮지 않도록 블록 영역만 보이게 자른다.
    const txtH = row.querySelector('.txt').offsetHeight;
    colR.style.height = Math.max(200, vh - top - txtH - 20 - 16) + 'px';
  } else { row.style.left = ''; row.style.top = ''; row.style.transform = ''; colR.style.height = ''; }   // Figma 1705:3122: 위치는 CSS에서 화면 가운데 기준으로 잡음
  marqW = $('marq').scrollWidth;
  blockTops = blocks.map(b => b.offsetTop);
  titleFX.measure();
  lastCur = 99; dirty = true;
}
const show = (el, on) => { el.style.visibility = on ? 'visible' : 'hidden'; };

/* ================= 1. Hero: Since 1937 → 순간을 간직하는 방식 (Figma 1834:4717 → 4703 → 4789 → 4684) ================= */
// 진입: 아웃포커스 상태에서 서서히 초점이 맞으며 Since 1937이 나타나고, 그 뒤 SCROLL 표시가 생긴다.
const T_FOCUS = 1800;
const hero = { t0: performance.now(), focus: 0, done: false };
function heroIntro(now) {
  if (hero.done) return false;
  hero.focus = easeInOut(clamp((now - hero.t0 - 250) / T_FOCUS));
  if (hero.focus >= 1) {
    hero.done = true;
    $('cue').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 350, easing: 'ease-out', fill: 'forwards' });
  }
  return true;
}
function skipIntro() {                              // 동작 줄이기 or 중간에서 새로고침한 경우
  Object.assign(hero, { focus: 1, done: true });
  $('cue').style.opacity = 1;
}
let hs = 0, RELEASE = 2.6;
const M0 = 0.35, DEV = 0.9;                         // 사진이 모이기 시작하는 지점과 한 장이 제자리에 오기까지의 길이(화면 높이 배수)
function heroUpdate() {
  const p = hs;
  // Since 1937: 처음엔 초점이 맞아 들어오고, 스크롤하면 다시 초점이 풀리며 물러남
  const out = easeInOut(clamp(p / 0.55));
  const o = $('origin');
  const blur = Math.max(1 - hero.focus, out);
  o.style.opacity = (clamp(hero.focus * 1.3) * (1 - out)).toFixed(3);
  textBlur(o, B * blur * 20);
  o.style.transform = `translate(-50%,-50%) scale(${(1 + 0.035 * blur * B).toFixed(4)})`;   // .frame 가운데 정렬 유지
  o.style.visibility = out >= 1 ? 'hidden' : 'visible';
  // 폴라로이드 4장 (Figma 2046:2383): 한 장씩 차례로 가운데 줄에 조용히 내려놓는 느낌.
  // 제자리에서 조금 아래·바깥쪽에서 살짝 더 기운 채 떠올라 천천히 자리를 잡고, 그 사이 바랜 인화지가 현상되듯 색이 돌아옴
  photos.forEach(ph => {
    const d = clamp((p - M0 - ph.start) / DEV), e = easeOut(d), r = 1 - e;
    ph.el.style.transform = `translate3d(${(r * ph.fx * U).toFixed(1)}px,${(r * ph.fy * U).toFixed(1)}px,0) rotate(${(ph.rot + r * ph.frot).toFixed(2)}deg) scale(${(1 + 0.03 * r).toFixed(4)})`;
    ph.card.style.opacity = easeOut(clamp(d * 1.6)).toFixed(3);
    ph.img.style.filter = d >= 1 ? 'none'
      : `sepia(${(0.55 * r).toFixed(3)}) saturate(${(0.35 + 0.65 * e).toFixed(3)}) brightness(${(1 + 0.6 * r).toFixed(3)}) contrast(${(0.6 + 0.4 * e).toFixed(3)})` + (LITE ? '' : ` blur(${(r * 3 * B).toFixed(2)}px)`);   // 터치 기기는 흐림만 빼고 현상되는 색 변화는 그대로
  });
  // 가운데 문구: 사진이 현상되는 사이 초점이 맞으며 자연스럽게 이어짐
  const c = easeOut(clamp((p - 0.3) / 0.6)), mc = $('momentsCopy');   // 문구가 먼저 초점이 맞고, 이어서 사진이 한 장씩 모임
  mc.style.opacity = c.toFixed(3);
  textBlur(mc, B * (1 - c) * 10);
  mc.style.transform = `translate3d(0,${((1 - c) * 18 * U).toFixed(1)}px,0)`;
  $('cue').style.visibility = p > 0.08 ? 'hidden' : 'visible';
}

/* ================= 2. Film (k 단위 위치 sk) =================
   레퍼런스(ILKWANG about) 방식: 큰 문장이 줄 단위로 아래에서 마스크 리빌 →
   줄마다 다른 속도로 가로로 흘러 서로 엇갈림 → 가운데 영상 컷은 작게 열리며 커지고 어둠이 걷힘 → 빛 번짐이 지나감 */
let marqW = 0;
let FILM_A = 1.65, FILM_B = 4.85, FILM_OUT = 4.35;                    // 장면 구간 (화면 높이 배수)
const filmWords = [...root.querySelectorAll('#sFilm .w')];   // 띄어쓰기 기준 단어
const W0 = 0.05, W1 = 0.92;   // 단어 색 변화가 진행되는 구간(장면 진행률). 단어마다 앞 단어와 겹쳐 4단어 길이에 걸쳐 천천히 진해짐
const WORD_MUTED = 0.08, WORD_ON = 0.34, WORD_SPAN = 4;   // 글자 흰색 투명도: 아직 안 읽은 단어 → 읽은 단어 (디자인 .2보다 조금 진하게)
const filmS = root.querySelector('#sFilm .still'), filmDim = root.querySelector('#sFilm .dim');
const filmV = root.querySelector('#sFilm video');   // 가운데 영상: 장면이 보일 때만 재생(배터리·CPU 절약), 모션 줄이기 설정이면 포스터만 표시
let filmPlaying = false;
function filmPlay(on) {
  if (!filmV || reduced || on === filmPlaying) return;
  filmPlaying = on;
  if (on) filmV.play().catch(() => { filmPlaying = false; });
  else filmV.pause();
}
function filmUpdate(sk) {
  const p = clamp((sk - FILM_A) / (FILM_B - FILM_A));          // 0~1 장면 진행
  const sc = $('sFilm');
  // 나가는 구간: 흐려지며 사라지지 않고, 긴 페이지처럼 위로 올라가며 다음 문구가 아래에서 올라옴
  const out = clamp(sk - FILM_OUT);
  sc.style.opacity = '1';
  $('pre').style.transform = out < 1 ? `translate3d(0,${((1 - out) * vh).toFixed(1)}px,0)` : 'none';
  // 2026 화면이 위로 밀려 올라가고, 다음 장면이 아래에서 올라와 자리를 잡음
  // 하나의 페이지처럼: 2026 화면과 다음 장면이 이어 붙어 스크롤과 똑같은 속도로 함께 올라감
  const up = clamp(sk - RELEASE);
  $('sHero').style.transform = `translate3d(0,${(-up * vh).toFixed(1)}px,0)`;
  sc.style.transform = up < 1 ? `translate3d(0,${((1 - up) * vh).toFixed(1)}px,0)` : `translate3d(0,${(-out * vh).toFixed(1)}px,0)`;
  sc.style.filter = 'none';
  show(sc, sk > RELEASE && out < 1);
  filmPlay(sk > RELEASE - 0.3 && out < 1);
  // 단어가 스크롤에 맞춰 한 단어씩 차례로: 위치·블러 변화 없이 흐린 색에서 본래 색으로만 바뀜 (Text Reveal on Scroll 방식)
  const wp = reduced ? filmWords.length + WORD_SPAN : clamp((p - W0) / (W1 - W0)) * (filmWords.length + WORD_SPAN - 1);
  filmWords.forEach((w, i) => {
    const r = easeInOut(clamp((wp - i) / WORD_SPAN));
    w.style.color = `rgba(255,255,255,${(WORD_MUTED + (WORD_ON - WORD_MUTED) * r).toFixed(3)})`;
  });
  // 영상 컷: 가운데 좁은 틈으로 열리며(클립) 커지고, 어둠이 걷혔다가 끝에서 다시 살짝 어두워짐
  const e = easeOut(clamp((sk - RELEASE - 0.4) / 1.4));          // 올라오는 도중부터 열리기 시작
  const cx = (1 - e) * 34, cy = (1 - e) * 46;
  filmS.style.clipPath = `inset(${cy.toFixed(2)}% ${cx.toFixed(2)}% ${cy.toFixed(2)}% ${cx.toFixed(2)}%)`;
  const scale = 0.86 + 0.14 * e;
  filmS.style.transform = (vw <= 820 ? 'translate(-50%,-50%) ' : '') + `scale(${scale.toFixed(4)})`;
  filmS.style.filter = 'none';
  filmDim.style.opacity = (0.75 * (1 - e)).toFixed(3);

}

/* ================= 3. 질문 → 플래시 → Why ================= */
let focusIn = 0, reveal = 0, preIn = 0;
const easeOutBack2 = t => t <= 0 ? 0 : 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
function applyFlash(f) {
  // 작은 바램 문구가 흐려지며 물러나는 사이, 스크롤에 맞춰 카메라 섬광이 '촥' 터진 뒤 밝은 화면으로 번진다.
  const aOut = easeInOut(clamp(f / 0.2));
  const pa = $('preA');
  pa.style.opacity = (preIn * (1 - aOut)).toFixed(3);
  textBlur(pa, B * aOut * 10);
  // 섬광: 화면 가운데 한 점에서 터져 빛이 바깥으로 흘러 퍼지고, 그대로 밝은 화면으로 이어짐 (스크롤 위치에 연결)
  const burst = clamp((f - 0.2) / 0.5);
  const pop = $('pop');
  pop.style.transform = `scale(${(B ? 0.02 + 2.4 * easeOut(burst) : 2.4).toFixed(4)})`;
  pop.style.opacity = (burst <= 0 ? 0 : Math.min(1, burst * 5) * (1 - easeInOut(clamp((f - 0.62) / 0.25)))).toFixed(3);
  const growIn = easeOut(clamp((f - 0.24) / 0.3));
  const fill = easeInOut(clamp((f - 0.4) / 0.4));
  const scale = 0.04 + 0.96 * growIn + 2.5 * fill;
  const fl = $('flash');
  fl.style.transform = `scale(${(U * (B ? scale : 1 + 2.5 * fill)).toFixed(4)})`;
  fl.style.opacity = clamp((f - 0.24) / 0.06).toFixed(3);
  $('ivory').style.opacity = easeInOut(clamp((f - 0.45) / 0.35)).toFixed(3);
  show($('pre'), preIn > 0 && f < 0.5);
  show(fl, f > 0.23 && f < 0.95);
  show(pop, f > 0.19 && f < 0.9);
}
function applyIntro(t, w) {
  // Why 문구: 왼쪽부터 서서히 글씨가 드러나고(Figma 1834:4671 → 4673), 퇴장할 때는 초점이 풀리며 사라짐(1834:4675)
  const qFade = easeInOut(clamp((t - 0.08) / 0.65));
  // Why 문구는 화면이 밝아진 뒤, 스크롤을 내리는 만큼 투명에서 점점 진해짐 (되돌리면 다시 옅어짐)
  focusIn = reduced ? (w > 0 ? 1 : 0) : w;
  const q = $('intro'), r = focusIn;
  const qt = $('quote');
  // 글씨를 써 내려가듯: 왼쪽부터 오른쪽으로 부드러운 경계(약 10%)가 지나가며 글자가 드러남 (스크롤 진행 r에 맞춰, 되돌리면 다시 지워짐)
  if (r >= 1) { qt.style.maskImage = 'none'; qt.style.webkitMaskImage = 'none'; }
  else {
    const edge = -10 + 110 * easeInOut(r);
    const m = `linear-gradient(90deg,#000 ${edge.toFixed(2)}%,transparent ${(edge + 10).toFixed(2)}%)`;
    qt.style.maskImage = m; qt.style.webkitMaskImage = m;
  }
  qt.style.transform = 'none';
  if (LITE) textBlur(qt, B * qFade * 14);                        // 터치 기기: 글자에만 text-shadow 흐림
  else q.style.filter = B && qFade > 0 ? `blur(${(qFade * 14).toFixed(2)}px)` : 'none';
  q.style.transform = 'none';
  q.style.opacity = (clamp(r * 6) * (1 - qFade)).toFixed(3);   // 투명도는 바로 차오르고, 드러나는 정도는 위의 마스크가 맡음
  q.style.visibility = (qFade >= 1 || r <= 0) ? 'hidden' : 'visible';
  const a = clamp((t - 0.3) / 0.3), h = $('hist');
  h.style.opacity = a;
  h.style.filter = a >= 1 || LITE ? 'none' : `blur(${(14 * (1 - a) * B).toFixed(2)}px)`;   // 터치 기기: 화면 가득한 섹션은 흐림 없이 투명도·크기로만
  h.style.transform = a >= 1 ? 'none' : `scale(${(1 - 0.04 * (1 - a) * B).toFixed(4)})`;
  reveal = clamp((t - 0.55) / 0.4);
  // 구분선은 연도와 함께 흐린 상태에서 한 번에 나타남 (가운데에서 펼쳐지는 효과 없음)
}

/* ================= 다이얼 (메인 조리개 목차와 같은 그리기) ================= */
let lastCur = 99, lastReveal = -1, dirty = true;
// 피그마 값에서 역산: 눈금 1칸 = 0.05rad, 링 반지름 252.6px, 크기 = cos^1.2, 투명도 = 크기^1.25 (@1080)
function drawWheel() {
  const Uw = WU, TH = 0.05, Rr = 252.6 * Uw, CY = WH / 2, P = wPos * W_STEP;
  const CUT = 0.74;                                           // 보이는 링 길이: 가운데 위아래로 눈금 약 15개씩
  for (const k of ticks) {
    const ang = (k.t - P) * TH;
    if (Math.abs(ang) > CUT) { if (k.el.style.opacity !== '0') k.el.style.opacity = 0; continue; }
    const sc = Math.pow(Math.cos(ang), 1.2);
    const q = Math.min(1, Math.abs(ang) / CUT);              // 0 = 가운데, 1 = 양 끝
    const len = 1 - 0.78 * Math.pow(q, 1.15);                // 양 끝으로 갈수록 선이 점점 짧아짐
    const op = Math.pow(1 - q, 1.35);                        // 양 끝으로 갈수록 옅어져 사라짐
    const x = (56 - 40 * sc) * Uw, y = CY + Math.sin(ang) * Rr;
    const rv = reveal >= 1 ? 1 : clamp((reveal * 1.25 - y / WH) * 6);   // 처음 나타날 때 위에서 아래로 차례로 보임
    k.el.style.width = ((k.major ? 20 : 7) * len * Uw).toFixed(2) + 'px';
    k.el.style.transform = `translate3d(${x.toFixed(2)}px, ${(y - 0.5).toFixed(2)}px, 0) scaleY(${Math.max(0.5, sc).toFixed(3)})`;
    k.el.style.opacity = (op * (k.major ? 0.8 : 0.45) * rv).toFixed(3);
  }
  const nearK = Math.round(wPos);
  wLinks.forEach((a, i) => {
    const ang = (i * W_STEP - P) * TH, d = Math.abs(i - wPos);
    if (Math.abs(ang) > CUT) { a.style.opacity = 0; return; }
    const sc = Math.pow(Math.cos(ang), 1.2), op = Math.pow(1 - Math.min(1, Math.abs(ang) / CUT), 1.35) * Math.max(0, Math.min(1, 1.5 - d * 0.5));
    const cx = (56 + 14 * sc) * Uw, y = CY + Math.sin(ang) * Rr;   // 라벨 중심: 눈금 행의 x=70 지점
    const rv = reveal >= 1 ? 1 : clamp((reveal * 1.25 - y / WH) * 6);
    a.style.transform = `translate3d(${(cx - 28 * Uw).toFixed(2)}px, ${y.toFixed(2)}px, 0) translateY(-50%) scale(${(sc * (a.matches(':hover') ? 1.1 : 1)).toFixed(3)})`;
    a.style.opacity = (op * rv).toFixed(3);
    a.classList.toggle('on', i === nearK);
  });
}
const setYear = y => { $('titleYear').setAttribute('aria-label', String(y)); };

/* ================= 챕터 전환: 랙 포커스 크로스페이드 ================= */
const anim = (el, kf, o) => el.animate(kf, Object.assign({ fill: 'backwards' }, o));
let active = 0;
function change(from, to) {
  active = to;
  $('hist').dataset.year = CH[to].year;
  setYear(CH[to].year);
  $('dial').setAttribute('aria-valuenow', to);
  $('dial').setAttribute('aria-valuetext', CH[to].year + '년');
  blocks.forEach((b, i) => b.classList.toggle('on', i === to));
}

/* ================= 5. 인용 → 6. 클로징 ================= */
function quoteUpdate(sy) {
  // 2026 화면이 페이지처럼 위로 올라가고, 바로 아래 그라데이션 화면(Figma 1396:4762)이 이어 올라옴
  const u = clamp((sy - Q0) / vh), p = clamp((sy - Q0 - vh) / QLEN);
  $('hist').style.translate = `0 ${(-u * vh).toFixed(1)}px`;
  $('dial').style.opacity = (1 - easeOut(clamp(u / 0.35))).toFixed(3);     // 연도 다이얼은 자연스럽게 사라짐
  const sc = $('sQuote');
  sc.style.opacity = u > 0 ? 1 : 0;
  sc.style.translate = `0 ${((1 - u) * vh).toFixed(1)}px`;
  show(sc, u > 0 && sy < C0 + 0.7 * vh);
  const cIn = easeOut(clamp((sy - Q0 - 1.05 * vh) / (0.6 * vh)));
  $('qGrad').style.opacity = (1 - cIn).toFixed(3);
  $('sQuote').querySelector('.frame').style.opacity = cIn.toFixed(3);
  const travel = marqW - (1920 - 164) * U;
  $('marq').style.transform = `translate3d(${((1 - p) * 520 * U - p * travel).toFixed(1)}px,0,0)`;
  const a = easeOut(clamp(p / 0.4));
  $('land').style.transform = `translate3d(0,${((1 - a) * 160 * U).toFixed(1)}px,0)`;
  $('land').style.opacity = 0.2 + 0.8 * a;
  [$('qEn'), $('qKr')].forEach((el, i) => {
    const qq = easeOut(clamp((p - 0.28 - i * 0.06) / 0.25));
    el.style.opacity = qq;
    textBlur(el, (1 - qq) * 10 * B);
  });
}
const closeSpans = [...root.querySelectorAll('#sClose span')];
function closeUpdate(sy) {
  const cIn = clamp((sy - C0) / (0.5 * vh)), sc = $('sClose');
  sc.style.opacity = cIn.toFixed(3);
  show(sc, cIn > 0);
  closeSpans.forEach((el, i) => {
    const a = easeOut(clamp((sy - C0 - (0.25 + 0.22 * i) * vh) / (0.5 * vh)));
    el.style.opacity = a.toFixed(3);
    textBlur(el, a < 1 ? (1 - a) * 12 * B : 0);
    el.style.transform = `translateY(${((1 - a) * 14).toFixed(1)}px)`;
  });
}

/* GNB 호버(메뉴 롤)는 공통 SiteHeader 가 맡는다 */

/* ================= 폴라로이드 만져보기 (마우스 호버) =================
   커서를 올리면 사진을 손으로 살짝 집어 든 것처럼: 커서 쪽으로 기울고 조금 들려 그림자가 깊어지며, 인화지 표면에 빛이 커서를 따라 비침.
   스크롤 모션(.ph의 transform)과 겹치지 않도록 안쪽 .card에만 적용. 마우스가 있는 기기에서만, 모션 줄이기 설정이면 끔 */
function setupCardTouch() {
  if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  photos.forEach(ph => {
    const c = ph.card;
    listen(ph.el, 'pointermove', e => {
      const r = ph.el.getBoundingClientRect();
      const x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top) / r.height);
      c.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg');
      c.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg');
      c.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      if (!ph.el.classList.contains('is-touch')) ph.el.classList.add('is-touch');
    });
    listen(ph.el, 'pointerleave', () => {
      ph.el.classList.remove('is-touch');
      c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
    });
  });
}
setupCardTouch();

/* ================= GNB 테마 ================= */
function gnbTheme(f, sy) {
  if (!header) return;
  header.dataset.historyTheme = lastF > 0.65 && sy < Q0 + 1.2 * vh ? 'light' : 'dark';
  // 스크롤할 때 숨겼다 다시 보이는 동작은 공통 SiteHeader 가 맡는다
}

/* ================= 메인 루프 ================= */
let cur = 0, vel = 0, lastF = -1, lastT = -1, lastW = -1, lastH = -1, lastFi = -1, lastPre = -1;
const near = (a, b) => Math.abs(a - b) < 0.0004;
// 마우스 휠은 한 칸에 100px 이상 뚝뚝 끊겨 움직이므로, 장면은 실제 스크롤 값을 부드럽게 따라가는 값(ss)으로 그린다.
let ss = null, lastNow = performance.now(), yp = 0, lastRaw = null, lastMove = 0;
const follow = (dt, rate) => (reduced ? 1 : 1 - Math.pow(1 - rate, dt / 16.667));
function frame() {
  if (disposed) return;
  const now = performance.now(), dt = Math.min(64, now - lastNow); lastNow = now;
  const raw = scrollY - storyTop();
  if (ss === null || Math.abs(raw - ss) > 2.5 * vh) ss = raw;      // 첫 프레임·앵커 이동처럼 큰 점프는 그대로 반영
  else { ss += (raw - ss) * follow(dt, 0.16); if (Math.abs(raw - ss) < 0.3) ss = raw; }
  const sy = ss, sk = sy / vh;
  const hp = clamp(sk, 0, 3);
  const playing = heroIntro(now);
  const hsPrev = hs; hs += (hp - hs) * follow(dt, 0.085);
  if (playing || dirty || !near(hp, lastH) || Math.abs(hs - hsPrev) > 1e-4) { heroUpdate(); lastH = hp; show($('sHero'), sk < RELEASE + 1.05); }
  if (dirty || !near(sk, lastFi)) {
    filmUpdate(sk); quoteUpdate(sy); closeUpdate(sy); lastFi = sk;
    preIn = sk > FILM_OUT ? 1 : 0;                                // 문구는 처음부터 선명하게, 위치만 아래에서 올라옴
  }
  const f = clamp((sy - F0) / flashLen), t = clamp((sy - F0 - flashLen - whyLen) / introLen), w = clamp((sy - WS) / (WE - WS));
  const fc = dirty || !near(f, lastF) || preIn !== lastPre;
  if (fc) { applyFlash(f); lastF = f; lastPre = preIn; }
  if (fc || !near(t, lastT) || !near(w, lastW)) { applyIntro(t, w); lastT = t; lastW = w; }
  show($('hist'), t > 0.3 && sy < Q0 + vh);
  const tRaw = (sy - chStart) / step;                          // 창 크기가 잠깐 0이 되는 순간에도 NaN이 퍼지지 않도록
  const target = Number.isFinite(tRaw) ? clamp(tRaw, 0, n - 1) : 0;
  if (reduced) cur = target;
  else {
    // 프레임이 느려도 튀지 않도록 60fps 기준 고정 간격으로 나눠서 계산 (큰 간격 한 번에 계산하면 발산함)
    const steps = Math.max(1, Math.min(4, Math.round(dt / 16.667)));
    for (let i = 0; i < steps; i++) { vel += (target - cur) * 0.085; vel *= 0.74; cur += vel; }
    if (!Number.isFinite(cur)) { cur = target; vel = 0; }
  }
  { // 조리개 휠: 메인과 같은 방식 — 스크롤 위치의 연도가 가운데로 오고, 휠·드래그로 돌리면 손을 뗀 뒤 가장 가까운 연도로 이동
    if (wNav) {                                               // 연도 이동: 부드럽게 가속 → 감속하며 스크롤
      const tt = clamp((now - wNav.t0) / wNav.dur);
      scrollTo(0, wNav.from + (wNav.to - wNav.from) * easeInOut(tt));
      if (tt >= 1) wNav = null;
    }
    const sec = Math.round(target);
    if (!wNav && !wDrag && sec !== wAutoSec && Math.abs(peek) < 0.05) wActive = sec;
    wAutoSec = sec;
    if (!wDrag && now - peekT > 220 && Math.abs(peek) > 0.5) wSettle();   // 휠을 멈추면 가장 가까운 연도로
    const ds = dt / 1000;
    if (!wDrag) peek += (0 - peek) * (1 - Math.exp(-ds * 6));
    const goal = wActive + peek;
    if (reduced || dirty) { wPos = goal; wVel = 0; }
    else { const ks = 60, cs = 2 * Math.sqrt(ks); wVel += (ks * (goal - wPos) - cs * wVel) * ds; wPos += wVel * ds; }   // 임계 감쇠 스프링
    if (dirty || reveal !== lastReveal || t > 0.3 && sy < Q0 + vh) drawWheel();
    lastReveal = reveal;
  }
  { // 오른쪽 블록: 스크롤 위치 그대로 위로 이어서 올라감 (ILKW about 히스토리처럼). 아래에서 올라오는 블록은 투명도 0%에서 시작해 스크롤에 맞춰 서서히 나타남
    const fi = Math.min(n - 1, Math.floor(target)), fr = target - fi;
    const a = blockTops[fi] || 0, z = blockTops[Math.min(fi + 1, n - 1)] || a;
    $('track').style.transform = `translate3d(0,${(-(a + (z - a) * fr)).toFixed(1)}px,0)`;
    blocks.forEach((b, i) => {
      const d = i - target;                                      // 0이면 제자리, 1이면 한 칸 아래(막 들어오려는 위치)
      b.style.opacity = (d <= 0 ? 1 : clamp((1 - d) / 0.7)).toFixed(3);   // d=1에서 0% → d=0.3에서 100%
    });
  }
  { // 연도 숫자: 오른쪽 블록이 올라오는 진행도와 같은 값으로 넘어감
    // 다음 블록이 35%쯤 올라왔을 때 넘어가기 시작해 블록이 자리를 잡을 때(95%) 다음 연도도 자리를 잡음
    const fi = Math.min(n - 1, Math.floor(target)), fr = target - fi;
    const k = clamp((fr - 0.35) / 0.6), goal = fi + k * k * (3 - 2 * k);
    if (lastRaw === null || Math.abs(raw - lastRaw) > 0.5) lastMove = now;
    lastRaw = raw;
    const idle = now - lastMove > 220 && Math.abs(raw - ss) < 1;
    // 스크롤을 멈추면 넘어가던 숫자는 가까운 연도로 마저 정리되어 두 숫자가 겹친 채 남지 않음
    const want = idle ? Math.round(goal) : goal;
    if (reduced || dirty) yp = Math.round(goal);
    else { yp += (want - yp) * follow(dt, idle ? 0.12 : 0.3); if (Math.abs(want - yp) < 1e-4) yp = want; }
    titleFX.render(yp);
  }
  const idx = Math.round(clamp(cur, 0, n - 1));
  // 경계(.5) 근처에서 스크롤을 멈추면 연도가 앞뒤로 깜빡이지 않도록, 경계를 조금 넘어야 바뀜
  if (idx !== active && CH[idx]) change(active, idx);
  gnbTheme(f, sy);
  dirty = false;
  requestAnimationFrame(frame);
}

/* ================= 연도 구간 스크롤 =================
   스크롤을 멈춘 뒤 가까운 연도로 끌어당기던 자동 맞춤은 흐름을 끊어 없앴다.
   오른쪽 블록과 연도 숫자는 스크롤 위치를 그대로 따라 이어서 움직인다. (방향키·다이얼 이동은 그대로) */
const stops = () => { const b = storyTop(); return [b + WE, ...CH.map((_, i) => b + chStart + i * step)]; };
addEventListener('keydown', e => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const sy = scrollY, st = stops();
  if (sy < st[0] - 4 || sy > st[st.length - 1] + 4) return;
  e.preventDefault();
  const d = e.key === 'ArrowDown' ? 1 : -1;
  let i = 0, best = Infinity;
  st.forEach((v, k) => { if (Math.abs(v - sy) < best) { best = Math.abs(v - sy); i = k; } });
  scrollTo({ top: st[clamp(i + d, 0, st.length - 1)], behavior: reduced ? 'auto' : 'smooth' });
});

/* ================= 다이얼 휠 / 드래그 / 클릭 / 키보드 (메인 조리개 목차와 같은 인터랙션) ================= */
const dial = $('dial');
const maxK = n - 1;
const chTop = i => storyTop() + chStart + clamp(i, 0, n - 1) * step;
const clampP = v => Math.max(-wActive - 0.4, Math.min(maxK - wActive + 0.4, v));
const wGo = k => {
  k = clamp(Math.round(k), 0, maxK);
  const from = scrollY, to = Math.round(chTop(k));
  if (reduced) { scrollTo(0, to); wActive = k; peek = 0; return; }
  wNav = { from, to, t0: performance.now(), dur: 900 + Math.min(1300, Math.abs(k - wActive) * 260) };
  wActive = k; peek = 0;
};
const wSettle = () => { const k = Math.round(clamp(wActive + peek, 0, maxK)); peek = wActive + peek - k; if (k !== wActive) wGo(k); else wActive = k; };
const stopNav = () => { wNav = null; };
addEventListener('wheel', e => { if (!(e.target instanceof Node && dial.contains(e.target))) stopNav(); }, { passive: true });
addEventListener('touchstart', stopNav, { passive: true });
addEventListener('keydown', e => { if (!(e.target instanceof Node && dial.contains(e.target))) stopNav(); });
listen(dial, 'wheel', e => { e.preventDefault(); peek = clampP(peek + e.deltaY / 240); peekT = performance.now(); }, { passive: false });
listen(dial, 'pointerdown', e => {
  const a = e.target.closest('a');
  wDrag = { y: e.clientY, p: peek, k: a ? +a.dataset.k : null }; wMoved = false;
  dial.setPointerCapture(e.pointerId);
});
listen(dial, 'pointermove', e => {
  if (!wDrag) return;
  const dy = e.clientY - wDrag.y;
  if (!wMoved && Math.abs(dy) > 4) { wMoved = true; dial.classList.add('drag'); }
  peek = clampP(wDrag.p - dy / (62 * WU)); peekT = performance.now();
});
function endDrag() {
  if (!wDrag) return;
  const k = wDrag.k; wDrag = null; dial.classList.remove('drag');
  if (!wMoved && k != null) { peek = 0; wGo(k); } else wSettle();
}
listen(dial, 'pointerup', endDrag);
listen(dial, 'pointercancel', endDrag);
listen(dial, 'keydown', e => {
  if (e.key === 'ArrowRight') { e.preventDefault(); wGo(active + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); wGo(active - 1); }
  if (e.key === 'Home') { e.preventDefault(); wGo(0); }          // 슬라이더 기본 키: 처음·마지막 연도
  if (e.key === 'End') { e.preventDefault(); wGo(n - 1); }
});

// 창 크기 조절 중 연속으로 들어오는 resize를 한 프레임에 한 번만 처리
let resizeId = null;
addEventListener('resize', () => {
  if (resizeId !== null) return;
  resizeId = window.requestAnimationFrame(() => {
    resizeId = null;
    if (disposed) return;
    if (COARSE && innerWidth === vw && Math.abs(viewH() - vh) < vh * 0.3) return;   // 주소창·툴바가 접히고 펴진 것 → 다시 계산하지 않음 (위 viewH 설명)
    layout();
  });
});
document.fonts?.ready.then(() => { if (!disposed) layout(); });
layout();
setYear(CH[0].year);
if (reduced || scrollY > innerHeight * 0.5) skipIntro();
requestAnimationFrame(frame);

 return () => {
  disposed = true;
  controller.abort();
  vhProbe.remove();
  window.cancelAnimationFrame(frameId);
  if (resizeId !== null) window.cancelAnimationFrame(resizeId);
  timers.forEach(window.clearTimeout);
  root.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  if (header) {
    delete header.dataset.historyTheme; delete header.dataset.historyHidden;   // 메뉴 링크(data-text 등)는 SiteHeader 가 관리하므로 건드리지 않음
  }
 };
}
