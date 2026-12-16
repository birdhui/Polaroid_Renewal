import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { ROUTES } from '@/app/routes.js';

/**
 * 페이지를 옮기면 맨 위에서 시작한다. (공통 파일 — RootLayout·Cameras 메인 레이아웃에서 한 번씩 사용)
 * - 앞으로 가기 · 링크 · 새로고침은 맨 위. 같은 페이지 안의 해시 이동(#all-cameras 등)은 건드리지 않는다.
 * - 이전 페이지의 관성 스크롤 · 정리 작업이 몇 프레임 늦게 옛 위치로 되돌리는 경우까지 덮도록 0.5초 동안 맨 위를 지킨다.
 *
 * 뒤로 가기 · 앞으로 가기(브라우저 버튼)로 History · Cameras · Film 에 돌아오면, 떠날 때 보던 자리로 돌아간다. (PM 요청)
 * - 자리는 방문 기록 칸(location.key)마다 sessionStorage 에 스크롤할 때마다 적어 둔다.
 * - History · Film 은 안의 그림(iframe)이 다 불러진 뒤에야 페이지 길이가 정해지므로, 그 자리에 닿을 때까지 몇 초간 다시 맞춘다.
 *   그동안 사용자가 휠 · 터치 · 키로 직접 움직이면 바로 멈춘다.
 * - Film 은 바깥 페이지와 안쪽 그림의 스크롤이 이어져 있어 window.__siteScroll(useFilmIntroFrame)로 읽고 옮긴다.
 */
const RESTORE_PATHS = new Set([ROUTES.history, ROUTES.cameras, ROUTES.film]);
const STORE = 'site-scroll:';
const RESTORE_FOR_MS = 6000; // 이 시간 안에 자리를 못 찾으면 그만둔다
const TOP_HOLD_MS = 500; // 새 페이지는 이 시간 동안 맨 위를 지킨다
const SETTLE_MS = 400; // 자리에 닿은 뒤 이만큼 그대로면 끝 (늦게 늘어나는 페이지 길이 대비)

const readY = (key) => {
  try {
    const raw = window.sessionStorage.getItem(STORE + key);
    return raw === null ? null : Number(raw);
  } catch {
    return null;
  }
};
const writeY = (key, y) => {
  try {
    window.sessionStorage.setItem(STORE + key, String(Math.round(y)));
  } catch {
    // 저장소를 못 쓰면 되돌리기만 빠진다
  }
};
const siteScroll = () => window.__siteScroll ?? null;
const currentY = () => {
  try {
    const s = siteScroll();
    if (s?.metrics) return s.metrics().y;
  } catch {
    // 아래 기본값
  }
  return window.scrollY;
};

export default function ScrollToTop() {
  const { pathname, key } = useLocation();
  const navigationType = useNavigationType();
  const lastPath = useRef(null); // 같은 페이지 안의 해시 이동(#all-cameras 등)이면 맨 위로 올리지 않는다

  useLayoutEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    let frame = 0;
    let stopped = false;
    const controller = new AbortController();
    const { signal } = controller;

    // 지금 보는 자리를 계속 적어 둔다 (다른 페이지로 갔다가 뒤로 오면 여기로)
    let saveFrame = 0;
    const save = () => {
      if (saveFrame) return;
      saveFrame = requestAnimationFrame(() => {
        saveFrame = 0;
        if (stopped) return;
        writeY(key, currentY());
      });
    };

    const samePage = lastPath.current === pathname;
    lastPath.current = pathname;
    const saved = navigationType === 'POP' && RESTORE_PATHS.has(pathname) ? readY(key) : null;
    if (samePage && saved === null) {
      // 같은 페이지 안에서 주소만 바뀐 경우 — 스크롤은 그대로
    } else if (saved === null || !Number.isFinite(saved) || saved <= 0) {
      // 떠나는 페이지의 정리 작업(고정 구간 풀기 등)이 한두 프레임 늦게 옛 자리로 되돌리는 경우가 있어,
      // 잠깐(TOP_HOLD_MS) 동안은 맨 위를 지킨다. 사용자가 직접 움직이면 바로 멈춘다.
      const start = performance.now();
      let holding = true;
      const release = () => {
        holding = false;
        cancelAnimationFrame(frame);
      };
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) => window.addEventListener(type, release, { passive: true, signal }));
      const toTop = (now = performance.now()) => {
        if (!holding || stopped) return;
        if (window.scrollY !== 0) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        if (now - start < TOP_HOLD_MS) frame = requestAnimationFrame(toTop);
      };
      toTop();
    } else {
      const start = performance.now();
      let reachedAt = 0;
      let restoring = true;
      const quit = () => {
        restoring = false;
        cancelAnimationFrame(frame);
      };
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) => window.addEventListener(type, quit, { passive: true, signal }));
      const step = (now) => {
        if (!restoring || stopped) return;
        const film = pathname === ROUTES.film;
        const s = siteScroll();
        // Film 은 안쪽 그림이 연결된 뒤(window.__siteScroll)에만 옮긴다 — 바깥만 먼저 내리면 안쪽 흐름이 어긋난다
        if (!film || s?.scrollTo) {
          if (Math.abs(currentY() - saved) > 2) {
            reachedAt = 0;
            if (s?.scrollTo) s.scrollTo(saved);
            else window.scrollTo({ top: saved, left: 0, behavior: 'instant' });
          } else if (!reachedAt) {
            reachedAt = now;
          }
        }
        if (reachedAt && now - reachedAt > SETTLE_MS) {
          quit();
          return;
        }
        if (now - start > RESTORE_FOR_MS) {
          quit();
          return;
        }
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    window.addEventListener('scroll', save, { passive: true, signal });
    window.addEventListener('site-scroll', save, { signal }); // Film 안쪽 그림이 움직일 때
    return () => {
      stopped = true;
      controller.abort();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(saveFrame);
    };
  }, [pathname, key, navigationType]);

  return null;
}
