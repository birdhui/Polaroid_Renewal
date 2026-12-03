import { useLayoutEffect, useRef, useState } from 'react';
import whiteFrame from '@/assets/film/studio/point-frame-white.png';
import blackFrame from '@/assets/film/studio/point-frame-black.png';
import colorFrame from '@/assets/film/studio/point-frame-color.png';
import roundFrame from '@/assets/film/studio/point-frame-round.png';
import temperaturePhoto from '@/assets/film/studio/point-temperature.png';
import temperatureNeutral from '@/assets/film/studio/point-temperature-neutral.png';
import temperatureWarm from '@/assets/film/studio/point-temperature-warm.png';
import timeEarly from '@/assets/film/studio/point-time-early.png';
import timeDeveloped from '@/assets/film/studio/point-time-developed.png';
import timePhoto from '@/assets/film/studio/point-time.png';
import styles from './FilmPoints.module.css';

const points = [
  {
    title: ['같은 순간,', '다른 프레임'],
    copy: ['화이트부터 블랙, 컬러와 라운드 프레임까지. 같은 사진도 어떤 프레임에 담느냐에 따라 다른 분위기가 됩니다. 당신의 순간에 어울리는 프레임을 선택해 보세요.'],

  },
  {
    title: ['온도가 만드는', '사진의 색'],
    copy: [
      '환경에 따라 달라지는 결과물은 폴라로이드 필름이 가진 아날로그한 매력 중 하나입니다.',
      '폴라로이드 필름은 온도 변화에 민감합니다. 약 20도 이상 28도 이하의 온도가 최적의 촬영 온도입니다. 추운 곳에 있다면, 체온으로 필름을 따뜻하게 해보세요. 작은 온도 차이가 한 장의 결과를 바꿀 수 있습니다.',
    ],
    photo: temperaturePhoto,
    alt: '온도에 따라 색감이 달라지는 폴라로이드 인물 사진',
    variants: [temperatureNeutral, temperatureWarm],
    labels: [[50, '10℃'], [75, '28℃'], [100, '32℃']],
  },
  {
    title: ['시간이 더하는', '한 장의 깊이'],
    copy: ['폴라로이드 필름은 촬영 후에도 색과 톤이 서서히 안정됩니다. 15분 만에 모습을 드러낸 사진은 이후에도 시간을 품어갑니다. 한순간의 기록이 오래 간직할 한 장으로 남는 과정.'],
    photo: timePhoto,
    alt: '풀밭에서 아이를 들어 올리고 비눗방울을 부는 가족의 폴라로이드 사진',
    labels: [[50, '15min'], [75, '10days'], [100, '30 days']],
  },
];

const frames = [
  { name: 'White', photo: whiteFrame, alt: '해변에서 아이를 들어 올리는 어른' },
  { name: 'Black', photo: blackFrame, alt: '케이크를 함께 먹는 세 사람' },
  { name: 'Color', photo: colorFrame, alt: '인화 사진을 든 어른과 웃는 아이' },
  { name: 'Round', photo: roundFrame, alt: '무지개 줄무늬 옷을 입은 사람' },
];

const frameTicks = Array.from({ length: 64 }, (_, index) => index - 18);
const frameCount = frames.length - 1;
const clampFrame = value => Math.max(0, Math.min(frameCount, value));

function drawDialHover(event) {
  if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const track = event.currentTarget;
  const { left, width } = track.getBoundingClientRect();
  const pointer = event.clientX - left;
  const reach = Math.min(110, width / 3);
  const marks = Array.from(track.children, tick => ({
    tick,
    x: tick.getBoundingClientRect().left - left,
  }));
  for (const { tick, x } of marks) {
    const distance = Math.abs(x - pointer);
    const lift = 18 * Math.max(0, 1 - distance / reach) ** (1 / 0.55);
    tick.style.setProperty('--dial-lift', lift + 'px');
  }
}

function resetDialHover(event) {
  for (const tick of event.currentTarget.children) {
    tick.style.removeProperty('--dial-lift');
  }
}

