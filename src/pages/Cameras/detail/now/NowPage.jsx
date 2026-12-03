import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import styles from './NowPage.module.css';
import { useDial } from './useDial.js';
import { useFocusTitles } from '@/shared/hooks/useFocusTitles.js';

import heroDark from '@/assets/cameras/now/redesign/hero-dark.webp';
import feature2 from '@/assets/cameras/now/redesign/feature-2.webp';
import feature3 from '@/assets/cameras/now/redesign/feature-3.webp';
import feature4Window from '@/assets/cameras/now/redesign/feature-4-window.webp';
import feature4Full from '@/assets/cameras/now/redesign/feature-4-full.webp';
import filterStarburstPhoto from '@/assets/cameras/now/redesign/filter-starburst-photo.webp';
import filterBlue from '@/assets/cameras/now/filters/now-filter-blue.webp';
import filterRightBg from '@/assets/cameras/now/redesign/filter-right-bg.webp';
import filterOrange from '@/assets/cameras/now/filters/now-filter-orange.webp';
import filterRed from '@/assets/cameras/now/filters/now-filter-red-vignette.webp';
import filterYellow from '@/assets/cameras/now/filters/now-filter-yellow.webp';
import goFilmPack from '@/assets/cameras/now/redesign/go-film-pack-1.webp';
import goFilmPack2 from '@/assets/cameras/now/redesign/go-film-pack-2.webp';
import goFilmThumb1 from '@/assets/cameras/now/go-film-thumb-1.png';
import goFilmThumb2 from '@/assets/cameras/now/go-film-thumb-2.png';
import shot1 from '@/assets/cameras/now/purchase-shot-1.jpg';
import shot2 from '@/assets/cameras/now/purchase-shot-2.jpg';
import shot3 from '@/assets/cameras/now/purchase-shot-3.jpg';
import productNowPlus from '@/assets/cameras/now/product-now-plus.png';
import productFlip from '@/assets/cameras/now/product-flip.png';
import productMod from '@/assets/cameras/now/product-mod.png';
import productI2 from '@/assets/cameras/now/product-i2.png';
import productGo from '@/assets/cameras/now/product-go.png';

/**
 * Cameras › Now 상세 (Figma "Cameras - NOW_re" 4555:2265, 1920×1080 화면 12장 구성)
 * 좌표·크기는 Figma 1920×1080 기준 값을 그대로 두고, 화면에 맞춰 --s(= min(너비/1920, 높이/1080)) 로 줄이고 늘린다.
 *  1 히어로 → 2 기능 01~04(고정 장면 + 스크롤 연동 + 돌아가는 눈금자) → 3 필터 → 4 필름 → 5 구매 → 6 다른 카메라 → 7 푸터
 * 눈금자(useDial)는 첨부 HTML의 canvas 다이얼과 같은 그리기·동작이다.
 */

const FONT_STYLESHEETS = [
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css',
  'https://fonts.googleapis.com/css2?family=Outfit:wght@100..700&display=swap',
];

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const smooth = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 기능 01~04 (Figma 03 Features Heading ×4). img 는 창(448×448)에 비치는 사진의 자리·크기 */
const FEATURES = [
  {
    num: '01',
    title: ['Two-Lens', 'Autofocus'],
    desc: ['Now Gen 3에는 두 개의 렌즈가 있습니다.', '하나는 가까운 인물을,', '다른 하나는 먼 풍경을 위한 렌즈입니다.'],
    label: 'Funtion 01',
    img: null,
    right: 651.5,
    numCY: 449.5,
    titleTop: 517,
    titleLH: 80,
    descLeft: 1231.5,
    descCY: 539.5,
    descW: 286,
  },
  {
    num: '02',
    title: ['Self-Timer'],
    desc: ['셀프타이머를 켜고 셔터를 누르면', '잠시 뒤 자동으로 촬영됩니다.', '찍는 사람도 함께 사진 안에 들어갈 수 있습니다.'],
    label: 'Funtion 02',
    img: { src: feature2, x: 177, y: -1, w: 1054, h: 1054 },
    right: 658.5,
    numCY: 454.5,
    titleTop: 522.5,
    titleLH: 80,
    descLeft: 1238.5,
    descCY: 504.5,
    descW: 316,
  },
  {
    num: '03',
    title: ['USB-C Battery'],
    desc: ['USB-C로 충전하는 내장 배터리를 사용합니다..', '한 번 충전하면 필름 최대 15팩까지 찍을 수 있습니다.'],
    label: 'Funtion 03',
    img: { src: feature3, x: 557, y: 314, w: 662, h: 662 },
    right: 648,
    numCY: 497,
    titleTop: 566,
    titleLH: 65,
    descLeft: 1228,
    descCY: 539.5,
    descW: 350,
  },
  {
    num: '04',
    title: ['Double', 'Exposure'],
    desc: ['한 장의 필름 위에 두 장면을 겹쳐 찍는 기능입니다.', '첫 장면을 찍으면 사진이 바로 나오지 않고,', '두 번째 셔터를 기다립니다.'],
    label: 'Funtion 04',
    img: { src: feature4Window, x: 736, y: 316, w: 448, h: 448 },
    right: 657,
    numCY: 450,
    titleTop: 518,
    titleLH: 80,
    descLeft: 1233,
    descCY: 540,
    descW: 334,
  },
];
const FEATURE_LABELS = FEATURES.map((f) => f.label);
/* 04 에서 창이 화면 전체로 열리는 구간(스크롤 진행 e 가 3 → 3 + OPEN) */
const OPEN = 0.9;
const DEAD = 0.12; // 04 에서 이 만큼은 창이 열리지 않아, 사진 둘레가 어긋나 보이지 않게 한다
const E_MAX = FEATURES.length - 1 + OPEN;

