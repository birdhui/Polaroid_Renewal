import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFocusTitles } from '@/shared/hooks/useFocusTitles.js';
import { Link, useLocation, useMatch, useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import styles from './CameraDetailPage.module.css';
import { CAMERA_DETAILS } from './cameraDetails.js';
import NowPage from './now/NowPage.jsx';

/* Now 와 같은 새 디자인 틀(NowPage)을 쓰는 카메라 — 사진·문구만 다르다(now/cameraContent.js). Now+·Flip·Mod·I-2·Go */
const NOW_STYLE_SLUGS = { 'now-plus': true, flip: true, mod: true, i2: true, go: true };

/**
 * Cameras › 카메라 상세 페이지 공통 틀 (담당: 임희지 · 브랜치: feat/cameras-now)
 * /cameras/now · now-plus · flip · i2 · mod · go 가 모두 이 컴포넌트를 쓰고, 문구는 cameraDetails.js 에서 카메라별로 받는다.
 * 디자인: Figma "Now Gen 3"(3472:5464)와 같은 구조의 카메라 6종 프레임. 좌우 여백은 공통 여백(--page-x)이고, 본문 좌표는 프레임 본문 너비 1600.56 기준으로 두고 본문 너비에 비례해 변한다(--u).
 * 화면 동작은 참고 사이트(telhaclarke.com.au/process)의 스크롤·텍스트 인터랙션을 같은 수치로 직접 구현했다.
 *  - 관성 스크롤: 휠 1회마다 1.2s, easing 1-(1-t)^5
 *  - 문구: 줄 단위로 감싸 아래에서 올라옴(expo.out 1.2s). 제목 stagger 0.1s · 본문 0.08s, 요소 상단이 화면 90% 지점에 닿을 때 한 번 실행
 *  - 서브타이틀: 글자 단위 등장(0.02s stagger) 뒤 숫자가 옆에서 들어오며 글자가 제자리로 이동
 *  - 커버 이미지: 로더 뒤 가운데에서 열리며 등장 → 스크롤하면 좌우 여백이 사라지며 전체 폭으로 확장(scale 1.015→1)
 *  - 시차: 이미지 높이/5 만큼 위아래 이동 · 카드 목록: sticky 로 쌓이는 스택
 * 헤더는 이번 범위에서 제외. 이미지는 Figma 시안의 사진을 그대로 쓴다(.ph 안의 <img>).
 * 이미지 자리: src/assets/cameras/<slug>/figma/{cover,about-1,about-2,stack-1~4}.(webp|png|jpg) — 파일이 없으면 회색 자리만 보인다.
 * 영상 자리: stack-1~4 는 같은 폴더에 stack-N.mp4(또는 .webm)를 넣으면 사진 대신 소리 없는 반복 영상이 된다(사진은 첫 화면).
 */

/* 카메라별 Figma 사진: 폴더에 넣기만 하면 연결된다 */
const FIGMA_IMAGES = import.meta.glob('../../../assets/cameras/*/figma/*.{webp,png,jpg,jpeg}', {
  eager: true,
  import: 'default',
});

function figmaImage(slug, name) {
  const prefix = `../../../assets/cameras/${slug}/figma/${name}.`;
  const key = Object.keys(FIGMA_IMAGES).find((path) => path.startsWith(prefix));
  return key ? FIGMA_IMAGES[key] : null;
}

/* 영상: 같은 폴더에 stack-1.mp4 처럼 넣으면 그 자리가 사진 대신 영상이 된다(같은 이름의 사진은 영상 로딩 전 첫 화면) */
const FIGMA_VIDEOS = import.meta.glob('../../../assets/cameras/*/figma/*.{mp4,webm}', {
  eager: true,
  import: 'default',
});

function figmaVideo(slug, name) {
  const prefix = `../../../assets/cameras/${slug}/figma/${name}.`;
  const key = Object.keys(FIGMA_VIDEOS).find((path) => path.startsWith(prefix));
  return key ? FIGMA_VIDEOS[key] : null;
}

/* 화면에 보일 때만 재생하는 소리 없는 반복 영상. 동작 줄이기 설정이면 첫 화면(poster)만 보여 준다 */
function LoopVideo({ src, poster, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [src]);
  return (
    <video
      ref={ref}
      className={styles.img}
      src={src}
      poster={poster || undefined}
      aria-label={label}
      muted
      loop
      playsInline
      preload="metadata"
    />
  );
}

/* 사진이 아직 없으면 회색 자리만 남긴다. video 가 있으면 영상으로 보여 준다 */
function Photo({ src, alt, contain = false, video = null }) {
  if (video) return <LoopVideo src={video} poster={src} label={alt} />;
  if (!src) return null;
  return <img className={contain ? styles.imgContain : styles.img} src={src} alt={alt} />;
}

const FONT_STYLESHEETS = [
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css',
  'https://fonts.googleapis.com/css2?family=Outfit:wght@300..700&display=swap',
];

const CONTENT_BASE = 1600.56; // Figma 프레임 너비 1646.29 에서 좌우 여백(22.865 × 2)을 뺀 본문 너비
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 관성 스크롤: 입력(휠)이 목표 위치를 옮기고, 현재 위치가 시간 기반 감쇠로 따라간다(속도가 끊기지 않는다).
   위치를 옮긴 같은 프레임 안에서 스크롤 연동 효과를 바로 갱신해(fxRef) 고정된 행·시차가 한 프레임 늦지 않게 한다. */
function useSmoothScroll(enabled, fxRef) {
  useEffect(() => {
    if (!enabled || prefersReducedMotion()) return undefined;
    let current = window.scrollY;
    let target = current;
    let last = 0;
    let frame = 0;
    let running = false;
    const max = () => document.documentElement.scrollHeight - window.innerHeight;

    const loop = (now) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      current += (target - current) * (1 - Math.exp(-dt * 5.5));
      if (Math.abs(target - current) < 0.3) {
        current = target;
        running = false;
      }
      window.scrollTo(0, current);
      fxRef.current?.();
      if (running) frame = requestAnimationFrame(loop);
      else last = 0;
    };
    const onWheel = (event) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      if (!running) current = window.scrollY;
      target = clamp((running ? target : current) + delta, 0, max());
      if (!running) {
        running = true;
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    };
    const onScroll = () => {
      if (!running) {
        current = window.scrollY;
        target = current;
      }
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
    };
  }, [enabled, fxRef]);
}

