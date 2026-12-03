import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './CompareGuide.module.css';

/*
 * 첫 질문 안내 (Figma 4861:2494)
 * 찾아보기를 누르고 첫 질문 카드가 올라오면, 화면 전체에 옅은 검은 막을 깔고 질문 카드만 밝게 뚫어 둔다.
 * 카드 둘레에 흰 모서리 표시, 카드 위에 안내 문구와 아래로 향하는 화살표 두 개(위 → 아래 순서로 반복해서 그려진다).
 *
 * - 막은 카드 자리만 뚫려 보이지만, 안내가 떠 있는 동안에는 화면 어디를 눌러도(카드 위도) 안내만 닫힌다.
 *   카드의 선택지는 안내가 닫힌 뒤에 누를 수 있다. Esc 로도 닫힌다.
 * - 카드가 다 올라온 뒤(카드 자신의 애니메이션이 끝난 뒤) 나타나고, 그 뒤로도 매 프레임 카드 자리를 따라간다.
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
  const [settled, setSettled] = useState(false); // 카드가 다 올라와 멈췄는지 — 그 뒤에 모서리·문구·화살표가 나타난다

  // 카드 자리 재기 — 매 프레임 카드 자리를 확인해 뚫린 자리가 카드를 따라간다.
  // 막은 처음부터 깔려 있고, 카드는 올라오는 동안에도 뚫린 자리로 밝게 보인다.
  // 카드가 다 올라와 멈추면(카드 자신의 애니메이션이 끝나면) 모서리·문구·화살표가 나타난다.
  useEffect(() => {
    let frame = 0;
    let last = '';
    const tick = () => {
      const card = document.querySelector(cardSelector);
      const moving = card ? card.getAnimations().some((a) => a.playState !== 'finished') : true;
      if (card && !moving) setSettled(true);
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
    <div className={styles.guide} data-settled={settled} style={{ '--c': `${width / CARD_W}px` }} onClick={onClose}>
      <div className={styles.dim} style={{ clipPath: hole }} aria-hidden="true" />
      {settled ? (
        <>
          <div className={styles.corners} style={{ left, top, width, height }} aria-hidden="true">
            <span data-corner="tl" />
            <span data-corner="tr" />
            <span data-corner="bl" />
            <span data-corner="br" />
          </div>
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
        </>
      ) : null}
    </div>,
    document.body,
  );
}
