import { forwardRef, useEffect, useRef, useState } from 'react';
import styles from './CameraDetail.module.css';

/*
 * 360° 제품 보기 (참고: Polaroid 공식 I-2 제품 페이지의 360° 뷰)
 * 한 바퀴를 찍은 사진 여러 장(frames)을 좌우로 끌면 차례로 바꿔 보여 준다. 첫 장은 정면.
 * - 마우스·터치로 좌우로 끌기: DRAG_STEP(px) 움직일 때마다 한 장
 * - 키보드: 포커스 후 ← → 로 한 장씩
 * - 첫 장을 먼저 보여 주고 나머지는 뒤에서 미리 불러 둔다 (끌 때 깜빡이지 않게)
 */
const DRAG_STEP = 8;

const ProductSpin = forwardRef(function ProductSpin({ frames, alt, className, ...rest }, ref) {
  const [index, setIndex] = useState(0);
  const drag = useRef(null);
  const total = frames.length;

  // 나머지 사진을 미리 불러 둔다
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

  return (
    <img
      ref={ref}
      className={`${className} ${styles.spin}`}
      src={frames[index]}
      alt={alt}
      draggable="false"
      tabIndex={0}
      role="slider"
      aria-label={`${alt} — 좌우로 끌어 360도 돌려 보기`}
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={Math.round((index / total) * 360)}
      aria-valuetext={`${Math.round((index / total) * 360)}도`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      {...rest}
    />
  );
});

export default ProductSpin;
