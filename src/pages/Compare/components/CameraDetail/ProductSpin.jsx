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
 * - 사진마다 카메라가 가운데에서 벗어난 만큼(color.shift, compareSpinShift.js) 옮겨, 어느 각도에서든 카메라가 360° 표시·색상칩과 가운데가 맞게 한다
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

  // 끌기 (버그 수정: 두 번째부터 안 돌던 문제)
  // 브라우저가 누른 채 움직이는 동작을 글자·사진 선택이나 사진 끌어 옮기기(드래그 앤 드롭)로 가져가면
  // pointercancel 이 오며 끌기가 끊긴다. 누르는 순간 기본 동작을 막고, 끊기거나 놓친 경우에도 상태를 확실히 정리한다.
  const endDrag = () => {
    drag.current = null;
  };
  const onPointerDown = (event) => {
    if (event.button > 0) return;
    event.preventDefault(); // 선택·드래그 앤 드롭 시작 막기 (이 때문에 포커스가 안 가므로 직접 준다)
    event.currentTarget.focus({ preventScroll: true });
    drag.current = { id: event.pointerId, x: event.clientX, start: index };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 캡처를 못 해도 끌기는 된다
    }
  };
  const onPointerMove = (event) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    // 버튼을 뗀 신호를 놓쳤으면 (창 밖에서 놓기 등) 여기서 끝낸다
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      endDrag();
      return;
    }
    const dx = event.clientX - state.x;
    // 끄는 방향으로 카메라가 돈다 (오른쪽으로 끌면 앞면이 오른쪽으로)
    setIndex(wrap(state.start + Math.round(dx / DRAG_STEP)));
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft') setIndex((value) => wrap(value - 1));
    else if (event.key === 'ArrowRight') setIndex((value) => wrap(value + 1));
    else return;
    event.preventDefault();
  };

  const shift = color.shift?.[index] ?? 0;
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
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onDragStart={(event) => event.preventDefault()}
        onKeyDown={onKeyDown}
        {...rest}
        style={{ ...rest.style, '--spin-shift': shift }}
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
