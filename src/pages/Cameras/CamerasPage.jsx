import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import { initCamerasMain, FRONT_Y } from './main/camerasMain.js';
import { useFocusTitles } from '@/shared/hooks/useFocusTitles.js';
import heroVideo from '@/assets/cameras/home/hero.mp4';
import heroPoster from '@/assets/cameras/home/hero-poster.webp';
import splitCamera from '@/assets/cameras/main/help-camera-split.webp';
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
const CATS = ['All', '일상용', '크리에이티브', '전문가용'];
/* 링 캐러셀: 가운데(앞) 카메라를 누르면 사이트 안 상세 페이지로 */
const RING_LINKS = {
  mod: ROUTES.camerasMod,
  now: ROUTES.camerasNow,
  'now-plus': ROUTES.camerasNowPlus,
  go: ROUTES.camerasGo,
  flip: ROUTES.camerasFlip,
  i2: ROUTES.camerasI2,
};
const CARDS = [
  { k: 'now', level: 'Beginner', img: 'm-now', name: 'Now', cat: '일상용', to: ROUTES.camerasNow, desc: '두 개의 렌즈가 알아서 초점을 맞추는, 가장 쉬운 즉석 카메라.' },
  { k: 'go', level: 'Beginner', img: 'm-go', name: 'Go', cat: '일상용', to: ROUTES.camerasGo, desc: '주머니에 쏙 들어가는 크기. 여행과 일상을 가볍게 기록해요.' },
  { k: 'now-plus', level: 'Beginner', img: 'm-now-plus', name: 'Now+', cat: '크리에이티브', to: ROUTES.camerasNowPlus, desc: '앱 연동과 5가지 렌즈 필터로 즐기는 크리에이티브 모드.' },
  { k: 'mod', level: 'Beginner', img: 'm-mod', name: 'MOD', cat: '크리에이티브', to: ROUTES.camerasMod, desc: '다이얼 하나로 바꾸는 4가지 아날로그 효과. 앱이 필요 없어요.' },
  { k: 'flip', level: 'Intermediate', img: 'm-600', name: 'Flip', cat: '크리에이티브', to: ROUTES.camerasFlip, desc: '거리 센서와 플립 플래시로 가까이도, 멀리도 또렷하게.' },
  { k: 'i2', level: 'Advanced', img: 'm-i2', name: 'I-2', cat: '전문가용', to: ROUTES.camerasI2, desc: '조리개·셔터를 직접 다루는, 가장 정교한 폴라로이드.' },
];

/**
 * Cameras — 카메라 메인 페이지 (담당: 정준혁)
 *   1 Hero 배경 영상(화면 가득)
 *   2 카메라 링 캐러셀 + 다이얼 (Every moment of your daily life, with Polaroid.) — 스크롤을 막지 않고, 드래그·클릭으로 모델을 넘김
 *   3 Find Your Polaroid (카테고리 필터, 처음엔 All)
 *   4 Find your camera / Find your answers (Figma Frame 152) → (공통 푸터)
 * 헤더·푸터는 router 의 BareLayout 이 두는 공통 SiteHeader·SiteFooter 를 쓴다.
 * 2 의 움직임(링, 다이얼, 드래그)은 ./main/camerasMain.js 가 맡는다.
 */
