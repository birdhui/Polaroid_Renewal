import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import { initCamerasHome } from './main/camerasHome.js';
import SCRIPT from './data/homeScriptStrokes.json';
import heroVideo from '@/assets/cameras/home/hero.mp4';
import aboutPhoto from '@/assets/cameras/home/about-photo.webp';
import visionPhoto from '@/assets/cameras/home/vision-photo.webp';
import styles from './CamerasPage.module.css';

/** src/assets/cameras/home 의 이미지·영상 주소 (파일 이름 → URL) */
const ASSETS = Object.fromEntries(
  Object.entries(import.meta.glob('/src/assets/cameras/home/*.{webp,mp4}', { eager: true, import: 'default' })).map(
    ([path, url]) => [path.split('/').pop().replace(/\.\w+$/, ''), url],
  ),
);
const asset = (name) => ASSETS[name];

/**
 * 시안과 같은 글꼴. 이 페이지에 들어올 때만 불러온다. (Outfit 은 450 같은 중간 굵기를 쓰려고 가변 폰트로)
 * precedence 를 주지 않는다: 주면 React 가 로드를 기다리고, 실패(오프라인·CDN 차단) 시 오류를 던진다.
 */
const FONT_OUTFIT = 'https://fonts.googleapis.com/css2?family=Outfit:wght@100..900&display=swap';
const FONT_PRETENDARD =
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

const WORKS_HASH = '#all-cameras';
const ALL_CAMERAS = (
  <>
    All Cameras<sup>(06)</sup>
  </>
);

/**
 * Cameras — 카메라 메인 페이지 (담당: 정준혁)
 * 확정 HTML 시안(Cameras-메인 v54)을 옮긴 페이지:
 *   Hero 영상 → 06 Cameras 소개 → The Lineup(Now · Now+ · Flip, 손글씨) → All Cameras 사진 무리
 *   → Why Polaroid(Moment · Tangible · Playful · Analog) → How to choose → (공통 푸터)
 *   All Cameras 를 누르면 같은 페이지 안에서 All Cameras 목록(#all-cameras)으로 전환된다.
 * 헤더·푸터는 router 의 BareLayout 이 두는 공통 SiteHeader·SiteFooter 를 쓴다.
 * 움직임은 ./main/camerasHome.js 가 맡는다 (스타일 클래스는 CamerasPage.module.css 에서 .root 아래로 묶어 이 페이지에만 적용).
 */
