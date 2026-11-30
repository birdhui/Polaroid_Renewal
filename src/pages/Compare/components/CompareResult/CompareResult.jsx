import { forwardRef, useState } from 'react';
import getRecommendations, { getMatch } from '@/pages/Compare/utils/getRecommendations.js';
import { COMPARE_STEPS } from '@/pages/Compare/data/compareSteps.js';
import CameraDetail from '@/pages/Compare/components/CameraDetail/CameraDetail.jsx';
import styles from './CompareResult.module.css';

/**
 * 추천 카드 1개 — 밝은 회색 상자 가운데에 카메라를 놓고, 그 아래에 매치 % · 카메라 이름 · 컬러칩 · 추천 이유 · 호환 필름 · 무게 · 초점 방식 · 촬영 기능을 가운데 정렬로 보여 준다.
 * (참고: Vitra Office Chair Finder 결과 화면의 3열 카드)
 * 컬러칩 중 제품 사진이 있는 색은 누르면 그 색의 사진으로 바뀐다.
 * 회색 상자(카메라 사진)나 카메라 이름을 누르면 카메라 상세 창(CameraDetail)이 열린다.
 */
function ProductCard({ rank, product, percent, onOpen, order = 0 }) {
  const [colorId, setColorId] = useState(product.defaultColor);
  const selectedColor = product.colors.find((color) => color.id === colorId);
  const currentImage = selectedColor?.image ?? product.image;

  return (
    <article
      className={styles.product}
      data-product={product.id}
      aria-label={`${rank}순위 ${product.name}`}
      style={{ '--order': order }}
    >
      <button type="button" className={styles.imageBox} onClick={onOpen} aria-label={`${product.name} 자세히 보기`}>
        {currentImage ? (
          <img className={styles.image} src={currentImage} alt="" draggable="false" decoding="async" />
        ) : (
          <span className={styles.imageEmpty}>이미지 준비 중</span>
        )}
      </button>

      <div className={styles.info}>
        <p className={styles.match}>{percent ?? 0}% Match</p>
        <h3 className={styles.name}>
          <button type="button" className={styles.nameButton} onClick={onOpen}>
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
const CompareResult = forwardRef(function CompareResult({ selection, onBack }, ref) {
  const recommendations = getRecommendations(selection);
  const [detailId, setDetailId] = useState(null);

  return (
    <section ref={ref} className={styles.result} aria-labelledby="compare-result-title" tabIndex={-1}>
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
            onOpen={() => setDetailId(product.id)}
          />
        ))}
      </div>
      {detailId ? (
        <CameraDetail productId={detailId} answers={selection} steps={COMPARE_STEPS} onClose={() => setDetailId(null)} />
      ) : null}
    </section>
  );
});

export default CompareResult;
