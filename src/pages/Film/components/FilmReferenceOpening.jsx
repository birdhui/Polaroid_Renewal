import { useEffect, useRef } from 'react';
import styles from '../FilmPage.module.css';

export default function FilmReferenceOpening() {
  const sectionRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;

    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    let pendingFrame;
    let lastSceneOffset;

    function syncScene() {
      pendingFrame = undefined;
      const bounds = section.getBoundingClientRect();
      const top = -bounds.top;
      const height = frame.offsetHeight;
      if (!frame.hasAttribute('src')) {
        if (top < -height * .95) return;
        frame.src = '/film-opening/index.html';
      }

      const blend = motion.matches ? Math.max(0, Math.min(1, (top / height + .56) / .48)) : 1;
      const sceneOffset = Math.max(0, Math.min(Math.round(top), Math.round(bounds.height - height)));
      frame.style.opacity = blend * blend * (3 - 2 * blend);
      frame.style.translate = motion.matches && top < 0 ? '0 ' + top + 'px' : '';

      if (sceneOffset !== lastSceneOffset) {
        lastSceneOffset = sceneOffset;
        frame.contentWindow?.scrollTo({ top: sceneOffset, behavior: 'instant' });
      }
    }

    function scheduleSync() {
      if (pendingFrame === undefined) pendingFrame = requestAnimationFrame(syncScene);
    }

    function syncAfterLoad() {
      lastSceneOffset = undefined;
      scheduleSync();
    }

    scheduleSync();
    frame.addEventListener('load', syncAfterLoad);
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync);
    motion.addEventListener('change', scheduleSync);
    return () => {
      frame.removeEventListener('load', syncAfterLoad);
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      motion.removeEventListener('change', scheduleSync);
      if (pendingFrame !== undefined) cancelAnimationFrame(pendingFrame);
    };
  }, []);

  return (
    <section ref={sectionRef} className={styles.cameraHandoff} aria-label="폴라로이드 나우 분해와 필름 현상" style={{ height: '1840svh' }}>
      <iframe
        ref={frameRef}
        title="폴라로이드 나우 분해와 필름 현상"
        tabIndex={-1}
        style={{ position: 'sticky', top: 0, display: 'block', width: '100%', height: '100svh', background: '#1b1b1b', border: 0, pointerEvents: 'none' }}
      />
    </section>
  );
}