import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import styles from './FilmOpening.module.css';

const prints = import.meta.glob('/src/assets/cameras/home/p-*.webp', { eager: true, import: 'default' });

const PRINTS = [
    'p-mother', 'p-xmas', 'p-snowfall', 'p-bubble', 'p-grandma', 'p-melon',
    'p-sisters', 'p-apples', 'p-snowtree', 'p-sneakers', 'p-poodles', 'p-dog',
    'p-snow', 'p-night', 'p-jump', 'p-beach', 'p-snowman', 'p-tentdog',
    'p-tram', 'p-snowplay', 'p-cat', 'p-brick', 'p-balloons', 'p-pup',
    'p-cap', 'p-cake', 'p-hood', 'p-swing', 'p-dance',
  ];
// 레퍼런스 12열 격자 배치를 옮긴 자리 (x, y, 폭 — 1920 기준). 큰 사진은 앞, 작은 사진은 뒤(느리게, 흐리게)
const GRID = [
    [-130, 120, 457, 1.0], [497, 520, 143, .55], [810, 260, 300, .8], [1280, 40, 300, .8], [1750, 300, 143, .55],
    [-130, 820, 300, .8], [340, 1180, 143, .55], [653, 900, 300, .8], [1123, 700, 143, .55], [1436, 980, 457, 1.0],
    [27, 1560, 143, .55], [80, 1960, 457, 1.0], [1360, 1990, 300, .8], [560, 2420, 143, .55], [1700, 2400, 143, .55],
    [1550, 560, 143, .55], [1830, 820, 143, .55], [900, 1310, 143, .55], [-110, 1880, 143, .55], [1720, 1820, 300, .8],
    [1210, 2560, 143, .55], [-120, 2600, 300, .8], [1480, 2440, 457, 1.0], [380, 2650, 300, .8], [880, 2280, 143, .55],
    [80, 3050, 143, .55], [600, 3080, 143, .55], [1700, 3100, 143, .55], [1240, 2900, 143, .55],
];

const clamp = value => Math.max(0, Math.min(1, value));

export default function FilmOpening() {
  const sectionRef = useRef(null);
  const titleRef = useRef(null);
  const fieldRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const title = titleRef.current;
    const field = fieldRef.current;
    const photos = [...field.children];
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let frame;
    let x = 0, y = 0, targetX = 0, targetY = 0;

    function update() {
      frame = undefined;
      if (!motion.matches) {
        title.style.removeProperty('scale');
        title.style.removeProperty('opacity');
        photos.forEach(photo => {
          photo.style.removeProperty('translate');
          photo.style.removeProperty('opacity');
        });
        return;
      }
      const height = window.innerHeight;
      const bounds = section.getBoundingClientRect();
      if (bounds.bottom < 0 || bounds.top > height) return;

      x += (targetX - x) * 0.08;
      y += (targetY - y) * 0.08;
      const amplitude = 46 * window.innerWidth / 1920;
      const fieldTop = field.getBoundingClientRect().top;
      title.style.scale = 1 - clamp(-bounds.top / height) * 0.4;
      title.style.opacity = clamp((bounds.bottom - height * 0.5) / (height * 0.4));
      field.style.setProperty('--pointer-x', (-x * amplitude) + 'px');
      field.style.setProperty('--pointer-y', (-y * amplitude * 0.7) + 'px');

      const positions = photos.map(photo => ({
        top: fieldTop + photo.offsetTop,
        height: photo.offsetHeight,
        depth: Number(photo.dataset.depth),
      }));
      positions.forEach(({ top, height: photoHeight, depth }, index) => {
        const offset = -(top + photoHeight / 2 - height / 2) * (1 - depth) * 0.6 * clamp(-bounds.top / height);
        photos[index].style.translate = '0 ' + offset + 'px';
        photos[index].style.opacity = clamp((height * 1.05 - top - offset) / (height * 0.55)) * (0.35 + depth * 0.65);
      });

      if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.001) schedule();
    }

    function schedule() {
      if (frame === undefined) frame = requestAnimationFrame(update);
    }

    function move(event) {
      targetX = event.clientX / window.innerWidth * 2 - 1;
      targetY = event.clientY / window.innerHeight * 2 - 1;
      schedule();
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    const observer = new ResizeObserver(schedule);
    photos.forEach(photo => observer.observe(photo));
    update();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section className={styles.opening} ref={sectionRef} aria-label="Instant Film">
      <div className={styles.titleStage}>
        <Link className={styles.title} ref={titleRef} lang="en" to="#film-types">
          Instant Film
        </Link>
      </div>
      <div className={styles.field} ref={fieldRef} aria-hidden="true">
        {GRID.map(([x, y, width, depth], index) => (
          <div className={styles.photo} key={index} data-depth={depth}
            style={{ '--x': x, '--y': y, '--width': width, '--depth': depth }}>
            <div className={styles.photoInner}>
              <img src={prints['/src/assets/cameras/home/' + PRINTS[index] + '.webp']} alt="" loading={index < 10 ? 'eager' : 'lazy'} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}