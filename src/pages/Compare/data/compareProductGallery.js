import { COMPARE_PRODUCTS } from '@/pages/Compare/data/compareProducts.js';
import SPIN_SHIFT from '@/pages/Compare/data/compareSpinShift.js';
import nowAngle from '@/assets/compare/detail/now-angle.webp';
import nowSide from '@/assets/compare/detail/now-side.webp';
import nowBack from '@/assets/compare/detail/now-back.webp';
import nowLifestyle from '@/assets/compare/detail/now-lifestyle.webp';
import nowFront from '@/assets/compare/detail/now-front.webp';
import i2Angle from '@/assets/compare/detail/i2-angle.webp';
import i2Side from '@/assets/compare/detail/i2-side.webp';
import i2Back from '@/assets/compare/detail/i2-back.webp';
import i2Lifestyle from '@/assets/compare/detail/i2-lifestyle.webp';
import i2Front from '@/assets/compare/detail/i2-front.webp';
import modAngle from '@/assets/compare/detail/mod-angle.webp';
import modSide from '@/assets/compare/detail/mod-side.webp';
import modBack from '@/assets/compare/detail/mod-back.webp';
import modLifestyle from '@/assets/compare/detail/mod-lifestyle.webp';
import modFront from '@/assets/compare/detail/mod-front.webp';
import flipAngle from '@/assets/compare/detail/flip-angle.webp';
import flipSide from '@/assets/compare/detail/flip-side.webp';
import flipBack from '@/assets/compare/detail/flip-back.webp';
import flipLifestyle from '@/assets/compare/detail/flip-lifestyle.webp';
import nowPlusAngle from '@/assets/compare/detail/now-plus-angle.webp';
import nowPlusSide from '@/assets/compare/detail/now-plus-side.webp';
import nowPlusBack from '@/assets/compare/detail/now-plus-back.webp';
import nowPlusLifestyle from '@/assets/compare/detail/now-plus-lifestyle.webp';
import goAngle from '@/assets/compare/detail/go-angle.webp';
import goSide from '@/assets/compare/detail/go-side.webp';
import goBack from '@/assets/compare/detail/go-back.webp';
import goLifestyle from '@/assets/compare/detail/go-lifestyle.webp';

/**
 * 카메라 상세 창(CameraDetail) 왼쪽에 세로로 이어지는 사진 순서 — 참고: Vitra 제품 상세 (흰 배경 제품 사진 여러 각도 → 마지막에 일상 공간 사진)
 * 지금 프로젝트에 있는 사진은 모델마다 정면 누끼 한 장뿐이라, 나머지 각도는 정면 사진을 임시로 넣고 일상 사진은 "준비 중" 자리로 보여 준다.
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
  go: { front: COMPARE_PRODUCTS.go.image, angle: goAngle, side: goSide, back: goBack, lifestyle: goLifestyle },
  now: { front: nowFront, angle: nowAngle, side: nowSide, back: nowBack, lifestyle: nowLifestyle }, // 상세 전용 화이트 사진 5장 (Polaroid-Frames/Now)
  nowPlus: {
    front: COMPARE_PRODUCTS.nowPlus.image,
    angle: nowPlusAngle,
    side: nowPlusSide,
    back: nowPlusBack,
    lifestyle: nowPlusLifestyle,
  },
  flip: { front: COMPARE_PRODUCTS.flip.image, angle: flipAngle, side: flipSide, back: flipBack, lifestyle: flipLifestyle },
  mod: { front: modFront, angle: modAngle, side: modSide, back: modBack, lifestyle: modLifestyle },
  i2: { front: i2Front, angle: i2Angle, side: i2Side, back: i2Back, lifestyle: i2Lifestyle },
};

/*
 * 360° 돌려 보기용 사진 (색상마다 한 바퀴 60장, 6도 간격, 첫 장이 정면) — 있는 모델은 상세 창에 여러 장 사진 대신 360° 보기 하나만 보여 준다.
 * Polaroid 미국 공식 제품 페이지 360° 뷰의 렌더 (투명 배경, WebP 로 줄임)
 * colorId: compareProducts.js 의 색상 id — 질문 화면에서 누른 카메라 색이 처음 보이게 할 때 쓴다.
 */
const spinFrames = (glob) =>
  Object.entries(glob)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, src]) => src);
const NOW_SPIN_GLOB = import.meta.glob('@/assets/compare/detail/now-360/*/*.webp', { eager: true, import: 'default' });
const nowSpin = (folder) =>
  spinFrames(Object.fromEntries(Object.entries(NOW_SPIN_GLOB).filter(([path]) => path.includes(`/now-360/${folder}/`))));
