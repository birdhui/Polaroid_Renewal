import { useCallback, useEffect, useRef } from 'react';

/**
 * Film 인트로(public/assets/film/intro/index.html)를 iframe 으로 띄우고 앱 스크롤 하나로 움직이게 연결한다.
 * - 앱(바깥) 스크롤 위치 → iframe 안 스크롤 위치로 맞춤 (안쪽 페이지의 모든 연출은 자기 스크롤 위치로 움직임)
 * - iframe 위의 휠·키보드는 바깥 스크롤로 넘김, 터치로 안쪽이 스크롤되면 바깥도 따라감
 * - 안쪽이 스크롤을 잠근 동안(영상 전체 화면·필터 창)에는 바깥도 움직이지 않음
 * - 헤더 글자색: 안쪽이 알려 주는 밝은/어두운 바탕(__filmHeaderLight)을 data-history-theme 로 전달 (SiteHeader 약속)
 * - 안쪽에서 영상 전체 화면·필터 창이 열리면(__filmOverlay) 공통 헤더와 스크롤바를 가려 그 화면이 맨 위를 덮게 함
 */
export function useFilmIntroFrame(rootRef, frameRef) {
  const disconnectRef = useRef(null);

  const connect = useCallback(() => {
    disconnectRef.current?.();
    const root = rootRef.current;
    const frame = frameRef.current;
    const win = frame?.contentWindow;
    const doc = frame?.contentDocument;
    if (!root || !win || !doc?.body) return;

    const controller = new AbortController();
    const { signal } = controller;
    const header = document.querySelector('header');
    let maxScroll = 0;
    let resizeRaf = 0;
    let toneRaf = 0;
    let lastTone = '';
    let overlay = false;
    const scrollbar = () => document.querySelector('body > * [data-tone][aria-hidden="true"], body > [data-tone][aria-hidden="true"]');
    const setOverlay = (on) => {
      if (on === overlay) return;
      overlay = on;
      const v = on ? 'hidden' : '';
      if (header) header.style.visibility = v;
      const bar = scrollbar(); if (bar) bar.style.visibility = v;
    };

    const offset = () => root.getBoundingClientRect().top + window.scrollY;
    const frameY = () => Math.min(maxScroll, Math.max(0, window.scrollY - offset()));
    const menuOpen = () => header?.dataset.open === 'true';
    const innerLocked = () => doc.documentElement.style.overflow === 'hidden' ||
      !doc.documentElement.classList.contains('scrollable');   // 인트로 재생 중 · 영상 전체 화면 · 필터 창

    const updateTone = () => {
      if (!header) return;
      const edge = header.offsetHeight + 20;
      const overFooter = root.getBoundingClientRect().bottom < edge * 0.6;
      const tone = !overFooter && win.__filmHeaderLight?.() ? 'light' : 'dark';
      if (tone !== lastTone || header.dataset.historyTheme !== tone) { lastTone = tone; header.dataset.historyTheme = tone; }
    };
    const toneLoop = () => { updateTone(); setOverlay(!!win.__filmOverlay?.()); toneRaf = requestAnimationFrame(toneLoop); };   // 안쪽 바탕은 스크롤 뒤에도 부드럽게 바뀌므로 매 프레임 확인

    const syncFromPage = () => {
      const y = frameY();
      if (Math.abs(win.scrollY - y) > 1) win.scrollTo(0, y);
    };
    const syncFromFrame = () => {
      if (Math.abs(win.scrollY - frameY()) > 1 && !menuOpen()) window.scrollTo(0, offset() + win.scrollY);
    };
    const measure = () => {
      resizeRaf = 0;
      const height = Math.max(win.innerHeight, doc.documentElement.scrollHeight, doc.body.scrollHeight);
      root.style.height = `${height}px`;
      maxScroll = height - win.innerHeight;
      syncFromPage();
    };
    const scheduleMeasure = () => { if (!resizeRaf) resizeRaf = requestAnimationFrame(measure); };
    // 휠: 따로 만든 애니메이션 없이 브라우저 자체 부드러운 스크롤(behavior: 'smooth')로 넘김.
    // 마우스 휠 한 칸(큰 값)은 목표 위치를 쌓아 가며 smooth, 터치패드(작은 값이 잘게 들어옴)는 그대로 바로 움직임
    let wheelTarget = null, wheelAt = 0;
    const wheel = (event) => {
      if (event.ctrlKey) return;                 // 브라우저 확대 제스처는 그대로
      event.preventDefault();
      if (menuOpen() || innerLocked()) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      const dy = event.deltaY * unit;
      const notch = event.deltaMode !== 0 || Math.abs(dy) >= 50;
      if (!notch) { wheelTarget = null; window.scrollBy(0, dy); return; }
      const now = performance.now();
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      const base = wheelTarget != null && now - wheelAt < 400 ? wheelTarget : window.scrollY;
      wheelTarget = Math.max(0, Math.min(limit, base + dy)); wheelAt = now;
      window.scrollTo({ top: wheelTarget, behavior: 'smooth' });
    };
    const keydown = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest('input, textarea, select, button, a, [contenteditable]')) return;
      const page = window.innerHeight * 0.9;
      const deltas = { ArrowDown: 40, ArrowUp: -40, PageDown: page, PageUp: -page, ' ': event.shiftKey ? -page : page };
      if (!(event.key in deltas) && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      if (menuOpen() || innerLocked()) return;
      if (event.key === 'Home') window.scrollTo(0, 0);
      else if (event.key === 'End') window.scrollTo(0, document.documentElement.scrollHeight);
      else window.scrollBy(0, deltas[event.key]);
    };
    const touchmove = (event) => { if (menuOpen()) event.preventDefault(); };

    window.addEventListener('scroll', syncFromPage, { passive: true, signal });
    window.addEventListener('resize', scheduleMeasure, { signal });
    win.addEventListener('scroll', syncFromFrame, { passive: true, signal });
    win.addEventListener('wheel', wheel, { passive: false, signal });
    win.addEventListener('keydown', keydown, { signal });
    win.addEventListener('touchmove', touchmove, { passive: false, signal });
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(doc.body);
    const track = doc.getElementById('track');
    const mo = track ? new MutationObserver(scheduleMeasure) : null;   // 안쪽 페이지 길이(#track 높이)가 바뀌면 다시 잼
    mo?.observe(track, { attributes: true, attributeFilter: ['style'] });
    mo?.observe(doc.documentElement, { attributes: true, attributeFilter: ['class'] });
    measure();
    toneLoop();

    disconnectRef.current = () => {
      controller.abort();
      observer.disconnect();
      mo?.disconnect();
      cancelAnimationFrame(resizeRaf);
      cancelAnimationFrame(toneRaf);
      setOverlay(false);
      if (header) delete header.dataset.historyTheme;
    };
  }, [rootRef, frameRef]);

  useEffect(() => () => {
    disconnectRef.current?.();
    disconnectRef.current = null;
  }, []);

  return connect;
}
