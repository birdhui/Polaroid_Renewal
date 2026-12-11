import { useEffect, useRef } from 'react';
import cold from '@/assets/film/studio/point-temperature.png';
import neutral from '@/assets/film/studio/point-temperature-neutral.png';
import warm from '@/assets/film/studio/point-temperature-warm.png';
import pointStyles from './FilmPoints.module.css';
import styles from './FilmTemperature.module.css';

const ticks = Array.from({ length: 64 }, (_, index) => index - 18);
const temperatures = ['10℃', '28℃', '32℃'];

export default function FilmTemperature() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    let frame;

    function update() {
      frame = undefined;
      const travel = Math.max(1, section.offsetHeight - stage.offsetHeight);
      const progress = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / travel));
      stage.style.setProperty('--temperature-progress', progress * 2);
      stage.dataset.temperature = String(Math.round(progress * 2));
    }

    function schedule() {
      if (frame === undefined) frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={sectionRef} className={styles.sequence} aria-labelledby="film-temperature-title">
      <div ref={stageRef} className={styles.stage} data-temperature="0">
        <span className={styles.badge} lang="en">Point 02</span>
        <h2 id="film-temperature-title" className={styles.title}>온도가 만드는 사진의 색</h2>
        <p className={styles.description}>환경에 따라 달라지는 결과물은<br />
          폴라로이드 필름이 가진 아날로그한 매력 중 하나입니다.</p>
        <figure className={pointStyles.print + ' ' + styles.print} data-point="2">
          <img src={cold} alt="온도에 따라 색감이 바뀌는 폴라로이드 인물 사진" loading="lazy" />
          {[neutral, warm].map((photo, index) => (
            <div key={photo} className={pointStyles.temperatureVariant} style={{ '--temperature-index': index }} aria-hidden="true">
              <img src={photo} alt="" loading="lazy" />
            </div>
          ))}
        </figure>
        <div className={pointStyles.sequenceDial + ' ' + styles.dial} data-point="2" aria-label="온도 눈금" lang="en">
          <div className={pointStyles.frameTicks + ' ' + styles.ticks} aria-hidden="true">
            {ticks.map(tick => <span key={tick} style={{ '--tick-index': tick }} data-major={tick % 9 === 0} />)}
          </div>
          <div className={pointStyles.labels + ' ' + styles.labels}>
            {temperatures.map((temperature, index) => (
              <span key={temperature} style={{ '--label-index': index }} data-temperature-label={index}>{temperature}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