const FLIP_SPIN_GLOB = import.meta.glob('@/assets/compare/detail/flip-360/*/*.webp', { eager: true, import: 'default' });
const NOW_PLUS_SPIN_GLOB = import.meta.glob('@/assets/compare/detail/now-plus-360/*/*.webp', { eager: true, import: 'default' });
const nowPlusSpin = (folder) =>
  spinFrames(Object.fromEntries(Object.entries(NOW_PLUS_SPIN_GLOB).filter(([path]) => path.includes(`/now-plus-360/${folder}/`))));
const GO_SPIN_GLOB = import.meta.glob('@/assets/compare/detail/go-360/*/*.webp', { eager: true, import: 'default' });
const goSpin = (folder) =>
  spinFrames(Object.fromEntries(Object.entries(GO_SPIN_GLOB).filter(([path]) => path.includes(`/go-360/${folder}/`))));
const flipSpin = (folder) =>
  spinFrames(Object.fromEntries(Object.entries(FLIP_SPIN_GLOB).filter(([path]) => path.includes(`/flip-360/${folder}/`))));

/** scale: 360° 사진은 모든 각도가 한 틀에 들어가게 여백이 넉넉해서, 정면 사진과 같은 크기로 보이게 키우는 배율 */
const SPIN_SCALE = { i2: 1.3, now: 1.16, nowPlus: 1.16, flip: 1.33, mod: 1.17, go: 1.15 }; // 정면 사진과 같은 크기(i2 1.44 · now 1.29 · flip 1.48 · mod 1.3 · go 1.27)에서 조금 줄임

const SPIN = {
  i2: [
    {
      id: 'black',
      label: '블랙',
      hex: '#1f1f1f',
      frames: spinFrames(import.meta.glob('@/assets/compare/detail/i2-360/*.webp', { eager: true, import: 'default' })),
      shift: SPIN_SHIFT['i2-360'],
    },
  ],
  // Go: compareProducts.js 색상 순서 (퍼플 · 틸 · 라이트 블루 · 화이트 · 블랙) — hex 도 같다
  go: [
    { id: 'purple', colorId: 'purple', label: '퍼플', hex: '#ba91d4', frames: goSpin('purple'), shift: SPIN_SHIFT['go-360/purple'] },
    { id: 'teal', colorId: 'teal', label: '틸', hex: '#4ebcb0', frames: goSpin('teal'), shift: SPIN_SHIFT['go-360/teal'] },
    { id: 'light-blue', colorId: 'light-blue', label: '라이트 블루', hex: '#87a5b7', frames: goSpin('light-blue'), shift: SPIN_SHIFT['go-360/light-blue'] },
    { id: 'white', colorId: 'white', label: '화이트', hex: '#f0f0f0', frames: goSpin('white'), shift: SPIN_SHIFT['go-360/white'] },
    { id: 'black', colorId: 'black', label: '블랙', hex: '#3e3e3e', frames: goSpin('black'), shift: SPIN_SHIFT['go-360/black'] },
  ],
  // Now+: 국내 판매 색상 순서 (화이트 · 블랙 · 코랄 · 아틱 블루) — hex 는 compareProducts.js 색상과 같다
  nowPlus: [
    { id: 'white', colorId: 'white', label: '화이트', hex: '#ffffff', frames: nowPlusSpin('white'), shift: SPIN_SHIFT['now-plus-360/white'] },
    { id: 'black', colorId: 'black', label: '블랙', hex: '#000000', frames: nowPlusSpin('black'), shift: SPIN_SHIFT['now-plus-360/black'] },
    { id: 'coral', colorId: 'coral', label: '코랄', hex: '#f67952', frames: nowPlusSpin('coral'), shift: SPIN_SHIFT['now-plus-360/coral'] },
    { id: 'arctic-blue', colorId: 'arctic-blue', label: '아틱 블루', hex: '#82cada', frames: nowPlusSpin('arctic-blue'), shift: SPIN_SHIFT['now-plus-360/arctic-blue'] },
  ],
  // Mod: 단일 색상(그래파이트)
  mod: [
    {
      id: 'graphite',
      colorId: 'graphite',
      label: '그래파이트',
      hex: '#555555',
      frames: spinFrames(import.meta.glob('@/assets/compare/detail/mod-360/graphite/*.webp', { eager: true, import: 'default' })),
      shift: SPIN_SHIFT['mod-360/graphite'],
    },
  ],
  // Flip: 덮개가 열린 상태로 한 바퀴 (화이트 · 블랙)
  flip: [
    { id: 'white', colorId: 'white', label: '화이트', hex: '#ffffff', frames: flipSpin('white'), shift: SPIN_SHIFT['flip-360/white'] },
    { id: 'black', colorId: 'black', label: '블랙', hex: '#2b2b2b', frames: flipSpin('black'), shift: SPIN_SHIFT['flip-360/black'] },
  ],
  // 색상칩 순서·이름 (시안): 화이트 · 틸 · 핑크 · 코랄 · 라이트 블루 · 퍼플 · 옐로 · 블랙 — hex 는 compareProducts.js 색상과 같다
  now: [
    { id: 'pebble-white', colorId: 'white', label: '화이트', hex: '#e9e7e0', frames: nowSpin('pebble-white'), shift: SPIN_SHIFT['now-360/pebble-white'] },
    { id: 'teal', colorId: 'teal', label: '틸', hex: '#00aea3', frames: nowSpin('teal'), shift: SPIN_SHIFT['now-360/teal'] },
    { id: 'pink', colorId: 'pink', label: '핑크', hex: '#f2b5ba', frames: nowSpin('pink'), shift: SPIN_SHIFT['now-360/pink'] },
    { id: 'coral', colorId: 'coral', label: '코랄', hex: '#f59c7a', frames: nowSpin('coral'), shift: SPIN_SHIFT['now-360/coral'] },
    { id: 'arctic-blue', colorId: 'light-blue', label: '라이트 블루', hex: '#acdbe3', frames: nowSpin('arctic-blue'), shift: SPIN_SHIFT['now-360/arctic-blue'] },
    { id: 'purple', colorId: 'purple', label: '퍼플', hex: '#a48aba', frames: nowSpin('purple'), shift: SPIN_SHIFT['now-360/purple'] },
    { id: 'yellow', colorId: 'yellow', label: '옐로', hex: '#ecde60', frames: nowSpin('yellow'), shift: SPIN_SHIFT['now-360/yellow'] },
    { id: 'black', colorId: 'black', label: '블랙', hex: '#494a4c', frames: nowSpin('black'), shift: SPIN_SHIFT['now-360/black'] },
  ],
};

