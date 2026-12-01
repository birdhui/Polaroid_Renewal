import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import styles from './NowPage.module.css';
import { useDial } from './useDial.js';

import heroDark from '@/assets/cameras/now/redesign/hero-dark.webp';
import heroLight from '@/assets/cameras/now/redesign/hero-light.webp';
import feature1 from '@/assets/cameras/now/redesign/feature-1.webp';
import feature2 from '@/assets/cameras/now/redesign/feature-2.webp';
import feature3 from '@/assets/cameras/now/redesign/feature-3.webp';
import feature4 from '@/assets/cameras/now/redesign/feature-4.webp';
import feature4Full from '@/assets/cameras/now/redesign/feature-4-full.webp';
import signature from '@/assets/cameras/now/redesign/footer-signature.webp';
import filterStarburstPhoto from '@/assets/cameras/now/redesign/filter-starburst-photo.webp';
import filterBlue from '@/assets/cameras/now/filters/now-filter-blue.webp';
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
import footerLogo from '@/assets/cameras/now/footer-logo.svg';
import footerWordmark from '@/assets/cameras/now/footer-wordmark.svg';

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

/* 기능 01~04 (Figma 03 Features Heading ×4). img 는 창(360×360)에 비치는 사진의 자리·크기 */
const FEATURES = [
  {
    num: '01',
    title: ['Two-Lens', 'Autofocus'],
    desc: ['Now Gen 3에는 두 개의 렌즈가 있습니다.', '하나는 가까운 인물을,', '다른 하나는 먼 풍경을 위한 렌즈입니다.'],
    label: 'Funtion 01',
    img: { src: feature1, x: 332, y: 0, w: 1257, h: 1080 },
    descY: 555,
    descW: 320,
  },
  {
    num: '02',
    title: ['Self-Timer'],
    desc: ['셀프타이머를 켜고 셔터를 누르면 잠시 뒤 자동으로 촬영됩니다. 찍는 사람도 함께 사진 안에 들어갈 수 있습니다.'],
    label: 'Funtion 02',
    img: { src: feature2, x: 276, y: 47, w: 950, h: 950 },
    descY: 545,
    descW: 330,
  },
  {
    num: '03',
    title: ['USB-C', 'Battery'],
    desc: ['USB-C로 충전하는 내장 배터리를 사용합니다.. 한 번 충전하면 필름 최대 15팩까지 찍을 수 있습니다.'],
    label: 'Funtion 03',
    img: { src: feature3, x: 588, y: 201, w: 602, h: 602 },
    descY: 545,
    descW: 360,
  },
  {
    num: '04',
    title: ['Double', 'Exposure'],
    desc: ['한 장의 필름 위에 두 장면을 겹쳐 찍는 기능입니다. 첫 장면을 찍으면 사진이 바로 나오지 않고, 두 번째 셔터를 기다립니다.'],
    label: 'Funtion 04',
    img: { src: feature4, x: 378, y: 126, w: 928, h: 928 },
    descY: 545,
    descW: 345,
  },
];
const FEATURE_LABELS = FEATURES.map((f) => f.label);
/* 04 에서 창이 화면 전체로 열리는 구간(스크롤 진행 e 가 3 → 3 + OPEN) */
const OPEN = 0.9;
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

