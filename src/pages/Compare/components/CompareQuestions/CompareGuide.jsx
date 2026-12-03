import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './CompareGuide.module.css';

/*
 * 첫 질문 안내 (Figma 4861:2494)
 * 찾아보기를 누르고 질문 화면으로 넘어오면 처음부터 화면 전체에 옅은 검은 막을 깔고, 질문 카드 자리만 밝게 뚫어 둔다.
 * 카드 위에 안내 문구와 아래로 향하는 화살표 두 개(위 → 아래 순서로 반복해서 그려진다).
 *
 * - 막은 카드 자리만 뚫려 보이지만, 안내가 떠 있는 동안에는 화면 어디를 눌러도(카드 위도) 안내만 닫힌다.
 *   카드의 선택지는 안내가 닫힌 뒤에 누를 수 있다. Esc 로도 닫힌다.
 * - 문구·화살표는 카드 바로 위에 붙어 카드와 함께 올라오고, 매 프레임 카드 자리를 따라간다.
 */
const CARD_W = 570; // 질문 카드 시안 폭 — 카드 실제 폭 / 570 = 카드 배율(c)

function Chevron({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 14" focusable="false" aria-hidden="true">
      <path d="M1.5 1.5 12 12 22.5 1.5" pathLength="1" />
    </svg>
  );
}

export default function CompareGuide({ cardSelector, total, onClose }) {
  const [rect, setRect] = useState(null);

  // 카드 자리 재기 — 매 프레임 카드 자리를 확인해 뚫린 자리와 문구가 카드를 따라간다.
  // 카드가 아래에서 올라오는 동안에도, 화면 크기가 바뀐 뒤에도 그대로 붙어 있다.
  useEffect(() => {
    let frame = 0;
    let last = '';
    const tick = () => {
      const card = document.querySelector(cardSelector);
      if (card) {
        const box = card.getBoundingClientRect();
        const key = `${box.left}|${box.top}|${box.width}|${box.height}|${window.innerWidth}|${window.innerHeight}`;
        if (key !== last) {
          last = key;
          setRect({ left: box.left, top: box.top, width: box.width, height: box.height });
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

  const W = window.innerWidth;
  const H = window.innerHeight;
  const { left, top, width, height } = rect ?? { left: 0, top: 0, width: CARD_W, height: 0 };
  const right = left + width;
  const bottom = top + height;
  // 화면 전체 사각형에서 카드 자리를 뺀 모양 (evenodd 로 구멍). 카드를 아직 못 찾았으면 구멍 없이 전체를 덮는다.
  const hole = rect ? `path(evenodd, 'M0 0H${W}V${H}H0Z M${left} ${top}H${right}V${bottom}H${left}Z')` : 'none';

  return createPortal(
    <div className={styles.guide} style={{ '--c': `${width / CARD_W}px` }} onClick={onClose}>
      <div className={styles.dim} style={{ clipPath: hole }} aria-hidden="true" />
      {rect ? (
        <div className={styles.lead} style={{ left: left + width / 2, bottom: H - top }} role="note">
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
      ) : null}
    </div>,
    document.body,
  );
}