/* [data-reveal] 요소의 상단이 화면 90% 지점에 닿으면 data-in="true" (한 번만). */
function useReveal(rootRef, enabled) {
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) return undefined;
    const targets = root.querySelectorAll('[data-reveal]');
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      targets.forEach((el) => {
        el.dataset.in = 'true';
      });
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.dataset.in = 'true';
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px -18% 0px' },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [rootRef, enabled]);
}

/* 스크롤 연동 효과: 커버 이미지 확장·scale, 이미지 시차(높이/5), 카드 스택의 위치.
   위치·크기는 미리 재 두고(layout) 매 프레임에는 계산한 값을 쓰기만 해서 강제 레이아웃을 피한다. */
function useScrollEffects(rootRef, coverRef, coverInnerRef, rowsRef, appeared, fxRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return undefined;
    const wide = () => window.innerWidth >= 1200;
    // 좁은 화면(760px 이하, CSS 와 같은 기준)에서는 기능 카드를 쌓지 않고 차례로 늘어놓으므로 행 위치를 건드리지 않는다
    const narrow = () => window.innerWidth <= 760;
    let frame = 0;
    let items = [];
    let rowEls = [];
    let cover = null;
    let rows = null;
    let u = 1;
    let pad = 0;
    let lastY = -1;
    let lastShift = NaN;

    const layout = () => {
      const scrollY = window.scrollY;
      lastShift = NaN;
      // 좌우 여백(--pad = --page-x)과 본문 단위(--u)를 CSS 와 같게 맞춘다. 여백은 카드 행의 margin 에서 px 로 읽는다
      const firstRow = rowsRef.current && rowsRef.current.querySelector('[data-row]');
      pad = firstRow ? parseFloat(getComputedStyle(firstRow).marginLeft) || 0 : 0;
      u = (root.clientWidth - 2 * pad) / CONTENT_BASE;
      items = [...root.querySelectorAll('[data-parallax]')]
        .map((box) => {
          const el = box.querySelector('[data-parallax-el]');
          if (!el) return null;
          if (!wide()) {
            el.style.height = '';
            el.style.marginTop = '';
            el.style.transform = '';
            return null;
          }
          const h = box.offsetHeight;
          const travel = (h / 5) * (Math.min(window.innerWidth, 1440) / 1440);
          el.style.height = `calc(100% + ${travel}px)`;
          el.style.marginTop = `${-travel / 2}px`;
          const top = box.getBoundingClientRect().top + scrollY;
          return { el, travel, start: top < window.innerHeight ? 0 : top - window.innerHeight, end: top + h, last: null };
        })
        .filter(Boolean);

      const c = coverRef.current;
      cover = c
        ? { box: c, inner: coverInnerRef.current, top: c.getBoundingClientRect().top + scrollY, height: c.offsetHeight }
        : null;

      const r = rowsRef.current;
      if (r && narrow()) {
        r.querySelectorAll('[data-row]').forEach((el) => (el.style.top = ''));
        rows = null;
        rowEls = [];
      } else if (r) {
        const rect = r.getBoundingClientRect();
        rows = { top: rect.top + scrollY, height: rect.height };
        rowEls = [...r.querySelectorAll('[data-row]')];
      }
      lastY = -1;
    };

    const update = () => {
      frame = 0;
      const scrollY = window.scrollY;
      if (scrollY === lastY) return;
      lastY = scrollY;
      const vh = window.innerHeight;

      items.forEach((it) => {
        const p = clamp((scrollY - it.start) / (it.end - it.start || 1));
        const y = Math.round((-it.travel / 2 + it.travel * p) * 10) / 10;
        if (y !== it.last) {
          it.last = y;
          it.el.style.transform = `translate3d(0, ${y}px, 0)`;
        }
      });

      if (cover && cover.inner && appeared.current && wide()) {
        const start = Math.max(cover.top - vh, 0);
        const end = cover.top + cover.height - vh;
        const p = clamp((scrollY - start) / (end - start || 1));
        cover.box.style.transition = 'none';
        cover.box.style.clipPath = `inset(0px ${((1 - p) * pad).toFixed(2)}px)`;
        cover.inner.style.transition = 'none';
        cover.inner.style.transform = `scale(${(1.015 - 0.015 * p).toFixed(5)})`;
      }

      if (rows) {
        const rectTop = rows.top - scrollY;
        const rectBottom = rectTop + rows.height;
        // 카드가 화면에 걸쳐 있는 동안만 위치를 갱신한다
        if (rectBottom > -vh && rectTop < vh) {
          // 행 4개가 모두 쌓였을 때의 높이. 카드 묶음 아래 끝이 여기에 닿은 뒤부터 쌓인 행 전체가 한 덩어리로 같이 올라간다
          // (그렇지 않으면 마지막 행이 위 행들을 모두 덮어 버린다)
          const releaseAt = (48 + 96 * 3 + 504) * u;
          const finalOffset = clamp(releaseAt - rectBottom, 0, releaseAt);
          const shift = -finalOffset;
          if (!(Math.abs(shift - lastShift) <= 0.01)) {
            lastShift = shift;
            rowEls.forEach((el, i) => {
              el.style.top = `${((48 + 96 * i) * u + shift).toFixed(2)}px`;
            });
          }
        }
      }
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const relayout = () => {
      layout();
      request();
    };
    fxRef.current = update;
    layout();
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', relayout);
    window.addEventListener('load', relayout);
    const lateLayout = window.setTimeout(relayout, 600);
    document.fonts?.ready.then(relayout);
    return () => {
      fxRef.current = null;
      window.clearTimeout(lateLayout);
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', relayout);
      window.removeEventListener('load', relayout);
    };
  }, [rootRef, coverRef, coverInnerRef, rowsRef, appeared, fxRef]);
}

