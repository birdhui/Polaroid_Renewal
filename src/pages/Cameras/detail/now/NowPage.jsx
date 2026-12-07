import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import useInView from '../../hooks/useInView.js';
import useScrollProgress from '../../hooks/useScrollProgress.js';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion.js';
import styles from './NowPage.module.css';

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
const HERO_BACK_BOX = { left: 48, top: 90 };
const HERO_TITLE_BOX = { left: 456.14, top: 347.5 };
const HERO_SUBTITLE_BOX = { left: 456, top: 412 };
const HERO_PHOTO_BOX = { left: 456, top: 503, w: 1008, h: 577 };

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
const MORE_TITLE_BOX = { left: 746, top: 45, w: 380 };
const MORE_FAQ_BOX = { label: { left: 836, top: 1012 }, link: { left: 945, top: 1012 } };

/* "One click. One original."(now-sec01, 5109:784) → "Inside the instant."(now-sec02, 5109:778) 전환 — 디자인 재수정판:
   메모 카드(설명+More 링크)가 삭제되고 제목+사진 2단 구성으로 단순해졌다(Figma 재확인). 정렬도 화면마다 다르다 —
   one-click 은 가운데 정렬, inside-instant 는 오른쪽 정렬(titleAlign). 영상은 화면에 보일 때 그냥 재생된다
   (스크롤 연동 아님 — StoryMedia 참고). */
const FILM_STORY = [
  {
    key: 'one-click',
    titleLines: ['One click.', 'One original.'],
    titleAlign: 'center',
    titleBox: { left: 817, top: 249, w: 286 },
    photo: oneClickPhoto,
    photoBox: { left: 655, top: 355, w: 611, h: 511 },
    video: oneClickVideo,
    alt: '필름이 배출되는 Polaroid Now Gen 3',
  },
  {
    key: 'inside-instant',
    titleLines: ['Inside the instant.'],
    titleAlign: 'right',
    titleBox: { left: 747, top: 284, w: 391 },
    photo: insideInstantPhoto,
    photoBox: { left: 456, top: 290, w: 1008, h: 615 },
    video: insideInstantVideo,
    videoFit: 'contain',
    alt: 'Polaroid Now Gen 3 내부 구조',
  },
];

/* "Videos & Reviews" — Figma "now-sec04"(5109:745) 좌표를 1920×1080 기준으로 그대로 쓴다(now-sec03 과 같은 방식).
   아래 갤러리 7장은 실제로는 다음 프레임(now-sec05)에 속하지만, 화면 흐름상 이 섹션 바로 아래에 이어 붙인다. */
const VIDEOS_TITLE_BOX = { left: 819, top: 111, w: 281 };
const VIDEOS_MAIN_BOX = { left: 473, top: 208, w: 974, h: 513 };
const VIDEOS_SUB_BOXES = [
  { left: 473, top: 745, w: 479, h: 319 },
  { left: 972, top: 745, w: 475, h: 319 },
];
/* mov-01·02·03 유튜브 클립 — 영상 하나에서 여러 구간만 이어 붙여 재생한다(예: mov-01 은 1:05~1:25 구간을 보여준
   뒤 4:00~5:00 구간으로 넘어간다). 유튜브 iframe 자체는 start·end 파라미터로 구간 하나만 지정할 수 있어서,
   여러 구간을 이어 붙이려면 IFrame Player API 로 재생 중 구간 끝에 도달할 때마다 다음 구간 시작으로 직접
   seek 한다(YouTubeClip 참고) — 끝까지 재생하면 처음 구간으로 돌아가 반복한다. */
const MOV_01 = { videoId: '5yKKLi6tN2U', ranges: [[65, 85], [240, 300]] };
const MOV_02 = { videoId: 'BvdG_RCQlQ4', ranges: [[14, 78]] }; // 0:14~1:18
const MOV_03 = { videoId: 'JDGrmaM8hfI', ranges: [[11, 99]] };

