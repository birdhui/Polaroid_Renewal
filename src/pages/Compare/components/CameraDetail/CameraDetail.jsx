import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { COMPARE_PRODUCTS } from '@/pages/Compare/data/compareProducts.js';
import { getProductGallery } from '@/pages/Compare/data/compareProductGallery.js';
import { getMatch } from '@/pages/Compare/utils/getRecommendations.js';
import styles from './CameraDetail.module.css';

/** 가격대 표시(₩ 다섯 칸) — 구매 예산 질문의 단계와 같다: 20만 · 30만 · 40만 · 50만 원 이하 · 그 이상 */
const PRICE_TIERS = [200_000, 300_000, 400_000, 500_000];
const priceTier = (price) => (price == null ? 0 : PRICE_TIERS.filter((limit) => price > limit).length + 1);

const FIT_LABEL = (fit) => (fit >= 0.99 ? '잘 맞아요' : fit >= 0.6 ? '맞는 편이에요' : fit > 0 ? '조금 아쉬워요' : '맞지 않아요');

/** 아래로 펼치는 항목 한 줄 (참고: Vitra 의 Chair match · Backrest · Armrest · Cover) — 펼칠 내용이 없으면 화살표 없이 보여 준다 */
function DetailRow({ title, value, accent = false, children }) {
  const [open, setOpen] = useState(false);
  const expandable = Boolean(children);
  const head = (
    <>
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{title}</span>
        <span className={accent ? `${styles.rowValue} ${styles.rowAccent}` : styles.rowValue}>{value}</span>
      </span>
      {expandable ? <span className={styles.chevron} data-open={open} aria-hidden="true" /> : null}
    </>
  );
  return (
    <div className={styles.row}>
      {expandable ? (
        <button type="button" className={styles.rowHead} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {head}
        </button>
      ) : (
        <div className={styles.rowHead}>{head}</div>
      )}
      {expandable && open ? <div className={styles.rowBody}>{children}</div> : null}
    </div>
  );
}

/**
 * 카메라 상세 창 — 질문 화면 가운데에 크게 모인 추천 카메라를 누르면 화면을 덮으며 열린다. (참고: Vitra Office Chair Finder 제품 상세)
 *  - 왼쪽: 연회색 배경의 제품 사진이 화면 높이로 세로로 이어지고(정면 · 사선 · 측면 · 후면), 마지막에 일상 사진이 온다.
 *          아래 가운데의 "일상에서 보기" 버튼은 같은 자리에 떠 있고, 누르면 일상 사진으로 내려간다.
 *  - 오른쪽: 이름 · 세대 · 설명 → 제품 보러가기 → 가격대 → 카메라 매치 · 호환 필름 · 촬영 특징 · 크기와 무게 · 색상
 *  - 왼쪽과 오른쪽은 따로 스크롤된다. 오른쪽 위 ✕ 나 Esc 로 닫는다.
 * answers 는 지금까지의 답(일부)이며, 카메라 매치를 계산하는 데 쓴다.
 */
