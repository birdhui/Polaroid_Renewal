import { forwardRef, useState } from 'react';
import getRecommendations, { getMatch } from '@/pages/Compare/utils/getRecommendations.js';
import styles from './CompareResult.module.css';

/**
 * 추천 카드 1개 — 밝은 회색 상자 가운데에 카메라를 놓고, 그 아래에 매치 % · 카메라 이름 · 컬러칩 · 호환 필름 · 무게 · 추천 이유를 가운데 정렬로 보여 준다.
 * (참고: Vitra Office Chair Finder 결과 화면의 3열 카드)
 * 컬러칩 중 제품 사진이 있는 색은 누르면 그 색의 사진으로 바뀐다.
 */
function ProductCard({ rank, product, percent }) {
  const [colorId, setColorId] = useState(product.defaultColor);
  const selectedColor = product.colors.find((color) => color.id === colorId);
  const currentImage = selectedColor?.image ?? product.image;

  return (
    <article className={styles.product} data-product={product.id} aria-label={`${rank}순위 ${product.name}`}>
      <div className={styles.imageBox}>
        {currentImage ? (
          <img className={styles.image} src={currentImage} alt="" draggable="false" decoding="async" />
        ) : (
          <div className={styles.imageEmpty} role="img" aria-label={`${product.name} 제품 이미지 준비 중`}>
            이미지 준비 중
          </div>
        )}
      </div>

      <div className={styles.info}>
        <p className={styles.match}>{percent ?? 0}% Match</p>
        <h3 className={styles.name}>
          {product.name}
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

        <dl className={styles.specs}>
          <div className={styles.spec}>
            <dt>호환 필름</dt>
            <dd>{product.film}</dd>
          </div>
          <div className={styles.spec}>
            <dt>무게</dt>
            <dd>{product.weight}</dd>
          </div>
          <div className={styles.spec}>
            <dt>추천 이유</dt>
            <dd>{product.recommendReason}</dd>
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
 * 카드 아래의 "다시보기"(onRetry)를 누르면 처음 질문으로 돌아간다.
 */
const CompareResult = forwardRef(function CompareResult({ selection, onRetry }, ref) {
  const recommendations = getRecommendations(selection);

  return (
    <section ref={ref} className={styles.result} aria-labelledby="compare-result-title" tabIndex={-1}>
      <h2 id="compare-result-title" className={styles.heading}>
        Best matches
      </h2>
      <div className={styles.inner}>
        {recommendations.map(({ rank, product }) => (
          <ProductCard key={product.id} rank={rank} product={product} percent={getMatch(product.id, selection).percent} />
        ))}
      </div>
      {onRetry ? (
        <div className={styles.actions}>
          <button type="button" className={styles.retry} onClick={onRetry}>
            다시보기
          </button>
        </div>
      ) : null}
    </section>
  );
});

export default CompareResult;
