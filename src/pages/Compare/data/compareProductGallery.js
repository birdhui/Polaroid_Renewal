import { COMPARE_PRODUCTS } from '@/pages/Compare/data/compareProducts.js';

/**
 * 카메라 상세 창(CameraDetail) 왼쪽에 세로로 이어지는 사진 순서 — 참고: Vitra 제품 상세 (흰 배경 제품 사진 여러 각도 → 마지막에 일상 공간 사진)
 * 지금 프로젝트에 있는 사진은 모델마다 정면 누끼 한 장뿐이라, 나머지 각도와 일상 사진은 src 를 null 로 두고 "준비 중" 자리로 보여 준다.
 * 사진을 받으면 assets/compare/detail/ 에 넣고(예: now-side.webp) 아래 표의 null 자리에 import 해서 채우면 된다.
 * kind: 'product' 는 연회색 배경 위 제품 사진, 'lifestyle' 은 화면을 꽉 채우는 일상 사진이다.
 */
const VIEWS = [
  { view: 'front', label: '정면', kind: 'product' },
  { view: 'angle', label: '사선', kind: 'product' },
  { view: 'side', label: '측면', kind: 'product' },
  { view: 'back', label: '후면', kind: 'product' },
  { view: 'lifestyle', label: '일상 사진', kind: 'lifestyle' },
];

/** 모델별로 채워 둔 사진 (없는 각도는 적지 않는다) */
const PHOTOS = {
  go: { front: COMPARE_PRODUCTS.go.image },
  now: { front: COMPARE_PRODUCTS.now.image },
  nowPlus: { front: COMPARE_PRODUCTS.nowPlus.image },
  flip: { front: COMPARE_PRODUCTS.flip.image },
  mod: { front: COMPARE_PRODUCTS.mod.image },
  i2: { front: COMPARE_PRODUCTS.i2.image },
};

/** 모델의 상세 사진 목록 [{ view, label, kind, src }] — src 가 null 이면 "준비 중" */
export function getProductGallery(productId) {
  const photos = PHOTOS[productId] ?? {};
  return VIEWS.map((item) => ({ ...item, src: photos[item.view] ?? null }));
}
