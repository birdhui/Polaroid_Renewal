import { useEffect, useRef } from 'react';
import { mountPolaroidScene } from '@/features/landing-camera/engine/polaroidScene.js';
import { mountLandingUi } from './experience/landingUi.js';
import { LANDING_MARKUP } from './landingMarkup.js';
import landingCss from './landing.css?inline';
import styles from './LandingPage.module.css';

/** 랜딩이 <html> 에 다는 상태 값 — 떠날 때 모두 지운다 */
const HTML_DATASET_KEYS = ['page', 'model', 'title', 'phase', 'skipIntro', 'loader', 'loaderWait', 'toc', 'light'];
const HTML_STYLE_VARS = ['--hero-o', '--flash', '--mfs', '--vw', '--px'];   // --vw · --px: 태블릿 세로 화면의 무대 단위 (landingUi.js)
/** 첫 화면부터 최종 서체로 (Kinoria·Leica 방식): CSS 를 거치지 않고 글꼴 파일을 바로 받아 둠. @font-face 는 landing.css (font-display: block) */
const FONT_PRELOADS = [
  // Outfit 200 800
  'https://fonts.gstatic.com/s/outfit/v15/QGYvz_MVcBeNP4NJtEtq.woff2',
  // Noto Sans KR 400 500 — 랜딩에 쓰인 글자만 담은 작은 파일. 랜딩 한글 문구가 바뀌면 이 파일(과 landing.css 의 unicode-range)도 다시 만들어야 함
  'https://fonts.gstatic.com/l/font?kit=PbykFmXiEBPT4ITbgNA5Cgm202xZ6XikOY2DSsjByV5yd5yTxQpP2L7wB6QsXFZ-sHb5Nfs9duDo1JVtTcTfm87C25uVHYhp2wFtLOgBtmtBzy1Q58g-6xfqg87YlxQT8uHgExFrMbL-qeDO2181lsAh_HK7eFynyRLWJqNiYCwsRt9Slwn3eg3U_LnyT2H3Ae2NjHdRgtUoSZWAjuOIOU_EeNRbwe1pcBxbW5R3obeifW93OwO6_1T1J_klG5JopqbfgYKe_A&skey=87e7ee645936e2c7&v=v40',
  // Noto Sans KR 600 — 랜딩에 쓰인 글자만 담은 작은 파일. 랜딩 한글 문구가 바뀌면 이 파일(과 landing.css 의 unicode-range)도 다시 만들어야 함
  'https://fonts.gstatic.com/l/font?kit=PbyxFmXiEBPT4ITbgNA5Cgms3VYcOA-vvnIzzjQ1eLHyWH7B4WEZ5NapM812QDgdrBqaGZlZdoCDxPIGUI61loeo-tX_LMoD50QDLbBzrzU99W4v-Yh-8VGqmIqcqURc94asBncmAM6WvJ6g_idZv4xD2TbbdBnG7FK3P-EDb3BTdY8umVmLdVyp19WAUA-FEoX9hwsngpVfddT3tr__HRGzcIwv2YEjW0gWZcE6nufvRz0kHG7f9DWLPpBbBvoWh8OhqOXg1EjNENjOsRiL3ryy5UCApKUMLHw7K9wGNx9EL93BG3w7ufl_1bI1YXKeyuceDTgZnuZhibDefoqFUC9j1SCzyyBO2AqLpXzYL88DRXc9ohS5O_ml475cxjW0d3GaTg1XPLrzXaeCiQTtldUBEbBseZHZr7ywPIUw58lZMreRYUiK_-Y1AesZHxSqqJJD9CYPIvxwjKm8DSs5h3gwEVm8zwoEkkxgac-h1gqaF3mdKTNLt_emnZcoEOAQ2rBCG9xnU3WEPWhlRzAwku6oCZ88SHUIaHjVrNGL3Xq4oqjxnqr4DHlQnY1POyl9cNr2aO2ZjMKU1BXrcAsAMQplIH1y8mb1rJTqpF6Ji7ZumHJmD_oqEOvl8ZdmpOssgL6zesXwehFU2c2raWFocHRxqyEOpP8_NVYNkcum6L5SfYEzIlJ9OSeQgDIFoOvZudxs-P2u0VNKLkbkKLH6zi6QRPUgt2gMtEFXRz8SbbMb8R_eXNZNC5-3cRUHVyWzbqOtuWVwRmWx8BS613Yl_n_qpReQg6jDEUDFPHbID3L2XhQcWp80ysyMIGBBuR64n8SdXOWaw0lXSayKG2J7rBD2jlOBBhGkY47dOm1AQLRT355_qhGCzK5Ff1fhbY1ekcFU7CoSAUBmZMBcVL76TNh2m9ZYky2A6JATjGcMskidTw05hQSz2nCf8pPoz9p6pthIwhl2jSrjbCFKioUB360tWJ3ZsNhP8xA0p3C_FLUZtXUyYtd-Tq2Ws12iRdxi5c2zX8KJYt1TJTD1X1ejqpk0seAW75aLnc-yXgoOt4wgCo4keBixJBAwn_dxbDRCryFnQrHgUfCReVqZsj2-KGM809BuWuMVtqCjeI8jvrW2FI8pFDPQWzmJyYW-NpS7360fSv9PYlVpyr6dWFwB1lU4NVc5d1sblyegPjGSerOtHXh4-aDfQ9bcySXJ5ktARvN55TXcEb2IQME-wDHCRvA3MXTQOygl7j_ik7022G_lpZxn4R4DiGQeeoJ-ht2KF_UJrWYFYnfO_riGhsyRckLKc6ZSbhWBiSxgPe3eQUHbASolM6jvdyRoll_bns0tR4x0pjNxA3yq9iC7wSjx3QIpGg3na8_4KTpiOf2tHRI6qhBw_GzBm59TB6d3xypve90xOBT8GyETlMQ_ZepyMUAvmNqlhm5ajWHl8TvwOF82mhxC_O5EvYyh7Ey1PUY&skey=87e7ee645936e2c7&v=v40',
  // Noto Sans KR 300 — 랜딩에 쓰인 글자만 담은 작은 파일. 랜딩 한글 문구가 바뀌면 이 파일(과 landing.css 의 unicode-range)도 다시 만들어야 함
  'https://fonts.gstatic.com/l/font?kit=PbyxFmXiEBPT4ITbgNA5Cgms3VYcOA-vvnIzzrQyeLHyGXfK1WAS0NWiB8p9dC0WmAyRLYlSQIiI894NZpO-pJ2jx8D0EdcI2XIJKpt5qCA38W4l9bd0_HSglYGWpFNdxb6tNEMnNtqXlpCh1BdYkpxC_SLaUzzHy2a2J9MCd11SaYsvhlmKaWWoyvmBTAWEDo38ljMmiL1ZS9XxiZL5JT-1SJgp4pElbWwQUc08q8fpciMiNmTZ3Q2MKaFcEO8Rnu-mscfnz3TKDcTJrBiMwoG1-kSHu78LM0w8N9wBKyJDDcTGOXU8nOd48JMyRFqZ__sZNhUfn8NnhL7YabKDRj9lxDS12glIyS6NtFvePfo&skey=87e7ee645936e2c7&v=v40',
];

