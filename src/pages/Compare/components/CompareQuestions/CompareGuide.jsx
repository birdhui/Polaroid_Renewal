import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './CompareGuide.module.css';

/*
 * 첫 질문 안내 (Figma 4861:2494)
 * 찾아보기를 누르고 질문 화면으로 넘어오면, 화면 가장자리에서부터 옅은 검은 막이 안쪽으로 좁혀 들어와
 * 질문 카드 자리만 밝게 남는다 (스포트라이트 · 아이리스 인). 다 좁혀진 뒤 문구와 화살표가 나타난다.
 * 카드 위에 안내 문구와 아래로 향하는 화살표 두 개(위 → 아래 순서로 반복해서 그려진다).
 *
 * - 안내가 떠 있는 동안 화면 어디를 눌러도 안내가 닫힌다. Esc 로도 닫힌다.
 *   뚫린 카드 자리의 선택지(버튼)를 누르면 안내가 닫히면서 그 선택지도 함께 눌린다 — 한 번에 답하고 다음 질문으로 넘어간다 (PM 요청).
 *   카드 밖을 누르면 안내만 닫힌다.
 * - 뚫린 자리·문구·화살표는 매 프레임 카드 자리를 따라간다 (화면 크기가 바뀌어도).
 * - 막의 크기는 window.innerWidth 가 아니라 막 자신의 크기를 재서 쓴다. 스크롤 막대가 자리를 차지하는 브라우저에서
 *   둘이 달라 오른쪽 끝에 막이 덮이지 않은 흰 줄이 보였다. 막은 100vw 로 스크롤 막대 자리까지 덮는다 (CSS 참고).
 */
const CARD_W = 610; // 질문 카드 폭(CompareQuestions.module.css 의 --card-w) — 카드 실제 폭 / 610 = 카드 배율(c)
const CLOSE_IN = 750; // 스포트라이트가 화면 가장자리에서 질문 카드로 좁혀지는 시간 (ms, 임시값)
const easeOut = (t) => 1 - (1 - t) ** 3;
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Chevron({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 14" focusable="false" aria-hidden="true">
      <path d="M1.5 1.5 12 12 22.5 1.5" pathLength="1" />
    </svg>
  );
}

export default function CompareGuide({ cardSelector, onClose }) {
  const guideRef = useRef(null);
  const [rect, setRect] = useState(null);
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const [progress, setProgress] = useState(() => (reduceMotion() ? 1 : 0)); // 0: 화면 전체가 밝음 → 1: 카드 자리만 밝음

  // 매 프레임: 좁혀지는 진행도를 올리고, 카드 자리를 다시 재서 뚫린 자리와 문구가 카드를 따라가게 한다.
  useEffect(() => {
    let frame = 0;
    let last = '';
    let start = 0;
    const tick = (now) => {
      if (!start) start = now;
      setProgress((value) => (value >= 1 ? 1 : Math.min(1, (now - start) / CLOSE_IN)));
      const card = document.querySelector(cardSelector);
      const self = guideRef.current?.getBoundingClientRect();
      if (card && self) {
        const box = card.getBoundingClientRect();
        const key = `${box.left}|${box.top}|${box.width}|${box.height}|${self.width}|${self.height}`;
        if (key !== last) {
          last = key;
          setRect({ left: box.left - self.left, top: box.top - self.top, width: box.width, height: box.height });
          setSize({ w: self.width, h: self.height });
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [cardSelector]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const W = size.w;
  const H = size.h;
  const { left, top, width, height } = rect ?? { left: 0, top: 0, width: CARD_W, height: 0 };
  // 뚫린 자리: 화면 전체 크기에서 시작해 카드 자리로 좁혀진다
  const e = easeOut(progress);
  const hx1 = left * e;
  const hy1 = top * e;
  const hx2 = W + (left + width - W) * e;
  const hy2 = H + (top + height - H) * e;
  // 화면 전체 사각형에서 뚫린 자리를 뺀 모양 (evenodd 로 구멍). 카드를 아직 못 찾았으면 막을 그리지 않는다.
  const hole = `path(evenodd, 'M0 0H${W}V${H}H0Z M${hx1} ${hy1}H${hx2}V${hy2}H${hx1}Z')`;
  const done = progress >= 1;

  // 누른 자리 아래(안내 막 밑)에 있는 카드의 버튼을 찾아 함께 눌러 준다
  const handleClick = (event) => {
    const guide = guideRef.current;
    let target = null;
    if (guide) {
      guide.style.pointerEvents = 'none';
      const under = document.elementFromPoint(event.clientX, event.clientY);
      guide.style.pointerEvents = '';
      const card = document.querySelector(cardSelector);
      const button = under?.closest('button');
      if (card && button && card.contains(button) && !button.disabled) target = button;
    }
    onClose();
    target?.click();
  };

  return createPortal(
    <div ref={guideRef} className={styles.guide} style={{ '--c': `${width / CARD_W}px` }} onClick={handleClick}>
      {rect ? <div className={styles.dim} style={{ clipPath: hole }} aria-hidden="true" /> : null}
      {rect && done ? (
        <div className={styles.lead} style={{ left: left + width / 2, bottom: H - top }} role="note">
          <p className={styles.text}>
            질문에 답할 때마다
            <br />
            추천 카메라가 달라져요.
          </p>
          <span className={styles.arrows} aria-hidden="true">
            <Chevron className={styles.arrow} />
            <Chevron className={styles.arrow} />
          </span>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
