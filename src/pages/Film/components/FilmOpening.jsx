import { useEffect, useRef } from 'react';
import styles from './FilmOpening.module.css';

const prints = import.meta.glob('/src/assets/cameras/home/p-*.webp', { eager: true, import: 'default' });

// [photo, horizontal position, vertical position, apparent width, depth]
const printsInView = [
  ['p-mother', -.23, .28, .066, .56],
  ['p-xmas', -.075, .077, .057, .92],
  ['p-snowfall', -.041, -.29, .05, .62],
  ['p-bubble', .083, -.09, .064, .76],
  ['p-grandma', -.177, -.247, .053, .53],
  ['p-melon', -.126, -.019, .051, .65],
  ['p-sisters', -.125, .113, .064, .97],
  ['p-apples', .050, -.13, .025, .91],
  ['p-snowtree', .076, -.34, .053, .55],
  ['p-sneakers', .19, -.30, .067, .61],
  ['p-poodles', .17, -.08, .055, .55],
  ['p-dog', .085, .068, .057, .89],
  ['p-snow', .132, .209, .062, .96],
  ['p-night', .003, .185, .052, .85],
  ['p-jump', -.041, .34, .065, .96],
  ['p-beach', .017, .027, .052, .83],
  ['p-tentdog', .065, -.205, .039, .62],
  ['p-tram', -.22, -.055, .048, .71],
  ['p-snowplay', -.137, -.40, .045, .44],
];

const clamp = value => Math.min(1, Math.max(0, value));
const smooth = value => value * value * (3 - 2 * value);