export default function CamerasPage() {
  const rootRef = useRef(null);
  const apiRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef(null);

  // 화면 연출 모듈이 쓰는 주소 이동 (React Router 로 처리해 뒤로 가기·헤더 메뉴와 맞물리게)
  navRef.current = {
    toWorks: () => navigate({ hash: WORKS_HASH }, { preventScrollReset: true, state: { v: 'works' } }),
    back: () => {
      if (location.state?.v === 'works') navigate(-1);
      else navigate({ hash: '' }, { replace: true, preventScrollReset: true });
    },
    go: (to) => navigate(to),
  };

  useLayoutEffect(() => {
    const api = initCamerasHome(rootRef.current, {
      asset,
      SCRIPT,
      // 카메라 6종은 모두 사이트 안 상세 페이지로 이동 (/cameras/now · now-plus · flip · i2 · mod · go)
      links: {
        now: ROUTES.camerasNow,
        nowPlus: ROUTES.camerasNowPlus,
        flip: ROUTES.camerasFlip,
        i2: ROUTES.camerasI2,
        mod: ROUTES.camerasMod,
        go: ROUTES.camerasGo,
        compare: ROUTES.compare,
      },
      nav: {
        toWorks: () => navRef.current.toWorks(),
        back: () => navRef.current.back(),
        go: (to) => navRef.current.go(to),
      },
    });
    apiRef.current = api;
    return () => {
      api.destroy();
      apiRef.current = null;
    };
  }, []);

  // 주소의 #all-cameras 에 맞춰 메인 ↔ All Cameras 화면을 전환 (뒤로·앞으로 가기, 헤더의 Cameras 포함)
  useEffect(() => {
    apiRef.current?.swapTo(location.hash === WORKS_HASH ? 'works' : 'home');
  }, [location.hash, location.key]);

  return (
    <div ref={rootRef} className={`${styles.root} intro`}>
      <link rel="stylesheet" href={FONT_OUTFIT} />
      <link rel="stylesheet" href={FONT_PRETENDARD} />

      <div id="camTop">
        {/* 1. Hero */}
        <section className="hero" data-pill="" aria-label="Polaroid Cameras">
          <div className="hero-stick">
            <div className="hero-ui dark">
              <span className="hero-scroll ht">[Scroll down]</span>
              <p className="hero-tag">
                <span className="ht">Built for the Moment,</span>
                <span className="ht">Developed by Light,</span>
                <span className="ht">Made to Be Kept</span>
              </p>
            </div>
            <div className="hero-clip" id="heroClip">
              <div className="hero-inner">
                <div className="hero-media" id="heroMedia">
                  <video src={heroVideo} autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
                </div>
                <div className="hero-shade" />
              </div>
              <div className="hero-ui light" aria-hidden="true">
                <span className="hero-scroll ht">[Scroll down]</span>
                <p className="hero-tag">
                  <span className="ht">Built for the Moment,</span>
                  <span className="ht">Developed by Light,</span>
                  <span className="ht">Made to Be Kept</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. 06 Cameras 소개 */}
        <section className="about" data-pill="Cameras" aria-label="Cameras">
          <div className="marks" aria-hidden="true">
            <i />
            <i />
          </div>
          <div className="about-top">
            <div aria-hidden="true" />
            <div className="about-track" id="aboutTrack">
              <div className="about-img">
                <div className="about-ph" id="aboutImg">
                  <img src={aboutPhoto} alt="잔디 위에 펼쳐 둔 폴라로이드 사진과 카메라" />
                </div>
              </div>
            </div>
            <div className="about-copy">
              <p className="label rv" data-rv="">
                <b>06</b>Cameras
              </p>
              <p className="about-text rv" data-rv="">
                1948년, 폴라로이드는 카메라에서 처음 사진을 꺼냈습니다.
                <br />
                그리고 70년이 넘도록 한 번도 바꾸지 않은 것이 있습니다.
                <br />
                셔터를 누르고 몇 분 뒤, 방금 본 장면이 종이 위로 떠오른다는 것.
              </p>
            </div>
          </div>
          <h2 className="big rv" data-rv="">
            카메라는 달라도, 약속은 하나입니다 —
            <br />
            누구와 어디서 무엇을 찍든, 한 번 지나가면 다시 오지 않을 그 순간은
            <br />
            한 장의 사진이 됩니다.
          </h2>
          <div className="about-foot">
            <p className="lead rv" data-rv="">
              Instant
              <br />
              Analog Cameras
            </p>
            <p className="desc rv" data-rv="">
              처음 셔터를 누르는 사람부터 모든 걸 직접 다루는 사람까지,
              <br />
              누구에게나 꼭 맞는 한 대가 있도록 골랐습니다.
              <br />
              마음이 가는 카메라를 눌러 가까이 들여다보고,
              <br />
              둘 사이에서 고민된다면 Find &amp; Compare에서 비교해 보세요.
            </p>
          </div>
        </section>

        {/* 3. The Lineup (손글씨 모델명) */}
        <section className="works" id="works" aria-label="The Lineup">
          <div className="works-head">
            <span>The Lineup</span>
            <b>03</b>
            <span>2026</span>
          </div>
          <div className="works-list" id="worksList" />
        </section>

        {/* 4. All Cameras 사진 무리 */}
        <section className="grid-sec" id="lifestyle" data-pill="All Cameras" aria-label="All Cameras">
          <div className="grid-btn">
            <a href={WORKS_HASH} id="gridBtn" data-go="works">
              <span className="ul">{ALL_CAMERAS}</span>
            </a>
          </div>
          <div className="grid-field" id="gridField" />
        </section>

        {/* 5. Why Polaroid */}
        <section className="vision" id="vision" data-pill="Vision" aria-label="Why Polaroid">
          <div className="v-stage">
            <div className="v-img" id="vImg">
              <div className="v-win">
                <img src={visionPhoto} alt="" />
              </div>
            </div>
            <div className="v-ui" id="vUi">
              <div className="v-wclip">
                <div className="v-words" id="vWords" />
              </div>
              <div className="v-rule">
                <span>04</span>
                <i />
                <em>Why Polaroid</em>
              </div>
              <div className="v-texts" id="vTexts" />
            </div>
          </div>
        </section>

        {/* 6. How to choose */}
        <section className="process" id="process" data-pill="Find &amp; Compare" aria-label="Find &amp; Compare">
          <div className="marks" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="p-main">
            <p className="p-kicker">How to choose</p>
            <p className="p-list" id="pList" />
            <div className="p-info" id="pInfo" aria-live="polite" />
            <div className="p-cta">
              <a href={ROUTES.compare} data-internal="">
                Find &amp; Compare →
              </a>
              <p>나에게 맞는 카메라 추천받기</p>
            </div>
          </div>
          <div className="p-media" id="pMedia" />
        </section>
      </div>

      {/* All Cameras 목록 (같은 페이지 안에서 전환) */}
      <section className="wv" id="worksView" hidden aria-label="All Cameras">
        <button className="wv-back" id="wvBack" type="button" aria-label="이전 페이지로">
          ←
        </button>
        <div className="wv-head">
          <p className="wv-terms" id="wvTerms" />
          <button className="wv-filter" id="wvFilter" type="button" aria-expanded="false">
            <span className="fl">
              <span>Filters</span>
              <span>Close</span>
            </span>
            <i className="fx" aria-hidden="true" />
          </button>
        </div>
        <div className="wv-body">
          <div className="wv-grid" id="wvGrid" />
          <div className="wv-list" id="wvList" hidden />
        </div>
      </section>

      <div className="wl-prev" id="wlPrev" aria-hidden="true">
        <img alt="" />
      </div>
      <div className="vt" id="vt">
        <button type="button" aria-pressed="true" data-v="grid">
          <svg viewBox="0 0 14 14" aria-hidden="true">
            <rect x="1" y="1" width="5" height="5" fill="currentColor" />
            <rect x="8" y="1" width="5" height="5" fill="currentColor" />
            <rect x="1" y="8" width="5" height="5" fill="currentColor" />
            <rect x="8" y="8" width="5" height="5" fill="currentColor" />
          </svg>
          Explore
        </button>
        <button type="button" aria-pressed="false" data-v="list">
          <svg viewBox="0 0 14 14" aria-hidden="true">
            <rect x="1" y="3" width="12" height="2" fill="currentColor" />
            <rect x="1" y="9" width="12" height="2" fill="currentColor" />
          </svg>
          List view
        </button>
      </div>
      <div className="pt" id="pt" aria-hidden="true">
        <i className="pt-dim" />
        <i className="pt-bar l" />
        <i className="pt-bar r" />
      </div>
      <div className="pill" id="pill" aria-hidden="true">
        <span className="pill-label" id="pillLabel">
          <span>Cameras</span>
        </span>
        <a id="pillLink" href="#works" tabIndex={-1}>
          Discover <span aria-hidden="true">+</span>
        </a>
      </div>
    </div>
  );
}
