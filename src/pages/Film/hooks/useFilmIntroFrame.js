import { useCallback, useEffect, useRef } from 'react';

/**
 * Film 페이지 본체(public/assets/film/intro/index.html, iframe)와 앱을 잇는다.
 * 스크롤은 iframe 안의 브라우저 기본 스크롤이 맡는다 (따로 만든 스크롤 동기화 · 애니메이션 없음).
 * 안쪽이 끝에 닿으면 브라우저가 스크롤을 바깥(공통 푸터)으로 이어 준다.
 * - 안쪽이 스크롤을 잠근 동안(인트로 재생 · 영상 전체 화면 · 필터 창)은 바깥으로 새지 않게 막음
 * - 푸터 쪽으로 내려간 상태에서 위로 스크롤하면 바깥부터 되돌림 (페이지가 반쯤 걸친 채 안쪽만 움직이지 않게)
 * - 헤더 글자색: 안쪽 __filmHeaderLight() → 헤더 data-history-theme (SiteHeader 약속)
 * - 안쪽에서 영상 전체 화면 · 필터 창이 열리면(__filmOverlay) 공통 헤더를 가림
 * - 공통 스크롤바: 안쪽(Film 본문) + 바깥(공통 푸터)을 한 줄로 이어서 보여 줌 — window.__siteScroll 로 위치를 알려 줌 (SiteScrollbar)
 *   (전: 공통 스크롤바를 숨겼는데 안쪽 페이지에도 스크롤바가 없어 Film 에는 스크롤바가 전혀 보이지 않았음)
 * - 안쪽이 끝(FAQ 끝)에 닿기 전에는 바깥 페이지를 맨 위에 고정 — 들어가자마자(인트로 재생 · iframe 로딩 중) 스크롤하면
 *   안쪽이 못 움직여 스크롤이 바깥으로 새고 공통 푸터가 먼저 보이던 문제. 휠 · 터치 · 키보드 어떤 입력이든 막히도록 스크롤 위치로 잡는다
 */
export function useFilmIntroFrame(rootRef, frameRef) {
  const disconnectRef = useRef(null);

  const connect = useCallback(() => {
    disconnectRef.current?.();
    const root = rootRef.current;
    const win = frameRef.current?.contentWindow;
    const doc = frameRef.current?.contentDocument;
    if (!root || !win || !doc?.body) return;

    const controller = new AbortController();
    const { signal } = controller;
    const header = document.querySelector('header');
    let raf = 0;
    let lastTone = '';
    let overlay = false;

    const locked = () => doc.documentElement.style.overflow === 'hidden' ||
      !doc.documentElement.classList.contains('scrollable');
    const outerOffset = () => window.scrollY - (root.getBoundingClientRect().top + window.scrollY);

    const wheel = (event) => {
      if (event.ctrlKey) return;                                   // 브라우저 확대는 그대로
      if (locked()) { event.preventDefault(); return; }
      if (event.deltaY < 0 && outerOffset() > 1) {                 // 푸터 쪽에서 위로: 바깥부터
        event.preventDefault();
        window.scrollBy({ top: event.deltaY * (event.deltaMode === 1 ? 16 : 1), behavior: 'instant' });
      }
    };
    const touchmove = (event) => {
      if (locked() || header?.dataset.open === 'true') event.preventDefault();
    };

    const setOverlay = (on) => {
      if (on === overlay) return;
      overlay = on;
      if (header) header.style.visibility = on ? 'hidden' : '';
    };
    // 공통 스크롤바에 안쪽 + 바깥 스크롤을 합쳐서 알려 줌
    const outerTop = () => root.getBoundingClientRect().top + window.scrollY;
    const innerMax = () => Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
    const outerMax = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight - outerTop());
    window.__siteScroll = {
      // 막대 자리(x, y)의 바탕이 어두운지 — Film 본문 위면 본문이 알려 주는 값, 푸터 쪽이면 undefined (공통 판정에 맡김)
      darkAt: (x, y) => {
        const r = frameRef.current?.getBoundingClientRect();
        if (!r || y < r.top || y >= r.bottom || !win.__filmLightAt) return undefined;
        return !win.__filmLightAt(y - r.top);
      },
      metrics: () => ({ y: win.scrollY + Math.max(0, outerOffset()), max: innerMax() + outerMax() }),
      scrollTo: (y) => {
        const im = innerMax();
        if (y <= im) { window.scrollTo({ top: outerTop(), behavior: 'instant' }); win.scrollTo({ top: y, behavior: 'instant' }); }
        else { win.scrollTo({ top: im, behavior: 'instant' }); window.scrollTo({ top: outerTop() + (y - im), behavior: 'instant' }); }
      },
    };
    const notify = () => window.dispatchEvent(new Event('site-scroll'));
    win.addEventListener('scroll', notify, { passive: true, signal });
    notify();
    const loop = () => {
      if (header) {
        const overFooter = root.getBoundingClientRect().bottom < (header.offsetHeight + 20) * 0.6;
        const tone = !overFooter && win.__filmHeaderLight?.() ? 'light' : 'dark';
        if (tone !== lastTone || header.dataset.historyTheme !== tone) { lastTone = tone; header.dataset.historyTheme = tone; }
      }
      setOverlay(!!win.__filmOverlay?.());
      raf = requestAnimationFrame(loop);
    };

    win.addEventListener('wheel', wheel, { passive: false, signal });
    win.addEventListener('touchmove', touchmove, { passive: false, signal });
    loop();

    disconnectRef.current = () => {
      controller.abort();
      cancelAnimationFrame(raf);
      setOverlay(false);
      delete window.__siteScroll;
      notify();
      if (header) delete header.dataset.historyTheme;
    };
  }, [rootRef, frameRef]);

  useEffect(() => {
    const innerAtEnd = () => {
      try {
        const win = frameRef.current?.contentWindow;
        const de = win?.document?.documentElement;
        if (!de || !de.classList.contains('scrollable') || de.style.overflow === 'hidden') return false;
        return win.scrollY + win.innerHeight >= de.scrollHeight - 2;
      } catch {
        return false;
      }
    };
    const hold = () => {
      const root = rootRef.current;
      if (!root) return;
      const top = root.getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > top + 0.5 && !innerAtEnd()) window.scrollTo({ top, behavior: 'instant' });
    };
    window.addEventListener('scroll', hold, { passive: true });
    hold();
    return () => {
      window.removeEventListener('scroll', hold);
      disconnectRef.current?.();
      disconnectRef.current = null;
    };
  }, [rootRef, frameRef]);

  return connect;
}