/* "Which one's yours?" 위쪽 절반 — Figma "now-sec05"(5109:721) 좌표를 1920×1080 기준으로 그대로 쓴다.
   갤러리 7장(가로로 계속 흘러가는 띠, GalleryTicker 참고) + 제목 + Now·Now+·Flip 카드가 이 프레임에 속한다
   (Mod·I-2·Go 와 하단 CTA 는 now-sec06). */
const GALLERY = [galleryThumb1, galleryThumb2, galleryThumb3, galleryThumb4, galleryThumb5, galleryThumb6, galleryThumb7];
const SEC05_TITLE_BOX = { left: 812, top: 518, w: 295 };

const COMPARE_ROW_1 = [
  {
    key: 'now',
    name: 'Now',
    current: true,
    tagline: '처음 시작하는 폴라로이드라면,',
    photo: compareNow,
    box: { left: 375, top: 608, w: 358, h: 435 },
    photoBox: { left: 79, top: 69, w: 208, h: 208 },
    nameBox: { left: 33, top: 343, w: 150 },
    taglineBox: { left: 33, top: 390, w: 250 },
    arrowBox: { left: 314, top: 14, w: 30, h: 38 },
  },
  {
    key: 'now-plus',
    name: 'Now+',
    to: ROUTES.camerasNowPlus,
    tagline: '더 다양한 촬영을 즐기고 싶다면,',
    photo: compareNowPlus,
    box: { left: 781, top: 608, w: 358, h: 435 },
    photoBox: { left: 72, top: 69, w: 208, h: 208 },
    nameBox: { left: 29, top: 343, w: 150 },
    taglineBox: { left: 29, top: 390, w: 250 },
    arrowBox: { left: 316, top: 14, w: 30, h: 38 },
  },
  {
    key: 'flip',
    name: 'Flip',
    to: ROUTES.camerasFlip,
    tagline: '어떤 순간이든 쉽고 선명하게 담고 싶다면',
    photo: compareFlip,
    box: { left: 1187, top: 608, w: 358, h: 435 },
    photoBox: { left: 86, top: 69, w: 208, h: 208 },
    nameBox: { left: 28, top: 343, w: 150 },
    taglineBox: { left: 28, top: 390, w: 250 },
    arrowBox: { left: 318, top: 14, w: 30, h: 38 },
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
    box: { left: 375, top: 0, w: 358, h: 435 },
    photoBox: { left: 94, top: 89, w: 170, h: 170 },
    nameBox: { left: 33, top: 343, w: 150 },
    taglineBox: { left: 33, top: 390, w: 250 },
    arrowBox: { left: 314, top: 14, w: 30, h: 38 },
  },
  {
    key: 'i2',
    name: 'I-2',
    to: ROUTES.camerasI2,
    tagline: '나만의 설정으로 사진을 완성하고 싶다면',
    photo: compareI2,
    box: { left: 781, top: 0, w: 358, h: 435 },
    photoBox: { left: 83, top: 73, w: 202, h: 202 },
    nameBox: { left: 29, top: 343, w: 150 },
    taglineBox: { left: 29, top: 390, w: 250 },
    arrowBox: { left: 316, top: 14, w: 30, h: 38 },
  },
  {
    key: 'go',
    name: 'Go',
    to: ROUTES.camerasGo,
    tagline: '어디서든 가볍게 순간을 남기고 싶다면',
    photo: compareGo,
    box: { left: 1187, top: 0, w: 358, h: 435 },
    photoBox: { left: 95, top: 90, w: 168, h: 168 },
    nameBox: { left: 28, top: 343, w: 150 },
    taglineBox: { left: 28, top: 390, w: 250 },
    arrowBox: { left: 318, top: 14, w: 30, h: 38 },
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

function Hero({ onBack }) {
  return (
    <section className={styles.hero} aria-label="Polaroid Now Gen 3">
      <div className={styles.heroStage}>
        <button className={styles.back} type="button" aria-label="이전 페이지로" onClick={onBack} style={abs(HERO_BACK_BOX)}>
          ←
        </button>
        {/* 제목·소제목은 Figma 에서도 top 이 글의 세로 가운데 지점이라(-translate-y-1/2), 자리만 잡는 바깥 div 를 가운데로
            맞추고(transform) 실제 글은 그 안에서 Reveal 로 따로 나타나게 한다(떠오르는 모션과 가운데 정렬이 같은 transform 을
            두고 다투지 않도록). */}
        <div className={styles.heroTitleAnchor} style={abs(HERO_TITLE_BOX)}>
          <Reveal as="h1" className={styles.heroTitle}>
            가장 일상적인 폴라로이드는 네 가지로 완성됩니다.
          </Reveal>
        </div>
        <div className={styles.heroSubtitleAnchor} style={abs(HERO_SUBTITLE_BOX)}>
          <Reveal as="div" className={styles.heroSubtitle} delay={80}>
            <p>
              <span className={styles.strong}>알아서 맞추는 초점, 두 장면을 겹치는 노출, 함께 찍는 셀프타이머</span>
              <span className={styles.muted}>,</span>
            </p>
            <p>
              <span className={styles.muted}>그리고 </span>
              <span className={styles.strong}>오래 가는 배터리.</span>
            </p>
          </Reveal>
        </div>
        <Reveal className={styles.heroPhoto} delay={160} style={abs(HERO_PHOTO_BOX)}>
          <img src={heroPhoto} alt="거리에서 Polaroid Now Gen 3 카메라를 든 사람" />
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
function FilmStory() {
  const wrapRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  useScrollProgress(wrapRef, { disabled: reducedMotion });
  const activePhase = useFilmActivePhase(wrapRef, reducedMotion);
  useFilmSnap(wrapRef, reducedMotion);

  if (reducedMotion) {
    return (
      <>
        {FILM_STORY.map((item) => (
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
    <section ref={wrapRef} className={styles.filmStory} aria-label="One click, one original부터 Inside the instant까지">
      <div className={styles.filmStoryStage}>
        <div className={styles.filmStage}>
          {FILM_STORY.map((item, i) => (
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
          {FILM_STORY.map((item, i) => (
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
      <p className={styles.moreCardTitle} style={abs(f.titleBox)}>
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

function MoreToNow() {
  const sectionRef = useRef(null);
  useSectionRevealProgress(sectionRef);
  return (
    <section ref={sectionRef} id="more-to-now" className={styles.moreSection} aria-label="There's more to Now">
      <div className={styles.moreStage}>
        <CardReveal as="h2" className={styles.moreTitle} style={abs(MORE_TITLE_BOX)}>
          There&apos;s more to Now.
        </CardReveal>
        {MORE_FEATURES.map((f) => (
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

/* 유튜브 IFrame Player API 스크립트는 한 번만 불러온다 — 여러 YouTubeClip 이 같은 로딩을 공유. */
let youTubeApiPromise = null;
function loadYouTubeApi() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (youTubeApiPromise) return youTubeApiPromise;
  youTubeApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
  });
  return youTubeApiPromise;
}

/* 유튜브 iframe 은 16:9 비율로 안에서 또 레터박스(검은 띠)를 넣어서, 박스 비율이 16:9 가 아니면(지금 mov 박스들은
   다 아니다) 안에 여백이 남는다 — 거기에 더해 제목 카드·워터박스(채널 워터마크)·"동영상 더보기" 카드가 iframe
   가장자리에 붙어 있어 controls:0 으로도 안 지워진다. 그래서 iframe 자체를 박스보다 훨씬 크게(16:9 로, 거기에
   여유분 30% 더) 띄워서 가운데 기준으로 넘치게 하고 바깥은 박스(overflow:hidden)로 잘라낸다 — 레터박스와
   가장자리 뱃지가 전부 잘려 나가 화면 전체가 영상으로 꽉 찬다. */
const YT_ASPECT = 16 / 9;
function coverFitVars(box, extra = 1.3) {
  const containerAspect = box.w / box.h;
  const widthPct = containerAspect > YT_ASPECT ? 100 : (YT_ASPECT / containerAspect) * 100;
  const heightPct = containerAspect > YT_ASPECT ? (containerAspect / YT_ASPECT) * 100 : 100;
  return {
    '--cover-w': `${(widthPct * extra).toFixed(2)}%`,
    '--cover-h': `${(heightPct * extra).toFixed(2)}%`,
  };
}

/* mov-01·02·03 — 영상 하나에서 지정된 구간(들)만 이어서 반복 재생한다. 유튜브 iframe 의 start·end 파라미터는
   구간 하나만 표현할 수 있어서, 여러 구간을 이어 붙이려면 IFrame Player API 로 재생 위치를 폴링하다가 현재
   구간 끝에 닿을 때마다 다음 구간 시작으로 직접 seek 한다 — 마지막 구간이 끝나면 첫 구간으로 돌아가 반복한다.
   cc_load_policy:0 은 유튜브 자체 자막 트랙(토글 가능한 자막)만 기본적으로 꺼준다 — 영상 화면에 아예 구워진
   (하드코딩된) 자막은 임베드 파라미터로는 지울 수 없다. */
function YouTubeClip({ videoId, ranges, box }) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const rangeIndexRef = useRef(0);
  const playingSinceRef = useRef(0);
  const reducedMotion = usePrefersReducedMotion();
  /* 재생/정지 버튼이 가운데 잠깐 번쩍이는 건 유튜브 플레이어가 재생 상태를 "전환"할 때마다(버퍼링·seek 직후 등)
     보여주는 자체 아이콘이다 — controls:0 으로도 안 지워지고, cross-origin iframe 이라 안쪽 CSS 도 건드릴 수
     없다. 구간을 넘길 때마다 seekTo 를 호출하는데 그때마다 짧게 버퍼링 상태가 되며 이 아이콘이 스친다(구간이
     짧은 mov-02 는 자주 넘어가서 더 자주 보였다). "진짜로 재생 중(state===1)일 때만 보여주고, 그 외(버퍼링·
     seek·일시정지 등)에는 투명하게 가려 두는" 식으로 아예 상태에 맞춰 계속 켜고/꺼서, 아이콘이 뜨는 순간
     자체가 화면에 보이지 않게 한다. */
  const [ready, setReady] = useState(reducedMotion);

  useEffect(() => {
    let cancelled = false;
    let pollId = 0;

    loadYouTubeApi().then((YT) => {
      if (cancelled || !YT || !hostRef.current) return;
      rangeIndexRef.current = 0;
      playingSinceRef.current = 0;
      playerRef.current = new YT.Player(hostRef.current, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: reducedMotion ? 0 : 1,
          mute: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          cc_load_policy: 0,
          start: ranges[0][0],
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            e.target.mute();
            e.target.unloadModule?.('captions');
            // reduced-motion 이면 자동재생도, 구간 반복도 하지 않는다(페이지 다른 영상들과 같은 규칙 —
            // FeatureVideo·StoryMedia 참고) — 첫 구간의 첫 프레임에서 멈춰 있는다.
            if (reducedMotion) return;
            e.target.playVideo();
            pollId = window.setInterval(() => {
              const player = playerRef.current;
              if (!player || typeof player.getCurrentTime !== 'function') return;
              const state = player.getPlayerState?.();
              const [, end] = ranges[rangeIndexRef.current];
              let justSeeked = false;
              if (player.getCurrentTime() >= end) {
                rangeIndexRef.current = (rangeIndexRef.current + 1) % ranges.length;
                player.seekTo(ranges[rangeIndexRef.current][0], true);
                justSeeked = true;
              }
              // 재생이 막 시작된 직후에는 유튜브가 가운데에 재생/정지 아이콘(과 제목·로고)을 잠깐 띄운다 — 상태가 1 로 바뀌자마자
              // 보여 주면 그 아이콘이 그대로 비치므로, 끊기지 않고 1.5초 이상 계속 재생 중일 때만 보여 주고 그 외에는 바로 가린다.
              if (!justSeeked && state === 1) {
                if (!playingSinceRef.current) playingSinceRef.current = Date.now();
                setReady(Date.now() - playingSinceRef.current >= 1500);
              } else {
                playingSinceRef.current = 0;
                setReady(false);
              }
              // 자동재생이 브라우저 정책 등으로 중간에 멈추는 경우가 있어, 일시정지 상태(PAUSED=2)가
              // 감지되면 다시 재생한다(사용자가 직접 멈출 방법이 없는 배경 영상이라 항상 재생 중이어야 한다).
              if (state === 2) player.playVideo();
              // 자막이 재생 중 다시 켜지는 경우가 있어 매 틱마다 다시 꺼준다.
              player.unloadModule?.('captions');
            }, 200);
          },
        },
      });
    });

    return () => {
      cancelled = true;
      if (pollId) window.clearInterval(pollId);
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
  }, [videoId, ranges, reducedMotion]);

  return (
    <>
      {/* 영상이 아직 안 보이는 동안(재생 직후·구간 넘김)은 검은 칸 대신 유튜브 대표 사진을 깔아 둔다 — iframe 과 같은 방식으로 꽉 채워 자른다 */}
      <div className={styles.videoFrameFill} style={coverFitVars(box)} aria-hidden="true">
        <img
          className={styles.videoPoster}
          src={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`}
          alt=""
          onError={(e) => {
            const fallback = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
            if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
          }}
        />
      </div>
      <div
        className={styles.videoFrameFill}
        style={{ ...coverFitVars(box), opacity: ready ? 1 : 0, transition: ready ? undefined : 'none' }}
      >
        <div ref={hostRef} aria-hidden="true" />
      </div>
    </>
  );
}

function VideosAndReviews() {
  return (
    <section className={styles.videosSection} aria-label="Videos & Reviews">
      <div className={styles.videosStage}>
        <Reveal as="h2" className={styles.videosTitle} style={abs(VIDEOS_TITLE_BOX)}>
          Videos &amp; Reviews
        </Reveal>
        <Reveal className={styles.videoMain} style={abs(VIDEOS_MAIN_BOX)} aria-label="Polaroid Now Gen 3 리뷰 영상 1">
          <YouTubeClip videoId={MOV_01.videoId} ranges={MOV_01.ranges} box={VIDEOS_MAIN_BOX} />
        </Reveal>
        {[MOV_02, MOV_03].map((clip, i) => (
          <Reveal
            key={clip.videoId}
            className={styles.videoSub}
            delay={(i + 1) * 70}
            style={abs(VIDEOS_SUB_BOXES[i])}
            aria-label={`Polaroid Now Gen 3 리뷰 영상 ${i + 2}`}
          >
            <YouTubeClip videoId={clip.videoId} ranges={clip.ranges} box={VIDEOS_SUB_BOXES[i]} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* now-sec05(Now·Now+·Flip)·now-sec06(Mod·I-2·Go) 가 함께 쓴다 — 카드 자체가 abs(item.box) 로 자리 잡고,
   안쪽 사진·이름·문구·화살표는 카드 기준 상대 좌표 */
function CompareCardExact({ item, delay }) {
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
  if (item.current) {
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

function WhichIsYours() {
  return (
    <section className={styles.compareStageSection} aria-label="Which one's yours?">
      <div className={styles.compareStage}>
        <GalleryTicker />
        <Reveal as="h2" className={styles.compareTitleExact} style={abs(SEC05_TITLE_BOX)}>
          Which one&apos;s yours?
        </Reveal>
        {COMPARE_ROW_1.map((item, i) => (
          <CompareCardExact key={item.key} item={item} delay={i * 70} />
        ))}
      </div>
    </section>
  );
}

function DiscoverMore() {
  return (
    <section className={styles.compareStageSection2} aria-label="Mod, I-2, Go">
      <div className={styles.compareStage2}>
        {COMPARE_ROW_2.map((item, i) => (
          <CompareCardExact key={item.key} item={item} delay={i * 70} />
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

export default function NowPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(ROUTES.cameras);
  };

  return (
    <main className={styles.page}>
      {FONT_STYLESHEETS.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      <Hero onBack={goBack} />
      <FilmStory />
      <MoreToNow />
      <VideosAndReviews />
      <WhichIsYours />
      <DiscoverMore />
    </main>
  );
}
