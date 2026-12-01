import { useEffect, useRef, useState } from 'react';
import film600Print from '@/assets/film/studio/600-print.png';
import sx70Print from '@/assets/film/studio/sx-70-print.png';
import goPrint from '@/assets/film/go/go-santa-dog-print.png';
import filmPrint from '@/assets/film/studio/film-print.png';
import { go } from './components/FilmGoSection.jsx';
import { iType } from './components/FilmITypeSection.jsx';
import { Dimensions } from './components/FilmStockSection.jsx';
import FilmPoints from './components/FilmPoints.jsx';
import FilmNovemberRecapSection from './components/FilmNovemberRecapSection.jsx';
import FilmOpening from './components/FilmOpening.jsx';
import FilmFaqSection from './components/FilmFaqSection.jsx';
import styles from './FilmPage.module.css';

const films = [
  {
    name: 'i-Type',
    label: 'For Modern Cameras',
    cameras: 'Now, Now+, Flip, Mod, I-2',
    kind: 'Color, B&W',
    frames: 'White, Black, Color',
  },
  {
    name: '600',
    previewPhoto: { src: film600Print, alt: '나란히 앉은 두 아이' },
    label: 'For 600 Cameras',
    cameras: 'Now, Now+, Flip, Mod, I-2',
    kind: 'Color, B&W',
    frames: 'White, Round',
  },
  {
    name: 'SX-70',
    previewPhoto: { src: sx70Print, alt: '보드게임이 놓인 테이블 앞의 아이' },
    label: 'For SX-70 Cameras',
    cameras: 'I-2',
    kind: 'Color, B&W',
    frames: 'White',
  },
  {
    name: 'Go',
    previewPhoto: { src: goPrint, alt: '산타 모자를 쓴 강아지' },
    label: 'For Go Cameras',
    cameras: 'Go',
    kind: 'Color',
    frames: 'White, Black',
  },
];

function RevealLine({ children, lang, delay = 0 }) {
  return (
    <span className={styles.revealLine} lang={lang}>
      <span style={{ '--reveal-delay': delay + 'ms' }}>{children}</span>
    </span>
  );
}

function FilmSpecs({ film }) {
  return (
    <dl className={styles.specs}>
      <dt lang="ko">호환 카메라</dt><dd lang="en">{film.cameras}</dd>
      <dt lang="ko">종류</dt><dd lang="en">{film.kind}</dd>
      {film.frames && <><dt lang="ko">프레임</dt><dd lang="en">{film.frames}</dd></>}
    </dl>
  );
}

