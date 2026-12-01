import { useEffect } from 'react';

/**
 * 돌아가는 눈금자(다이얼) — 첨부 HTML(polaroid-cameras.html)의 canvas 다이얼과 같은 그리기·동작.
 *  · 눈금 간격 11px, 항목 하나 = 9칸, 9칸마다 긴 눈금(22px) + 라벨, 나머지 12px, 기본 투명도 .25
 *  · 가운데 눈금은 50px 까지 자라며 진해지고, 마우스 근처 눈금은 최대 +18px 솟음(110px 범위)
 *  · 라벨: Outfit 10px, 글자 사이 띄움, 가운데에 가까울수록 진하게(.42 → 1)
 *  · 드래그(다이얼은 9칸 = 한 항목)와 클릭(누른 자리의 항목으로 이동)을 스크롤 위치로 바꿔 준다.
 * 어두운 배경이라 눈금 색만 #151515 → 흰색으로 바꿨다.
 */
const TK = 11;
const PER = 9;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

export function useDial({ dialRef, canvasRef, stageRef, labels, getE, goToE, color = '#fff' }) {
  useEffect(() => {
    const dial = dialRef.current;
    const cv = canvasRef.current;
    const stage = stageRef.current;
    if (!dial || !cv || !stage) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = labels.length;
    const LAST = (N - 1) * PER;
    const PAD = PER * 3;
    let ctx = null;
    let dW = 0;
    let dH = 0;
    let mX = -1e5;
    let mY = -1e5;
    let last = performance.now();
    let raf = 0;
    const grow = new Map();

    const onMove = (ev) => {
      if (ev.pointerType !== 'touch') {
        mX = ev.clientX;
        mY = ev.clientY;
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const size = () => {
      const w = dial.clientWidth;
      const h = dial.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return;
      if (w !== dW || h !== dH || !ctx) {
        dW = w;
        dH = h;
        cv.width = Math.floor(w * dpr);
        cv.height = Math.floor(h * dpr);
        ctx = cv.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineWidth = 1;
      }
    };

    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000) * 60;
      last = now;
      size();
      if (ctx) {
        ctx.clearRect(0, 0, dW, dH);
        const e = clamp(getE(), 0, N - 1);
        const off = e * PER * TK - dW / 2;
        const center = Math.round((off + dW / 2) / TK);
        const i0 = Math.floor(off / TK) - 2;
        const i1 = Math.ceil((off + dW) / TK) + 2;
        const r = dial.getBoundingClientRect();
        const hover = mX >= 0 && mY > r.top - 24 && mY < r.bottom + 10;
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = "400 10px 'Outfit', sans-serif";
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
          g = reduce ? target : g + (target - g) * (1 - Math.pow(1 - (i === center ? 0.2 : 0.1), dt));
          grow.set(i, g);
          const hgt = base + g;
          const a = i === center ? 0.25 + clamp((hgt - base) / Math.max(1, 50 - base)) * 0.75 : 0.25;
          const px = Math.round(x) + 0.5;
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.moveTo(px, 60);
          ctx.lineTo(px, 60 - hgt);
          ctx.stroke();
          if (major) {
            const near = 1 - clamp(Math.abs(i - e * PER) / PER);
            ctx.globalAlpha = 0.42 + 0.58 * near;
            ctx.font = `${near > 0.5 ? 600 : 400} 10px 'Outfit', sans-serif`;
            ctx.fillText(labels[i / PER].split('').join(' '), px, 74);
          }
        }
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    /* 드래그: 다이얼은 9칸 = 한 항목, 그 밖은 화면 너비의 18%. 놓으면 가까운 항목으로 맞춘다. */
    let drag = null;
    let moved = false;
    const down = (ev) => {
      const onDial = !!ev.target.closest('[data-dial]');
      if (ev.button !== 0 || (ev.pointerType === 'touch' && !onDial)) return;
      drag = { x: ev.clientX, p: getE(), id: ev.pointerId, onDial };
      moved = false;
    };
    const move = (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const dx = ev.clientX - drag.x;
      if (!moved && Math.abs(dx) < 4) return;
      if (!moved) {
        moved = true;
        stage.setAttribute('data-drag', '');
        try {
          stage.setPointerCapture(drag.id);
        } catch (err) {
          /* 포인터가 이미 끝났으면 무시 */
        }
      }
      const unit = drag.onDial ? TK * PER : Math.max(160, window.innerWidth * 0.18);
      goToE(clamp(drag.p - dx / unit, 0, N - 1), true);
      ev.preventDefault();
    };
    const up = (ev) => {
      if (!drag || (ev && ev.pointerId !== drag.id)) return;
      if (moved) goToE(Math.round(getE()), false);
      else if (drag.onDial && ev) {
        const r = dial.getBoundingClientRect();
        const off = clamp(getE(), 0, N - 1) * PER * TK - r.width / 2;
        goToE(clamp(Math.round((ev.clientX - r.left + off) / TK / PER), 0, N - 1), false);
      }
      stage.removeAttribute('data-drag');
      drag = null;
    };
    stage.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [dialRef, canvasRef, stageRef, labels, getE, goToE, color]);
}