/** SHOT '사용 방법' 안내·버튼의 한글은 사이트 공통 본문 서체 Pretendard (Cameras 와 같은 CSS). 랜딩의 나머지 한글은 위의 Noto Sans KR 그대로 */
const FONT_PRETENDARD = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

/**
 * Landing — 브랜드 첫 진입 화면 (담당: 곽세희)
 *
 * 아티팩트 프로토타입(Polaroid Renewal)을 옮긴 이식본 (3차: 아티팩트 최신본 전체).
 * 시작 로딩 화면 → 히어로(책상 위 카메라) → 플래시·사진 출력 → 문구 → 역사 도면(1937~2026) → NOW 실물 → 8가지 컬러 →
 * ZERO MINUTES → 부품 목록 → Make a Moment Last · 필름 사진 → NOW → 사용자 경험 설계(SHOT) → Your Style, Your Film →
 * 나선 갤러리(다시 오지 않는 날을) → 푸터. 왼쪽 목차 링으로 섹션 이동.
 *
 * - 3D 장면: @/features/landing-camera/engine/polaroidScene.js
 * - 화면 UI(타이포·도면·목차): ./experience/landingUi.js
 * - 두 엔진은 고정된 클래스·id 로 요소를 찾으므로 마크업(./landingMarkup.js)을 마운트할 때마다 새로 그리고,
 *   스타일(./landing.css)은 이 페이지가 떠 있는 동안에만 붙인다.
 */
/**
 * keep-alive: 다른 페이지로 가도 랜딩(마크업 + 3D 장면 + 화면 UI 엔진)을 정리하지 않고 멈춰서 보관한다.
 * 다시 들어오면 그대로 붙여 이어서 돌린다 → 모델 풀기·셰이더 컴파일·잔디 만들기를 다시 하지 않아 로딩 화면 없이 바로 히어로.
 * (three.js 커뮤니티 권장: 라우트마다 캔버스·렌더러를 새로 만들지 말고 유지 — 매번 새로 만들면 셰이더를 다시 컴파일하고 GPU 메모리도 쌓임)
 * 보관하는 동안: 애니메이션 루프·타이머는 대기열에서 멈춰 있고(엔진의 window.__landingPause), 창 이벤트는 무시, 영상은 정지, 랜딩 스타일과 <html> 상태는 떼어 둔다.
 */
