import { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './CompareGuide.module.css';

/*
 * 첫 질문 안내 (Figma 4861:2494)
 * 찾아보기를 누르고 첫 질문 카드가 올라오면, 화면 전체에 옅은 검은 막을 깔고 질문 카드만 밝게 뚫어 둔다.
 * 카드 둘레에 흰 모서리 표시, 카드 위에 안내 문구와 아래로 향하는 화살표 두 개(위 → 아래 순서로 반복해서 그려진다).
 *
 * - 막은 카드 자리만 뚫려 있어(clip-path) 카드는 그대로 누를 수 있다.
 * - 어두운 곳을 누르거나 Esc 를 누르면 닫힌다. 첫 질문에 답하면 부모가 이 안내를 내린다.
 * - 카드가 다 올라온 뒤(cardSelector 의 애니메이션이 끝난 뒤) 자리를 재서 나타난다.
 */
const CARD_W = 570; // 질문 카드 시안 폭 — 카드 실제 폭 / 570 = 카드 배율(c)
const SHOW_FALLBACK = 1400; // 카드 올라오는 모션이 없을 때도 이 시간 뒤엔 자리를 재서 보여 준다 (ms)

function Chevron({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 14" focusable="false" aria-hidden="true">
      <path d="M1.5 1.5 12 12 22.5 1.5" pathLength="1" />
    </svg>
  );
}

export default function CompareGuide({ cardSelector, total, onClose }) {
  const [rect, setRect] = useState(null);

  // 카드 자리 재기 — 카드가 다 올라온 뒤, 그리고 화면 크기가 바뀔 때마다
  useLayoutEffect(() => {
    let timer = 0;
    let card = null;
    const measure = () => {
      card = document.querySelector(cardSelector);
      if (!card) return;
      const box = card.getBoundingClientRect();
      setRect({ left: box.left, top: box.top, width: box.width, height: box.height });
    };
    const onEnd = () => measure();
    const start = () => {
      card = document.querySelector(cardSelector);
      if (card && card.getAnimations().some((a) => a.playState === 'running' || a.pending)) {
        card.addEventListener('animationend', onEnd, { once: true });
      } else {
        measure();
      }
    };
    start();
    timer = setTimeout(measure, SHOW_FALLBACK);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(timer);
      card?.removeEventListener('animationend', onEnd);
      window.removeEventListener('resize', measure);
    };
  }, [cardSelector]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!rect) return null;

  const { left, top, width, height } = rect;
  const right = left + width;
  const bottom = top + height;
  // 화면 전체 사각형에서 카드 자리를 뺀 모양 (evenodd 로 구멍)
  const hole = `path(evenodd, 'M0 0H${window.innerWidth}V${window.innerHeight}H0Z M${left} ${top}H${right}V${bottom}H${left}Z')`;

  return createPortal(
    <div className={styles.guide} style={{ '--c': `${width / CARD_W}px` }}>
      <div className={styles.dim} style={{ clipPath: hole }} onClick={onClose} aria-hidden="true" />
      <div className={styles.corners} style={{ left, top, width, height }} aria-hidden="true">
        <span data-corner="tl" />
        <span data-corner="tr" />
        <span data-corner="bl" />
        <span data-corner="br" />
      </div>
      <div className={styles.lead} style={{ left: left + width / 2, bottom: window.innerHeight - top }} role="note">
        <p className={styles.text}>
          질문에 답할 때마다 추천 카메라가 달라져요.
          <br />
          {total}개의 질문을 마치면
          <br />
          최종 추천 3대를 확인할 수 있어요.
        </p>
        <span className={styles.arrows} aria-hidden="true">
          <Chevron className={styles.arrow} />
          <Chevron className={styles.arrow} />
        </span>
      </div>
    </div>,
    document.body,
  );
}
