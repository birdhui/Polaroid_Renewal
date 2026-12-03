/**
 * Cameras 메인 화면 연출 (담당: 정준혁)
 *   2 링 캐러셀: 6개 모델이 링을 돎 (가운데만 또렷, 멀수록 흐림) + 아래 다이얼.
 *     페이지 스크롤은 막지 않는다(섹션을 그냥 지나갈 수 있음). 모델은 좌우 드래그(터치는 가로 스와이프) · 다이얼 클릭 · 옆 카메라 클릭 ·
 *     트랙패드 가로 밀기로 넘긴다.
 *     자동 넘김: 섹션이 화면에 보이면 한 모델씩 천천히 저절로 넘어가 가로로 넘길 수 있다는 걸 보여 준다
 *     (끝 모델에 닿으면 방향을 바꿔 되돌아옴 · 사용자가 직접 넘기면 잠시 멈췄다가 다시 시작 · 동작 줄이기 설정이면 끔).
 * initCamerasMain(root, { asset, links, go }) → { destroy }
 *   links: 링 카메라(k) → 상세 페이지 주소, go: 사이트 안 이동 함수 (가운데 카메라를 누르면 이동)
 */

const CAMS = [
  // 다이얼 순서: MOD · NOW · NOW+ · GO · FLIP · I-2
  { k: 'mod', name: 'Polaroid MOD', label: 'MOD', desc: '앱 없이 다이얼 하나로 즐기는 4가지 아날로그 효과' },
  { k: 'now', name: 'Polaroid NOW', label: 'NOW', desc: '셔터만 누르면 끝, 오리지널 입문 카메라' },
  { k: 'now-plus', name: 'Polaroid NOW+', label: 'NOW+', desc: '앱과 렌즈 필터로 확장되는 무궁무진한 연출' },
  { k: 'go', name: 'Polaroid GO', label: 'GO', desc: '주머니에 쏙, 휴대성을 생각한 즉석카메라' },
  { k: 'flip', img: '600', name: 'Polaroid Flip', label: 'FLIP', desc: '플래시를 열면 바로 촬영, 4개의 렌즈로 가까이도 멀리도 또렷하게' },   // 이미지는 m-600 (Flip 정면)
  { k: 'i2', name: 'Polaroid I-2', label: 'I-2', desc: '가장 선명한 렌즈와 완벽한 수동 제어' },
];

// 1920×1080 한 화면 기준 자리: 가운데 · 앞 좌우 · 뒤 좌우 · 맨 뒤(숨김)
const SLOT = {
  '-3': { x: 960, y: 360, h: 110, b: 10, o: 0, z: 1 },
  '-2': { x: 630, y: 398, h: 165, b: 8, o: 0.79, z: 2 },
  '-1': { x: 528, y: 578, h: 310, b: 8, o: 1, z: 3 },
  0: { x: 960, y: 548, h: 660, b: 0, o: 1, z: 5 },
  1: { x: 1406, y: 572, h: 290, b: 8, o: 1, z: 3 },
  2: { x: 1282, y: 406, h: 185, b: 8, o: 0.79, z: 2 },
  3: { x: 960, y: 360, h: 110, b: 10, o: 0, z: 1 },
};

