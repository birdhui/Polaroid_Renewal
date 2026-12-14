import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import useInView from '../../hooks/useInView.js';
import useScrollProgress from '../../hooks/useScrollProgress.js';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js';
import styles from './NowPage.module.css';
import { CAMERA_CONTENT } from './cameraContent.js';

import heroPhoto from '@/assets/cameras/now/page/hero.png';
import oneClickPhoto from '@/assets/cameras/now/page/image-669-one-click-original.png';
import oneClickVideo from '@/assets/cameras/now/page/one-click-film-eject.mp4';
import insideInstantPhoto from '@/assets/cameras/now/page/image-643-inside-instant.png';
import insideInstantVideo from '@/assets/cameras/now/page/inside-instant-exploded.mov';
import twoMomentsPhoto from '@/assets/cameras/now/page/image-two-moments-card.png';
import recycledLogo from '@/assets/cameras/now/page/recycled-logo.svg';
import twoMomentsVideo from '@/assets/cameras/now/page/two-moments-video.mov';
import twoLensAutofocusVideo from '@/assets/cameras/now/page/two-lens-autofocus-video.mp4';
import seeDifferentlyPhoto from '@/assets/cameras/now/page/image-676-autofocus-card.png';
import getInPicturePhoto from '@/assets/cameras/now/page/image-680-get-in-picture.png';
import taglinePhoto from '@/assets/cameras/now/page/tagline-photo.png';
import mov011 from '@/assets/cameras/now/page/mov-01_1.mov';
import mov012 from '@/assets/cameras/now/page/mov-01_2.mov';
import mov02 from '@/assets/cameras/now/page/mov-02.mp4';
import mov03 from '@/assets/cameras/now/page/mov-03.mp4';
import mov011Poster from '@/assets/cameras/now/page/mov-01_1-poster.jpg';
import mov02Poster from '@/assets/cameras/now/page/mov-02-poster.jpg';
import mov03Poster from '@/assets/cameras/now/page/mov-03-poster.jpg';
import galleryThumb1 from '@/assets/cameras/now/page/gallery-thumb-1.png';
import galleryThumb2 from '@/assets/cameras/now/page/gallery-thumb-2.png';
import galleryThumb3 from '@/assets/cameras/now/page/gallery-thumb-3.png';
import galleryThumb4 from '@/assets/cameras/now/page/gallery-thumb-4.png';
import galleryThumb5 from '@/assets/cameras/now/page/gallery-thumb-5.png';
import galleryThumb6 from '@/assets/cameras/now/page/gallery-thumb-6.png';
import galleryThumb7 from '@/assets/cameras/now/page/gallery-thumb-7.png';
import compareNow from '@/assets/cameras/now/page/compare-now.png';
import compareNowPlus from '@/assets/cameras/now/page/compare-now-plus.png';
import compareFlip from '@/assets/cameras/now/page/compare-flip.png';
import compareMod from '@/assets/cameras/now/page/compare-mod.png';
import compareI2 from '@/assets/cameras/now/page/compare-i2.png';
import compareGo from '@/assets/cameras/now/page/compare-go.png';

/**
 * Cameras › Now 상세 (Figma "now" 5109:660, 1920×8640 · 8개 화면 구성)
 * 인터랙션: 레퍼런스 사이트(thetinypod.com)와 같은 섹션별 스크롤 리빌 — 화면에 들어오면 한 번 떠오르고,
 * 스크롤을 가로채거나 고정하지 않는다(일반 문서 스크롤). 다만 "One click."→"Inside the instant." 구간은 화면이 영상처럼
 * 넘어가는 전환을 보여주려 그 구간만 고정(sticky)해 두고 사진을 크로스페이드한다(FilmStory) — 실제 영상이 들어오면 교체 예정.
 * Footer 는 공통 SiteFooter 가 대신하므로 여기서 다시 만들지 않는다.
 * (2026-12-04 Figma 업데이트) "Made for moments." 섹션은 디자인에서 빠졌고, "There's more to Now" 그리드의
 * 빈 자리였던 "Two moments. One frame." · "Two-Lens Autofocus." 두 카드에 사진이 채워졌다.
 */

const FONT_STYLESHEETS = [
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css',
  'https://fonts.googleapis.com/css2?family=Outfit:wght@300..700&display=swap',
];

/* Hero — Figma "now-hero"(5109:790) 좌표를 1920×1080 기준으로 그대로 쓴다. top 은 Figma 의 -translate-y-1/2 와 같이
   글의 세로 가운데 지점이다(transform:translateY(-50%) 로 그 지점에 가운데를 맞춘다). */
/* 카메라별 히어로(제목·소제목·사진) — Now 는 여기, 나머지 5종은 cameraContent.js. sub 는 줄마다 [글, 'strong'|'muted'] 조각 */
const NOW_HERO = {
  label: 'Polaroid Now Gen 3',
  photo: heroPhoto,
  alt: '거리에서 Polaroid Now Gen 3 카메라를 든 사람',
  title: '가장 일상적인 폴라로이드는 네 가지로 완성됩니다.',
  sub: [
    [
      ['알아서 맞추는 초점, 두 장면을 겹치는 노출, 함께 찍는 셀프타이머', 'strong'],
      [',', 'muted'],
    ],
    [
      ['그리고 ', 'muted'],
      ['오래 가는 배터리.', 'strong'],
    ],
  ],
};
const HERO_BACK_BOX = { left: 48, top: 90 };
// 첫 화면 글·사진을 120 위로 (전: 위 여백이 너무 넓어 내용이 아래에서 시작했음) — 사진 아래 끝은 무대 아래 끝(960)에 그대로 붙음
const HERO_TITLE_BOX = { left: 456.14, top: 227.5 };
const HERO_SUBTITLE_BOX = { left: 456, top: 292 };
const HERO_PHOTO_BOX = { left: 456, top: 383, w: 1008, h: 577 };