export default function FilmOpening() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const fieldRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const field = fieldRef.current;
    const photos = Array.from(field.children);
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    function preventScroll(event) {
      if (event.ctrlKey || (event.type === 'touchmove' && event.touches.length > 1)) return;
      event.preventDefault();
    }

    function preventScrollKey(event) {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key) &&
          !event.target.closest?.('a, button, input, textarea, select, [contenteditable]')) {
        preventScroll(event);
      }
    }

    function unlockScroll() {
      delete section.dataset.introLocked;
      window.removeEventListener('wheel', preventScroll);
      window.removeEventListener('touchmove', preventScroll);
      window.removeEventListener('keydown', preventScrollKey);
    }

    if (motion.matches && window.scrollY === 0 && !window.location.hash) {
      section.dataset.introLocked = 'true';
      window.addEventListener('wheel', preventScroll, { passive: false });
      window.addEventListener('touchmove', preventScroll, { passive: false });
      window.addEventListener('keydown', preventScrollKey);
    }
    const startedAt = performance.now();
    let photoStart = Infinity;
    const spreadDuration = 1150;
    let frame;
    let printSizes = [];

    let previousFrameTime;
    let progress;

    function update(now) {
      frame = undefined;
      const distance = Math.max(1, section.offsetHeight - stage.offsetHeight);
      const target = motion.matches ? clamp(-section.getBoundingClientRect().top / distance) : 1;
      const delta = Math.min(24, now - (previousFrameTime ?? now));
      previousFrameTime = now;
      // Ease between wheel events and snap once the remaining travel is subpixel.
      if (!motion.matches || progress === undefined) {
        progress = target;
      } else {
        progress += (target - progress) * (1 - Math.exp(-delta / 48));
        if (Math.abs(target - progress) * distance < 0.5) progress = target;
      }
      const elapsed = now - startedAt;
      const handoff = motion.matches ? smooth(clamp((progress - .36) / .48)) : 0;
      const fieldBounds = field.getBoundingClientRect();
      const stageBounds = stage.getBoundingClientRect();
      section.style.setProperty('--opening-dark', handoff);
      stage.style.setProperty('--intro-copy-opacity', motion.matches ? 1 - smooth(clamp((progress - .37) / .34)) : 1);
      stage.dataset.exiting = String(progress >= .71 && motion.matches);
      const titleProgress = motion.matches ? smooth(clamp((elapsed - 450) / 950)) : 1;
      const menuProgress = motion.matches ? clamp((elapsed - 1400) / 800) : 1;
      const photoProgress = motion.matches ? smooth(clamp((elapsed - photoStart) / 560)) : 1;
      const spreadProgress = motion.matches ? smooth(clamp((elapsed - photoStart) / spreadDuration)) : 1;
      stage.style.setProperty('--position', titleProgress);
      stage.style.setProperty('--menu-reveal', menuProgress);
      stage.dataset.linksVisible = String(menuProgress > 0);
      field.style.setProperty('--photo-reveal', photoProgress);
      if (photoProgress > 0 && section.dataset.introLocked) unlockScroll();
      const unit = Math.min(stageBounds.width, stageBounds.height * 1.95);
      const travel = clamp(progress / .66) * 2.35;
      const introScale = .86 + .14 * spreadProgress;
      const spread = .12 + .88 * spreadProgress;

      if (motion.matches && photoProgress === 0) {
        if (progress !== target || elapsed < 2200 || Number.isFinite(photoStart)) schedule();
        return;
      }

      photos.forEach((photo, index) => {
        const [, x, y, , depth] = printsInView[index];
        const distance = 1 - travel * depth;
        const zoom = introScale / Math.max(.055, distance);
        const [width, height] = printSizes[index] ?? [0, 0];
        const centerX = stageBounds.width / 2 + x * unit * zoom * spread;
        const centerY = stageBounds.height / 2 + y * stageBounds.height * zoom * spread;
        const halfWidth = width * zoom / 2;
        const halfHeight = height * zoom / 2;
        const beyondStage = centerX + halfWidth < -220 || centerX - halfWidth > stageBounds.width + 220 ||
          centerY + halfHeight < -160 || centerY - halfHeight > stageBounds.height + 160;
        const hidden = motion.matches && (distance <= .08 || beyondStage);
        photo.style.visibility = hidden ? 'hidden' : '';
        if (hidden) return;
        photo.style.scale = motion.matches ? zoom : '';
        photo.style.translate = motion.matches
          ? centerX - width / 2 + 'px ' +
            (stageBounds.top - fieldBounds.top + centerY - height / 2) + 'px'
          : x * unit + 'px ' + y * stageBounds.height + 'px';
        photo.style.opacity = motion.matches ? clamp(distance / .12) : '1';
      });

      if (motion.matches && (progress !== target || elapsed < photoStart + spreadDuration)) schedule();
    }

    function schedule() {
      if (frame === undefined) frame = requestAnimationFrame(update);
    }

    function measurePrints() {
      printSizes = photos.map(photo => [photo.offsetWidth, photo.offsetHeight]);
      schedule();
    }

    let disposed = false;
    Promise.allSettled(photos.map(photo => photo.firstElementChild.decode())).then(() => {
      if (disposed) return;
      photoStart = Math.max(2200, performance.now() - startedAt);
      schedule();
    });

    const resizeObserver = new ResizeObserver(measurePrints);
    photos.forEach(photo => resizeObserver.observe(photo));
    measurePrints();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    return () => {
      disposed = true;
      unlockScroll();
      resizeObserver.disconnect();
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  function beginDrag(event) {
    if (event.button !== 0 || event.target.closest('a') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = 'true';
  }

  function moveDrag(event) {
    const origin = drag.current;
    if (origin?.id !== event.pointerId) return;
    const limit = (delta, max) => Math.max(-max, Math.min(max, delta));
    fieldRef.current.style.setProperty('--pan-x', limit(event.clientX - origin.x, 190) + 'px');
    fieldRef.current.style.setProperty('--pan-y', limit(event.clientY - origin.y, 130) + 'px');
  }

  function endDrag(event) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    fieldRef.current.style.removeProperty('--pan-x');
    fieldRef.current.style.removeProperty('--pan-y');
  }

  return (
    <section className={styles.opening} ref={sectionRef} aria-labelledby="film-opening-title">
      <div
        className={styles.stage}
        ref={stageRef}
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onLostPointerCapture={endDrag}
      >
        <h1 className={styles.title} id="film-opening-title" lang="en">Polaroid Instant Film</h1>
        <nav className={styles.links} aria-label="Film sections" lang="en">
          <div>
            <a href="#film-types" style={{ '--menu-index': 0 }}><span className={styles.menuLine}>Film Types</span></a>
            <a href="#film-colors" style={{ '--menu-index': 1 }}><span className={styles.menuLine}>Color &amp; B&amp;W</span></a>
          </div>
          <div>
            <a href="#film-frames" style={{ '--menu-index': 2 }}><span className={styles.menuLine}>Frame Colors</span></a>
            <a href="#film-faq" style={{ '--menu-index': 3 }}><span className={styles.menuLine}>Film FAQ</span></a>
          </div>
        </nav>
      </div>
      <div className={styles.field} ref={fieldRef} aria-hidden="true">
        {printsInView.map(([name, , , width, depth]) => (
          <div className={styles.photo} key={name} data-depth={depth} style={{ '--width': width, '--photo-depth': depth }}>
            <img src={prints['/src/assets/cameras/home/' + name + '.webp']}
              alt="" draggable={false} />
          </div>
        ))}
      </div>
    </section>
  );
}