export default function FilmPoints() {
  const sequenceRef = useRef(null);
  const trackRef = useRef(null);
  const selectFrameRef = useRef(null);
  const dragRef = useRef(null);
  const [activeFrame, setActiveFrame] = useState(0);
  const [visibleFrame, setVisibleFrame] = useState(0);
  const [activeTemperature, setActiveTemperature] = useState(0);
  const [activeTime, setActiveTime] = useState(0);

  useLayoutEffect(() => {
    const sequence = sequenceRef.current;
    const track = trackRef.current;
    // 휴대폰(760px 이하)에서도 데스크톱과 같이: 세로로 스크롤하면 눈금(다이얼)이 움직이며 프레임·온도·시간이 바뀌고, 다음 포인트로 가로 이동
    // (전: 760px 이하는 스크롤 연동을 끄고 손으로 가로 넘김만 했음)
    const motion = window.matchMedia('(min-height: 540px) and (prefers-reduced-motion: no-preference)');
    let travel = 0;
    let frameTravel = 0;
    let travelPerPhoto = 0;
    let temperatureStart = 0;
    let temperatureTravel = 0;
    let stickyTop = 0;
    let previousOffset;

    function showFrame(progress) {
      sequence.style.setProperty('--frame-progress', progress);
      const active = Math.round(progress);
      setActiveFrame(active);
      setVisibleFrame(frameTravel ? Math.max(0, Math.ceil(progress - 0.14)) : active);
    }

    function updateScroll() {
      if (!frameTravel || !Number.isFinite(stickyTop)) return;
      const distance = stickyTop - sequence.getBoundingClientRect().top;
      const afterFrames = Math.max(0, distance - frameTravel);
      const temperatureDistance = Math.max(0, afterFrames - temperatureStart);
      const temperatureHold = Math.min(temperatureTravel, temperatureDistance);
      const offset = Math.min(travel, afterFrames - temperatureHold);
      const temperatureProgress = Math.min(2, Math.max(0, temperatureDistance / travelPerPhoto - 0.55));
      const timeDistance = Math.max(0, afterFrames - temperatureTravel - travel);
      const timeProgress = Math.min(2, Math.max(0, timeDistance / travelPerPhoto - 0.55));
      sequence.style.setProperty('--time-progress', timeProgress);
      setActiveTime(Math.round(timeProgress));
      sequence.style.setProperty('--temperature-progress', temperatureProgress);
      setActiveTemperature(Math.round(temperatureProgress));
      showFrame(clampFrame(distance / travelPerPhoto - 0.55));
      if (offset !== previousOffset) {
        previousOffset = offset;
        track.scrollTo({ left: offset, behavior: 'instant' });
      }
    }

    function updateSize() {
      travel = motion.matches ? track.scrollWidth - track.clientWidth : 0;
      travelPerPhoto = motion.matches ? track.clientHeight * 4.5 / frames.length : 0;
      frameTravel = travelPerPhoto * frames.length;
      temperatureTravel = travelPerPhoto * (points[1].variants.length + 1);
      const [firstPanel, secondPanel] = track.children;
      temperatureStart = Math.min(travel, secondPanel.offsetLeft - firstPanel.offsetLeft);
      stickyTop = Number.parseFloat(getComputedStyle(track).insetBlockStart);
      sequence.style.setProperty('--points-travel', travel + frameTravel + temperatureTravel + travelPerPhoto * points[2].labels.length + 'px');
      if (!motion.matches) {
        sequence.style.removeProperty('--temperature-progress');
        setActiveTemperature(0);
        sequence.style.removeProperty('--time-progress');
        setActiveTime(0);
      }
      previousOffset = undefined;
      updateScroll();
    }

    selectFrameRef.current = index => {
      const progress = clampFrame(index);
      if (frameTravel) {
        const start = window.scrollY + sequence.getBoundingClientRect().top - stickyTop;
        window.scrollTo({ top: start + (progress + 0.55) * frameTravel / frames.length, behavior: 'instant' });
      } else {
        showFrame(progress);
      }
    };

    const observer = new ResizeObserver(updateSize);
    observer.observe(track);
    updateSize();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateSize);
    motion.addEventListener('change', updateSize);

    return () => {
      observer.disconnect();
      selectFrameRef.current = null;
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateSize);
      motion.removeEventListener('change', updateSize);
    };
  }, []);

  function startDialDrag(event) {
    if (event.button !== 0 || event.target.closest('button')) return;
    const { width } = event.currentTarget.getBoundingClientRect();
    dragRef.current = { x: event.clientX, index: activeFrame, step: width / 4 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDialDrag(event) {
    const drag = dragRef.current;
    if (drag) selectFrameRef.current?.(drag.index + (drag.x - event.clientX) / drag.step);
  }

  return (
    <section className={styles.sequence} aria-label="폴라로이드 필름의 세 가지 특징" ref={sequenceRef}>
      <div className={styles.points} ref={trackRef} tabIndex={0}>
        {points.map(({ title, copy, photo, alt, labels, variants }, index) => (
          <article className={styles.panel} data-point={index + 1} key={title[0]}>
            <div className={styles.copy} lang="ko">
              <span className={styles.tag} lang="en">Point 0{index + 1}</span>
              <h2>{title[0]}<br />{title[1]}</h2>
              {copy.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </div>
            {index === 0 ? (
              <figure className={styles.frameStack} aria-label={frames[activeFrame].alt}>
                {frames.map((frame, frameIndex) => (
                  <div className={styles.frameLayer} key={frame.name} data-frame={frame.name}
                    data-visible={frameIndex <= visibleFrame} style={{ '--frame-index': frameIndex }} aria-hidden="true">
                    <img src={frame.photo} alt="" />
                  </div>
                ))}
              </figure>
            ) : (
              <figure className={styles.print} data-point={index + 1}>
                <img src={photo} alt={alt} loading="lazy" />
                {index === 2 && (
                  <div className={styles.timeWindow} aria-hidden="true">
                    <img src={timeEarly} alt="" />
                    <div className={styles.timeDeveloped}>
                      <img src={timeDeveloped} alt="" />
                    </div>
                  </div>
                )}
                {variants?.map((variant, index) => (
                  <div key={variant} className={styles.temperatureVariant} style={{ '--temperature-index': index }}>
                    <img src={variant} alt="" />
                  </div>
                ))}
              </figure>
            )}
            {index === 0 ? (
              <div className={styles.scale} lang="en">
                <div className={styles.frameDial} onPointerDown={startDialDrag} onPointerMove={moveDialDrag}
                  onLostPointerCapture={() => { dragRef.current = null; }}>
                  <div className={styles.frameTicks} aria-hidden="true" onPointerMove={drawDialHover} onPointerLeave={resetDialHover}>
                    {frameTicks.map(tick => (
                      <span key={tick} style={{ '--tick-index': tick }} data-major={tick % 9 === 0} />
                    ))}
                  </div>
                  <div className={styles.labels} aria-label="Film frame">
                    {frames.map((frame, frameIndex) => (
                      <button type="button" key={frame.name} style={{ '--frame-index': frameIndex }}
                        aria-pressed={activeFrame === frameIndex}
                        onClick={() => selectFrameRef.current?.(frameIndex)}>{frame.name}</button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.scale} lang="en">
                <div className={styles.sequenceDial} data-point={index + 1}>
                  <div className={styles.frameTicks} aria-hidden="true" onPointerMove={drawDialHover} onPointerLeave={resetDialHover}>
                    {frameTicks.map(tick => (
                      <span key={tick} style={{ '--tick-index': tick }} data-major={tick % 9 === 0} />
                    ))}
                  </div>
                  <div className={styles.labels}>
                    {labels.map(([, label], step) => (
                      <span key={label} style={{ '--label-index': step }}
                        data-current={(index === 1 ? activeTemperature : activeTime) === step}>{label}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}