let kept = null;   // { box, extra, html, vars, body, lite } — 보관 중인 랜딩

const PAUSE = () => (window.__landingPause = window.__landingPause || { on: false, q: [] });

export default function LandingPage() {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const html = document.documentElement;

    const preloads = FONT_PRELOADS.map((href) => {
      const link = document.createElement('link');
      Object.assign(link, { rel: 'preload', as: 'font', type: 'font/woff2', href, crossOrigin: 'anonymous' });
      link.dataset.landing = '';
      document.head.appendChild(link);
      return link;
    });
    const pretendard = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONT_PRETENDARD });
    pretendard.dataset.landing = '';
    document.head.appendChild(pretendard);

    const style = document.createElement('style');
    style.dataset.landing = '';
    style.textContent = landingCss;
    document.head.appendChild(style);

    let box;
    if (kept) {
      // 보관해 둔 랜딩을 다시 붙이고 이어서 돌림 (히어로부터)
      ({ box } = kept);
      host.appendChild(box);
      kept.extra.forEach((el) => document.body.appendChild(el));
      Object.entries(kept.html).forEach(([k, v]) => { html.dataset[k] = v; });
      Object.entries(kept.vars).forEach(([k, v]) => html.style.setProperty(k, v));
      kept.body.forEach((c) => document.body.classList.add(c));
      if (kept.lite) html.classList.add('lite');
      html.dataset.page = 'landing';
      kept = null;
      if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
      window.scrollTo(0, 0);
      window.__landingJump = true;   // 3D 장면이 스크롤 위치를 부드럽게 따라가지 않고 바로 히어로로
      const P = PAUSE();
      P.on = false;
      P.q.splice(0).forEach((fn) => window.requestAnimationFrame(fn));
    } else {
      box = document.createElement('div');
      host.appendChild(box);
      html.dataset.page = 'landing';
      box.innerHTML = LANDING_MARKUP;
      const controller = new AbortController();
      PAUSE().on = false;
      mountLandingUi(controller.signal);
      mountPolaroidScene(controller.signal);
      // 시작 신호(intro:done)는 화면 UI 엔진이 두 엔진이 붙은 다음 틱에 보낸다 (시작 로딩 화면이 있으면 그 뒤에서 히어로가 먼저 그려짐)
    }

    return () => {
      // 정리하지 않고 멈춰서 보관
      const P = PAUSE();
      P.on = true;
      box.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch (e) { /* 무시 */ } });
      const keptHtml = {};
      HTML_DATASET_KEYS.forEach((key) => { if (key !== 'page' && html.dataset[key] != null) keptHtml[key] = html.dataset[key]; });
      ['lt', 'hl', 'grass', 'grassLive', 'light'].forEach((key) => { if (html.dataset[key] != null) keptHtml[key] = html.dataset[key]; });
      const keptVars = {};
      [...HTML_STYLE_VARS, '--ink'].forEach((name) => { const v = html.style.getPropertyValue(name); if (v) keptVars[name] = v; });
      const keptBody = ['scrollable', 'ready'].filter((c) => document.body.classList.contains(c));
      const keptLite = html.classList.contains('lite');
      const keptExtra = [...document.querySelectorAll('body > [data-landing]')];   // 엔진이 <body> 에 바로 붙인 요소(로딩 화면 표시 캔버스)
      keptExtra.forEach((el) => el.remove());
      box.remove();
      kept = { box, extra: keptExtra, html: keptHtml, vars: keptVars, body: keptBody, lite: keptLite };

      style.remove();
      preloads.forEach((link) => link.remove());
      pretendard.remove();
      HTML_DATASET_KEYS.forEach((key) => delete html.dataset[key]);
      ['lt', 'hl', 'grass', 'grassLive'].forEach((key) => delete html.dataset[key]);
      HTML_STYLE_VARS.forEach((name) => html.style.removeProperty(name));
      html.style.removeProperty('--ink');
      html.classList.remove('vf-in', 'lite');
      const header = document.querySelector('header');   // 랜딩이 정해 둔 헤더 색은 풀어 줌 (다른 페이지는 헤더가 스스로 판단)
      if (header) delete header.dataset.historyTheme;
      document.body.classList.remove('scrollable', 'ready');
      if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'auto';
    };
  }, []);

  return <div ref={hostRef} className={styles.page} />;
}
