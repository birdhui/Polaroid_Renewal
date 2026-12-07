import { forwardRef, useEffect, useRef, useState } from 'react';
import styles from './CameraDetail.module.css';

/*
 * 360° 제품 보기 (참고: Polaroid 공식 제품 페이지의 360° 뷰)
 * 한 바퀴를 찍은 사진 여러 장(frames)을 좌우로 끌면 차례로 바꿔 보여 준다. 첫 장은 정면.
 * - 마우스·터치로 좌우로 끌기: DRAG_STEP(px) 움직일 때마다 한 장, 끄는 방향으로 돈다
 * - 키보드: 포커스 후 ← → 로 한 장씩
 * - 아래에 네모 색상칩을 늘어놓는다 (색이 하나뿐인 모델도 칩과 이름을 보여 준다). 고른 칩에만 #151515 모서리 표시와 아래 한글 색 이름이 붙는다.
 *   색을 바꿔도 보고 있던 각도는 그대로다.
 * - 고른 색의 사진을 뒤에서 미리 불러 둔다 (끌 때 깜빡이지 않게)
 */
const DRAG_STEP = 8;

const ProductSpin = forwardRef(function ProductSpin({ colors, start = 0, alt, className, ...rest }, ref) {
  const [colorIndex, setColorIndex] = useState(start);
  const [index, setIndex] = useState(0);
  const drag = useRef(null);
  const color = colors[colorIndex];
  const frames = color.frames;
  const total = frames.length;

  // 고른 색의 나머지 사진을 미리 불러 둔다
  useEffect(() => {
    const images = frames.slice(1).map((src) => {
      const image = new Image();
      image.decoding = 'async';
      image.src = src;
      return image;
    });
    return () => images.forEach((image) => (image.src = ''));
  }, [frames]);

  const wrap = (value) => ((value % total) + total) % total;

  const onPointerDown = (event) => {
    if (event.button > 0) return;
    drag.current = { x: event.clientX, start: index };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    // 끄는 방향으로 카메라가 돈다 (오른쪽으로 끌면 앞면이 오른쪽으로)
    setIndex(wrap(drag.current.start + Math.round(dx / DRAG_STEP)));
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft') setIndex((value) => wrap(value - 1));
    else if (event.key === 'ArrowRight') setIndex((value) => wrap(value + 1));
    else return;
    event.preventDefault();
  };

  const degree = Math.round((index / total) * 360);

  return (
    <>
      <p className={styles.spinBadge} aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M19 12a7 4.2 0 1 1-4.4-3.9" />
          <path d="m13.6 5.6 1.2 2.6-2.7 1" />
        </svg>
        360°
      </p>
      <img
        ref={ref}
        className={`${className} ${styles.spin}`}
        src={frames[index]}
        alt={`${alt} ${color.label}`}
        draggable="false"
        tabIndex={0}
        role="slider"
        aria-label={`${alt} ${color.label} — 좌우로 끌어 360도 돌려 보기`}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={degree}
        aria-valuetext={`${degree}도`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        {...rest}
      />
      {colors.length > 0 ? (
        <ul className={styles.spinColors} aria-label="색상 선택">
          {colors.map((item, itemIndex) => (
            <li key={item.id}>
              <button
                type="button"
                className={styles.spinColor}
                aria-pressed={itemIndex === colorIndex}
                aria-label={item.label}
                onClick={() => setColorIndex(itemIndex)}
              >
                <span className={styles.spinColorChip} style={{ backgroundColor: item.hex }} />
                {itemIndex === colorIndex ? <span className={styles.spinColorName}>{item.label}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
});

export default ProductSpin;
