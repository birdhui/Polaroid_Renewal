import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import styles from './SiteScrollbar.module.css';

/**
 * 페이지 스크롤바 (공통 — RootLayout·Cameras 메인 레이아웃에서 한 번씩 사용)
 * - History · Cameras(상세 포함) · Film 에서만 보인다. 메인(Landing)은 목차가 위치를 알려 주므로, Compare 는 따로 정하지 않아 없음.
 * - 브라우저 기본 스크롤바는 사이트 전체에서 숨긴 채로 두고(src/shared/styles/global.css), 화면 오른쪽 위에 막대만 띄운다.
 *   (기본 스크롤바는 화면 옆에 자기 자리를 따로 차지해 흰 줄이 생기므로 쓰지 않음 — PM 요청: 흰 줄 없이 막대만)
 * - 막대: 너비 15px, 화면 전체 높이 기준, #151515. 막대 뒤 배경이 어두우면 #fff 로 바뀐다 (헤더 글자색 판정과 같은 방식).
 * - 막대를 끌어서 스크롤할 수 있다. 휠·키보드·터치 스크롤은 원래대로.
 * - 마우스가 있는 기기에서만 보인다 (휴대폰·태블릿은 없음).
 */
const SHOW_ON = [ROUTES.history, ROUTES.cameras, ROUTES.film];
const showsScrollbar = (pathname) => SHOW_ON.some((path) => pathname === path || pathname.startsWith(`${path}/`));

const FINE_MQ = '(hover: hover) and (pointer: fine)';
const MIN_THUMB = 30; // 막대 최소 길이 (px) — 아주 긴 페이지에서도 잡을 수 있게
const TONE_EVERY_MS = 100; // 스크롤 중 배경 밝기를 다시 보는 간격

function useFinePointer() {
  const [fine, setFine] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(FINE_MQ).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(FINE_MQ);
    if (!mq) return undefined;
    const on = () => setFine(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return fine;
}

const luminance = (value) => {
  const m = value && value.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return a > 0.5 ? 0.2126 * r + 0.7152 * g + 0.0722 * b : null;
};

/** 화면에 실제로 보이는지 — 투명도가 0 에 가까운 층(자기 또는 부모)은 아직 보이지 않으므로 건너뛴다 */
function isShown(el) {
  let opacity = 1;
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden') return false;
    opacity *= Number(cs.opacity);
    if (opacity < 0.5) return false;
  }
  return true;
}

/** (x, y) 뒤 배경이 어두운지 — 보이는 층 중 투명하지 않은 첫 배경색을 찾는다. 영상·캔버스(3D)는 어둡다고 보고, 사진은 건너뛰고 그 뒤 배경을 본다 */
function isDarkBehind(x, y, self) {
  // History 는 클릭을 통과시키는 흰 화면 층(위 판정에 안 잡힘)을 덮을 때 헤더에 data-history-theme="light" 를 단다 (SiteHeader 와 같은 약속)
  if (document.querySelector('header[data-history-theme="light"]')) return false;
  for (const el of document.elementsFromPoint(x, y)) {
    if (self.contains(el)) continue;
    const tag = el.tagName;
    if (tag === 'IMG' || tag === 'svg' || el.closest('svg')) continue;
    const media = tag === 'VIDEO' || tag === 'CANVAS';
    const lum = media ? null : luminance(getComputedStyle(el).backgroundColor);
    if ((media || lum !== null) && isShown(el)) return media || lum <= 150;
  }
  const lum = luminance(getComputedStyle(document.body).backgroundColor);
  return lum !== null ? lum <= 150 : false;
}

function ScrollbarBar() {
  const barRef = useRef(null);
  const thumbRef = useRef(null);

  useEffect(() => {
    const bar = barRef.current;
    const thumb = thumbRef.current;
    if (!bar || !thumb) return undefined;
    const root = document.documentElement;
    const controller = new AbortController();
    const { signal } = controller;
    let raf = 0;
    let toneTimer = 0;
    let lastTone = -1e9;
    let vh = 0;
    let max = 0;
    let thumbH = 0;
    let top = 0;
    let tone = '';
    let drag = null;

    const checkTone = () => {
      lastTone = performance.now();
      if (bar.hidden) return;
      const next = isDarkBehind(window.innerWidth - 8, Math.min(vh - 1, top + thumbH / 2), bar) ? 'dark' : 'light';
      if (next !== tone) bar.dataset.tone = tone = next;
    };
    const update = () => {
      raf = 0;
      vh = window.innerHeight;
      max = Math.max(0, root.scrollHeight - vh);
      bar.hidden = max < 1;
      thumbH = Math.min(vh, Math.max(MIN_THUMB, Math.round((vh * vh) / (max + vh))));
      top = max ? (vh - thumbH) * Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translate3d(0, ${top}px, 0)`;
      if (performance.now() - lastTone > TONE_EVERY_MS) checkTone();
      window.clearTimeout(toneTimer);
      toneTimer = window.setTimeout(checkTone, TONE_EVERY_MS + 60); // 스크롤이 멈춘 자리에서 한 번 더
    };
    const kick = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', kick, { passive: true, signal });
    window.addEventListener('resize', kick, { signal });
    const ro = new ResizeObserver(kick); // 이미지가 늦게 읽히는 등 페이지 길이가 바뀔 때
    ro.observe(document.body);
    update();

    // 막대 끌기: 막대가 움직인 만큼 페이지를 같은 비율로 스크롤
    thumb.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        thumb.setPointerCapture(e.pointerId);
        drag = { y: e.clientY, from: window.scrollY };
        bar.dataset.drag = 'true';
      },
      { signal },
    );
    thumb.addEventListener(
      'pointermove',
      (e) => {
        if (!drag) return;
        const perPx = max / Math.max(1, vh - thumbH);
        window.scrollTo({ top: drag.from + (e.clientY - drag.y) * perPx, behavior: 'instant' });
      },
      { signal },
    );
    const endDrag = () => {
      drag = null;
      delete bar.dataset.drag;
    };
    thumb.addEventListener('pointerup', endDrag, { signal });
    thumb.addEventListener('pointercancel', endDrag, { signal });
    thumb.addEventListener('lostpointercapture', endDrag, { signal });

    return () => {
      controller.abort();
      ro.disconnect();
      window.cancelAnimationFrame(raf);
      window.clearTimeout(toneTimer);
    };
  }, []);

  return (
    <div ref={barRef} className={styles.bar} data-tone="light" aria-hidden="true">
      <div ref={thumbRef} className={styles.thumb} />
    </div>
  );
}

export default function SiteScrollbar() {
  const { pathname } = useLocation();
  const fine = useFinePointer();
  if (!fine || !showsScrollbar(pathname)) return null;
  return <ScrollbarBar key={pathname} />;
}
