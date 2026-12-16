import { Outlet, useMatches } from 'react-router';
import SiteHeader from '@/shared/components/SiteHeader/SiteHeader.jsx';
import SiteFooter from '@/shared/components/SiteFooter/SiteFooter.jsx';
import ScrollToTop from '@/shared/components/ScrollToTop/ScrollToTop.jsx';
import PageFocusIn from '@/shared/components/PageFocusIn/PageFocusIn.jsx';
import SiteScrollbar from '@/shared/components/SiteScrollbar/SiteScrollbar.jsx';
import styles from './RootLayout.module.css';

/**
 * 모든 페이지가 공유하는 레이아웃. (공통 파일 — 수정 전 PM 협의)
 * Header·Footer 는 여기서 한 번만 렌더링한다. 페이지에서 다시 만들지 않는다.
 * 메인(Landing)도 서브페이지와 같이 맨 아래에 공통 푸터가 붙는다 (타임라인 갤러리 뒤).
 * route 의 `handle.headerOverlay` 가 true 이면 헤더를 페이지 첫 화면 위에 겹쳐 보여 준다.
 * route 의 `handle.hideHeader` 가 true 이면 그 페이지에서는 헤더를 렌더링하지 않는다.
 * 페이지를 옮기면 항상 맨 위에서 시작한다 (ScrollToTop). 서브페이지는 은은한 흐림에서 초점이 맞으며 나타난다 (PageFocusIn).
 * History · Cameras · Film 에서만 페이지 스크롤바를 보여 준다 (SiteScrollbar).
 */
export default function RootLayout() {
  const matches = useMatches();
  const overlay = matches.some((match) => match.handle?.headerOverlay);
  const hideHeader = matches.some((match) => match.handle?.hideHeader);

  return (
    <div className={styles.layout}>
      {hideHeader ? null : <SiteHeader overlay={overlay} />}
      <main className={styles.main}>
        <Outlet />
      </main>
      <SiteFooter />
      <ScrollToTop />
      <PageFocusIn />
      <SiteScrollbar />
    </div>
  );
}