function Brackets({ position }) {
  return <span className={`${styles.bracket} ${styles[position]}`} aria-hidden="true" />;
}

/* 글자 단위로 감싼다(공백은 고정 공백). */
function Chars({ text, kind, baseDelay = 0, step = 20 }) {
  return [...text].map((ch, i) => (
    <span key={`${ch}-${i}`} className={`${styles.chW} ${styles[kind]}`}>
      <span className={styles.ch} style={{ '--cd': `${baseDelay + i * step}ms` }}>
        {ch === ' ' ? ' ' : ch}
      </span>
    </span>
  ));
}

/* 서브타이틀: 글자가 아래에서 올라오고, 숫자가 옆에서 들어오며 글자가 제자리로 밀려난다. */
function Subtitle({ index, label }) {
  const hostRef = useRef(null);
  const textRef = useRef(null);
  const [shift, setShift] = useState(0);

  useLayoutEffect(() => {
    if (!index) return undefined;
    const measure = () => {
      const host = hostRef.current;
      const text = textRef.current;
      if (host && text) setShift(text.getBoundingClientRect().left - host.getBoundingClientRect().left);
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [index]);

  return (
    <p ref={hostRef} className={styles.subtitle} data-reveal style={{ '--shift': `${shift}px` }}>
      {index && (
        <span className={styles.subtitleIndex}>
          <Chars text={index} kind="chNumber" baseDelay={630} step={100} />
        </span>
      )}
      <span ref={textRef} className={`${styles.subtitleText} ${index ? styles.subtitleShift : ''}`}>
        <Chars text={label} kind="chText" />
      </span>
    </p>
  );
}

/* 한 줄씩 가려진 상태에서 올라오는 문구(줄이 이미 나뉜 제목용). delay = stagger 순서 × 100ms */
function Line({ children, order = 0, className = '' }) {
  return (
    <span className={`${styles.lineW} ${className}`} data-reveal style={{ '--d': `${order * 125}ms` }}>
      <span className={styles.line}>{children}</span>
    </span>
  );
}

/* 문단을 실제 줄바꿈 위치에서 줄 단위로 나눠(숨김 복사본으로 측정) 줄마다 올라오게 한다. 본문 stagger 0.08s. */
function SplitText({ as: Tag = 'p', className = '', children }) {
  const text = children;
  const measureRef = useRef(null);
  const [lines, setLines] = useState(null);
  const [tick, setTick] = useState(0);
  const words = text.split(' ');

  useLayoutEffect(() => {
    const spans = measureRef.current?.children;
    if (!spans) return;
    const out = [];
    let lastTop = null;
    [...spans].forEach((span) => {
      const top = span.offsetTop;
      if (lastTop === null || Math.abs(top - lastTop) > 2) {
        out.push([]);
        lastTop = top;
      }
      out[out.length - 1].push(span.textContent.trim());
    });
    const next = out.map((w) => w.join(' '));
    setLines((prev) => (prev && prev.join('|') === next.join('|') ? prev : next));
  }, [text, tick]);

  useEffect(() => {
    let timer = 0;
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTick((t) => t + 1), 150);
    };
    document.fonts?.ready.then(() => setTick((t) => t + 1));
    window.addEventListener('resize', bump);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', bump);
    };
  }, []);

  return (
    <Tag className={`${styles.split} ${className}`} data-reveal aria-label={text}>
      <span className={styles.measure} aria-hidden="true" ref={measureRef}>
        {words.map((word, i) => (
          <span key={`${word}-${i}`}>{`${word} `}</span>
        ))}
      </span>
      {lines
        ? lines.map((line, i) => (
            <span key={`${line}-${i}`} className={styles.lineW} aria-hidden="true">
              <span className={styles.line} style={{ '--d': `${i * 100}ms` }}>
                {line}
              </span>
            </span>
          ))
        : text}
    </Tag>
  );
}

