import { useEffect, useRef } from 'react';
import FilmOpening from './components/FilmOpening.jsx';
import FilmCollection from './components/FilmCollection.jsx';
import FilmCoco from './components/FilmCoco.jsx';
import FilmTemperature from './components/FilmTemperature.jsx';
import FilmReferenceOpening from './components/FilmReferenceOpening.jsx';
import FilmFaqSection from './components/FilmFaqSection.jsx';
import styles from './FilmPage.module.css';

function RevealLine({ children, lang, delay = 0 }) {
  return (
    <span className={styles.revealLine} lang={lang}>
      <span style={{ '--reveal-delay': delay + 'ms' }}>{children}</span>
    </span>
  );
}

export default function FilmPage() {
  const pageRef = useRef(null);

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
      <FilmReferenceOpening />
      <FilmTemperature />
      <div>
        <FilmCoco />
        <FilmCollection />
      </div>
      <div className={styles.faq}><FilmFaqSection revealLine={RevealLine} /></div>
    </div>
  );
}
