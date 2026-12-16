import { forwardRef, useEffect, useRef, useState } from 'react';
import getRecommendations, { getMatch } from '@/pages/Compare/utils/getRecommendations.js';
import { COMPARE_STEPS } from '@/pages/Compare/data/compareSteps.js';
import CameraDetail, { boxForContent, containRect, contentBox, detailFrontRect, drawnRect } from '@/pages/Compare/components/CameraDetail/CameraDetail.jsx';
import styles from './CompareResult.module.css';

/**
 * 추천 카드 1개 — 밝은 회색 상자 가운데에 카메라를 놓고, 그 아래에 매치 % · 카메라 이름 · 컬러칩 · 추천 이유 · 호환 필름 · 무게 · 초점 방식 · 촬영 기능을 가운데 정렬로 보여 준다.
 * (참고: Vitra Office Chair Finder 결과 화면의 3열 카드)
 * 컬러칩 중 제품 사진이 있는 색은 누르면 그 색의 사진으로 바뀐다.
 * 회색 상자(카메라 사진)나 카메라 이름을 누르면 카메라 상세 창(CameraDetail)이 열린다.
 */
function ProductCard({ rank, product, percent, onOpen, order = 0, away = false }) {
  const [colorId, setColorId] = useState(product.defaultColor);
  const selectedColor = product.colors.find((color) => color.id === colorId);
  const currentImage = selectedColor?.image ?? product.image;
  const imageRef = useRef(null);

  return (
    <article
      className={styles.product}
      data-product={product.id}
      aria-label={`${rank}순위 ${product.name}`}
      style={{ '--order': order }}
    >
      <button
        type="button"
        className={styles.imageBox}
        onClick={() => onOpen(imageRef.current)}
        aria-label={`${product.name} 자세히 보기`}
      >
        {currentImage ? (
          <img
            ref={imageRef}
            className={styles.image}
            data-result-img={product.id}
            data-away={away || undefined}
            src={currentImage}
            alt=""
            draggable="false"
            decoding="async"
          />
        ) : (
          <span className={styles.imageEmpty}>이미지 준비 중</span>
        )}
      </button>

      <div className={styles.info}>
        <p className={styles.match}>{percent ?? 0}% Match</p>
        <h3 className={styles.name}>
          <button type="button" className={styles.nameButton} onClick={() => onOpen(imageRef.current)}>
            {product.name}
          </button>
          {product.generation ? <span className={styles.srOnly}> {product.generation}</span> : null}
        </h3>

        {product.colors.length ? (
          <ul className={styles.colors} aria-label={`선택 가능한 색상 ${product.colors.length}가지`}>
            {product.colors.map((color) => (
              <li key={color.id}>
                {color.image ? (
                  <button
                    type="button"
                    className={`${styles.color} ${styles.colorButton}`}
                    style={{ backgroundColor: color.hex }}
                    onClick={() => setColorId(color.id)}
                    aria-pressed={color.id === colorId}
                    aria-label={`${product.name} ${color.id} 색상 보기`}
                  />
                ) : (
                  <span className={styles.color} style={{ backgroundColor: color.hex }} />
                )}
              </li>
            ))}
          </ul>
        ) : null}

        {/* 순서: 추천 이유 → 호환 필름 → 무게 → 초점 방식 → 촬영 기능 (6종 모두 같은 순서) */}
        <dl className={styles.specs}>
          <div className={styles.spec}>
            <dt>추천 이유</dt>
            <dd>{product.recommendReason}</dd>
          </div>
          <div className={styles.spec}>
            <dt>호환 필름</dt>
            <dd>{product.film}</dd>
          </div>
          <div className={styles.spec}>
            <dt>무게</dt>
            <dd>{product.weight}</dd>
          </div>
          <div className={styles.spec}>
            <dt>초점 방식</dt>
            <dd>{product.focusType}</dd>
          </div>
          <div className={styles.spec}>
            <dt>촬영 기능</dt>
            <dd>{product.shootingFeatures}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

/**
 * 추천 결과 — STEP 01~05 를 모두 마친 뒤 나타난다. 추천 카메라 3대를 점수가 높은 순서대로 3열로 보여 준다.
 * 매치 %는 카메라 상세 창과 같은 계산(getMatch)이다.
 * 순위는 점수표(data/compareRecommendations.js)로 계산하며, 공식 폴라로이드 추천이 아닌 프로젝트의 초기 추천안이다.
 * 다시 고르려면 "Best matches" 줄 왼쪽의 ← (Figma 3686:2104) 로 마지막 질문에 돌아간다. (onBack)
 */
const OPEN_HOLD = 380; // 다른 화면이 사라진 뒤 누른 카메라가 그 자리에 머무는 시간(ms) — 참고 영상에서 잰 값
const OPEN_FLIGHT = 520; // 카메라가 상세 창 자리로 옮겨 가는 시간(ms) — 질문 화면과 같다
const OPEN_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const OPEN_WAIT = 300; // 상세의 360° 사진이 아직 안 불러졌으면 이만큼까지 기다렸다가 출발한다(ms) — 그래도 없으면 계산한 자리로
const RETURN_HOLD = 380; // 상세를 닫은 뒤 카메라가 큰 채로 머무는 시간(ms) — 질문 화면과 같다
const RETURN_SHRINK = 420; // 카메라가 카드 자리로 줄어들며 돌아가는 시간(ms)
const RETURN_EASE = 'cubic-bezier(0.55, 0, 0.25, 1)'; // 천천히 출발해 빠르게 줄어들고 끝에서 부드럽게 멈춤 (질문 화면과 같다)

const CompareResult = forwardRef(function CompareResult({ selection, onBack }, ref) {
  const recommendations = getRecommendations(selection);
  const [detailId, setDetailId] = useState(null);
  const [detailSrc, setDetailSrc] = useState(null);
  const [flight, setFlight] = useState(null); // { kind: 'open' | 'close', id, src, from, to } — 카드 ↔ 상세 창 사이를 옮겨 가는 카메라
  const [revealKey, setRevealKey] = useState(0); // 상세를 닫으면 결과가 다시 나타난다 (등장 모션 다시 재생)
  const [revealMode, setRevealMode] = useState('rise'); // rise: 처음처럼 아래에서 올라옴 / fade: 카메라가 카드로 돌아가는 동안 제자리에서 서서히 (카드가 움직이지 않게)
  const flyerRef = useRef(null);
  const holdTimer = useRef(0);

  // 카메라를 누르면 (참고: Vitra 추천 결과 → 제품 상세)
  //  1) 나머지 화면(제목·다른 카드·회색 상자)이 바로 사라지고, 누른 카메라만 그 자리에 잠깐 남는다 (OPEN_HOLD)
  //  2) 카메라가 상세 창의 정면 사진 자리(왼쪽 가운데)로 커지며 옮겨 가고, 동시에 상세 창이 열린다 (오른쪽 칸이 오른쪽에서 열림)
  // 좁은 화면·동작 줄이기 설정·사진이 없을 때는 바로 연다.
  const openDetail = (id, img) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setDetailSrc(img?.currentSrc || img?.src || null);
    if (!img || !img.naturalWidth || reduce || window.innerWidth <= 900) {
      setDetailId(id);
      return;
    }
    const from = containRect(img.getBoundingClientRect(), img.naturalWidth, img.naturalHeight);
    contentBox(img); // 카드 사진 속 카메라 부분을 미리 재 둔다
    setFlight({ kind: 'open', id, src: img.currentSrc || img.src, from, to: null });
    holdTimer.current = setTimeout(() => setDetailId(id), OPEN_HOLD);
  };
  useEffect(() => () => clearTimeout(holdTimer.current), []);

  // 여는 카메라: 상세 창이 그려지면, 그 정면(360°) 사진 속 카메라가 그려진 자리를 재서 카드 카메라를 거기에 딱 겹치게 옮긴다.
  // (전: 계산한 사진 상자로 옮겨서, 360° 사진의 여백 · 배율 · 위치 차이만큼 도착 순간 커졌다 작아지며 튀었음 — 2560 화면에서 특히 크게)
  useEffect(() => {
    const flyer = flyerRef.current;
    if (!flight || flight.kind !== 'open' || !detailId || !flyer) return undefined;
    let animation = null;
    let waitTimer = 0;
    let cancelled = false;
    const box = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    const front = document.querySelector('[role="dialog"] [data-front]');
    const go = () => {
      if (cancelled || animation) return; // 사진이 불러진 때와 기다림이 끝난 때 중 먼저 온 쪽에서 한 번만 출발
      clearTimeout(waitTimer);
      const drawn = front && front.naturalWidth ? drawnRect(front) : null;
      const to = drawn ? boxForContent(drawn, contentBox(flyer)) : detailFrontRect(flyer.naturalWidth || 1, flyer.naturalHeight || 1);
      animation = flyer.animate([box(flight.from), box(to)], { duration: OPEN_FLIGHT, easing: OPEN_EASE, fill: 'both' });
      animation.onfinish = () => setFlight(null);
    };
    if (front && !(front.complete && front.naturalWidth)) {
      front.addEventListener('load', go, { once: true });
      waitTimer = setTimeout(() => {
        front.removeEventListener('load', go);
        go();
      }, OPEN_WAIT);
    } else {
      go();
    }
    return () => {
      cancelled = true;
      clearTimeout(waitTimer);
      front?.removeEventListener('load', go);
      animation?.cancel();
    };
  }, [flight, detailId]);

  // 닫으면 (참고: Vitra 제품 상세 닫기 — 질문 화면과 같은 흐름)
  //  1) 상세 창이 사라지고, 정면 사진 속 카메라 자리에 같은 카메라가 크게 남아 잠깐 머문다 (RETURN_HOLD)
  //  2) 그동안 결과 화면이 제자리에서 서서히 나타나고, 카메라가 자기 카드 자리로 줄어들며 돌아간다 (RETURN_SHRINK)
  //  3) 다 돌아오면 카드 사진이 보인다
  // 정면 사진이 화면 밖으로 스크롤돼 있었거나 동작 줄이기 · 좁은 화면이면 예전처럼 결과가 처음처럼 다시 나타난다.
  const closeDetail = (info) => {
    clearTimeout(holdTimer.current);
    const id = detailId;
    const card = id ? document.querySelector(`[data-result-img="${id}"]`) : null;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setDetailId(null);
    setRevealKey((key) => key + 1);
    if (!info?.drawn || !card || !card.naturalWidth || reduce || window.innerWidth <= 900) {
      setFlight(null);
      setRevealMode('rise');
      return;
    }
    setRevealMode('fade');
    const src = card.currentSrc || card.src;
    setFlight({ kind: 'close', id, src, from: boxForContent(info.drawn, contentBox(card)), to: null });
  };
  // 돌아가는 카메라: 결과 화면이 다시 그려진 뒤 카드 사진 자리를 재서 그리로 줄여 보낸다
  useEffect(() => {
    const flyer = flyerRef.current;
    if (!flight || flight.kind !== 'close' || !flyer) return undefined;
    const card = document.querySelector(`[data-result-img="${flight.id}"]`);
    if (!card || !card.naturalWidth) {
      setFlight(null);
      return undefined;
    }
    const to = containRect(card.getBoundingClientRect(), card.naturalWidth, card.naturalHeight);
    const box = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    const animation = flyer.animate([box(flight.from), box(to)], {
      duration: RETURN_SHRINK,
      delay: RETURN_HOLD,
      easing: RETURN_EASE,
      fill: 'both',
    });
    animation.onfinish = () => setFlight(null);
    return () => animation.cancel();
  }, [flight]);

  return (
    <section
      ref={ref}
      className={styles.result}
      data-opening={flight?.kind === 'open' || Boolean(detailId)}
      data-reveal={revealMode}
      aria-labelledby="compare-result-title"
      tabIndex={-1}
    >
      <div key={revealKey} className={styles.content}>
      <div className={styles.headingRow}>
        {onBack ? (
          <button type="button" className={styles.back} onClick={onBack} aria-label="마지막 질문으로 돌아가기">
            <span aria-hidden="true">←</span>
          </button>
        ) : null}
        <h2 id="compare-result-title" className={styles.heading}>
          Best matches
        </h2>
      </div>
      <div className={styles.inner}>
        {recommendations.map(({ rank, product }, order) => (
          <ProductCard
            key={product.id}
            rank={rank}
            order={order}
            product={product}
            percent={getMatch(product.id, selection).percent}
            onOpen={(img) => openDetail(product.id, img)}
            away={flight?.kind === 'close' && flight.id === product.id}
          />
        ))}
      </div>
      </div>
      {detailId ? (
        <CameraDetail
          productId={detailId}
          answers={selection}
          steps={COMPARE_STEPS}
          onClose={closeDetail}
          imageSrc={detailSrc}
          flight={flight?.kind === 'open'}
        />
      ) : null}
      {flight ? (
        <img
          ref={flyerRef}
          className={styles.flyer}
          src={flight.src}
          alt=""
          aria-hidden="true"
          style={{ left: flight.from.left, top: flight.from.top, width: flight.from.width, height: flight.from.height }}
        />
      ) : null}
    </section>
  );
});

export default CompareResult;