export default function CameraDetail({ productId, answers, steps, onClose }) {
  const product = COMPARE_PRODUCTS[productId];
  const gallery = getProductGallery(productId);
  const match = getMatch(productId, answers);
  const closeRef = useRef(null);
  const lifestyleRef = useRef(null);

  // 열리면 닫기 버튼에 포커스를 두고, 닫히면 열기 전에 있던 곳으로 돌려준다. Esc 로 닫는다.
  useEffect(() => {
    const before = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  const tier = priceTier(product.specs.priceKrw);
  const [length, width, height] = product.specs.sizeMm;
  const stepOf = (stepId) => steps.find((step) => step.id === stepId);
  const answerLabel = (stepId) => stepOf(stepId)?.options.find((option) => option.id === answers[stepId])?.label;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="camera-detail-title">
      <div className={styles.media}>
        <div className={styles.gallery}>
          {gallery.map((item) => (
            <figure
              key={item.view}
              ref={item.kind === 'lifestyle' ? lifestyleRef : null}
              className={item.kind === 'lifestyle' ? `${styles.slide} ${styles.lifestyle}` : styles.slide}
            >
              {item.src ? (
                <img className={styles.photo} src={item.src} alt={`${product.name} ${item.label}`} draggable="false" />
              ) : (
                <div className={styles.pending}>
                  <span>
                    {product.name} {item.label}
                  </span>
                  <span className={styles.pendingNote}>사진 준비 중</span>
                </div>
              )}
            </figure>
          ))}
        </div>
        <button
          type="button"
          className={styles.inRoom}
          onClick={() => lifestyleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        >
          <svg className={styles.inRoomIcon} viewBox="0 0 20 20" aria-hidden="true">
            <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" fill="none" stroke="currentColor" />
            <circle cx="7" cy="8.5" r="1.5" fill="none" stroke="currentColor" />
            <path d="M3 14l4.5-3.5 3 2.5 3-2.5 3.5 3" fill="none" stroke="currentColor" strokeLinejoin="round" />
          </svg>
          일상에서 보기
        </button>
      </div>

      <aside className={styles.info}>
        <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="상세 닫기">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        <div className={styles.infoInner}>
          <h2 id="camera-detail-title" className={styles.name}>
            {product.name}
          </h2>
          <p className={styles.byline}>{['Polaroid', product.generation].filter(Boolean).join(' · ')}</p>
          <p className={styles.description}>{product.summary}</p>

          <div className={styles.actions}>
            {product.detailPath ? (
              <Link to={product.detailPath} className={styles.primary}>
                제품 보러가기
              </Link>
            ) : (
              <button type="button" className={styles.primary} aria-disabled="true" title="제품 상세페이지 연결 예정">
                제품 보러가기
              </button>
            )}
          </div>

          <div className={styles.price}>
            <p className={styles.priceTitle}>
              가격
              <span className={styles.infoIcon} title="국내 판매가 기준, 카메라 본체 가격입니다." aria-label="국내 판매가 기준, 카메라 본체 가격">
                i
              </span>
            </p>
            <p className={styles.priceTier} aria-label={tier ? `가격대 5단계 중 ${tier}단계` : '가격대 확인 중'}>
              {[1, 2, 3, 4, 5].map((step) => (
                <span key={step} data-on={step <= tier} aria-hidden="true">
                  ₩
                </span>
              ))}
            </p>
            <p className={styles.priceValue}>{product.price ?? '국내 판매가 확인 중'}</p>
          </div>

          <div className={styles.rows}>
            <DetailRow
              title="카메라 매치"
              value={match.percent == null ? '질문에 답하면 보여요' : `${match.percent}%`}
              accent={match.percent != null}
            >
              {match.items.length ? (
                <ul className={styles.matchList}>
                  {match.items.map((item) => (
                    <li key={item.stepId}>
                      <span>
                        {stepOf(item.stepId)?.title} · {answerLabel(item.stepId)}
                      </span>
                      <span className={styles.matchFit}>{FIT_LABEL(item.fit)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </DetailRow>
            <DetailRow title="호환 필름" value={product.film} />
            <DetailRow title="촬영 특징" value={product.feature} />
            <DetailRow title="크기와 무게" value={product.weight}>
              <p>
                {length} × {width} × {height} mm (길이 × 너비 × 높이)
              </p>
              <p>필름 팩을 뺀 본체 무게입니다.</p>
            </DetailRow>
            <DetailRow title="색상" value={`${product.colors.length}가지 색상`}>
              <ul className={styles.swatches} aria-label={`${product.name} 색상`}>
                {product.colors.map((color) => (
                  <li key={color.id} className={styles.swatch} style={{ backgroundColor: color.hex }} title={color.id} />
                ))}
              </ul>
            </DetailRow>
          </div>
        </div>
      </aside>
    </div>
  );
}