function FilmIndex({ active, onSelect }) {
  const sequenceRef = useRef(null);
  const stageRef = useRef(null);

  useEffect(() => {
    const sequence = sequenceRef.current;
    const stage = stageRef.current;
    const motion = window.matchMedia('(width > 760px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');
    let previousStep = 0;

    function updateFilm() {
      if (!motion.matches) {
        previousStep = 0;
        return;
      }

      const bounds = sequence.getBoundingClientRect();
      const distance = bounds.height - stage.offsetHeight;
      if (distance <= 0) return;

      const stickyTop = Number.parseFloat(getComputedStyle(stage).insetBlockStart);
      const progress = Math.min(1, Math.max(0, (stickyTop - bounds.top) / distance));
      const step = Math.min(films.length - 1, Math.floor(progress * films.length));
      if (step === previousStep) return;

      previousStep = step;
      onSelect(films[step]);
    }

    updateFilm();
    window.addEventListener('scroll', updateFilm, { passive: true });
    window.addEventListener('resize', updateFilm);
    motion.addEventListener('change', updateFilm);
    return () => {
      window.removeEventListener('scroll', updateFilm);
      window.removeEventListener('resize', updateFilm);
      motion.removeEventListener('change', updateFilm);
    };
  }, [onSelect]);

  const stock = active.name === 'Go' ? go : iType;
  const photo = active.previewPhoto ?? { src: filmPrint, alt: '두 사람이 담긴 폴라로이드 인화 사진' };

  return (
    <section className={styles.indexSequence} id="film-types" aria-labelledby="film-types-title" ref={sequenceRef}>
      <div className={styles.indexStage} ref={stageRef}>
        <h2 id="film-types-title" lang="en">Find Your Film</h2>
        <ul className={styles.filmList} lang="en">
          {films.map(film => (
            <li key={film.name}>
              <button type="button" aria-pressed={active.name === film.name} aria-controls="film-type-preview"
                onClick={() => onSelect(film)}>
                {film.name}
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.filmExample} id="film-type-preview" aria-live="polite">
          <figure className={styles.filmFigure} key={active.name}>
            <div className={styles.sample} data-stock={stock.id}>
              <div className={styles.sampleCrop} data-full-print={Boolean(active.previewPhoto)}>
                <img src={photo.src} alt={photo.alt} />
              </div>
              <Dimensions dimensions={stock.vertical} vertical />
              <Dimensions dimensions={stock.horizontal} />
            </div>
            <figcaption lang="en">[ <span>{active.label}</span> ]</figcaption>
          </figure>
          <FilmSpecs film={active} />
        </div>
      </div>
    </section>
  );
}

export default function FilmPage() {
  const pageRef = useRef(null);
  const [selectedFilm, setSelectedFilm] = useState(films[0]);

  useEffect(() => {
    if (!window.IntersectionObserver) return;

    const page = pageRef.current;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.dataset.revealed = 'true';
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -16% 0px' });

    for (const element of page.querySelectorAll('[data-film-reveal]')) observer.observe(element);

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animationFrame;
    let start = window.scrollY;
    let target = start;
    let startedAt = 0;
    let lastWritten = start;
    const scrollDuration = 780;

    function stopScrolling() {
      if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
      animationFrame = undefined;
      target = window.scrollY;
    }

    function animateScroll(now) {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / scrollDuration));
      const eased = 1 - (1 - progress) ** 4;
      window.scrollTo({ top: start + (target - start) * eased, behavior: 'instant' });
      lastWritten = window.scrollY;
      animationFrame = progress < 1 ? requestAnimationFrame(animateScroll) : undefined;
    }

    function onWheel(event) {
      if (motion.matches || event.defaultPrevented || !event.cancelable || event.ctrlKey ||
          event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;

      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      for (let node = event.target; node instanceof HTMLElement && node !== document.body; node = node.parentElement) {
        if (!/^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) continue;
        const remaining = node.scrollHeight - node.clientHeight - node.scrollTop;
        if (delta < 0 ? node.scrollTop > 1 : remaining > 1) return;
      }

      const scroll = window.scrollY;
      const limit = document.documentElement.scrollHeight - innerHeight;
      const next = Math.max(0, Math.min(limit, (animationFrame === undefined ? scroll : target) + delta));
      if (animationFrame === undefined && next === scroll) return;

      event.preventDefault();
      start = scroll;
      target = next;
      startedAt = performance.now();
      lastWritten = scroll;
      if (animationFrame === undefined) animationFrame = requestAnimationFrame(animateScroll);
    }

    function onScroll() {
      const scroll = window.scrollY;
      if (animationFrame !== undefined && scroll !== lastWritten) stopScrolling();
    }

    function resetMotion() {
      stopScrolling();
    }

    resetMotion();
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resetMotion);
    motion.addEventListener('change', resetMotion);
    return () => {
      observer.disconnect();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resetMotion);
      motion.removeEventListener('change', resetMotion);
      stopScrolling();
    };
  }, []);


  return (
    <div className={styles.page} ref={pageRef}>
      <FilmOpening />
      <FilmIndex active={selectedFilm} onSelect={setSelectedFilm} />
      <FilmPoints />
      <FilmNovemberRecapSection />
      <div className={styles.faq}><FilmFaqSection revealLine={RevealLine} /></div>
    </div>
  );
}