/** 누른 카메라 사진(frontSrc)과 같은 색의 360° 색상 순서 — 못 찾으면 화이트(없으면 첫 색) */
function spinStartIndex(productId, colors, frontSrc) {
  const productColors = COMPARE_PRODUCTS[productId]?.colors ?? [];
  const picked = productColors.find((color) => color.image === frontSrc)?.id ?? COMPARE_PRODUCTS[productId]?.defaultColor;
  const index = colors.findIndex((color) => color.colorId === picked);
  if (index >= 0) return index;
  const white = colors.findIndex((color) => color.colorId === 'white');
  return white >= 0 ? white : 0;
}

/**
 * 모델의 상세 사진 목록 [{ view, label, kind, src, front }] — front: 정면 사진(임시로 넣은 자리 포함)인지 (frontSrc 를 주면 정면 사진을 그 사진으로 바꾼다) — src 가 null 이면 "준비 중"
 * 사선·측면·후면 사진을 받기 전까지는 그 자리에 정면 사진을 임시로 넣는다. (이때 label 은 실제 사진에 맞게 '정면'으로 둔다)
 * 일상 사진은 정면 사진으로 대신할 수 없어 "준비 중" 그대로 둔다.
 */
export function getProductGallery(productId, frontSrc = null) {
  const base = PHOTOS[productId] ?? {};
  // frontSrc: 질문 화면에서 누른 카메라의 사진(색상) — 상세 창에서도 같은 색 카메라가 보이게 정면 사진을 바꿔 쓴다
  // 정면은 항상 누른 카메라 사진과 같게 한다 (질문 화면 카메라 · 결과 카드 사진 그대로). 상세 전용 정면 사진은 frontSrc 가 없을 때만 쓴다.
  const photos = frontSrc ? { ...base, front: frontSrc } : base;
  // 360° 사진이 있는 모델: 사선·측면·후면·일상 사진 없이 정면 자리 한 장에서 돌려 본다
  const colors = SPIN[productId]?.filter((color) => color.frames.length);
  if (colors?.length) {
    const start = spinStartIndex(productId, colors, frontSrc);
    return [{ ...VIEWS[0], kind: 'spin', src: colors[start].frames[0], colors, start, scale: SPIN_SCALE[productId] ?? 1, front: true }];
  }
  return VIEWS.map((item) => {
    if (photos[item.view]) return { ...item, src: photos[item.view], front: item.view === 'front' };
    if (item.kind === 'product' && photos.front) return { ...item, label: '정면', src: photos.front, front: true };
    return { ...item, src: null };
  });
}