/* "There's more to Now." 그리드 — Figma "now-sec03"(5109:750) 좌표를 1920×1080 기준으로 그대로 쓴다.
   box 는 카드 자체의 자리(그 안의 사진·글 좌표는 카드 기준 상대값), 화면 폭에 맞춰 --s 로 줄이고 늘린다(다른 Cameras 장면과 같은 방식). */
/* 전체 화면(제목·카드·FAQ)을 캔버스 중심(960,540) 기준으로 1.1배 균일 확대했다(사용자 요청: 이미지·폰트 키우되 정렬 유지) —
   카드 자체 위치(box)는 중심 기준으로 재배치해 지금 정렬(좌우 대칭 등)을 그대로 유지하고, 카드 안의 사진·글 좌표는
   카드 기준 상대값이라 그대로 1.1배만 곱한다. 폰트 크기도 전부 1.1배(아래 CSS 참고). */
const MORE_FEATURES = [
  {
    key: 'two-moments',
    kind: 'feature',
    title: 'Two moments. One frame.',
    desc: '두 번의 셔터로 서로 다른 장면을 한 장의 필름에 담아보세요. 겹쳐지는 두 순간이 만나 평범한 풍경도 새로운 사진으로 완성됩니다.',
    photo: twoMomentsPhoto,
    video: twoMomentsVideo,
    videoPosition: '50% 28%',
    box: { left: 418, top: 191, w: 384, h: 528 },
    photoBox: { left: 4, top: 7, w: 375, h: 398 },
    titleBox: { left: 28, top: 411, w: 234 },
    descBox: { left: 28, top: 456, w: 307 },
  },
  {
    key: 'recycled',
    kind: 'feature',
    title: '40% Recycled.',
    desc: '카메라 본체에 재활용 소재를 40% 사용했습니다. 오래도록 간직할 사진을 만드는 만큼, 카메라를 만드는 과정에도 작은 변화를 더했습니다.',
    photo: null,
    logo: recycledLogo,
    logoBox: { left: 96, top: 41, w: 92, h: 91 },
    box: { left: 810, top: 191, w: 298, h: 261 },
    titleBox: { left: 28, top: 161, w: 127 },
    descBox: { left: 28, top: 206, w: 242 },
  },
  {
    key: 'tagline',
    kind: 'tagline',
    lines: ['순간을 찍고,', '나만의 시선으로 담고,', '손에 남는 사진으로.'],
    caption: '이 모든 게, 카메라 한 대로.',
    photo: taglinePhoto,
    box: { left: 810, top: 459, w: 298, h: 261 },
    linesBox: { left: 28, top: 142, w: 151 },
    captionBox: { left: 28, top: 221, w: 138 },
    photoBox: { left: 164.98, top: 35.2, w: 115.74, h: 144.78, rotate: 6.08 },
  },
  {
    key: 'see-differently',
    kind: 'feature',
    title: 'See it differently.',
    desc: '별도의 컬러 필터를 렌즈에 장착하면 익숙한 풍경도 새로운 색감으로 담아낼 수 있습니다. 같은 순간도 어떤 색으로 바라보느냐에 따라 전혀 다른 사진이 됩니다.',
    photo: seeDifferentlyPhoto,
    box: { left: 1117, top: 195, w: 384, h: 528 },
    photoPosition: '100% 50%', // 원본(1400×1289)이 박스(323×354)보다 가로로 길어 cover 가 양옆을 자른다 — 오른쪽 필터가 잘리지 않게 오른쪽 기준으로 맞춘다
    titleBox: { left: 28, top: 31, w: 165 },
    descBox: { left: 28, top: 76, w: 318 },
    photoBox: { left: 47, top: 174, w: 323, h: 354 },
  },
  {
    key: 'get-in-picture',
    kind: 'feature',
    title: 'Get in the picture.',
    desc: '삼각대에 카메라를 고정하고 셀프타이머를 설정해 보세요. 언제나 사진을 찍어주던 사람도 이번에는 친구들과 함께 프레임 안에 남을 수 있습니다.',
    photo: getInPicturePhoto,
    photoCrop: { left: -45.61, top: -33.64, w: 186.84, h: 193.09 },
    box: { left: 418, top: 729, w: 536, h: 261 },
    photoBox: { left: 18, top: 22, w: 188, h: 239 },
    titleBox: { left: 234, top: 85, w: 157 },
    descBox: { left: 234, top: 130, w: 274 },
  },
  {
    key: 'two-lens-autofocus',
    kind: 'feature',
    title: 'Two-Lens Autofocus.',
    desc: '피사체와의 거리에 맞춰 두 렌즈 중 하나를 자동으로 선택합니다. 가까운 인물부터 멀리 펼쳐진 풍경까지 또렷하게 담을 수 있습니다.',
    video: twoLensAutofocusVideo,
    box: { left: 967, top: 729, w: 535, h: 261 },
    photoBox: { left: 0, top: 0, w: 275, h: 261, flush: true },
    titleBox: { left: 303, top: 79, w: 205 },
    descBox: { left: 303, top: 124, w: 204 },
  },
];
const MORE_TITLE_BOX = { left: 746, top: 48, w: 380 }; // 8pt (전 45)
const MORE_FAQ_BOX = { label: { left: 836, top: 1012 }, link: { left: 945, top: 1012 } };

