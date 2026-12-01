import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import { initCamerasMain } from './main/camerasMain.js';
import heroBase from '@/assets/cameras/home/hero-billboard-base.webp';
import heroInk from '@/assets/cameras/home/hero-billboard-ink.webp';
import BILLBOARD_STROKES from './data/billboardStrokes.json';
import splitCamera from '@/assets/cameras/main/help-camera-split.webp';
import scriptFindCamera from '@/assets/cameras/main/script-find-camera.webp';
import scriptFindAnswers from '@/assets/cameras/main/script-find-answers.webp';
import styles from './CamerasPage.module.css';

/** src/assets/cameras/main 의 이미지 주소 (파일 이름 → URL) */
const ASSETS = Object.fromEntries(
  Object.entries(import.meta.glob('/src/assets/cameras/main/*.webp', { eager: true, import: 'default' })).map(
    ([path, url]) => [path.split('/').pop().replace(/\.\w+$/, ''), url],
  ),
);
const asset = (name) => ASSETS[name];

/**
 * 시안과 같은 글꼴. 이 페이지에 들어올 때만 불러온다.
 * precedence 를 주지 않는다: 주면 React 가 로드를 기다리고, 실패(오프라인·CDN 차단) 시 오류를 던진다.
 */
const FONT_OUTFIT = 'https://fonts.googleapis.com/css2?family=Outfit:wght@100..900&display=swap';
const FONT_PRETENDARD =
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

/* Frame 152 의 Support 버튼: Polaroid 공식 고객지원 (새 탭) */
const SUPPORT_URL = 'https://support.polaroid.com/hc/en-us';

/* Find Your Polaroid — 카테고리 탭(cat)으로 거르고, 카드 오른쪽 위에는 난이도(level)를 보여 준다.
   사진은 위 링 캐러셀과 같은 정면 모델 이미지(Flip 은 링의 m-600 이미지). 사진·모델명을 누르면 사이트 안 상세 페이지로 */
const CATS = ['All', 'Easy & Daily', 'Creative & fun', 'Pro & Vintage'];
/* 링 캐러셀: 가운데(앞) 카메라를 누르면 사이트 안 상세 페이지로. 상세 페이지가 없는 600 은 연결하지 않음 */
const RING_LINKS = {
  mod: ROUTES.camerasMod,
  now: ROUTES.camerasNow,
  'now-plus': ROUTES.camerasNowPlus,
  go: ROUTES.camerasGo,
  i2: ROUTES.camerasI2,
};
const CARDS = [
  { k: 'now', level: 'Beginner', img: 'm-now', name: 'Now', cat: 'Easy & Daily', to: ROUTES.camerasNow, desc: '두 개의 렌즈가 알아서 초점을 맞추는, 가장 쉬운 즉석 카메라.' },
  { k: 'go', level: 'Beginner', img: 'm-go', name: 'Go', cat: 'Easy & Daily', to: ROUTES.camerasGo, desc: '주머니에 쏙 들어가는 크기. 여행과 일상을 가볍게 기록해요.' },
  { k: 'now-plus', level: 'Beginner', img: 'm-now-plus', name: 'Now+', cat: 'Creative & fun', to: ROUTES.camerasNowPlus, desc: '앱 연동과 5가지 렌즈 필터로 즐기는 크리에이티브 모드.' },
  { k: 'mod', level: 'Beginner', img: 'm-mod', name: 'MOD', cat: 'Creative & fun', to: ROUTES.camerasMod, desc: '다이얼 하나로 바꾸는 4가지 아날로그 효과. 앱이 필요 없어요.' },
  { k: 'flip', level: 'Intermediate', img: 'm-600', name: 'Flip', cat: 'Creative & fun', to: ROUTES.camerasFlip, desc: '거리 센서와 플립 플래시로 가까이도, 멀리도 또렷하게.' },
  { k: 'i2', level: 'Advanced', img: 'm-i2', name: 'I-2', cat: 'Pro & Vintage', to: ROUTES.camerasI2, desc: '조리개·셔터를 직접 다루는, 가장 정교한 폴라로이드.' },
];

/**
 * Cameras — 카메라 메인 페이지 (담당: 정준혁)
 *   1 Hero 빌보드 이미지(화면 가득) → 현상액이 아래에서 차오르는 전환
 *   2 카메라 링 캐러셀 + 다이얼 (Every moment of your daily life, with Polaroid.)
 *   3 Find Your Polaroid (카테고리 필터, 처음엔 All)
 *   4 Find your camera / Find your answers (Figma Frame 152) → (공통 푸터)
 * 헤더·푸터는 router 의 BareLayout 이 두는 공통 SiteHeader·SiteFooter 를 쓴다.
 * 1·2 의 움직임(전환 셰이더, 링, 다이얼, 드래그)은 ./main/camerasMain.js 가 맡는다.
 */