const FILTERS = [
  { key: 'starburst', label: 'STARBURST', color: '#d7dbdf', photo: filterStarburstPhoto },
  { key: 'yellow', label: 'YELLOW', color: '#e9de62', photo: filterYellow },
  { key: 'blue', label: 'BLUE', color: '#5f93c8', photo: filterBlue },
  { key: 'red', label: 'RED VIGNETTE', color: '#c8423b', photo: filterRed },
  { key: 'orange', label: 'ORANGE', color: '#e39a52', photo: filterOrange },
];

const FILM_PACKS = [
  { key: 'pack-1', thumb: goFilmThumb1, main: goFilmPack },
  { key: 'pack-2', thumb: goFilmThumb2, main: goFilmPack2 },
];

const DISCOVER = [
  { name: 'Now+', to: ROUTES.camerasNowPlus, src: productNowPlus, w: 141, h: 160, gap: 56, x: 0 },
  { name: 'Flip', to: ROUTES.camerasFlip, src: productFlip, w: 157, h: 149, gap: 62 },
  { name: 'Mod', to: ROUTES.camerasMod, src: productMod, w: 135, h: 153, gap: 60 },
  { name: 'I-2', to: ROUTES.camerasI2, src: productI2, w: 171, h: 138, gap: 67 },
  { name: 'Go', to: ROUTES.camerasGo, src: productGo, w: 153, h: 135, gap: 69 },
];


/* 화면에 들어오면 한 번 등장(.in) */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      el.classList.add(styles.in);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add(styles.in);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/* 요소가 화면에서 지나간 정도(0 → 1): 위쪽이 화면 위에 닿을 때 0, 다 지나가면 1 */
function sectionProgress(el) {
  const r = el.getBoundingClientRect();
  const span = r.height - window.innerHeight;
  return span > 0 ? clamp(-r.top / span) : 0;
}

/* ---------------------------------------------------------------- 1~2 히어로 + 기능 01~04
 * instax Product Design 과 같은 한 장면: 작게 선 카메라 → 렌즈로 확대 → 검은 마스크가 작은 창으로 줄어듦
 * → 번호·제목·설명이 늦게 올라옴 → 기능이 하나씩 어두운 창을 거쳐 바뀜 → 마지막에 창이 화면 가득 열림.
 * 스크롤 값을 그대로 쓰지 않고 매 프레임 따라가게(lerp) 해서 부드럽게 움직이고, 멈추면 가장 가까운 기능으로 맞춘다. */
const INTRO = 2.4; // 확대(0~1) + 마스크 수축(0.9~2.0) + 텍스트 등장(2.0~2.5)
const TOTAL = INTRO + E_MAX;
const UNIT_VH = 75; // 한 단계에 필요한 스크롤(vh)
const COVER_VH = 100; // 맨 끝에서 다음 화면이 위로 덮는 동안 장면을 고정해 두는 길이
const ZOOM = 1.99; // 렌즈 링이 기능 01 창(448)의 약 60%를 채우는 배율
const LENS = { x: 0.499, y: 0.4704 }; // 히어로 사진에서 렌즈 중심(비율)
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/* 기능 i 가 보이는 정도: 가운데 근처에서는 그대로(홀드), 사이에서는 어두운 창을 거침 */
const hold = (d) => clamp(1 - (Math.abs(d) - 0.16) / 0.3);