/* "One click. One original."(now-sec01, 5109:784) → "Inside the instant."(now-sec02, 5109:778) 전환 — 디자인 재수정판:
   메모 카드(설명+More 링크)가 삭제되고 제목+사진 2단 구성으로 단순해졌다(Figma 재확인). 정렬도 화면마다 다르다 —
   one-click 은 가운데 정렬, inside-instant 도 가운데 정렬(titleAlign, 한글 두 줄). 영상은 화면에 보일 때 그냥 재생된다
   (스크롤 연동 아님 — StoryMedia 참고). */
const FILM_STORY = [
  {
    key: 'one-click',
    titleLines: ['한 번의 셔터,', '단 하나의 사진.'],
    titleAlign: 'center',
    titleBox: { left: 760, top: 249, w: 400 },
    photo: oneClickPhoto,
    photoBox: { left: 655, top: 355, w: 611, h: 511 },
    video: oneClickVideo,
    alt: '필름이 배출되는 Polaroid Now Gen 3',
  },
  {
    key: 'inside-instant',
    titleLines: ['한 장의 사진이', '완성되기까지.'],
    titleAlign: 'center',
    titleBox: { left: 760, top: 249, w: 400 },
    photo: insideInstantPhoto,
    photoBox: { left: 456, top: 290, w: 1008, h: 615 },
    video: insideInstantVideo,
    videoFit: 'contain',
    alt: 'Polaroid Now Gen 3 내부 구조',
  },
];

/* "Videos & Reviews" — Figma "now-sec04"(5109:745) 좌표를 1920×1080 기준으로 그대로 쓴다(now-sec03 과 같은 방식).
   아래 갤러리 7장은 실제로는 다음 프레임(now-sec05)에 속하지만, 화면 흐름상 이 섹션 바로 아래에 이어 붙인다. */
const VIDEOS_TITLE_BOX = { left: 819, top: 120, w: 281 }; // 8pt: 섹션 위 120, 제목(48) 아래 영상까지 40 (전 top 111)
const VIDEOS_MAIN_BOX = { left: 473, top: 208, w: 974, h: 513 };
// 영상 사이 · 영상과 아래 리뷰 사진 줄 사이 · 사진 사이 간격을 모두 24 로 맞춤 (전: 작은 영상 사이 20 · 사진 줄과 16)
const VIDEOS_SUB_BOXES = [
  { left: 473, top: 745, w: 475, h: 319 },
  { left: 972, top: 745, w: 475, h: 319 },
];
/* mov-01·02·03 — 직접 올린 영상 파일(웹용으로 줄인 것). mov-01 은 두 파일(mov-01_1 → mov-01_2)을 이어서 재생하고,
   끝나면 처음으로 돌아가 반복한다. 영상이 뜨기 전에는 첫 장면 사진(poster)을 보여 준다. */
const MOV_01 = { srcs: [mov011, mov012], poster: mov011Poster };
const MOV_02 = { srcs: [mov02], poster: mov02Poster };
const MOV_03 = { srcs: [mov03], poster: mov03Poster };

/* "Which one's yours?" 위쪽 절반 — Figma "now-sec05"(5109:721) 좌표를 1920×1080 기준으로 그대로 쓴다.
   갤러리 7장(가로로 계속 흘러가는 띠, GalleryTicker 참고) + 제목 + Now·Now+·Flip 카드가 이 프레임에 속한다
   (Mod·I-2·Go 와 하단 CTA 는 now-sec06). */
const GALLERY = [galleryThumb1, galleryThumb2, galleryThumb3, galleryThumb4, galleryThumb5, galleryThumb6, galleryThumb7];
// 리뷰 사진 줄(높이 200) 아래 섹션 간격 320 (8pt, 전 318) → 제목 520~568, 카드는 그 아래 40 (608)
const SEC05_TITLE_BOX = { left: 812, top: 520, w: 295 };

// 카드 3장 = 그리드 가운데 8칸 1184 (카드 368 · 사이 40, 위아래 줄 사이 40 과 같음) — 전: 358 · 48 → 1170
const COMPARE_ROW_1 = [
  {
    key: 'now',
    name: 'Now',
    tagline: '처음 시작하는 폴라로이드라면,',
    photo: compareNow,
    box: { left: 368, top: 608, w: 368, h: 435 },
    photoBox: { left: 84, top: 69, w: 208, h: 208 },
    nameBox: { left: 33, top: 343, w: 150 },
    taglineBox: { left: 33, top: 390, w: 250 },
    arrowBox: { left: 324, top: 14, w: 30, h: 38 },
  },
  {
    key: 'now-plus',
    name: 'Now+',
    to: ROUTES.camerasNowPlus,
    tagline: '더 다양한 촬영을 즐기고 싶다면,',
    photo: compareNowPlus,
    box: { left: 776, top: 608, w: 368, h: 435 },
    photoBox: { left: 77, top: 69, w: 208, h: 208 },
    nameBox: { left: 29, top: 343, w: 150 },
    taglineBox: { left: 29, top: 390, w: 250 },
    arrowBox: { left: 326, top: 14, w: 30, h: 38 },
  },
  {
    key: 'flip',
    name: 'Flip',
    to: ROUTES.camerasFlip,
    tagline: '어떤 순간이든 쉽고 선명하게 담고 싶다면',
    photo: compareFlip,
    box: { left: 1184, top: 608, w: 368, h: 435 },
    photoBox: { left: 91, top: 69, w: 208, h: 208 },
    nameBox: { left: 28, top: 343, w: 150 },
    taglineBox: { left: 28, top: 390, w: 250 },
    arrowBox: { left: 328, top: 14, w: 30, h: 38 },
  },
];

