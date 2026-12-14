import { useRef } from 'react';
import { useFilmIntroFrame } from '../hooks/useFilmIntroFrame.js';
import styles from './FilmIntroFrame.module.css';

const INTRO_URL = `${import.meta.env.BASE_URL}assets/film/intro/index.html`;

/** Film 페이지 전체 경험 (인트로 → 카메라 플래시 → FILM 01–04 → 온도 → 영상 → Find your Film → Which one's yours? → FAQ).
 *  public/assets/film/intro/ 의 독립 페이지를 그대로 쓰고, 공통 헤더·푸터는 RootLayout 이 그린다. */
export default function FilmIntroFrame() {
  const rootRef = useRef(null);
  const frameRef = useRef(null);
  const connectFrame = useFilmIntroFrame(rootRef, frameRef);

  return (
    <section ref={rootRef} className={styles.root} aria-label="Polaroid Instant Film">
      <iframe
        ref={frameRef}
        className={styles.frame}
        src={INTRO_URL}
        title="폴라로이드 즉석 필름"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        allowFullScreen
        onLoad={connectFrame}
      />
    </section>
  );
}