function ProductScene() {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const dialRef = useRef(null);
  const canvasRef = useRef(null);
  const holeRef = useRef(null);
  const baseRef = useRef(null);
  const fullRef = useRef(null);
  const finalLabelRef = useRef(null);
  const modelTagRef = useRef(null);
  const heroRef = useRef(null);
  const imgRefs = useRef([]);
  const textRefs = useRef([]);
  const state = useRef({ target: 0, cur: 0, frame: 0, snap: 0 });

  const readTarget = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return 0;
    const r = wrap.getBoundingClientRect();
    const span = r.height - window.innerHeight * (1 + COVER_VH / 100);
    return span > 0 ? clamp(-r.top / span) * TOTAL : 0;
  }, []);

  const apply = useCallback(() => {
    const u = state.current.cur;
    const e = u - INTRO;
    const reduce = prefersReducedMotion();
    const vh = window.innerHeight;

    /* 확대: 카메라 전체 → 렌즈 */
    const zp = easeInOut(clamp(u));
    if (heroRef.current) {
      const dy = (0.5 - LENS.y) * vh * zp;
      const dx = (0.5 - LENS.x) * window.innerWidth * zp;
      heroRef.current.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${(1 + (ZOOM - 1) * zp).toFixed(4)})`;
      heroRef.current.style.opacity = String(e <= 0 ? 1 : hold(e));
    }

    /* 마스크: 화면 가득 → 448 창(수축), 04 에서 다시 열림 */
    const shrink = easeInOut(clamp((u - 0.9) / 1.1));
    const openEnd = smooth(clamp((e - (FEATURES.length - 1) - DEAD) / (OPEN * 0.7)), 0, 1);
    const open = Math.max(1 - shrink, openEnd);
    holeRef.current?.style.setProperty('--open', open.toFixed(4));
    baseRef.current?.style.setProperty('--open', open.toFixed(4));
    if (fullRef.current) fullRef.current.style.opacity = String(e >= FEATURES.length - 1 ? 1 : hold(e - (FEATURES.length - 1)));

    /* 기능 이미지·텍스트 */
    const intro = smooth(u, 2.0, 2.55);
    FEATURES.forEach((_, k) => {
      const d = e - k;
      const on = hold(d);
      const img = imgRefs.current[k];
      if (img) img.style.opacity = String(on);
      const txt = textRefs.current[k];
      if (txt) {
        const o = k === 0 ? on * intro : on;
        const rise = reduce ? 0 : (k === 0 && e < 0 ? (1 - intro) * 14 : -clamp(d, -0.5, 0.5) * 28);
        txt.style.opacity = String(o);
        txt.style.transform = `translateY(${rise.toFixed(1)}px)`;
        txt.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      }
    });
    if (dialRef.current) {
      /* 마지막 화면(창이 열린 뒤)에서는 눈금자를 감추고 'Funtion 04' 글자만 남긴다 */
      dialRef.current.style.opacity = String(smooth(u, 2.15, 2.7) * (1 - openEnd));
      dialRef.current.style.pointerEvents = openEnd > 0.5 ? 'none' : '';
    }
    if (finalLabelRef.current) finalLabelRef.current.style.opacity = String(openEnd);
    /* 'Now Gen 3' 는 기능 화면 내내 같은 자리에 고정 */
    if (modelTagRef.current) modelTagRef.current.style.opacity = String(intro * (1 - openEnd));
  }, []);

  const tick = useCallback(() => {
    const st = state.current;
    st.frame = 0;
    const diff = st.target - st.cur;
    st.cur = prefersReducedMotion() || Math.abs(diff) < 0.0008 ? st.target : st.cur + diff * 0.11;
    apply();
    if (st.cur !== st.target) st.frame = requestAnimationFrame(tick);
  }, [apply]);

  const goToE = useCallback((e, instant) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const top = wrap.getBoundingClientRect().top + window.scrollY;
    const span = wrap.offsetHeight - window.innerHeight * (1 + COVER_VH / 100);
    window.scrollTo({ top: top + (span * (e + INTRO)) / TOTAL, behavior: instant ? 'instant' : 'smooth' });
  }, []);

  useEffect(() => {
    const st = state.current;
    const onScroll = () => {
      st.target = readTarget();
      if (!st.frame) st.frame = requestAnimationFrame(tick);
      /* 멈추면 가장 가까운 기능으로 맞춘다 */
      clearTimeout(st.snap);
      st.snap = setTimeout(() => {
        if (stageRef.current?.hasAttribute('data-drag')) return;
        const e = st.target - INTRO;
        if (e <= -0.4 || e >= FEATURES.length - 1 + DEAD * 0.8) return;
        const n = clamp(Math.round(e), 0, FEATURES.length - 1);
        if (Math.abs(e - n) > 0.015) goToE(n, false);
      }, 170);
    };
    st.target = readTarget();
    st.cur = st.target;
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(st.frame);
      clearTimeout(st.snap);
    };
  }, [apply, goToE, readTarget, tick]);

  const getE = useCallback(() => Math.max(0, state.current.cur - INTRO), []);
  useDial({ dialRef, canvasRef, stageRef, labels: FEATURE_LABELS, getE, goToE });

  return (
    <section
      className={styles.scene}
      ref={wrapRef}
      aria-label="Polaroid Now 기능 01~04"
      style={{ height: `calc(100vh + ${(TOTAL * UNIT_VH + COVER_VH).toFixed(0)}vh)` }}
    >
      <div className={styles.featuresStage} ref={stageRef}>
        <h1 className={styles.srOnly}>Polaroid Now</h1>
        <div className={styles.box}>
          <div className={styles.holeBase} ref={baseRef} />
          {FEATURES.map((f, k) => f.img && (
            <img
              key={f.num}
              className={styles.featureImg}
              ref={(el) => {
                imgRefs.current[k] = el;
              }}
              src={f.img.src}
              alt=""
              style={{
                left: `calc(${f.img.x} * var(--s))`,
                top: `calc(${f.img.y} * var(--s))`,
                width: `calc(${f.img.w} * var(--s))`,
                height: `calc(${f.img.h} * var(--s))`,
              }}
            />
          ))}
          <img className={styles.featureFull} ref={fullRef} src={feature4Full} alt="" />
        </div>

        <div className={styles.heroLayer} ref={heroRef} style={{ transformOrigin: `${LENS.x * 100}% ${LENS.y * 100}%` }}>
          <img className={styles.heroImg} src={heroDark} alt="민트 색 Polaroid Now 카메라 정면" />
        </div>

        <div className={styles.box} style={{ position: 'absolute', left: '50%', top: '50%', margin: 0, transform: 'translate(-50%, -50%)' }}>
          <div className={styles.hole} ref={holeRef} />
          {FEATURES.map((f, k) => (
            <div
              key={f.num}
              className={styles.featureText}
              ref={(el) => {
                textRefs.current[k] = el;
              }}
            >
              {/* 자리는 CSS 변수로 넘김 → 세로 화면(모바일)에서는 CSS 가 창 위·아래로 다시 배치할 수 있게 */}
              <p className={styles.featureNum} style={{ '--cy': f.numCY, '--r': f.right }}>
                {f.num}
              </p>
              <h2 className={styles.featureTitle} data-num={f.num} style={{ '--t': f.titleTop, '--r': f.right, '--lh': f.titleLH }}>
                {f.title.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </h2>
              <p className={styles.featureDesc} style={{ '--l': f.descLeft, '--cy': f.descCY, '--w': f.descW }}>
                {f.desc.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
            </div>
          ))}

          <p className={styles.modelTag} ref={modelTagRef}>
            Now Gen 3
          </p>

          <p className={styles.finalLabel} ref={finalLabelRef}>
            {FEATURE_LABELS[FEATURE_LABELS.length - 1]}
          </p>
          <div className={styles.dial} ref={dialRef} data-dial aria-label="기능 선택 눈금자">
            <canvas ref={canvasRef} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 3 필터 */
function FilterShowcase() {
  const ref = useReveal();
  const wrapRef = useRef(null);
  const [active, setActive] = useState(0);
  const current = FILTERS[active];

  /* 스크롤 진행도에 따라 색상이 차례대로 바뀐다 (섹션이 화면에 고정된 동안) */
  useEffect(() => {
    let last = -1;
    const onScroll = () => {
      const el = wrapRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / span));
      const idx = Math.min(FILTERS.length - 1, Math.floor(p * FILTERS.length));
      if (idx !== last) {
        last = idx;
        setActive(idx);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  /* 선택된 색상 칸의 가운데 x (선택 칸만 커지므로 앞 칸들의 폭을 더해 계산) */
  const labelX = FILTERS.reduce((x, _, j) => (j < active ? x + 97 + 30 : x), 0) + 139 / 2;

  return (
    <div className={styles.filterWrap} ref={wrapRef} style={{ height: `calc(100vh + ${FILTERS.length - 1} * 70vh)` }}>
    <section className={styles.filter} ref={ref} aria-label="Polaroid NOW filter">
      <div className={styles.box}>
        <div className={styles.filterRightBg} aria-hidden>
          <img src={filterRightBg} alt="" />
        </div>
        <div className={styles.filterLeftBg}>
          <img src={current.photo} alt="" />
        </div>
        <div className={styles.filterLeft}>
          <p className={styles.filterPara}>
            The world is your laboratory and the filters are your test tubes. Pull up your sleeves and start experimenting
            with starburst, red vignette, orange, blue, and yellow effects with your Polaroid Now or Now+ Generation 3
            camera. And when you&apos;re done protect your lens with included lens cap. See the world through different
            colored glasses. Not compatible with Polaroid Now Generation 1 or 2 cameras.
          </p>
          <figure className={styles.filterPrint}>
            {FILTERS.map((f, i) => (
              <img
                key={f.key}
                className={`${styles.filterPhoto} ${i === active ? styles.filterPhotoOn : ''}`}
                src={f.photo}
                alt={i === active ? `${f.label} 필터로 찍은 사진` : ''}
              />
            ))}
          </figure>
          <p className={styles.filterCardLabel}>{current.label}</p>
        </div>

        <div className={styles.filterRightWrap}>
          <div className={styles.filterRight}>
            <p className={styles.eyebrow}>Polaroid NOW filter</p>
            <h2 className={styles.filterHeading}>
              다양한 색의 렌즈로
              <br />
              세상을 새롭게
              <br />
              바라보는 방법.
            </h2>
            <div className={styles.discs} role="tablist" aria-label="필터 선택">
              {FILTERS.map((f, i) => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={f.label}
                  className={`${styles.disc} ${i === active ? styles.discOn : ''}`}
                  style={{ background: f.color }}
                  onClick={() => setActive(i)}
                />
              ))}
              <p className={styles.discLabel} style={{ left: `calc(${labelX} * var(--s))` }}>
                {current.label}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}

/* ---------------------------------------------------------------- 4 필름 */
function GoFilm() {
  const ref = useReveal();
  const [active, setActive] = useState(0);
  return (
    <section className={styles.film} ref={ref} aria-label="Polaroid Now Film">
      <div className={styles.box}>
        <div className={styles.filmIntro}>
          <p className={styles.eyebrow}>Compatibility</p>
          <h2 className={styles.filmHeading}>
            Polaroid Now
            <br />
            Film
          </h2>
          <p className={styles.filmText}>
            배터리 없이 더 가볍고 합리적인 <b>i-Type 필름</b>부터,
            <br />
            클래식한 감성의 <b>600 필름</b>까지.
            <br />
            원하는 필름을 골라 바로 촬영을 시작해 보세요.
          </p>
          <Link className={styles.outlineBtn} to={ROUTES.film}>
            모든 필름 보기
          </Link>
        </div>
        <div className={styles.filmShowcase}>
          <div className={styles.tabBar}>
            <span className={styles.tab}>Now Film</span>
          </div>
          <div className={styles.filmPanel}>
            <p className={styles.filmPanelTitle}>Color Film Double Pack</p>
            <div className={styles.filmPackWrap}>
              {FILM_PACKS.map((pack, i) => (
                <img
                  key={pack.key}
                  className={`${styles.filmPack} ${i === active ? styles.filmPackOn : ''}`}
                  src={pack.main}
                  alt={i === active ? 'Color Film Double Pack' : ''}
                />
              ))}
            </div>
            <div className={styles.thumbs}>
              {FILM_PACKS.map((pack, i) => (
                <button
                  key={pack.key}
                  type="button"
                  className={`${styles.thumb} ${i === active ? styles.thumbOn : ''}`}
                  aria-label={`필름 ${i + 1}`}
                  aria-pressed={i === active}
                  onClick={() => setActive(i)}
                >
                  <img src={pack.thumb} alt="" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 5 구매 */
const STRIP = [
  { src: shot1, w: 573 },
  { src: shot3, w: 573 },
  { src: shot2, w: 622 },
  { src: shot1, w: 573 },
  { src: shot3, w: 573 },
  { src: shot2, w: 622 },
];
const STRIP_W = 4031;

function Purchase() {
  const wrapRef = useRef(null);
  const stripRef = useRef(null);
  const revealRef = useReveal();
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const wrap = wrapRef.current;
      const strip = stripRef.current;
      if (!wrap || !strip) return;
      const p = prefersReducedMotion() ? 0 : sectionProgress(wrap);
      // 끝에서 사진 띠 오른쪽 끝이 무대 오른쪽 끝(--strip-end: 넓은 화면 1920 무대 · 세로 화면은 화면 폭)에 닿을 때까지 이동
      strip.style.transform = `translateX(calc(${(-p).toFixed(4)} * (${STRIP_W} * var(--s) - var(--strip-end))))`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <section className={styles.purchase} ref={wrapRef} aria-label="Now 구매">
      <div className={styles.purchaseStage} ref={revealRef}>
        <div className={styles.box}>
          <h2 className={styles.srOnly}>Three ways to make every moment count</h2>
          <div className={styles.purchaseHead}>
            <span className={`${styles.bracket} ${styles.bTL}`} />
            <span className={`${styles.bracket} ${styles.bTR}`} />
            <span className={`${styles.bracket} ${styles.bBL}`} />
            <span className={`${styles.bracket} ${styles.bBR}`} />
            <p className={styles.purchaseNow}>Now</p>
          </div>
          <p className={styles.purchaseSub}>오늘의 어떤 순간을 첫 장으로 남길까요?</p>
          <div className={styles.strip} ref={stripRef}>
            {STRIP.map((s, i) => (
              <img key={`${s.src}-${i}`} src={s.src} alt="" style={{ width: `calc(${s.w} * var(--s))` }} />
            ))}
          </div>
          <Link className={styles.darkBtn} to={ROUTES.camerasNow}>
            구매하기
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 6 다른 카메라 */
function Discover() {
  const ref = useReveal();
  const [active, setActive] = useState(0);
  return (
    <section className={styles.discover} ref={ref} aria-label="Discover More Cameras">
      <div className={styles.box}>
        <div className={styles.discoverIntro}>
          <p className={styles.eyebrow}>Compatibility</p>
          <h2 className={styles.discoverHeading}>Discover More Cameras.</h2>
          <p className={styles.discoverText}>
            저마다 다른 매력을 가진 폴라로이드 카메라.
            <br />
            촬영 방식부터 디자인, 기능까지 살펴보고 당신에게 어울리는 또 다른 카메라를 만나보세요.
          </p>
        </div>
        <div className={styles.cameraRow}>
          {DISCOVER.map((c, i) => (
            <Link
              key={c.name}
              to={c.to}
              className={`${styles.cameraItem} ${i === active ? styles.cameraOn : ''}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <span className={styles.activeFrame} aria-hidden="true">
                <i className={styles.bTL} />
                <i className={styles.bTR} />
                <i className={styles.bBL} />
                <i className={styles.bBR} />
              </span>
              <img
                src={c.src}
                alt=""
                style={{ width: `calc(${c.w} * var(--s))`, height: `calc(${c.h} * var(--s))` }}
              />
              <span className={styles.cameraName} style={{ marginTop: `calc(${c.gap} * var(--s))` }}>
                {c.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function NowPage() {
  const rootRef = useRef(null);
  useFocusTitles(rootRef, `.${styles.filterHeading}, .${styles.filmHeading}, .${styles.discoverHeading}`); // 섹션 제목: 스크롤하며 은은한 흐림 → 선명
  useEffect(() => {
    const links = FONT_STYLESHEETS.map((href) => {
      const existing = document.querySelector(`link[href="${href}"]`);
      if (existing) return null;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
      return link;
    });
    return () => links.forEach((l) => l?.remove());
  }, []);
  return (
    <main className={styles.page} ref={rootRef}>
      <ProductScene />
      <FilterShowcase />
      <Purchase />
      <GoFilm />
      <Discover />
    </main>
  );
}
