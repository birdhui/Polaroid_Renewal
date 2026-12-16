import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { COMPARE_PRODUCTS } from '@/pages/Compare/data/compareProducts.js';
import { getProductGallery } from '@/pages/Compare/data/compareProductGallery.js';
import ProductSpin from './ProductSpin.jsx';
import { getMatch } from '@/pages/Compare/utils/getRecommendations.js';
import styles from './CameraDetail.module.css';

/** object-fit: contain 으로 그려진 사진이 상자 안에서 실제로 차지하는 사각형 */
export function containRect(box, naturalWidth, naturalHeight) {
  const scale = Math.min(box.width / naturalWidth, box.height / naturalHeight);
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  return { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) / 2, width, height };
}

/*
 * 사진 속 카메라가 실제로 그려진 부분(배경 · 여백을 뺀 사각형)을 사진 크기에 대한 비율(0~1)로 찾는다. 사진 주소마다 한 번만 잰다.
 * 결과 카드 사진과 상세의 360° 사진은 여백 · 배율(--spin-scale) · 위치(translate)가 서로 달라서,
 * 사진 상자끼리 맞추면 옮겨 간 카메라가 도착 순간 커졌다 작아지며 튄다 (2560 화면에서 특히 크게 보임).
 * 그래서 옮겨 가는 카메라는 "카메라가 그려진 부분" 끼리 맞춘다. 잴 수 없으면(사진이 아직 안 불러짐 등) null.
 */
const contentCache = new Map();
export function contentBox(img) {
  const key = img?.currentSrc || img?.src;
  if (!key || !img.naturalWidth) return null;
  if (contentCache.has(key)) return contentCache.get(key);
  let found = null;
  try {
    const scale = Math.min(1, 240 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const [br, bg, bb, ba] = data; // 왼쪽 위 모서리 = 배경
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        const a = data[i + 3];
        const differs = ba < 16 ? a > 24 : a > 24 && Math.abs(data[i] - br) + Math.abs(data[i + 1] - bg) + Math.abs(data[i + 2] - bb) > 30;
        if (differs) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 >= x0 && y1 >= y0) found = { x0: x0 / w, y0: y0 / h, x1: (x1 + 1) / w, y1: (y1 + 1) / h };
  } catch {
    found = null; // 다른 출처 사진 등 — 상자 전체로 친다
  }
  contentCache.set(key, found);
  return found;
}

/** 화면에서 사진 속 카메라가 그려진 사각형 (object-fit: contain · CSS scale / translate 까지 반영) */
export function drawnRect(img) {
  if (!img?.naturalWidth) return null;
  const r = containRect(img.getBoundingClientRect(), img.naturalWidth, img.naturalHeight);
  const f = contentBox(img) ?? { x0: 0, y0: 0, x1: 1, y1: 1 };
  return { left: r.left + f.x0 * r.width, top: r.top + f.y0 * r.height, width: (f.x1 - f.x0) * r.width, height: (f.y1 - f.y0) * r.height };
}

/** 옮겨 가는 사진(카메라 부분 비율 f)의 카메라 부분이 target 사각형에 딱 겹치게 하는 사진 상자 */
export function boxForContent(target, f) {
  const c = f ?? { x0: 0, y0: 0, x1: 1, y1: 1 };
  const width = target.width / (c.x1 - c.x0);
  const height = target.height / (c.y1 - c.y0);
  return { left: target.left - c.x0 * width, top: target.top - c.y0 * height, width, height };
}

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
 *  - 오른쪽: 이름 · 세대 · 설명 → 제품 보러가기 → 가격 → 카메라 매치 · 호환 필름 · 촬영 특징 · 크기와 무게
 *    (색상은 왼쪽 360° 보기 아래 색상칩으로 고른다)
 *  - 왼쪽과 오른쪽은 따로 스크롤된다. 오른쪽 위 ✕ 나 Esc 로 닫는다.
 * answers 는 지금까지의 답(일부)이며, 카메라 매치를 계산하는 데 쓴다.
 */
/**
 * 상세 창(CameraDetail)의 정면 사진이 그려질 자리 — CameraDetail.module.css 의 .overlay(왼쪽 66.5fr) · .slide(화면 높이) · .photo[data-front](min(46dvh, 57%)) 와 같은 계산.
 * 넓은 화면(가로 배치)에서만 쓴다.
 */
