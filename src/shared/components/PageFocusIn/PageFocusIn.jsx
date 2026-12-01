import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';
import { ROUTES } from '@/app/routes.js';

/**
 * 서브페이지로 옮길 때 화면이 은은하게 흐렸다가 부드럽게 초점이 맞으며 나타난다. (공통 — RootLayout·Cameras 메인 레이아웃에서 한 번씩 사용)
 * - <main> 에만 걸어 헤더·푸터는 그대로. 흐림 6px → 0, 투명도 0.4 → 1, 0.9초 (끝나면 filter 를 남기지 않음)
 * - 메인(Landing)은 자체 로딩 연출이 있어 제외. 동작 줄이기 설정이면 끈다.
 */
const DURATION = 900;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

export default function PageFocusIn() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    if (pathname === ROUTES.landing) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const main = document.querySelector('main');
    if (!main?.animate) return undefined;
    const anim = main.animate(
      [
        { filter: 'blur(6px)', opacity: 0.4 },
        { filter: 'blur(0px)', opacity: 1 },
      ],
      { duration: DURATION, easing: EASE },
    );
    return () => anim.cancel();
  }, [pathname]);

  return null;
}