// 맨 앞(가운데) 카메라 중심의 세로 위치 (.cams 기준, 1920×1080 단위). 히어로 → 링 슬라이드의 목적지 계산에 씀
export const FRONT_Y = SLOT[0].y;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function initCamerasMain(root, { asset, links = {}, go = null }) {
  const $ = (s, r = root) => r.querySelector(s);
  const offs = [];
  const on = (t, ev, fn, opt) => {
    t.addEventListener(ev, fn, opt);
    offs.push(() => t.removeEventListener(ev, fn, opt));
  };
  let alive = true;
  const rafs = new Set();
  const raf = (fn) => {
    const id = requestAnimationFrame((t) => {
      rafs.delete(id);
      if (alive) fn(t);
    });
    rafs.add(id);
  };

  /* ───────── 2. 링 캐러셀 ───────── */
  const ring = $('#ring');
  const N = CAMS.length;
  const box = $('.ring .box');
  const camWrap = $('.cams', box);
  const meta = $('.meta', box);
  const dial = $('.dial', box);
  const stage = $('.ring .stage');
  camWrap.innerHTML = '';
  let dragMoved = false;
  // 지금 보여 줄 모델 위치. 무한 루프라 끝이 없는 실수로 두고(… -1 = I-2, 0 = MOD, 1 = NOW … 6 = 다시 MOD …),
  // 화면에 그릴 때만 N 으로 나눈 나머지를 쓴다. 스크롤과 묶지 않고, 드래그·클릭·자동 넘김으로 바뀐다
  let target = 0;
  const ringP = () => target;
  const mod = (v) => ((v % N) + N) % N;
  // 모델 i 로 갈 때 링을 가까운 쪽으로 돌림 (I-2 → MOD 는 한 칸 앞으로)
  const goTo = (i) => {
    let d = mod(i - target);
    if (d > N / 2) d -= N;
    target += d;
  };

  const els = CAMS.map((c, i) => {
    const im = new Image();
    im.src = asset(`m-${c.img || c.k}`);
    im.alt = c.name;
    im.className = 'cam';
    im.draggable = false;
    const to = links[c.k];
    if (to) im.classList.add('link');
    on(im, 'click', () => {
      if (dragMoved) return;
      // 가운데(앞) 카메라를 누르면 그 카메라의 상세 페이지로, 옆 카메라를 누르면 링이 그 카메라로 돌아옴
      if (to && go && im.classList.contains('front')) go(to);
      else goTo(i);
    });
    camWrap.appendChild(im);
    return im;
  });

  let shown = -1;
  function slot(d) {
    const a = Math.floor(d);
    const t = d - a;
    const A = SLOT[a] || SLOT[3];
    const B = SLOT[a + 1] || SLOT[3];
    const r = {};
    for (const k in A) r[k] = lerp(A[k], B[k], t);
    return r;
  }
  function drawRing(p) {
    els.forEach((el, k) => {
      let d = (((k - p) % N) + N) % N;
      if (d >= 3) d -= N; // 가장 가까운 방향으로 링을 돎
      const s = slot(d);
      const w = s.h; // 모델 이미지는 모두 같은 1:1 캔버스
      el.style.width = `calc(${w.toFixed(1)} * var(--s))`;
      el.style.transform = `translate(calc(${(s.x - w / 2).toFixed(1)} * var(--s)), calc(${(s.y - s.h / 2).toFixed(1)} * var(--s)))`;
      // 초점: 가운데만 또렷하고, 멀어질수록 빠르게 흐려짐
      const ad = Math.abs(d);
      const bl = 5.5 * Math.pow(Math.min(ad, 1), 1.35) + 3.5 * Math.max(0, ad - 1); // 옆 카메라 흐림 (11·7 에서 50% 낮춤)
      const fog = Math.min(ad, 2) / 2;
      el.style.filter = bl > 0.2 ? `blur(calc(${bl.toFixed(2)} * var(--s))) saturate(${(1 - 0.25 * fog).toFixed(3)}) brightness(${(1 + 0.06 * fog).toFixed(3)})` : 'none';
      el.style.opacity = (s.o * (1 - 0.22 * Math.min(ad, 1))).toFixed(3);
      el.style.zIndex = Math.round(s.z * 10);
      el.classList.toggle('front', ad < 0.5);
    });
    DIAL.e = p;
    const a = mod(Math.round(p));
    if (a !== shown) {
      shown = a;
      meta.classList.remove('swap');
      void meta.offsetWidth;
      meta.classList.add('swap');
      $('b', meta).textContent = CAMS[a].name;
      $('span', meta).textContent = CAMS[a].desc;
    }
  }

  /* ───────── 다이얼 ─────────
     눈금 11px 간격 · 모델 하나 = 11칸(121px) · 11칸마다 긴 눈금(22px)+모델명 · 나머지 12px · 기본 투명도 .25
     모델 이름은 한 번에 6개(모델 수만큼)만: 지금 모델 기준 왼쪽 2개 ~ 오른쪽 3개. 같은 이름이 양 끝에 겹쳐 보이지 않게,
     창 밖으로 나가는 이름은 흐려지며 사라지고 들어오는 이름은 흐리게 나타남
     가운데 눈금은 50px 까지 자라며 진해지고, 마우스 근처 눈금은 최대 +18px 솟음 (110px 범위) */
  const dialCv = $('canvas', dial);
  const DIAL = { e: 0 };
  const TK = 11;
  const PER = 11;
  // 좁은 화면에서도 이름 6개가 다 들어오게 눈금 간격을 줄임 (모델 간격 = 다이얼 폭의 13.5% 이하)
  const tk = () => Math.min(TK, (dial.clientWidth * 0.135) / PER);
  let dctx = null;
  let dW = 0;
  let dH = 0;
  let mX = -1e5;
  let mY = -1e5;
  let dLast = performance.now();
  const grow = new Map();
  on(window, 'pointermove', (ev) => {
    if (ev.pointerType !== 'touch') {
      mX = ev.clientX;
      mY = ev.clientY;
    }
  }, { passive: true });
  function dialSize() {
    const w = dial.clientWidth;
    const h = dial.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return;
    if (w !== dW || h !== dH || !dctx) {
      dW = w;
      dH = h;
      dialCv.width = Math.floor(w * dpr);
      dialCv.height = Math.floor(h * dpr);
      dctx = dialCv.getContext('2d');
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dctx.lineWidth = 1;
    }
  }
  function drawDial(now) {
    const dt = Math.min(0.05, (now - dLast) / 1000) * 60;
    dLast = now;
    const r = dial.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return; // 화면 밖이면 그리지 않음
    dialSize();
    if (!dctx) return;
    dctx.clearRect(0, 0, dW, dH);
    const e = DIAL.e;
    const TKn = tk();
    const SP = TKn * PER;
    const off = e * PER * TKn - dW / 2;
    const center = Math.round((off + dW / 2) / TKn);
    const i0 = Math.floor(off / TKn) - 2;
    const i1 = Math.ceil((off + dW) / TKn) + 2;
    const hover = mX >= 0 && mY > r.top - 24 && mY < r.bottom + 10;
    dctx.strokeStyle = '#151515';
    dctx.fillStyle = '#151515';
    dctx.textAlign = 'center';
    dctx.textBaseline = 'top';
    for (let i = i0; i <= i1; i++) {   // 눈금도 끝없이 이어짐 (모델 이름이 MOD … I-2, MOD … 로 되풀이)
      const x = i * TKn - off;
      const major = i % PER === 0;
      const base = major ? 22 : 12;
      let target = 0;
      if (i === center) target = 50 - base;
      else if (hover) {
        const d = Math.abs(x - mX + r.left);
        if (d < 110) target = 18 * Math.pow(1 - d / 110, 1 / 0.55);
      }
      let g = grow.get(i) || 0;
      g += (target - g) * (1 - Math.pow(1 - (i === center ? 0.2 : 0.1), dt));
      grow.set(i, g);
      const hgt = base + g;
      const a = i === center ? 0.25 + clamp((hgt - base) / Math.max(1, 50 - base)) * 0.75 : 0.25;
      const px = Math.round(x) + 0.5;
      dctx.globalAlpha = a;
      dctx.beginPath();
      dctx.moveTo(px, 60);
      dctx.lineTo(px, 60 - hgt);
      dctx.stroke();
      const rel = i / PER - e;   // 지금 모델에서 몇 칸 떨어진 이름인지 (왼쪽 -, 오른쪽 +)
      const win = clamp((rel + 3) / 0.7) * clamp((3.7 - rel) / 0.7);   // 왼쪽 -2 ~ 오른쪽 +3 의 6개만 보임
      if (major && win > 0.01) {
        const near = 1 - clamp(Math.abs(i - e * PER) / PER);
        dctx.globalAlpha = (0.42 + 0.58 * near) * win;
        dctx.font = `${near > 0.5 ? 600 : 400} 10px 'Outfit', sans-serif`;
        dctx.fillText(SP >= 80 ? CAMS[mod(i / PER)].label.split('').join(' ') : CAMS[mod(i / PER)].label, px, 74);   // 좁으면 글자 사이를 띄우지 않음
      }
    }
    dctx.globalAlpha = 1;
    if (grow.size > 400) for (const k of grow.keys()) if (k < i0 - 40 || k > i1 + 40) grow.delete(k);   // 지나간 눈금 기록은 비움
  }

  /* ───────── 드래그: 다이얼·카메라 영역을 좌우로 끌면 모델이 넘어감 (놓으면 가까운 모델로 맞춤) ───────── */
  let drag = null;
  on(stage, 'pointerdown', (ev) => {
    if (ev.button !== 0) return; // 터치는 가로로 밀 때만 넘어감 (.stage 가 touch-action: pan-y 라 세로 스크롤은 그대로)
    drag = { x: ev.clientX, p: ringP(), id: ev.pointerId, onDial: !!ev.target.closest('.dial') };
    dragMoved = false;
  });
  on(window, 'pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x;
    if (!dragMoved && Math.abs(dx) < 4) return;
    if (!dragMoved) {
      dragMoved = true;
      markUser();
      ring.classList.add('drag');
      try {
        stage.setPointerCapture(drag.id);
      } catch {
        /* 무시 */
      }
    }
    const unit = drag.onDial ? tk() * PER : Math.max(160, innerWidth * 0.18); // 다이얼은 눈금 9칸 = 한 모델, 카메라 영역은 화면 18%
    target = drag.p - dx / unit;   // 끝 없이 계속 넘어감
    ev.preventDefault();
  }, { passive: false });
  const endDrag = (ev) => {
    if (!drag || (ev && ev.pointerId !== drag.id)) return;
    if (dragMoved) target = Math.round(target); // 놓으면 가까운 모델로 맞춤
    else if (drag.onDial && ev && ev.type === 'pointerup') {
      // 다이얼 클릭: 누른 자리의 모델로 이동 (pointercancel = 터치로 세로 스크롤을 시작한 경우 → 모델을 바꾸지 않음)
      markUser();
      const r = dial.getBoundingClientRect();
      const off = DIAL.e * PER * tk() - r.width / 2;
      target = Math.round((ev.clientX - r.left + off) / tk() / PER);   // 누른 눈금 자리 그대로 (양옆으로 이어진 다음 바퀴 포함)
    }
    ring.classList.remove('drag');
    drag = null;
    setTimeout(() => {
      dragMoved = false;
    }, 0);
  };
  on(window, 'pointerup', endDrag);
  on(window, 'pointercancel', endDrag);
  on(camWrap, 'click', () => markUser()); // 옆 카메라 클릭으로 넘긴 경우

  /* 트랙패드 가로 밀기: 가로 움직임이 더 클 때만 링을 돌리고(세로 스크롤은 막지 않음), 멈추면 가까운 모델로 맞춤 */
  let wheelT = 0;
  on(stage, 'wheel', (ev) => {
    if (ev.ctrlKey || Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
    ev.preventDefault();
    markUser();
    const unit = ev.deltaMode === 1 ? 16 : 1;
    target += (ev.deltaX * unit) / Math.max(240, innerWidth * 0.25);
    clearTimeout(wheelT);
    wheelT = setTimeout(() => { target = Math.round(target); }, 140);
  }, { passive: false });
  offs.push(() => clearTimeout(wheelT));

  /* ───────── 자동 넘김 ─────────
     섹션이 35% 이상 보이면 AUTO_FIRST 뒤 첫 넘김, 이후 AUTO_STEP 마다 한 모델씩 같은 방향으로 계속 돎 (I-2 다음은 다시 MOD).
     사용자가 직접 넘기면(드래그·다이얼·카메라 클릭·가로 밀기) AUTO_RESUME 동안 멈춤. 탭이 숨겨졌거나 동작 줄이기 설정이면 돌지 않음 */
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AUTO_FIRST = 1200;
  const AUTO_STEP = 2600;
  const AUTO_RESUME = 5000;
  let inView = false;
  let autoAt = 0; // 다음 자동 넘김 시각 (0 = 아직 예약 안 됨)
  let autoMove = false; // 지금 움직임이 자동 넘김이면 조금 더 천천히 돈다
  let userAt = -Infinity;
  function markUser() {
    userAt = performance.now();
    autoAt = 0;
    autoMove = false;
  }
  const io = new IntersectionObserver(([en]) => {
    inView = en.isIntersecting;
  }, { threshold: 0.35 });
  io.observe(stage);
  offs.push(() => io.disconnect());
  function autoTick(now) {
    if (REDUCE || !inView || drag || document.hidden || now - userAt < AUTO_RESUME) {
      autoAt = 0;
      return;
    }
    if (!autoAt) {
      autoAt = now + AUTO_FIRST;
      return;
    }
    if (now < autoAt || Math.abs(target - rp) > 0.01) return;
    target = Math.round(target) + 1;
    autoMove = true;
    autoAt = now + AUTO_STEP;
  }

  /* ───────── loop ───────── */
  let rp = ringP();
  let drawn = rp;
  drawRing(rp);
  function frame(now) {
    autoTick(now);
    if (Math.abs(rp) > N * 50 && !drag) { const k = Math.round(rp / N) * N; rp -= k; target -= k; drawn -= k; }   // 오래 돌아도 숫자가 커지지 않게 (보이는 건 같음)
    rp += (target - rp) * (autoMove ? 0.07 : 0.14);
    if (Math.abs(target - rp) < 1e-4) rp = target;
    if (rp !== drawn) {
      drawn = rp;
      drawRing(rp); // 링이 움직일 때만 다시 배치
    }
    drawDial(now);
    raf(frame);
  }
  raf(frame);

  return {
    destroy() {
      alive = false;
      rafs.forEach((id) => cancelAnimationFrame(id));
      rafs.clear();
      offs.forEach((f) => f());
    },
  };
}