export function detailFrontRect(naturalWidth, naturalHeight) {
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  const columnW = (viewW * 66.5) / 100;
  const boxW = Math.min(viewH * 0.46, columnW * 0.57);
  const boxH = Math.min(viewH * 0.46, viewH * 0.57);
  return containRect({ left: (columnW - boxW) / 2, top: (viewH - boxH) / 2, width: boxW, height: boxH }, naturalWidth, naturalHeight);
}

export default function CameraDetail({ productId, answers, steps, onClose, imageSrc = null, flight = false }) {
  const product = COMPARE_PRODUCTS[productId];
  const gallery = getProductGallery(productId, imageSrc);
  const [openedByFlight] = useState(flight); // 열릴 때의 방식만 기억한다 (옮겨 온 카메라를 치운 뒤에도 등장 모션이 다시 돌지 않게)
  const match = getMatch(productId, answers);
  const closeRef = useRef(null);
  const frontRef = useRef(null); // 맨 위 정면 사진 — 닫을 때 이 자리에서 카메라가 제자리로 돌아간다
  const overlayRef = useRef(null);
  const galleryRef = useRef(null);
  const infoRef = useRef(null);
  const infoInnerRef = useRef(null);

  // 넓은 화면: 오른쪽 정보 칸은 내용이 칸보다 길어지면(항목을 펼치는 등) 그 칸만 스크롤된다.
  // (전: 내용 전체를 같은 비율로 줄여 한 화면에 맞췄는데, 펼칠 때마다 글자가 작아져 보기 싫었음 — PM 요청)
  // 스크롤바는 사이트 공통 디자인 (너비 15px · #151515 막대만, 바탕 줄 없음 · 끌어서 스크롤) — 기본 스크롤바는 사이트 전체에서 숨김
  const barRef = useRef(null);
  const thumbRef = useRef(null);
  useLayoutEffect(() => {
    const info = infoRef.current;
    const inner = infoInnerRef.current;
    const bar = barRef.current;
    const thumb = thumbRef.current;
    if (!info || !inner || !bar || !thumb) return undefined;
    const wide = window.matchMedia('(min-width: 901px)');
    const MIN_THUMB = 30;
    let drag = null;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = info.scrollHeight - info.clientHeight;
      const show = wide.matches && max > 1;
      bar.hidden = !show;
      if (!show) return;
      const r = info.getBoundingClientRect();
      const h = r.height;
      const th = Math.min(h, Math.max(MIN_THUMB, Math.round((h * h) / (max + h))));
      Object.assign(bar.style, { top: `${r.top}px`, left: `${r.right - 15}px`, height: `${h}px` });
      thumb.style.height = `${th}px`;
      thumb.style.transform = `translate3d(0, ${(h - th) * Math.min(1, info.scrollTop / max)}px, 0)`;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onDown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      thumb.setPointerCapture(e.pointerId);
      drag = { y: e.clientY, from: info.scrollTop };
    };
    const onMove = (e) => {
      if (!drag) return;
      const h = info.clientHeight;
      const max = info.scrollHeight - h;
      const th = thumb.getBoundingClientRect().height;
      info.scrollTop = drag.from + (e.clientY - drag.y) * (max / Math.max(1, h - th));
    };
    const onUp = () => {
      drag = null;
    };
    update();
    info.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    wide.addEventListener('change', kick);
    thumb.addEventListener('pointerdown', onDown);
    thumb.addEventListener('pointermove', onMove);
    thumb.addEventListener('pointerup', onUp);
    thumb.addEventListener('pointercancel', onUp);
    const observer = new ResizeObserver(kick);
    observer.observe(info);
    observer.observe(inner);
    Array.from(inner.children).forEach((child) => observer.observe(child));
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      info.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      wide.removeEventListener('change', kick);
      thumb.removeEventListener('pointerdown', onDown);
      thumb.removeEventListener('pointermove', onMove);
      thumb.removeEventListener('pointerup', onUp);
      thumb.removeEventListener('pointercancel', onUp);
    };
  }, []);

  // 넓은 화면: 정보 칸 위에서 휠을 굴리면 — 정보 칸이 스크롤될 만큼 길면 그 칸이 스크롤되고, 아니면 왼쪽 사진이 넘어간다.
  useEffect(() => {
    const overlay = overlayRef.current;
    const galleryEl = galleryRef.current;
    const info = infoRef.current;
    if (!overlay || !galleryEl) return undefined;
    const wide = window.matchMedia('(min-width: 901px)');
    const onWheel = (event) => {
      if (!wide.matches || galleryEl.contains(event.target)) return;
      if (info && info.contains(event.target) && info.scrollHeight - info.clientHeight > 1) return;
      galleryEl.scrollBy({ top: event.deltaY, left: 0 });
    };
    overlay.addEventListener('wheel', onWheel, { passive: true });
    return () => overlay.removeEventListener('wheel', onWheel);
  }, []);

  // 닫기: 정면 사진이 화면에 보이면 그 사진이 실제로 그려진 자리(여백 뺀 사각형)를 함께 알려 준다.
  // 질문 화면은 이 자리에서 카메라를 원래 자리로 줄여 돌려보낸다. (참고: Vitra 제품 상세 닫기)
  const close = () => {
    const img = frontRef.current;
    let from = null;
    let drawn = null;
    if (img && img.naturalWidth) {
      const box = img.getBoundingClientRect();
      if (box.bottom > 0 && box.top < window.innerHeight) {
        from = containRect(box, img.naturalWidth, img.naturalHeight);
        drawn = drawnRect(img); // 카메라가 실제로 그려진 부분 — 돌아가는 카메라를 여기에 겹쳐서 출발시킨다
      }
    }
    onClose(from ? { from, drawn, src: img.currentSrc || img.src } : null);
  };
  const closeLatest = useRef(close);
  useEffect(() => {
    closeLatest.current = close;
  });

  // 열리면 닫기 버튼에 포커스를 두고, 닫히면 열기 전에 있던 곳으로 돌려준다. Esc 로 닫는다.
  useEffect(() => {
    const before = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === 'Escape') closeLatest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const [length, width, height] = product.specs.sizeMm;
  const stepOf = (stepId) => steps.find((step) => step.id === stepId);
  const answerLabel = (stepId) => stepOf(stepId)?.options.find((option) => option.id === answers[stepId])?.label;

  return (
    <div ref={overlayRef} className={styles.overlay} data-flight={openedByFlight} data-flying={flight} role="dialog" aria-modal="true" aria-labelledby="camera-detail-title">
      <div className={styles.media}>
        {/* 사진이 여러 장일 때만 SCROLL 안내 (360° 보기는 사진 위 360° 표시로 대신한다) */}
        {gallery.length > 1 ? (
          <p className={styles.scrollHint} aria-hidden="true">
            SCROLL
          </p>
        ) : null}
        <div ref={galleryRef} className={styles.gallery}>
          {gallery.map((item) => (
            <figure
              key={item.view}
              className={`${styles.slide} ${item.kind === 'lifestyle' ? styles.lifestyle : ''} ${item.kind === 'spin' ? styles.spinSlide : ''}`}
            >
              {item.kind === 'spin' ? (
                <ProductSpin
                  ref={frontRef}
                  className={styles.photo}
                  data-front=""
                  style={{ '--spin-scale': item.scale }}
                  colors={item.colors}
                  start={item.start}
                  alt={`${product.name} 360°`}
                />
              ) : item.src ? (
                <img
                  ref={item.view === 'front' ? frontRef : null}
                  className={styles.photo}
                  data-front={item.front || undefined}
                  src={item.src}
                  alt={`${product.name} ${item.label}`}
                  draggable="false"
                />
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
      </div>

      <aside ref={infoRef} className={styles.info}>
        <button ref={closeRef} type="button" className={styles.close} onClick={close} aria-label="상세 닫기">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        <div ref={barRef} className={styles.infoBar} hidden aria-hidden="true">
          <div ref={thumbRef} className={styles.infoThumb} />
        </div>
        <div ref={infoInnerRef} className={styles.infoInner}>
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
            <p className={styles.priceTitle}>가격</p>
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
          </div>
        </div>
      </aside>
    </div>
  );
}
