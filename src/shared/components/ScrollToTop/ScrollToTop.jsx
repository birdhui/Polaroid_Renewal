import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';

/**
 * 페이지(주소의 경로)가 바뀌면 항상 맨 위에서 시작한다. (공통 파일 — RootLayout·Cameras 메인 레이아웃에서 한 번씩 사용)
 * - 앞으로 가기·뒤로 가기·새로고침 모두 맨 위. 같은 페이지 안의 해시 이동(#all-cameras 등)은 건드리지 않는다.
 * - 이전 페이지의 관성 스크롤이 한 프레임 늦게 옛 위치로 되돌리는 경우까지 덮도록 다음 프레임에 한 번 더 올린다.
 */
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    toTop();
    const frame = window.requestAnimationFrame(toTop);
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