/* now-sec06(5109:703) — Mod·I-2·Go + 하단 CTA 도 이제 Figma 좌표 그대로 쓴다. 카드 자리는 row1 과 같은 x(375·791·1186)
   지만 이 프레임은 y=0 부터 다시 시작한다. I-2 사진만 다른 카드보다 크다(236 vs 208 — Figma 원본 그대로). */
const COMPARE_ROW_2 = [
  {
    key: 'mod',
    name: 'Mod',
    to: ROUTES.camerasMod,
    tagline: '빛과 움직임으로 색다른 사진을 만들고 싶다면',
    photo: compareMod,
    box: { left: 368, top: 0, w: 368, h: 435 },
    photoBox: { left: 88, top: 73, w: 202, h: 202 },
    nameBox: { left: 33, top: 343, w: 150 },
    taglineBox: { left: 33, top: 390, w: 250 },
    arrowBox: { left: 324, top: 14, w: 30, h: 38 },
  },
  {
    key: 'i2',
    name: 'I-2',
    to: ROUTES.camerasI2,
    tagline: '나만의 설정으로 사진을 완성하고 싶다면',
    photo: compareI2,
    box: { left: 776, top: 0, w: 368, h: 435 },
    photoBox: { left: 99, top: 89, w: 170, h: 170 },
    nameBox: { left: 29, top: 343, w: 150 },
    taglineBox: { left: 29, top: 390, w: 250 },
    arrowBox: { left: 326, top: 14, w: 30, h: 38 },
  },
  {
    key: 'go',
    name: 'Go',
    to: ROUTES.camerasGo,
    tagline: '어디서든 가볍게 순간을 남기고 싶다면',
    photo: compareGo,
    box: { left: 1184, top: 0, w: 368, h: 435 },
    photoBox: { left: 100, top: 90, w: 168, h: 168 },
    nameBox: { left: 28, top: 343, w: 150 },
    taglineBox: { left: 28, top: 390, w: 250 },
    arrowBox: { left: 328, top: 14, w: 30, h: 38 },
  },
];
/* 가운데 정렬(-translate-x-1/2, 960 = 1920 의 정중앙) */
const SEC06_CTA_TOP = 514;
const SEC06_CTA_LINK_TOP = 585;

