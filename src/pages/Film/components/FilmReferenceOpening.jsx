import { useEffect, useRef } from 'react';
import styles from '../FilmPage.module.css';

export default function FilmReferenceOpening() {
  const sectionRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;

    function syncScene() {
      const top = -section.getBoundingClientRect().top;
      const height = frame.offsetHeight;
      const approaching = top < 0 && top > -height && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      const blend = approaching ? Math.max(0, Math.min(1, (top / height + .56) / .48)) : 1;
      frame.style.opacity = approaching ? blend * blend * (3 - 2 * blend) : 1;
      frame.style.translate = approaching ? '0 ' + top + 'px' : '';
      const distance = section.offsetHeight - frame.offsetHeight;
      frame.contentWindow?.scrollTo(0, Math.max(0, Math.min(top, distance)));
    }

    syncScene();
    frame.addEventListener('load', syncScene);
    window.addEventListener('scroll', syncScene, { passive: true });
    window.addEventListener('resize', syncScene);
    return () => {
      frame.removeEventListener('load', syncScene);
      window.removeEventListener('scroll', syncScene);
      window.removeEventListener('resize', syncScene);
    };
  }, []);

  return (
    <section ref={sectionRef} className={styles.cameraHandoff} aria-label="폴라로이드 나우 분해와 필름 현상" style={{ height: '2040svh' }}>
      <iframe
        ref={frameRef}
        src="/film-opening/index.html"
        title="폴라로이드 나우 분해와 필름 현상"
        tabIndex={-1}
        style={{ position: 'sticky', top: 0, display: 'block', width: '100%', height: '100svh', background: '#1b1b1b', border: 0, pointerEvents: 'none' }}
      />
    </section>
  );
}