/**
 * Cameras 메인 화면 연출 (담당: 정준혁)
 *   1→2 전환: 히어로 위로 현상액이 아래에서 굽이치며 차오름 (WebGL 셰이더, 화면 고정 캔버스 .dvfx)
 *            다 덮이면 히어로를 내려놓고, 링 섹션에 들어서며 막이 서서히 걷힌다.
 *   3→4 전환: Find Your Polaroid 끝에서 같은 전환으로 Find your camera/answers 섹션이 드러난다.
 *   2 링 캐러셀: 스크롤에 따라 6개 모델이 링을 돎 (가운데만 또렷, 멀수록 흐림) + 아래 다이얼 + 좌우 드래그
 * initCamerasMain(root, { asset }) → { destroy }
 */

const CAMS = [
  // 다이얼 순서: MOD · NOW · NOW+ · GO · 600 · I-2
  { k: 'mod', name: 'Polaroid MOD', label: 'MOD', desc: '앱 없이 다이얼 하나로 즐기는 4가지 아날로그 효과' },
  { k: 'now', name: 'Polaroid NOW', label: 'NOW', desc: '셔터만 누르면 끝, 오리지널 입문 카메라' },
  { k: 'now-plus', name: 'Polaroid NOW+', label: 'NOW+', desc: '앱과 렌즈 필터로 확장되는 무궁무진한 연출' },
  { k: 'go', name: 'Polaroid GO', label: 'GO', desc: '주머니에 쏙, 휴대성을 생각한 즉석카메라' },
  { k: '600', name: 'Polaroid 600', label: '600', desc: '8090년대 아날로그 감성을 그대로' },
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

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* 현상액 전환 셰이더. 차오르는 면은 다음 섹션 바탕색(#fffffd)과 같게 해서, 막이 걷힐 때 이음새가 보이지 않게 한다 */
const DV_FRAG = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uRes; uniform float uP, uT;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ p*=2.3;
  float a=sin(p.x*1.31+1.7*sin(p.y*.83+.6)+.9), b=sin(p.y*1.57+1.5*sin(p.x*.71+2.1)+4.2), c=sin((p.x+p.y)*.93+1.2*sin((p.x-p.y)*.67+1.4));
  return .5+(a+b+c)*(1./6.); }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; float asp=uRes.x/uRes.y, x=uv.x*asp;
  float wp=uP, we=mix(wp, 1.-pow(1.-wp,1.4), .5);
  float fy=-.34+1.62*we;
  float wob=(vn(vec2(x*.8+uT*.04,.7+wp*.9))-.5)*.30+(vn(vec2(x*2.4+1.3,3.1+wp*1.5))-.5)*.10;
  float fing=pow(vn(vec2(x*1.9,9.3)),4.)*.26*sin(3.14159*clamp(wp*1.25,0.,1.));
  float yv=uv.y-wob-fing, ew=.06+.06*(1.-wp);
  float cov=1.-smoothstep(fy-ew,fy+ew,yv);
  float bd=(yv-fy)/(.09+.05*(1.-wp)), band=exp(-bd*bd)*smoothstep(0.,.08,wp)*smoothstep(1.,.85,wp);
  vec3 fill=vec3(1.,1.,.992);
  vec3 wet=vec3(.62,.70,.74);
  float aw=band*.55*(1.-cov*.5);
  vec3 col=fill*cov + wet*aw*(1.-cov);
  float al=cov + aw*(1.-cov);
  col+=(h(gl_FragCoord.xy+fract(uT*7.)*211.)-.5)*(1.6/255.)*al;
  o=vec4(col, al);
}`;

function createDeveloper(cv) {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const sh = (ty, src) => {
    const s = gl.createShader(ty);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, DV_FRAG));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(la);
  gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = { uRes: gl.getUniformLocation(pr, 'uRes'), uP: gl.getUniformLocation(pr, 'uP'), uT: gl.getUniformLocation(pr, 'uT') };
  const t0 = performance.now();
  let vis = false;
  return (p, op) => {
    if (!(p > 0) || op <= 0.001) {
      if (vis) {
        vis = false;
        cv.style.visibility = 'hidden';
      }
      return;
    }
    const w = Math.max(2, Math.round(innerWidth / 2));
    const h = Math.max(2, Math.round(innerHeight / 2));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    if (!vis) {
      vis = true;
      cv.style.visibility = 'visible';
    }
    cv.style.opacity = op.toFixed(3);
    gl.viewport(0, 0, w, h);
    gl.useProgram(pr);
    gl.uniform2f(U.uRes, w, h);
    gl.uniform1f(U.uP, Math.min(1, p));
    gl.uniform1f(U.uT, (performance.now() - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

export function initCamerasMain(root, { asset }) {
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

  /* ───────── 1→2 전환 ───────── */
  const hwrap = $('.hwrap');
  const hero = $('.hero');
  const ring = $('#ring');
  const dvCanvas = $('.dvfx');
  const DV = createDeveloper(dvCanvas);
  /* 3→4 전환: Find 섹션 끝이 화면 아래에 닿으면 멈추고(sticky), 그 뒤 120vh 동안 같은 현상액이 차올라 덮는다 */
  const fwrap = $('.fwrap');
  const find = $('#find');
  const hhold = $('.hhold');
  function sizeFind() {
    const h = find.offsetHeight;
    find.style.top = `${Math.min(0, innerHeight - h)}px`;
    fwrap.style.height = `${h + innerHeight * 1.2}px`;
  }
  sizeFind();
  const ro = new ResizeObserver(sizeFind); // 탭으로 카드 수가 바뀌거나 창 크기가 바뀌면 다시 맞춤
  ro.observe(find);
  on(window, 'resize', sizeFind);

  function drawDV() {
    const p = clamp((scrollY - hwrap.offsetTop) / (hwrap.offsetHeight - innerHeight));
    hero.style.setProperty('--hp', p.toFixed(3));
    hero.style.visibility = p >= 1 ? 'hidden' : ''; // 다 덮이면 히어로는 내려놓고, 뒤에 자리 잡은 링 섹션이 드러남
    const op = 1 - clamp((scrollY - ring.offsetTop) / (innerHeight * 0.4));
    const fStart = fwrap.offsetTop + find.offsetHeight - innerHeight; // Find 섹션 끝이 화면 아래에 닿는 지점
    const p2 = clamp((scrollY - fStart) / (innerHeight * 1.2));
    find.style.visibility = p2 >= 1 ? 'hidden' : '';
    const op2 = 1 - clamp((scrollY - hhold.offsetTop) / (innerHeight * 0.4));
    if (DV) {
      if (p2 > 0) DV(p2, op2);
      else DV(p, op);
    }
  }

  /* ───────── 2. 링 캐러셀 ───────── */
  const N = CAMS.length;
  const box = $('.ring .box');
  const camWrap = $('.cams', box);
  const meta = $('.meta', box);
  const dial = $('.dial', box);
  const stage = $('.ring .stage');
  camWrap.innerHTML = '';
  let dragMoved = false;
  const HOLD = () => innerHeight * 0.6; // 진입 후 60vh 동안은 첫 모델에 멈춰 있음 → 전환 막이 걷힐 때 한 장면이 또렷하게 보임
  const END = () => innerHeight * 0.6; // 마지막 모델(I-2)에서도 60vh 동안 멈춤 → 다이얼 선이 I-2 에 자리 잡은 뒤에 다음 섹션으로 넘어감
  const span = () => ring.offsetHeight - innerHeight - HOLD() - END();
  const ringP = () => clamp((scrollY - ring.offsetTop - HOLD()) / span()) * (N - 1);
  const scrollForP = (p) => ring.offsetTop + HOLD() + (span() * p) / (N - 1);
  const goTo = (i) => scrollTo({ top: scrollForP(i), behavior: 'smooth' });

  const els = CAMS.map((c, i) => {
    const im = new Image();
    im.src = asset(`m-${c.k}`);
    im.alt = c.name;
    im.className = 'cam';
    im.draggable = false;
    on(im, 'click', () => {
      if (!dragMoved) goTo(i);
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
      const bl = 11 * Math.pow(Math.min(ad, 1), 1.35) + 7 * Math.max(0, ad - 1); // 옆 카메라 흐림 (이전 18·12 에서 약하게)
      const fog = Math.min(ad, 2) / 2;
      el.style.filter = bl > 0.2 ? `blur(calc(${bl.toFixed(2)} * var(--s))) saturate(${(1 - 0.25 * fog).toFixed(3)}) brightness(${(1 + 0.06 * fog).toFixed(3)})` : 'none';
      el.style.opacity = (s.o * (1 - 0.22 * Math.min(ad, 1))).toFixed(3);
      el.style.zIndex = Math.round(s.z * 10);
      el.classList.toggle('front', ad < 0.5);
    });
    DIAL.e = p;
    const a = Math.round(p);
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
     눈금 11px 간격 · 모델 하나 = 9칸 · 9칸마다 긴 눈금(22px)+모델명 · 나머지 12px · 기본 투명도 .25
     가운데 눈금은 50px 까지 자라며 진해지고, 마우스 근처 눈금은 최대 +18px 솟음 (110px 범위) */
  const dialCv = $('canvas', dial);
  const DIAL = { e: 0 };
  const TK = 11;
  const PER = 9;
  const LAST = (N - 1) * PER;
  const PAD = PER * 3;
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
    const off = e * PER * TK - dW / 2;
    const center = Math.round((off + dW / 2) / TK);
    const i0 = Math.floor(off / TK) - 2;
    const i1 = Math.ceil((off + dW) / TK) + 2;
    const hover = mX >= 0 && mY > r.top - 24 && mY < r.bottom + 10;
    dctx.strokeStyle = '#151515';
    dctx.fillStyle = '#151515';
    dctx.textAlign = 'center';
    dctx.textBaseline = 'top';
    for (let i = Math.max(-PAD, i0); i <= Math.min(LAST + PAD, i1); i++) {
      const x = i * TK - off;
      const major = i % PER === 0 && i >= 0 && i <= LAST;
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
      if (major) {
        const near = 1 - clamp(Math.abs(i - e * PER) / PER);
        dctx.globalAlpha = 0.42 + 0.58 * near;
        dctx.font = `${near > 0.5 ? 600 : 400} 10px 'Outfit', sans-serif`;
        dctx.fillText(CAMS[i / PER].label.split('').join(' '), px, 74);
      }
    }
    dctx.globalAlpha = 1;
  }

  /* ───────── 드래그: 다이얼·카메라 영역을 좌우로 끌면 모델이 넘어감 (놓으면 가까운 모델로 맞춤) ───────── */
  let drag = null;
  on(stage, 'pointerdown', (ev) => {
    if (ev.button !== 0 || (ev.pointerType === 'touch' && !ev.target.closest('.dial'))) return; // 터치는 다이얼에서만 (세로 스크롤 방해 X)
    drag = { x: ev.clientX, p: ringP(), id: ev.pointerId, onDial: !!ev.target.closest('.dial') };
    dragMoved = false;
  });
  on(window, 'pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x;
    if (!dragMoved && Math.abs(dx) < 4) return;
    if (!dragMoved) {
      dragMoved = true;
      ring.classList.add('drag');
      try {
        stage.setPointerCapture(drag.id);
      } catch {
        /* 무시 */
      }
    }
    const unit = drag.onDial ? TK * PER : Math.max(160, innerWidth * 0.18); // 다이얼은 눈금 9칸 = 한 모델, 카메라 영역은 화면 18%
    const p = clamp(drag.p - dx / unit, 0, N - 1);
    scrollTo({ top: scrollForP(p), behavior: 'instant' });
    ev.preventDefault();
  }, { passive: false });
  const endDrag = (ev) => {
    if (!drag || (ev && ev.pointerId !== drag.id)) return;
    if (dragMoved) scrollTo({ top: scrollForP(Math.round(ringP())), behavior: 'smooth' });
    else if (drag.onDial && ev) {
      // 다이얼 클릭: 누른 자리의 모델로 이동
      const r = dial.getBoundingClientRect();
      const off = DIAL.e * PER * TK - r.width / 2;
      const i = Math.round((ev.clientX - r.left + off) / TK / PER);
      goTo(clamp(i, 0, N - 1));
    }
    ring.classList.remove('drag');
    drag = null;
    setTimeout(() => {
      dragMoved = false;
    }, 0);
  };
  on(window, 'pointerup', endDrag);
  on(window, 'pointercancel', endDrag);

  /* ───────── loop ───────── */
  let rp = ringP();
  drawRing(rp);
  function frame(now) {
    const target = ringP();
    rp += (target - rp) * 0.14;
    if (Math.abs(target - rp) < 1e-4) rp = target;
    drawDV();
    drawRing(rp);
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
      ro.disconnect();
      dvCanvas.style.visibility = 'hidden';
    },
  };
}