/* 커버 제목 한 줄: 'muted' 조각은 올라온 뒤 회색으로 바뀐다 */
function CoverLine({ parts, order }) {
  const muted = parts.length === 1 && parts[0][1] === 'muted';
  return (
    <span className={styles.lineW} data-reveal style={order ? { '--d': `${order * 125}ms` } : undefined}>
      <span className={`${styles.line} ${muted ? styles.coverMuted : styles.coverStrong}`}>
        {muted
          ? parts[0][0]
          : parts.map(([text, tone], i) =>
              tone === 'muted' ? (
                <span key={i} className={styles.coverMuted}>
                  {text}
                </span>
              ) : (
                text
              ),
            )}
      </span>
    </span>
  );
}

function CameraDetail({ slug, camera }) {
  const rootRef = useRef(null);
  const coverRef = useRef(null);
  const coverInnerRef = useRef(null);
  const rowsRef = useRef(null);
  const appeared = useRef(false);
  const fxRef = useRef(null);
  const [done, setDone] = useState(() => prefersReducedMotion());
  const { features } = camera;
  const navigate = useNavigate();
  const location = useLocation();

  /* ← : 사이트 안에서 들어왔으면 이전 페이지로, 주소로 바로 들어왔으면 Cameras 메인으로 (All Cameras 의 화살표와 같은 규칙) */
  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(ROUTES.cameras);
  };

  /* 로딩 없이 바로 시작한다. 첫 화면이 그려진 다음 프레임에 등장 효과를 켠다. */
  useEffect(() => {
    if (done) return undefined;
    let id2 = 0;
    const id1 = window.requestAnimationFrame(() => {
      id2 = window.requestAnimationFrame(() => setDone(true));
    });
    return () => {
      window.cancelAnimationFrame(id1);
      window.cancelAnimationFrame(id2);
    };
  }, [done]);

  useSmoothScroll(done, fxRef);
  useReveal(rootRef, done);
  useScrollEffects(rootRef, coverRef, coverInnerRef, rowsRef, appeared, fxRef);
  useFocusTitles(rootRef, 'h2, h3'); // 섹션 제목(About · Highlights · 기능 제목): 스크롤하며 은은한 흐림 → 선명 (첫 화면 h1 은 제외)

  /* 커버 이미지가 열리는 등장(1.35s)이 끝난 뒤부터 스크롤 값이 클립을 제어한다. */
  useEffect(() => {
    if (!done) return undefined;
    const timer = window.setTimeout(() => {
      appeared.current = true;
      window.dispatchEvent(new Event('scroll'));
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [done]);

  return (
    <main ref={rootRef} className={styles.page}>
      {FONT_STYLESHEETS.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}

      <button className={styles.back} type="button" aria-label="이전 페이지로" onClick={goBack}>
        ←
      </button>

      {/* 커버 */}
      <section className={styles.cover}>
        <h1 className={styles.coverHeading}>
          {camera.cover.lines.map((parts, i) => (
            <CoverLine key={i} parts={parts} order={i} />
          ))}
        </h1>
        <div ref={coverRef} className={`${styles.coverImage} ${done ? styles.coverIn : ''}`}>
          <div ref={coverInnerRef} className={styles.coverInner}>
            <div className={styles.parBox} data-parallax>
              <div className={`${styles.ph} ${styles.parEl} ${styles.coverPh}`} data-parallax-el>
                <Photo src={figmaImage(slug, 'cover')} alt={camera.cover.alt} />
              </div>
            </div>
            {camera.cover.overlay && (
              /* parallax 로 늘어나는 .ph 가 아니라 실제 보이는 크기와 같은 .coverInner 기준으로 고정 */
              <div className={styles.coverOverlay}>
                <p className={styles.coverOverlayName}>{camera.cover.overlay.name}</p>
                <p className={styles.coverOverlayCaption}>
                  {camera.cover.overlay.caption.map((line, i) => (
                    <span key={line}>
                      {i > 0 && <br />}
                      {line}
                    </span>
                  ))}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 01 About */}
      <section className={styles.about}>
        <Brackets position="topLeft" />
        <Brackets position="topRight" />
        <h2 className={styles.aboutTitle}>
          {camera.quote.map((line, i) => (
            <Line key={line} order={i}>
              {line}
            </Line>
          ))}
        </h2>
        <div className={styles.aboutSubtitle}>
          <Subtitle index="01" label="About" />
        </div>
        <SplitText className={styles.aboutText}>{camera.about}</SplitText>
        {['about-1', 'about-2'].map((name, i) => (
          <div
            key={name}
            className={`${styles.aboutImage} ${i ? styles.aboutImageRight : styles.aboutImageLeft}`}
            data-reveal
            style={i ? { '--d': '125ms' } : undefined}
          >
            <div className={styles.parBox} data-parallax>
              <div className={`${styles.ph} ${styles.parEl} ${styles.aboutPh}`} data-parallax-el>
                <Photo src={figmaImage(slug, name)} alt={camera.aboutAlts[i]} contain />
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* 02 Highlights */}
      <section className={styles.stack}>
        <div className={styles.stackSubtitle}>
          <Subtitle index="02" label="Highlights" />
        </div>
        <h2 className={styles.stackTitle}>
          {camera.highlights.title.map((line, i) => (
            <Line key={line} order={i}>
              {line}
            </Line>
          ))}
        </h2>
        <SplitText className={styles.stackText}>{camera.highlights.text}</SplitText>
        <div ref={rowsRef} className={styles.rows}>
          {features.map((item, i) => (
            <div key={item.id} className={styles.card} style={{ '--card-h': `calc(${(features.length - i) * 504} * var(--u))`, '--i': i }}>
              <article data-row className={`${styles.row} ${styles[`row${i + 1}`]}`}>
                <h3 className={styles.rowTitle}>
                  <Line>{item.title}</Line>
                </h3>
                <div className={styles.rowImage}>
                  <div className={styles.ph}>
                    <Photo src={figmaImage(slug, `stack-${i + 1}`)} alt={item.alt} video={figmaVideo(slug, `stack-${i + 1}`)} />
                  </div>
                </div>
                <SplitText className={`${styles.rowText} ${styles.rowTextLeft}`}>{item.left}</SplitText>
                <SplitText className={`${styles.rowText} ${styles.rowTextRight}`}>{item.right}</SplitText>
                {item.tip && (
                  <p className={styles.tip}>
                    <Line>
                      <span className={styles.tipLabel}>Tip! </span>
                      {item.tip}
                    </Line>
                  </p>
                )}
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* 하단 링크 */}
      <section className={styles.links}>
        <Brackets position="bottomLeft" />
        <Brackets position="bottomRight" />
        <div className={styles.linksSubtitle}>
          <Subtitle label={camera.name} />
        </div>
        <div className={styles.linksList}>
          <Link className={styles.link} to={ROUTES.film}>
            <span className={styles.linkTitle}>
              <Line>Compatible Film →</Line>
            </span>
            <SplitText as="span" className={styles.linkText}>
              {camera.film}
            </SplitText>
          </Link>
          <Link className={styles.link} to={ROUTES.compare}>
            <span className={styles.linkTitle}>
              <Line>Find &amp; Compare →</Line>
            </span>
            <SplitText as="span" className={styles.linkText}>
              {camera.compare}
            </SplitText>
          </Link>
        </div>
      </section>
    </main>
  );
}

/* 주소(/cameras/:camera)로 카메라를 고른다. 카메라가 바뀌면 key 로 새로 그려 등장 효과·스크롤 계산을 처음부터 다시 한다. */
export default function CameraDetailPage() {
  const match = useMatch(ROUTES.camerasDetail);
  const slug = match?.params.camera;
  const camera = slug ? CAMERA_DETAILS[slug] : null;
  if (!camera) return null;
  /* Now 는 Figma "Cameras - NOW_re" 새 디자인(고정 장면 + 눈금자). 나머지 카메라는 공통 틀을 쓴다. */
  if (slug === 'now' || slug in NOW_STYLE_SLUGS) return <NowPage key={slug} slug={slug} />;
  return <CameraDetail key={slug} slug={slug} camera={camera} />;
}