export default function CamerasPage() {
  const rootRef = useRef(null);
  const [cat, setCat] = useState('All');
  const navigate = useNavigate();
  const navRef = useRef(navigate);
  navRef.current = navigate;

  useLayoutEffect(() => {
    const api = initCamerasMain(rootRef.current, { asset, links: RING_LINKS, go: (to) => navRef.current(to) });
    return () => api.destroy();
  }, []);

  const cards = CARDS.filter((c) => cat === 'All' || c.cat === cat);

  return (
    <div ref={rootRef} className={styles.root}>
      <link rel="stylesheet" href={FONT_OUTFIT} />
      <link rel="stylesheet" href={FONT_PRETENDARD} />

      {/* 1. Hero — 빌보드 이미지 한 장을 화면 가득 (스크롤하면 다음 섹션이 아래에서 차오르며 덮는다) */}
      <div className="hwrap">
        <section className="hero" aria-labelledby="cameras-hero-title">
          <h1 id="cameras-hero-title" className="sr-only">
            Polaroid Instant Camera
          </h1>
          <div className="hero-art">
            <img
              className="hero-img"
              src={heroBase}
              alt="나뭇잎 그림자가 드리운 흰 벽의 Polaroid 빌보드: 나무 위에 선 아이의 폴라로이드 사진 양옆에 'Less getting tracked, more getting lost' 손글씨"
              width="1672"
              height="941"
              decoding="async"
              fetchPriority="high"
            />
            {/* 빌보드의 손글씨: 글씨 획을 따라 펜으로 쓰듯 그려진다 (글씨 층을 획 모양 마스크로 드러냄). 사진과 같은 cover 배치 */}
            <svg className="hero-ink" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs>
                <mask id="cm-billboard-ink" maskUnits="userSpaceOnUse" x="0" y="0" width="1672" height="941">
                  {BILLBOARD_STROKES.map((st, i) => (
                    <path key={i} d={st.d} pathLength="1" style={{ animationDelay: `${st.t}s`, animationDuration: `${st.dur}s` }} />
                  ))}
                </mask>
              </defs>
              <image href={heroInk} width="1672" height="941" mask="url(#cm-billboard-ink)" />
            </svg>
          </div>
        </section>
      </div>
      <canvas className="dvfx" aria-hidden="true" />

      {/* 2. 카메라 링 캐러셀 + 다이얼 */}
      <section className="ring" id="ring" aria-label="카메라 둘러보기">
        <div className="stage">
          <div className="box">
            <h2>Every moment of your daily life, with Polaroid.</h2>
            <div className="cams" />
            <div className="meta" aria-live="polite">
              <b />
              <span />
            </div>
            <div className="dial" aria-label="카메라 선택 다이얼">
              <canvas />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Find Your Polaroid */}
      <section className="find" id="find" aria-labelledby="find-title">
        <div className="in">
          <h2 id="find-title">Find Your Polaroid.</h2>
          <p className="sub">가벼운 데일리 기록부터 정교한 아날로그 연출까지. 원하는 촬영에 맞게 골라보세요.</p>
          <div className="tabs" role="tablist">
            {CATS.map((c) => (
              <button key={c} type="button" role="tab" aria-selected={c === cat} className={c === cat ? 'on' : undefined} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
          <div className="grid" key={cat}>
            {cards.map((c, i) => (
              <article className="card" key={c.k} style={{ '--d': `${(i % 3) * 70}ms` }}>
                <Link to={c.to} className="ph" aria-label={`Polaroid ${c.name} 자세히 보기`}>
                  <img alt="" src={asset(c.img)} loading="lazy" />
                </Link>
                <div className="row">
                  <h3>
                    <Link to={c.to}>Polaroid {c.name}</Link>
                  </h3>
                  <span className="cat">{c.level}</span>
                </div>
                <p>{c.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Find your camera / Find your answers (Figma Frame 152) */}
      <section className="help" aria-label="카메라 비교와 도움말">
        <div className="help-l" aria-hidden="true" />
        <div className="help-r" aria-hidden="true" />
        <div className="help-box">
          <img className="help-script l" src={scriptFindCamera} alt="Find your camera." loading="lazy" />
          <img className="help-script r" src={scriptFindAnswers} alt="Find your answers." loading="lazy" />
          <img className="help-cam" src={splitCamera} alt="" loading="lazy" />
          <p className="help-copy l">
            어떤 폴라로이드가 나에게 맞을까요?
            <br />
            카메라별 기능과 가격을 비교해 보세요.
          </p>
          <p className="help-copy r">
            내 카메라엔 어떤 필름을 쓸까요?
            <br />
            필름 선택부터 촬영 방법까지 확인해 보세요.
          </p>
          <Link to={ROUTES.compare} className="help-btn l">
            Compare
          </Link>
          <a href={SUPPORT_URL} className="help-btn r" target="_blank" rel="noopener noreferrer">
            Support
          </a>
        </div>
      </section>
    </div>
  );
}