/* 화면에 들어오면 한 번 떠오른다(tinyPod 레퍼런스의 섹션별 스크롤 리빌) */
function Reveal({ as: Tag = 'div', className = '', delay = 0, style, children, ...rest }) {
  const [ref, inView] = useInView({ threshold: 0.18 });
  return (
    <Tag
      ref={ref}
      className={`${styles.reveal} ${inView ? styles.revealIn : ''} ${className}`}
      style={{ '--reveal-delay': `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* now-sec03 카드 리빌 — 레퍼런스(tinyPod "tiny, but mighty.")의 scale·opacity·위치 인터랙션은 그대로 두고,
   기준이 되는 진행도만 카드 하나하나의 화면 위치가 아니라 "섹션 전체가 화면 중앙까지 다 덮는 진행도"(--sectionP, now-sec02
   를 덮는 그 전환과 같은 값)로 바꿨다. 이렇게 하면 섹션이 다 들어와 자리 잡는 순간 모든 카드가 함께 정렬·완성된다 —
   카드마다 화면에 걸친 정도가 달라 어떤 카드는 섹션이 멈춘 뒤에도 계속 움직이던 문제를 없앴다.
   카드마다 --stagger(자리가 아래쪽일수록 큰 값)만큼 늦게 시작하지만, sectionP 가 1 이 되는 같은 순간에 전부 1 로 끝난다. */
function useSectionRevealProgress(ref) {
  const reducedMotion = usePrefersReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (reducedMotion) {
      el.style.setProperty('--sectionP', '1');
      return undefined;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = Math.min(1, Math.max(0, (vh - rect.top) / vh));
      el.style.setProperty('--sectionP', p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, reducedMotion]);
}

function CardReveal({ as: Tag = 'div', className = '', style, stagger = 0, children, ...rest }) {
  return (
    <Tag className={`${styles.cardReveal} ${className}`} style={{ ...style, '--stagger': stagger }} {...rest}>
      {children}
    </Tag>
  );
}

/* Figma 좌표(px) → 화면 폭에 맞춘 비율(calc(px * var(--s))). --s 는 각 장면의 ...Stage 에서 정의한다. */
function abs({ left, top, w, h }) {
  const style = { left: `calc(${left} * var(--s))`, top: `calc(${top} * var(--s))` };
  if (w != null) style.width = `calc(${w} * var(--s))`;
  if (h != null) style.height = `calc(${h} * var(--s))`;
  return style;
}

/* 오른쪽 끝이 고정된 제목(-translate-x-full) 용 — right 는 1920 프레임 기준 오른쪽 끝 x 좌표 */
function Placeholder({ label }) {
  return (
    <div className={styles.placeholder} role="img" aria-label={`${label} 사진 자리`}>
      <span>{label}</span>
    </div>
  );
}

function Hero({ onBack, hero }) {
  return (
    <section className={styles.hero} aria-label={hero.label}>
      <div className={styles.heroStage}>
        <button className={styles.back} type="button" aria-label="이전 페이지로" onClick={onBack} style={abs(HERO_BACK_BOX)}>
          ←
        </button>
        {/* 제목·소제목은 Figma 에서도 top 이 글의 세로 가운데 지점이라(-translate-y-1/2), 자리만 잡는 바깥 div 를 가운데로
            맞추고(transform) 실제 글은 그 안에서 Reveal 로 따로 나타나게 한다(떠오르는 모션과 가운데 정렬이 같은 transform 을
            두고 다투지 않도록). */}
        <div className={styles.heroTitleAnchor} style={abs(HERO_TITLE_BOX)}>
          <Reveal as="h1" className={styles.heroTitle}>
            {hero.title}
          </Reveal>
        </div>
        <div className={styles.heroSubtitleAnchor} style={abs(HERO_SUBTITLE_BOX)}>
          <Reveal as="div" className={styles.heroSubtitle} delay={80}>
            {hero.sub.map((line, i) => (
              <p key={i}>
                {line.map(([text, tone], j) => (
                  <span key={j} className={styles[tone]}>
                    {text}
                  </span>
                ))}
              </p>
            ))}
          </Reveal>
        </div>
        <Reveal className={styles.heroPhoto} delay={160} style={abs(HERO_PHOTO_BOX)}>
          <img src={hero.photo} alt={hero.alt} />
        </Reveal>
      </div>
    </section>
  );
}

/* 화면(고정된 filmStoryStage)에 보일 때만 재생하는 평범한 반복 영상 — 스크롤과는 무관하게 그냥 재생된다.
   now-sec01↔02 크로스페이드 중에는 "지금 활성 화면"(active)일 때만 재생하고, 활성 화면이 될 때마다 처음부터
   다시 재생한다(currentTime=0) — 재생 속도는 1.5배로 살짝 올려 둔다. */
const FILM_VIDEO_RATE = 1.5;
function StoryMedia({ item, reducedMotion, active = true }) {
  const ref = useRef(null);
  const stateRef = useRef({ intersecting: false, active });
  stateRef.current.active = active;

  useEffect(() => {
    const video = ref.current;
    if (!video || !item.video) return undefined;
    video.playbackRate = FILM_VIDEO_RATE;
  }, [item.video]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !item.video || reducedMotion) return undefined;
    const sync = () => {
      const { intersecting, active: isActive } = stateRef.current;
      if (intersecting && isActive) video.play().catch(() => {});
      else video.pause();
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        stateRef.current.intersecting = entry.isIntersecting;
        sync();
      },
      { threshold: 0.2 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, [item.video, reducedMotion]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !item.video || reducedMotion) return undefined;
    if (active) {
      video.currentTime = 0;
      if (stateRef.current.intersecting) video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [active, item.video, reducedMotion]);

  if (item.video) {
    return (
      <video
        ref={ref}
        className={styles.filmStoryMediaEl}
        src={item.video}
        aria-label={item.alt}
        muted
        loop
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        preload="auto"
        style={{ objectFit: item.videoFit || 'cover' }}
      />
    );
  }
  return <img className={styles.filmStoryMediaEl} src={item.photo} alt={item.alt} />;
}

/* now-sec01↔02 크로스페이드가 지금 어느 화면 차례인지(0 또는 1) 추적 — .filmStage 의 --tp 전환 구간(progress 0.45~0.55)
   중간값과 같은 기준을 JS 쪽에서도 써서, "지금 화면"의 영상만 재생하고 넘어가면 처음부터 다시 재생되도록 한다. */
const FILM_ACTIVE_THRESHOLD = 0.5;
function useFilmActivePhase(wrapRef, reducedMotion) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || reducedMotion) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = parseFloat(getComputedStyle(el).getPropertyValue('--progress')) || 0;
      const next = progress >= FILM_ACTIVE_THRESHOLD ? 1 : 0;
      setActive((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [wrapRef, reducedMotion]);
  return active;
}

/* 전환 구간(progress 0.45~0.55) 안에서 스크롤이 멈추면 두 화면이 반쯤 겹친 채로 그대로 멈춰 있어 "중간에 걸린"
   느낌이 났다 — 스크롤이 멈춘 걸 감지하면(150ms 동안 스크롤 이벤트가 없으면) 지금 진행도가 구간 중간보다 어느
   쪽에 더 가까운지 봐서, 가까운 쪽 끝(0.45 또는 0.55)까지 자동으로 마저 스크롤해 화면이 한 번에 완전히
   넘어가도록 한다. 구간 폭·이징(smoothstep)·줌 크로스페이드는 그대로 두고 "멈췄을 때" 동작만 보완한 것. */
const FILM_SNAP_START = 0.45;
const FILM_SNAP_END = 0.55;
function useFilmSnap(wrapRef, reducedMotion) {
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || reducedMotion) return undefined;
    let settleTimer = 0;
    let snapping = false;

    const checkSnap = () => {
      settleTimer = 0;
      if (snapping) return;
      const progress = parseFloat(getComputedStyle(el).getPropertyValue('--progress')) || 0;
      if (progress <= FILM_SNAP_START || progress >= FILM_SNAP_END) return;
      const target = progress - FILM_SNAP_START < FILM_SNAP_END - progress ? FILM_SNAP_START : FILM_SNAP_END;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = rect.height + vh;
      const elementTop = window.scrollY + rect.top;
      const targetScrollY = elementTop - vh + target * total;
      snapping = true;
      window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
      window.setTimeout(() => {
        snapping = false;
      }, 600);
    };

    const onScroll = () => {
      if (snapping) return;
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = window.setTimeout(checkSnap, 150);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (settleTimer) clearTimeout(settleTimer);
    };
  }, [wrapRef, reducedMotion]);
}

/* "One click." → "Inside the instant." 화면을 고정해 두고(sticky), 스크롤에 따라 영상 장면이 넘어가듯 사진·문구가 크로스페이드된다.
   두 화면 모두 Figma now-sec01(5109:784)·now-sec02(5109:778) 좌표를 1920×1080 기준 그대로 쓴다. */
function FilmStory({ videos }) {
  /* 카메라마다 sec01·sec02 영상만 바꿔 끼운다(자리·크기는 Now 와 같다) */
  const story = FILM_STORY.map((item) => (videos && videos[item.key] ? { ...item, video: videos[item.key] } : item));
  const wrapRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  useScrollProgress(wrapRef, { disabled: reducedMotion });
  const activePhase = useFilmActivePhase(wrapRef, reducedMotion);
  useFilmSnap(wrapRef, reducedMotion);

  if (reducedMotion) {
    return (
      <>
        {story.map((item) => (
          <section key={item.key} className={styles.filmReducedSection} aria-label={item.titleLines.join(' ')}>
            <div className={styles.filmStage}>
              <h2 className={styles.storyTitle} style={{ ...abs(item.titleBox), textAlign: item.titleAlign }}>
                {item.titleLines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </h2>
              <div className={styles.storyPhoto} style={abs(item.photoBox)}>
                <StoryMedia item={item} reducedMotion />
              </div>
            </div>
          </section>
        ))}
      </>
    );
  }

  return (
    <section ref={wrapRef} className={styles.filmStory} aria-label="한 번의 셔터, 단 하나의 사진부터 한 장의 사진이 완성되기까지">
      <div className={styles.filmStoryStage}>
        <div className={styles.filmStage}>
          {story.map((item, i) => (
            <h2
              key={item.key}
              className={`${styles.storyTitle} ${styles.filmLayer} ${i === 0 ? styles.filmTitleExit : styles.filmTitleEnter}`}
              style={{ ...abs(item.titleBox), textAlign: item.titleAlign }}
            >
              {item.titleLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
          ))}
          {story.map((item, i) => (
            <div
              key={item.key}
              className={`${styles.storyPhoto} ${styles.filmLayer} ${styles[`filmPhase${i}`]}`}
              style={abs(item.photoBox)}
            >
              <StoryMedia item={item} active={i === activePhase} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* 화면에 보일 때만 재생하는 소리 없는 반복 영상(now-sec03 "Two moments. One frame." 카드). 사진(poster)을 따로 붙이면
   영상이 뜨기 전 그 사진이 잠깐 나왔다 사라지는 것처럼 보여서, poster 없이 영상만 바로 보여 준다 — 그만큼 처음부터
   받아 두도록(preload="auto") 해서 동작 줄이기 설정에서도(재생은 안 하지만) 첫 장면이 비어 보이지 않게 한다. */
function FeatureVideo({ src, label, fit = 'cover', position = '50% 50%' }) {
  const ref = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);
  return (
    <video
      ref={ref}
      src={src}
      aria-label={label}
      muted
      loop
      playsInline
      disablePictureInPicture
      disableRemotePlayback
      preload="auto"
      style={{ objectFit: fit, objectPosition: position }}
    />
  );
}

function FeatureCard({ f }) {
  return (
    <>
      {f.logo && <img className={styles.moreCardLogo} src={f.logo} alt="" style={abs(f.logoBox)} />}
      {f.photoBox && (
        <div className={`${styles.moreCardPhoto} ${f.photoBox.flush ? styles.moreCardPhotoFlush : ''}`} style={abs(f.photoBox)}>
          {f.video ? (
            <FeatureVideo src={f.video} label={f.title} fit={f.videoFit} position={f.videoPosition} />
          ) : f.photo ? (
            <img
              src={f.photo}
              alt={f.title}
              style={
                f.photoCrop
                  ? {
                      position: 'absolute',
                      left: `${f.photoCrop.left}%`,
                      top: `${f.photoCrop.top}%`,
                      width: `${f.photoCrop.w}%`,
                      height: `${f.photoCrop.h}%`,
                      maxWidth: 'none',
                    }
                  : f.photoPosition
                    ? { objectPosition: f.photoPosition }
                    : undefined
              }
            />
          ) : (
            <Placeholder label={f.title} />
          )}
        </div>
      )}
      <p className={styles.moreCardTitle} style={{ ...abs(f.titleBox), ...(f.title.includes('\n') ? { whiteSpace: 'pre' } : null) }}>
        {f.title}
      </p>
      <p className={styles.moreCardDesc} style={abs(f.descBox)}>
        {f.desc}
      </p>
    </>
  );
}

function TaglineCard({ f }) {
  return (
    <>
      <p className={styles.taglineLines} style={abs(f.linesBox)}>
        {f.lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </p>
      <p className={styles.taglineCaption} style={abs(f.captionBox)}>
        {f.caption}
      </p>
      <img className={styles.taglinePhoto} src={f.photo} alt="" style={{ ...abs(f.photoBox), transform: `rotate(${f.photoBox.rotate}deg)` }} />
    </>
  );
}

/* 카드가 섹션 안에서 아래쪽에 있을수록(top 값이 클수록) 조금 더 늦게 시작하되, 섹션이 다 들어오는 순간(sectionP=1)
   에는 전부 같이 끝난다(아래 .cardReveal 의 --lp 계산 참고). 712(가장 아래 카드 줄)를 기준으로 최대 0.5 까지만 늦춘다. */
const MORE_CARD_MAX_TOP = 712;
function cardStagger(top) {
  return (top / MORE_CARD_MAX_TOP) * 0.5;
}

function MoreToNow({ features }) {
  const sectionRef = useRef(null);
  useSectionRevealProgress(sectionRef);
  return (
    <section ref={sectionRef} id="more-to-now" className={styles.moreSection} aria-label="There's more to Now">
      <div className={styles.moreStage}>
        <CardReveal as="h2" className={styles.moreTitle} style={abs(MORE_TITLE_BOX)}>
          There&apos;s more to Now.
        </CardReveal>
        {features.map((f) => (
          <div key={f.key} className={styles.moreCardSlot} style={abs(f.box)}>
            <CardReveal as="article" className={styles.moreCard} stagger={cardStagger(f.box.top)}>
              {f.kind === 'tagline' ? <TaglineCard f={f} /> : <FeatureCard f={f} />}
            </CardReveal>
          </div>
        ))}
        <Reveal as="p" className={styles.faqLabel} delay={200} style={abs(MORE_FAQ_BOX.label)}>
          Have question?
        </Reveal>
        <Reveal as="p" className={styles.faqLink} delay={200} style={abs(MORE_FAQ_BOX.link)}>
          View Details and FAQ →
        </Reveal>
      </div>
    </section>
  );
}

/* 화면에 보일 때만 소리 없이 재생하는 영상 — 파일이 둘 이상이면 차례로 이어서(끝나면 다음 파일, 마지막이면 처음) 재생한다.
   다음 파일은 미리 받아 두고 겹쳐 놓았다가 끝나는 순간 바로 바꿔 끊김·검은 화면이 없다. 로딩 중에는 poster 사진이 보인다. */
function VideoSequence({ srcs, poster }) {
  const refs = useRef([]);
  const [active, setActive] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const wrapRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || reducedMotion) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        const el = refs.current[active];
        if (!el) return;
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, [active, reducedMotion]);

  const handleEnded = (i) => {
    if (srcs.length === 1) return;
    const next = (i + 1) % srcs.length;
    const nextEl = refs.current[next];
    if (nextEl) {
      nextEl.currentTime = 0;
      nextEl.play().catch(() => {});
    }
    setActive(next);
  };

  return (
    <div ref={wrapRef} className={styles.videoFill} style={{ backgroundImage: `url(${poster})` }}>
      {srcs.map((src, i) => (
        <video
          key={src}
          ref={(el) => {
            refs.current[i] = el;
          }}
          src={src}
          className={styles.videoFillItem}
          style={{ opacity: i === active ? 1 : 0 }}
          muted
          loop={srcs.length === 1}
          playsInline
          autoPlay={i === 0 && !reducedMotion}
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden="true"
          onEnded={() => handleEnded(i)}
        />
      ))}
    </div>
  );
}

function VideosAndReviews({ name }) {
  return (
    <section className={styles.videosSection} aria-label="Videos & Reviews">
      <div className={styles.videosStage}>
        <Reveal as="h2" className={styles.videosTitle} style={abs(VIDEOS_TITLE_BOX)}>
          Videos &amp; Reviews
        </Reveal>
        <Reveal className={styles.videoMain} style={abs(VIDEOS_MAIN_BOX)} aria-label={`${name} 리뷰 영상 1`}>
          <VideoSequence srcs={MOV_01.srcs} poster={MOV_01.poster} />
        </Reveal>
        {[MOV_02, MOV_03].map((clip, i) => (
          <Reveal
            key={clip.srcs[0]}
            className={styles.videoSub}
            delay={(i + 1) * 70}
            style={abs(VIDEOS_SUB_BOXES[i])}
            aria-label={`${name} 리뷰 영상 ${i + 2}`}
          >
            <VideoSequence srcs={clip.srcs} poster={clip.poster} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* now-sec05(Now·Now+·Flip)·now-sec06(Mod·I-2·Go) 가 함께 쓴다 — 카드 자체가 abs(item.box) 로 자리 잡고,
   안쪽 사진·이름·문구·화살표는 카드 기준 상대 좌표 */
function CompareCardExact({ item, delay, slug }) {
  const content = (
    <>
      <p className={styles.compareArrowExact} style={abs(item.arrowBox)} aria-hidden="true">
        ↗
      </p>
      <img className={styles.comparePhotoExact} src={item.photo} alt="" style={abs(item.photoBox)} />
      <p className={styles.compareNameExact} style={abs(item.nameBox)}>
        {item.name}
      </p>
      <p className={styles.compareTaglineExact} style={abs(item.taglineBox)}>
        {item.tagline}
      </p>
    </>
  );
  const boxStyle = abs(item.box);
  if (item.key === slug) {
    return (
      <Reveal as="div" className={styles.compareCardExact} style={boxStyle} delay={delay} aria-current="page">
        {content}
      </Reveal>
    );
  }
  return (
    <Reveal as={Link} className={styles.compareCardExact} style={boxStyle} delay={delay} to={item.to}>
      {content}
    </Reveal>
  );
}

/* 가로로 나열된 갤러리 사진 — 레퍼런스(tinyPod "Videos & Reviews")의 "scrollable-ticker"를 그대로 옮겼다.
   스크롤이나 클릭이 아니라, 사진 목록을 두 벌 이어 붙이고 왼쪽으로 계속 흘러가는 끝없는 띠(marquee)다
   (레퍼런스는 transform translateX 가 시간에 따라 일정한 속도로 줄어들기만 하고 CSS 애니메이션은 아니었지만,
   같은 모션을 더 가볍게 내려면 CSS @keyframes 무한 반복으로 구현하는 쪽이 낫다). */
function GalleryTicker() {
  const reducedMotion = usePrefersReducedMotion();
  const items = [...GALLERY, ...GALLERY];
  return (
    <div className={styles.galleryTicker}>
      <div className={`${styles.galleryTrack} ${reducedMotion ? styles.galleryTrackStatic : ''}`}>
        {items.map((src, i) => (
          <img
            key={i}
            src={src}
            alt={i < GALLERY.length ? `고객이 Polaroid Now 로 찍은 사진 ${i + 1}` : ''}
            aria-hidden={i >= GALLERY.length}
            className={styles.galleryTickerImg}
          />
        ))}
      </div>
    </div>
  );
}

function WhichIsYours({ slug }) {
  return (
    <section className={styles.compareStageSection} aria-label="Which one's yours?">
      <div className={styles.compareStage}>
        <GalleryTicker />
        <Reveal as="h2" className={styles.compareTitleExact} style={abs(SEC05_TITLE_BOX)}>
          Which one&apos;s yours?
        </Reveal>
        {COMPARE_ROW_1.map((item, i) => (
          <CompareCardExact key={item.key} item={item} delay={i * 70} slug={slug} />
        ))}
      </div>
    </section>
  );
}

function DiscoverMore({ slug }) {
  return (
    <section className={styles.compareStageSection2} aria-label="Mod, I-2, Go">
      <div className={styles.compareStage2}>
        {COMPARE_ROW_2.map((item, i) => (
          <CompareCardExact key={item.key} item={item} delay={i * 70} slug={slug} />
        ))}
        <Reveal as="p" className={styles.compareCtaText} delay={240} style={{ top: `calc(${SEC06_CTA_TOP} * var(--s))` }}>
          어떤 카메라를 선택할지 고민되나요?
          <br />
          나에게 맞는 폴라로이드를 찾아보세요.
        </Reveal>
        <Reveal
          as={Link}
          className={styles.compareCtaLink}
          delay={280}
          style={{ top: `calc(${SEC06_CTA_LINK_TOP} * var(--s))` }}
          to={ROUTES.compare}
        >
          Find &amp; Compare →
        </Reveal>
      </div>
    </section>
  );
}

/* 카메라별 페이지 내용 — 화면 구성·모션은 모두 Now 와 같고, 히어로 사진·문구와 "There's more to ~" 카드 4장(사진·제목·설명)만
   카메라마다 다르다. 가운데의 "40% Recycled." 카드와 태그라인 카드는 Figma 에서도 5종 모두 같아 Now 것을 그대로 쓴다. */
const PAGES = {
  now: { name: 'Polaroid Now Gen 3', hero: NOW_HERO, features: MORE_FEATURES },
};
Object.entries(CAMERA_CONTENT).forEach(([slug, content]) => {
  const { left, right, bl, br } = content.features;
  PAGES[slug] = {
    name: content.hero.alt.replace(/ 사진$/, ''),
    hero: { ...content.hero, label: content.hero.alt.replace(/ 사진$/, '') },
    filmVideos: content.filmVideos,
    features: [left, MORE_FEATURES[1], MORE_FEATURES[2], right, bl.sameAsNow ? MORE_FEATURES.find((f) => f.key === bl.sameAsNow) : bl, br],
  };
});

export default function NowPage({ slug = 'now' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const page = PAGES[slug] || PAGES.now;

  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(ROUTES.cameras);
  };

  return (
    <main className={styles.page}>
      {FONT_STYLESHEETS.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      <Hero onBack={goBack} hero={page.hero} />
      <FilmStory videos={page.filmVideos} />
      <MoreToNow features={page.features} />
      <VideosAndReviews name={page.name} />
      <WhichIsYours slug={slug} />
      <DiscoverMore slug={slug} />
    </main>
  );
}