const FOOTER_LINKS = [
  {
    head: 'QUICK LINKS',
    items: [
      { label: 'Brand', to: ROUTES.landing },
      { label: 'History', to: ROUTES.history },
      { label: 'Cameras', to: ROUTES.cameras },
      { label: 'Film', to: ROUTES.film },
      { label: 'Compare', to: ROUTES.compare },
    ],
  },
  { head: 'SOCIALS', items: [{ label: 'Instagram' }, { label: 'Linkedin' }, { label: 'YouTube' }] },
  { head: 'LEGAL', items: [{ label: 'Terms of Service' }, { label: 'Privacy Policy' }, { label: 'Imprint' }] },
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

/* ---------------------------------------------------------------- 1 히어로 */
function Hero() {
  const wrapRef = useRef(null);
  const darkRef = useRef(null);
  const zoomRef = useRef(null);
  const veilRef = useRef(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const wrap = wrapRef.current;
      if (!wrap) return;
      const p = sectionProgress(wrap);
      const reduce = prefersReducedMotion();
      if (darkRef.current) darkRef.current.style.opacity = reduce ? 1 : String(1 - smooth(p, 0.15, 0.6));
      if (zoomRef.current) zoomRef.current.style.transform = reduce ? 'none' : `scale(${1 + p * 0.14})`;
      if (veilRef.current) veilRef.current.style.opacity = reduce ? 0 : String(smooth(p, 0.72, 1));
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
    <section className={styles.hero} ref={wrapRef} aria-label="Polaroid Now">
      <div className={styles.heroStage}>
        <div className={styles.heroZoom} ref={zoomRef}>
          <img className={styles.heroImg} src={heroLight} alt="" />
          <img className={styles.heroImg} src={heroDark} alt="민트 색 Polaroid Now 카메라 정면" ref={darkRef} />
        </div>
        <div className={styles.heroVeil} ref={veilRef} />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- 2 기능 01~04 */
function Features() {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const dialRef = useRef(null);
  const canvasRef = useRef(null);
  const holeRef = useRef(null);
  const fullRef = useRef(null);
  const imgRefs = useRef([]);
  const textRefs = useRef([]);
  const eRef = useRef(0);

  const compute = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return 0;
    const r = wrap.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    return span > 0 ? clamp(-r.top / span) * E_MAX : 0;
  }, []);

  const apply = useCallback(() => {
    const e = compute();
    eRef.current = e;
    const open = clamp((e - (FEATURES.length - 1)) / OPEN);
    const reduce = prefersReducedMotion();
    FEATURES.forEach((_, k) => {
      const d = e - k;
      const on = clamp(1 - Math.abs(d) * 2.4);
      const img = imgRefs.current[k];
      if (img) img.style.opacity = String(Math.abs(d) < 0.5 ? 1 : on);
      const txt = textRefs.current[k];
      if (txt) {
        txt.style.opacity = String(on);
        txt.style.transform = reduce ? 'none' : `translateY(${(-d * 36).toFixed(1)}px)`;
        txt.style.visibility = on > 0.01 ? 'visible' : 'hidden';
      }
    });
    /* 04 에서 창이 열리며 전체 사진이 드러난다(Figma 5400 장면) */
    const t = smooth(open, 0, 1);
    if (holeRef.current) {
      holeRef.current.style.setProperty('--open', t.toFixed(4));
    }
    if (fullRef.current) fullRef.current.style.opacity = String(smooth(e, 2.55, 3));
  }, [compute]);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          apply();
        });
      }
    };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [apply]);

  const getE = useCallback(() => eRef.current, []);
  const goToE = useCallback((e, instant) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const top = wrap.getBoundingClientRect().top + window.scrollY;
    const span = wrap.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (span * e) / E_MAX, behavior: instant ? 'instant' : 'smooth' });
  }, []);
  useDial({ dialRef, canvasRef, stageRef, labels: FEATURE_LABELS, getE, goToE });

  return (
    <section className={styles.features} ref={wrapRef} aria-label="Now 기능 01~04">
      <div className={styles.featuresStage} ref={stageRef}>
        <div className={styles.box}>
          {FEATURES.map((f, k) => (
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
          <div className={styles.hole} ref={holeRef} />

          {FEATURES.map((f, k) => (
            <div
              key={f.num}
              className={styles.featureText}
              ref={(el) => {
                textRefs.current[k] = el;
              }}
            >
              <p className={styles.featureNum}>{f.num}</p>
              <h2 className={styles.featureTitle}>
                {f.title.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </h2>
              <p
                className={styles.featureDesc}
                style={{ top: `calc(${f.descY} * var(--s))`, width: `calc(${f.descW} * var(--s))` }}
              >
                {f.desc.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
            </div>
          ))}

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
  const [active, setActive] = useState(0);
  const current = FILTERS[active];
  return (
    <section className={styles.filter} ref={ref} aria-label="Polaroid NOW filter">
      <div className={styles.box}>
        <div className={styles.filterLeftBg}>
          <img src={current.photo} alt="" />
        </div>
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
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
              />
            ))}
          </div>
          <p className={styles.discLabel}>{current.label}</p>
        </div>
      </div>
    </section>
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
      strip.style.transform = `translateX(calc(${(-(STRIP_W - 1920) * p).toFixed(1)} * var(--s)))`;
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

/* ---------------------------------------------------------------- 7 푸터 */
function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.box}>
        <img className={styles.footerLogo} src={footerLogo} alt="polaroid" />
        <p className={styles.footerCopy}>
          지나간 순간을, 손에 남는 한 장으로.
          <br />
          89년을 지나온 폴라로이드는 오늘도 당신이 간직하고 싶은 순간을 한 장의 사진에 담습니다.
        </p>
        <p className={styles.footerSmall}>© 2026 Polaroid. Made by four</p>
        <img className={styles.signature} src={signature} alt="" />
        <img className={styles.wordmark} src={footerWordmark} alt="" />
        <nav className={styles.footerLinks} aria-label="푸터">
          {FOOTER_LINKS.map((col) => (
            <div key={col.head} className={styles.footerCol}>
              <p className={styles.footerHead}>{col.head}</p>
              {col.items.map((item) =>
                item.to ? (
                  <Link key={item.label} to={item.to} className={styles.footerLink}>
                    {item.label}
                  </Link>
                ) : (
                  <span key={item.label} className={styles.footerLink}>
                    {item.label}
                  </span>
                ),
              )}
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}

export default function NowPage() {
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
    <main className={styles.page}>
      <Hero />
      <Features />
      <FilterShowcase />
      <GoFilm />
      <Purchase />
      <Discover />
      <Footer />
    </main>
  );
}
