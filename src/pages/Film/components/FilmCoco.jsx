import { useEffect, useRef, useState } from 'react';
import poster from '@/assets/film/studio/coco-video-poster.png';
import signature from '@/assets/film/studio/coco-signature.png';
import video from '@/assets/film/studio/coco-imperfectionists.mp4';
import styles from './FilmCoco.module.css';



export default function FilmCoco() {
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef(null);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setPlaying(true);
      observer.disconnect();
    }, { threshold: 0.5 });

    const section = sectionRef.current;
    const sizeObserver = new ResizeObserver(() => {
      section.style.setProperty('--coco-height', section.offsetHeight + 'px');
    });
    sizeObserver.observe(section);
    observer.observe(videoRef.current);
    return () => {
      sizeObserver.disconnect();
      observer.disconnect();
    };
  }, []);

  return (
    <section ref={sectionRef} className={styles.section} aria-labelledby="film-coco-title">
      <h2 id="film-coco-title" className={styles.title} lang="en">
        Embrace the beauty<br />of the unexpected.
      </h2>
      <p className={styles.with} lang="en">with</p>
      <div className={styles.video} ref={videoRef}>
        <img className={styles.signature} src={signature} alt="Coco Capitán" />
        {playing ? (
          <div className={styles.videoCrop}>
            <video src={video} poster={poster} muted autoPlay playsInline loop aria-label="Polaroid with Coco Capitán" />
          </div>
        ) : (
          <img className={styles.poster} src={poster} alt="" loading="lazy" />
        )}
      </div>
      <figure className={styles.quote}>
        <blockquote>
          <span aria-hidden="true">“</span>
          <p>모든 사진은 저마다 특별하며, 사진을 만들어가는 과정은<br className={styles.break} />
            {' '}그 결과만큼이나 의미 있습니다.</p>
          <span aria-hidden="true">”</span>
        </blockquote>
        <figcaption lang="en"><strong>Coco Capitán</strong>, Imperfectionist</figcaption>
      </figure>
    </section>
  );
}