export default function CamerasPage() {
  const rootRef = useRef(null);
  const [cat, setCat] = useState('All');
  const navigate = useNavigate();
  const navRef = useRef(navigate);
  navRef.current = navigate;

  useFocusTitles(rootRef, '.ring h2, .find h2, .help-script'); // 섹션 제목: 스크롤하며 은은한 흐림 → 선명

  useLayoutEffect(() => {
    const api = initCamerasMain(rootRef.current, { asset, links: RING_LINKS, go: (to) => navRef.current(to) });
    return () => api.destroy();
  }, []);

  // 히어로는 화면에 고정되고 다음 섹션(링)이 아래에서 올라와 덮는다.
  // 링이 화면을 다 덮으면 보이지 않는 배경 영상은 멈추고, 다시 드러나면 이어서 재생한다.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const ring = root.querySelector('.ring');
    const video = root.querySelector('video.hero-img');
    if (!ring || !video) return undefined;
    let raf = 0;
    const check = () => {
      raf = 0;
      const covered = ring.getBoundingClientRect().top <= 0;
      if (covered && !video.paused) video.pause();
      else if (!covered && video.paused) video.play().catch(() => {});
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  /*
   * 히어로 → 링 슬라이드
   * 히어로에서 아래로 스크롤(휠·트랙패드·터치·키보드)하거나 바로가기를 누르면,
   * 링 섹션이 아래에서 올라와 "맨 앞 카메라 = 화면 가운데"가 되는 곳까지 한 번에 미끄러져 멈춘다.
   * 그 자리에서 위로 스크롤하면 다시 히어로로 미끄러져 올라간다. 그 아래로는 평소 스크롤 그대로.
   */
  const slideRef = useRef(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    const stage = root.querySelector('.ring .stage');
    if (!stage || !stage.querySelector('.cams')) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const DUR = 1100; // 미끄러지는 시간(ms)
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let raf = 0;
    let busy = false;
    let quiet = false; // 슬라이드 직후 이어지는 트랙패드 관성 휠은 멈출 때까지 흘려보냄
    let lastWheel = 0;

    // 목적지: 링 맨 앞 카메라 자리의 가운데가 화면 가운데에 오는 스크롤 위치
    // (링이 도는 중에도 흔들리지 않게 실제 이미지가 아니라 자리표(FRONT_Y)로 계산.
    //  .cams 폭 = 1920 × --s 이므로 폭 / 1920 이 데스크톱 · 세로 화면 모두의 배율)
    const cams = stage.querySelector('.cams');
    const target = () => {
      const r = cams.getBoundingClientRect();
      const cy = r.top + FRONT_Y * (r.width / 1920);
      return Math.max(0, Math.round(window.scrollY + cy - window.innerHeight / 2));
    };
    const to = (y) => window.scrollTo({ top: y, behavior: 'instant' });
    const go = (y) => {
      cancelAnimationFrame(raf);
      if (reduce.matches) {
        to(y);
        return;
      }
      const from = window.scrollY;
      const t0 = performance.now();
      busy = true;
      const step = (now) => {
        const t = Math.min(1, (now - t0) / DUR);
        to(from + (y - from) * ease(t));
        if (t < 1) raf = requestAnimationFrame(step);
        else {
          busy = false;
          quiet = true;
        }
      };
      raf = requestAnimationFrame(step);
    };
    // dir > 0: 아래로, dir < 0: 위로. 슬라이드할 구간이면 목적지를, 아니면 null
    const slideTo = (dir) => {
      const y = window.scrollY;
      const T = target();
      if (dir > 0 && y < T - 2) return T;
      if (dir < 0 && y > 2 && y <= T + 2) return 0;
      return null;
    };
    slideRef.current = () => go(target());

    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // 확대·가로 밀기(링 돌리기)는 그대로
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (busy || (quiet && gap < 180)) {
        e.preventDefault();
        return;
      }
      quiet = false;
      const y = slideTo(Math.sign(e.deltaY));
      if (y === null) return;
      e.preventDefault();
      go(y);
    };

    let ty = null;
    let held = false;
    const onTouchStart = (e) => {
      ty = e.touches[0].clientY;
      held = false;
    };
    const onTouchMove = (e) => {
      if (ty === null) return;
      if (busy) {
        e.preventDefault();
        return;
      }
      const d = ty - e.touches[0].clientY;
      if (held || (Math.abs(d) > 6 && slideTo(Math.sign(d)) !== null)) {
        held = true;
        e.preventDefault();
      }
    };
    const onTouchEnd = (e) => {
      if (held && ty !== null) {
        const d = ty - e.changedTouches[0].clientY;
        const y = Math.abs(d) > 30 ? slideTo(Math.sign(d)) : null;
        if (y !== null) go(y);
      }
      ty = null;
      held = false;
    };

    const KEYS = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
    const onKey = (e) => {
      const el = e.target;
      if (!(e.key in KEYS) || e.altKey || e.ctrlKey || e.metaKey || el.closest?.('input, textarea, select, [contenteditable]')) return;
      if (busy) {
        e.preventDefault();
        return;
      }
      const y = slideTo(e.key === ' ' && e.shiftKey ? -1 : KEYS[e.key]);
      if (y === null) return;
      e.preventDefault();
      go(y);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      slideRef.current = null;
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const goRing = (e) => {
    e.preventDefault();
    slideRef.current?.();
  };

  const cards = CARDS.filter((c) => cat === 'All' || c.cat === cat);

  return (
    <div ref={rootRef} className={styles.root}>
      <link rel="stylesheet" href={FONT_OUTFIT} />
      <link rel="stylesheet" href={FONT_PRETENDARD} />

      {/* 1. Hero — 배경 영상을 화면 가득 */}
      <div className="hwrap">
        <section className="hero" aria-labelledby="cameras-hero-title">
          <h1 id="cameras-hero-title" className="sr-only">
            Polaroid Instant Camera
          </h1>
          {/* 히어로: 예전 배경 영상(강가 풍경)을 화면 가득 */}
          <div className="hero-art">
            {/* poster = 영상 첫 장면: 영상이 받아지기 전에도 회색 대신 같은 장면이 바로 보이고, 재생되면 이어서 움직임 */}
            <video className="hero-img" src={heroVideo} poster={heroPoster} autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
          </div>
          {/* 예전 히어로 그대로: 영상을 살짝 어둡게 덮고 가운데에 Instant Camera */}
          <div className="hero-shade" aria-hidden="true" />
          {/* 조준 원 + 십자선 (원의 위·아래·양옆에 작은 점) */}
          <div className="hero-aim" aria-hidden="true">
            <i className="ax" />
            <i className="ay" />
            <span className="circ">
              <b className="t" />
              <b className="r" />
              <b className="b" />
              <b className="l" />
            </span>
          </div>
          <div className="hero-head">
            <p className="hero-title" aria-hidden="true">
              Instant Camera
            </p>
            <p className="hero-sub">당신의 일상에 어울리는 카메라를 만나보세요.</p>
            <a href="#ring" className="hero-btn" onClick={goRing}>
              바로가기
            </a>
          </div>
          {/* 뷰파인더 모서리 4개 */}
          <div className="hero-vf" aria-hidden="true">
            <i className="tl" />
            <i className="tr" />
            <i className="bl" />
            <i className="br" />
          </div>
        </section>
      </div>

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
          <h2 className="help-script l">Find your camera.</h2>
          <h2 className="help-script r">Find your answers.</h2>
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
