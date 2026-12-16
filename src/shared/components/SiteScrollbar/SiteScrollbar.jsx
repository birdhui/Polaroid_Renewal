import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import styles from './SiteScrollbar.module.css';

/**
 * 페이지 스크롤바 (공통 — RootLayout·Cameras 메인 레이아웃에서 한 번씩 사용)
 * - 서브페이지 전체(History · Cameras(상세 포함) · Film · Compare)에서 보인다. 메인(Landing)은 목차가 위치를 알려 주므로 없음.
 * - 브라우저 기본 스크롤바는 사이트 전체에서 숨긴 채로 두고(src/shared/styles/global.css), 화면 오른쪽 위에 막대만 띄운다.
 *   (기본 스크롤바는 화면 옆에 자기 자리를 따로 차지해 흰 줄이 생기므로 쓰지 않음 — PM 요청: 흰 줄 없이 막대만)
 * - 막대: 너비 15px, 화면 전체 높이 기준, #151515. 막대 뒤 배경이 어두우면 #fff 로 바뀐다.
 *   페이지가 헤더에 data-history-theme 를 달면(History · Film · Cameras 하늘 장면) 헤더와 똑같이 그 값을 따른다 —
 *   iframe · 클릭을 통과시키는 캔버스 뒤는 아래 판정으로 밝기를 알 수 없어서 (전: 어두운 장면에서 막대도 검정이라 안 보였음)
 * - Film 처럼 스크롤이 iframe 안에서 일어나는 페이지는 window.__siteScroll 로 위치를 알려 준다 (useFilmIntroFrame)
 * - 막대를 끌어서 스크롤할 수 있다. 휠·키보드·터치 스크롤은 원래대로.
 * - 마우스가 있는 기기에서만 보인다 (휴대폰·태블릿은 없음).
 */
const SHOW_ON = [ROUTES.history, ROUTES.cameras, ROUTES.film, ROUTES.compare];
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
  // iframe 안에서 스크롤하는 페이지(Film)는 막대 자리의 밝기를 직접 알려 준다
  const at = window.__siteScroll?.darkAt?.(x, y);
  if (at !== undefined) return at;
  // 페이지가 헤더에 단 배경 밝기(data-history-theme: light = 밝은 배경, dark = 어두운 배경)를 먼저 따른다 (SiteHeader 와 같은 약속)
  const forced = document.querySelector('header')?.dataset.historyTheme;
  if (forced === 'light') return false;
  if (forced === 'dark') return true;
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
    // 스크롤 위치 · 길이: 보통은 페이지(window), Film 처럼 iframe 안에서 스크롤하는 페이지는 그 페이지가 알려 주는 값
    const metrics = () => window.__siteScroll?.metrics() ?? { y: window.scrollY, max: Math.max(0, root.scrollHeight - window.innerHeight) };
    const scrollToY = (y) => (window.__siteScroll ? window.__siteScroll.scrollTo(y) : window.scrollTo({ top: y, behavior: 'instant' }));
    const update = () => {
      raf = 0;
      vh = window.innerHeight;
      const m = metrics();
      max = m.max;
      bar.hidden = max < 1;
      thumbH = Math.min(vh, Math.max(MIN_THUMB, Math.round((vh * vh) / (max + vh))));
      top = max ? (vh - thumbH) * Math.min(1, Math.max(0, m.y / max)) : 0;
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
    window.addEventListener('site-scroll', kick, { signal }); // iframe 안 스크롤 (Film)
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
        drag = { y: e.clientY, from: metrics().y };
        bar.dataset.drag = 'true';
      },
      { signal },
    );
    thumb.addEventListener(
      'pointermove',
      (e) => {
        if (!drag) return;
        const perPx = max / Math.max(1, vh - thumbH);
        scrollToY(drag.from + (e.clientY - drag.y) * perPx);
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
