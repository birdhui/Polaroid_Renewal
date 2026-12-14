/**
 * Cameras › Now 이외 5종(Now+·Flip·Mod·I-2·Go)의 문구·사진 데이터 — Figma now+(fin)·flip(fin)·mod(fin)·i-2(fin)·go(fin) 기준.
 * 화면 구조·좌표·모션은 Now 와 똑같이 NowPage.jsx 의 틀을 쓰고, 여기서는 사진과 텍스트만 바꾼다.
 * 카드 좌표는 Figma 의 카드 기준 상대 좌표에 Now 와 같은 1.1배를 곱한 값이다.
 */

import nowPlusHero from '@/assets/cameras/now-plus/page/hero.webp';
import nowPlusLeft from '@/assets/cameras/now-plus/page/left.png';
import nowPlusRight from '@/assets/cameras/now-plus/page/right.png';
import nowPlusBr from '@/assets/cameras/now-plus/page/br.png';
import nowPlusFilmPrint from '@/assets/cameras/now-plus/page/sec01-film-print.mp4';
import nowPlusExploded from '@/assets/cameras/now-plus/page/sec02-exploded-view.mp4';
import nowPlusTwoMomentsVideo from '@/assets/cameras/now-plus/page/two-moments.mp4';
import nowPlusCreativeVideo from '@/assets/cameras/now-plus/page/creative-control.mp4';
import nowPlusIconicVideo from '@/assets/cameras/now-plus/page/iconic-design.mp4';
import flipHero from '@/assets/cameras/flip/page/hero.webp';
import flipLeft from '@/assets/cameras/flip/page/left.png';
import flipRight from '@/assets/cameras/flip/page/right.png';
import flipBl from '@/assets/cameras/flip/page/bl.png';
import flipBr from '@/assets/cameras/flip/page/br.png';
import flipFilmPrint from '@/assets/cameras/flip/page/sec01-film-print.mp4';
import flipExploded from '@/assets/cameras/flip/page/sec02-exploded-view.mp4';
import flipFocusVideo from '@/assets/cameras/flip/page/find-your-focus.mp4';
import flipShutVideo from '@/assets/cameras/flip/page/flip-it-shut.mp4';
import modHero from '@/assets/cameras/mod/page/hero.webp';
import modLeft from '@/assets/cameras/mod/page/left.png';
import modRight from '@/assets/cameras/mod/page/right.png';
import modBl from '@/assets/cameras/mod/page/bl.png';
import modBr from '@/assets/cameras/mod/page/br.png';
import modFilmPrint from '@/assets/cameras/mod/page/sec01-film-print.mp4';
import modExploded from '@/assets/cameras/mod/page/sec02-exploded-view.mp4';
import modFourWaysVideo from '@/assets/cameras/mod/page/four-ways-to-create.mp4';
import modDialVideo from '@/assets/cameras/mod/page/dial-in-the-light.mp4';
import i2Hero from '@/assets/cameras/i2/page/hero.webp';
import i2Left from '@/assets/cameras/i2/page/left.png';
import i2Right from '@/assets/cameras/i2/page/right.png';
import i2Bl from '@/assets/cameras/i2/page/bl.png';
import i2Br from '@/assets/cameras/i2/page/br.png';
import i2FilmPrint from '@/assets/cameras/i2/page/sec01-film-print.mp4';
import i2Exploded from '@/assets/cameras/i2/page/sec02-exploded-view.mp4';
import i2FrameVideo from '@/assets/cameras/i2/page/frame-and-settings.mp4';
import i2ControlVideo from '@/assets/cameras/i2/page/take-creative-control.mp4';
import i2ExposureVideo from '@/assets/cameras/i2/page/exposure-in-your-hands.mp4';
import goHero from '@/assets/cameras/go/page/hero.webp';
import goLeft from '@/assets/cameras/go/page/left.png';
import goRight from '@/assets/cameras/go/page/right.png';
import goBl from '@/assets/cameras/go/page/bl.png';
import goBr from '@/assets/cameras/go/page/br.png';
import goFilmPrint from '@/assets/cameras/go/page/sec01-film-print.mp4';
import goCountdownVideo from '@/assets/cameras/go/page/countdown-to-the-shot.mp4';
import goSmallVideo from '@/assets/cameras/go/page/small-enough-to-go.mp4';

/* sub: 줄마다 [글, 'strong'|'muted'] 조각 — Now 히어로의 굵은 글/회색 글 구성과 같다 */
export const CAMERA_CONTENT = {
  'now-plus': {
    /* sec01·sec02 영상 — Now 와 같은 자리·크기에 영상만 교체 */
    filmVideos: { 'one-click': nowPlusFilmPrint, 'inside-instant': nowPlusExploded },
    hero: { photo: nowPlusHero, alt: "Polaroid Now+ Gen 3 사진", title: "앱과 연결되는 폴라로이드는 네 가지로 표현을 넓힙니다.", sub: [[["앱으로 정하는 조리개, 직접 고르는 수동 모드, 멀리서 누르는 셔터", "strong"], [",", "muted"]], [["그리고 ", "muted"], ["색을 바꾸는 렌즈 필터.", "strong"]]] },
    features: {
      left: { key: "app-two-moments", kind: "feature", title: "Two moments. One frame.", desc: "두 번의 셔터로 서로 다른 장면을 한 장의 필름에 담아보세요. 겹쳐지는 두 순간이 만나 평범한 풍경도 새로운 사진으로 완성됩니다.", box: {left: 418, top: 191, w: 384, h: 528}, photoBox: {left: 4, top: 7, w: 375, h: 398}, titleBox: {left: 29.7, top: 411.4, w: 242.3}, descBox: {left: 29.7, top: 457.6, w: 310.9}, photo: nowPlusLeft, video: nowPlusTwoMomentsVideo, videoPosition: "50% 28%", alt: "Two moments. One frame." },
      right: { key: "creative-control", kind: "feature", title: "Take creative control.", desc: "Polaroid 앱에서 조리개와 셔터 속도를 조절해 보세요. 같은 장면도 빛과 움직임을 다르게 담을 수 있습니다.", box: {left: 1117, top: 195, w: 384, h: 528}, photoBox: {left: 0.0, top: 144.1, w: 383.9, h: 383.9}, titleBox: {left: 27.5, top: 30.8, w: 198.3}, descBox: {left: 31.9, top: 78.1, w: 321.9}, photo: nowPlusRight, video: nowPlusCreativeVideo, alt: "Take creative control." },
      /* Figma 의 이 카드("Get in the picture.")는 Now 와 사진·문구가 똑같아서 Now 카드를 그대로 쓴다(NowPage.jsx 의 PAGES) */
      bl: { sameAsNow: 'get-in-picture' },
      br: { key: "iconic-design", kind: "feature", title: "Iconic Polaroid Design.", desc: "둥근 렌즈와 빨간 셔터 버튼, 렌즈 위의 무지개 스트라이프까지. 한눈에 알아볼 수 있는 클래식 폴라로이드 디자인을 담았습니다.", box: {left: 967, top: 729, w: 535, h: 261}, photoBox: {left: 0.0, top: 0.0, w: 275.0, h: 260.7}, titleBox: {left: 290.4, top: 79.2, w: 208.2}, descBox: {left: 290.4, top: 134.2, w: 228.4}, photo: nowPlusBr, video: nowPlusIconicVideo, alt: "Iconic Polaroid Design." },
    },
  },
  'flip': {
    filmVideos: { 'one-click': flipFilmPrint, 'inside-instant': flipExploded },
    hero: { photo: flipHero, alt: "Polaroid Flip 사진", title: "가장 쉽게 찍는 폴라로이드는 네 가지로 완성됩니다.", sub: [[["소리로 재는 초점, 거리마다 다른 네 개의 렌즈, 가장 강한 플래시", "strong"], [",", "muted"]], [["그리고 ", "muted"], ["렌즈를 지키는 덮개.", "strong"]]] },
    features: {
      left: { key: "find-your-focus", kind: "feature", title: "Find your focus.", desc: "소나가 피사체까지의 거리를 재고, 네 개의 렌즈 중 거리에 맞는 렌즈를 선택합니다.", box: {left: 418, top: 191, w: 384, h: 528}, photoBox: {left: 0.0, top: 0.0, w: 383.9, h: 383.9}, titleBox: {left: 31.9, top: 420.2, w: 162.0}, descBox: {left: 33.0, top: 468.6, w: 323.0}, photo: flipLeft, video: flipFocusVideo, alt: "Find your focus." },
      right: { key: "flip-it-shut", kind: "feature", title: "Flip it shut.", desc: "촬영을 마치면, 플립 커버를 닫아 렌즈를 보호할 수 있습니다.", box: {left: 1117, top: 195, w: 384, h: 528}, photoBox: {left: 0.0, top: 141.9, w: 383.9, h: 386.1}, titleBox: {left: 31.9, top: 29.7, w: 113.6}, descBox: {left: 31.9, top: 78.1, w: 321.9}, photo: flipRight, video: flipShutVideo, alt: "Flip it shut." },
      bl: { key: "light-up-the-scene", kind: "feature", title: "Light up the scene.", desc: "피사체와의 거리에 맞춰 플래시의 세기를 조절합니다. 빛이 부족한 장면도 밝게 담아보세요.", box: {left: 418, top: 729, w: 536, h: 261}, photoBox: {left: 0.0, top: 35.2, w: 253.0, h: 225.5}, titleBox: {left: 251.9, top: 91.3, w: 190.6}, descBox: {left: 253.0, top: 138.6, w: 268.0}, photo: flipBl, alt: "Light up the scene." },
      br: { key: "shooting-modes", kind: "feature", title: "Shooting modes\nat a glance.", desc: "카메라에서 셀프타이머와 이중 노출 모드를 바로 선택할 수 있습니다. 내장 디스플레이에서 선택한 모드와 남은 필름 매수를 한눈에 확인하세요.", box: {left: 967, top: 729, w: 535, h: 261}, photoBox: {left: 243.1, top: 53.9, w: 291.5, h: 206.8}, titleBox: {left: 35.2, top: 64.9, w: 165.3}, descBox: {left: 34.1, top: 138.6, w: 219.6}, photo: flipBr, alt: "Shooting modes at a glance." },
    },
  },
  'mod': {
    filmVideos: { 'one-click': modFilmPrint, 'inside-instant': modExploded },
    hero: { photo: modHero, alt: "Polaroid Mod 사진", title: "결과를 직접 만드는 폴라로이드는 네 가지로 완성됩니다.", sub: [[["손으로 정하는 셔터와 조리개, 빛으로 재는 초점, 가장 선명한 렌즈", "strong"], [",", "muted"]], [["그리고 ", "muted"], ["한 장에 겹치는 여러 장면.", "strong"]]] },
    features: {
      left: { key: "four-ways", kind: "feature", title: "Four ways to create.", desc: "두 장면을 한 장의 필름에 겹치고, 밝기 다이얼로 노출을 조절해 보세요. 은은하고 몽환적인 느낌부터 대비가 강한 분위기까지, 같은 장면도 다르게 담을 수 있습니다.", box: {left: 418, top: 191, w: 384, h: 528}, photoBox: {left: 0.0, top: 0.0, w: 383.9, h: 383.9}, titleBox: {left: 28.6, top: 409.2, w: 207.1}, descBox: {left: 29.7, top: 457.6, w: 324.1}, photo: modLeft, video: modFourWaysVideo, alt: "Four ways to create." },
      right: { key: "two-halves", kind: "feature", title: "Two halves. One shot.", desc: "스플릿 샷 액세서리로 필름의 절반씩 노출해 보세요. 서로 다른 두 장면이 한 장의 사진으로 이어집니다.", box: {left: 1117, top: 195, w: 384, h: 528}, photoBox: {left: 96.8, top: 89.1, w: 287.1, h: 423.5}, titleBox: {left: 31.9, top: 29.7, w: 219.2}, descBox: {left: 31.9, top: 78.1, w: 321.9}, photo: modRight, alt: "Two halves. One shot." },
      bl: { key: "dial-in-the-light", kind: "feature", title: "Dial in the light.", desc: "밝기 다이얼을 돌려 사진을 더 밝게 또는 더 어둡게 담아보세요. 같은 장면도 밝기에 따라 다른 분위기로 표현할 수 있습니다.", box: {left: 418, top: 729, w: 536, h: 261}, photoBox: {left: 0.0, top: 0.0, w: 260.7, h: 260.7}, titleBox: {left: 297.0, top: 82.5, w: 159.8}, descBox: {left: 297.0, top: 130.9, w: 215.2}, photo: modBl, video: modDialVideo, alt: "Dial in the light." },
      br: { key: "scan-and-share", kind: "feature", title: "Scan and share.", desc: "Polaroid 앱으로 인화한 사진을 스캔해 휴대폰에 저장하세요. 메시지로 친구에게 보내거나 인스타그램 스토리로 공유할 수 있습니다.", box: {left: 967, top: 729, w: 535, h: 261}, photoBox: {left: 25.3, top: 17.6, w: 133.1, h: 243.1}, titleBox: {left: 200.2, top: 68.2, w: 163.1}, descBox: {left: 199.1, top: 116.6, w: 310.9}, photo: modBr, alt: "Scan and share." },
    },
  },
  'i2': {
    filmVideos: { 'one-click': i2FilmPrint, 'inside-instant': i2Exploded },
    hero: { photo: i2Hero, alt: "Polaroid I-2 사진", title: "실험하는 폴라로이드는 다이얼 하나로 네 가지 사진을 만듭니다.", sub: [[["두 장면을 나누는 분할 촬영, 움직임을 멈추는 모션 프리즈", "strong"], [",", "muted"]], [["두 장면을 겹치는 노출", "strong"], [", 그리고 ", "muted"], ["빛으로 그리는 라이트 페인팅.", "strong"]]] },
    features: {
      left: { key: "frame-and-settings", kind: "feature", title: "Frame and settings at a glance.", desc: "넓고 밝은 뷰파인더로 구도를 잡고, 내장 디스플레이에서 조리개와 셔터 속도, 노출을 한눈에 확인할 수 있습니다.", box: {left: 418, top: 191, w: 384, h: 528}, photoBox: {left: 0.0, top: 0.0, w: 383.9, h: 383.9}, titleBox: {left: 28.6, top: 409.2, w: 312.7}, descBox: {left: 29.7, top: 457.6, w: 331.8}, photo: i2Left, video: i2FrameVideo, alt: "Frame and settings at a glance." },
      right: { key: "creative-control", kind: "feature", title: "Take creative control.", desc: "카메라에서 조리개와 셔터 속도를 직접 조절해 보세요. 배경의 흐림과 움직임을 원하는 대로 표현할 수 있습니다.", box: {left: 1117, top: 195, w: 384, h: 528}, photoBox: {left: 66.0, top: 135.3, w: 239.8, h: 392.7}, titleBox: {left: 31.9, top: 29.7, w: 219.2}, descBox: {left: 31.9, top: 78.1, w: 321.9}, photo: i2Right, video: i2ControlVideo, alt: "Take creative control." },
      bl: { key: "exposure", kind: "feature", title: "Exposure in your hands.", desc: "카메라에서 조리개와 셔터 속도를 직접 조절할 수 있습니다. 배경을 얼마나 흐리게 할지, 움직임을 멈춰 담을지 궤적으로 남길지 원하는 표현에 맞춰 설정해 보세요.", box: {left: 418, top: 729, w: 536, h: 261}, photoBox: {left: 0.6, top: 0.0, w: 260.7, h: 260.7}, titleBox: {left: 287.1, top: 70.4, w: 239.0}, descBox: {left: 287.1, top: 112.2, w: 199.8}, photo: i2Bl, video: i2ExposureVideo, alt: "Exposure in your hands." },
      br: { key: "lidar", kind: "feature", title: "Precision LiDAR Autofocus.", desc: "LiDAR 센서가 레이저로 피사체까지의 거리를 정밀하게 측정합니다. 빛이 부족한 장면에서도 측정한 거리를 바탕으로 자동으로 초점을 맞춥니다.", box: {left: 967, top: 729, w: 535, h: 261}, photoBox: {left: 0.0, top: -17.6, w: 200.2, h: 278.3}, titleBox: {left: 215.6, top: 81.4, w: 273.1}, descBox: {left: 214.5, top: 129.8, w: 279.0}, photo: i2Br, alt: "Precision LiDAR Autofocus." },
    },
  },
  'go': {
    filmVideos: { 'one-click': goFilmPrint },
    hero: { photo: goHero, alt: "Polaroid Go Gen 3 사진", title: "어디든 함께 가는 폴라로이드는 네 가지로 완성됩니다.", sub: [[["주머니에 들어가는 크기, 나를 비추는 셀카 거울, 함께 찍는 셀프타이머", "strong"], [",", "muted"]], [["그리고 ", "muted"], ["두 장면을 겹치는 노출.", "strong"]]] },
    features: {
      left: { key: "countdown", kind: "feature", title: "Countdown to the shot.", desc: "셀프타이머를 켜고 셔터를 눌러보세요. 카운트다운이 끝나기 전에 친구들 옆에 서면, 사진을 찍는 사람도 함께 프레임에 들어갈 수 있습니다.", box: {left: 418, top: 191, w: 384, h: 528}, photoBox: {left: 0.0, top: -8.8, w: 383.9, h: 386.1}, titleBox: {left: 28.6, top: 409.2, w: 233.5}, descBox: {left: 29.7, top: 457.6, w: 329.6}, photo: goLeft, video: goCountdownVideo, alt: "Countdown to the shot." },
      right: { key: "small-enough", kind: "feature", title: "Small enough to go.", desc: "작은 카메라를 가방에 가볍게 챙겨보세요. 산책이나 여행에 만난 장면을 전용 Go 필름에 담을 수 있습니다.", box: {left: 1117, top: 195, w: 384, h: 528}, photoBox: {left: 0.0, top: 144.1, w: 383.9, h: 383.9}, titleBox: {left: 31.9, top: 29.7, w: 199.4}, descBox: {left: 31.9, top: 78.1, w: 321.9}, photo: goRight, video: goSmallVideo, alt: "Small enough to go." },
      bl: { key: "selfie-mirror", kind: "feature", title: "Built-in Selfie Mirror.", desc: "카메라 앞면의 셀피 미러로 얼굴이 어디에 들어오는지 확인해 보세요. 셔터를 누르기 전에 원하는 구도를 잡을 수 있습니다.", box: {left: 418, top: 729, w: 536, h: 261}, photoBox: {left: 0.0, top: 2.2, w: 162.8, h: 250.8}, titleBox: {left: 210.1, top: 82.5, w: 209.3}, descBox: {left: 211.2, top: 129.8, w: 310.9}, photo: goBl, alt: "Built-in Selfie Mirror." },
      br: { key: "small-camera", kind: "feature", title: "Small camera.\nYour color.", desc: "클래식한 화이트와 블랙부터 산뜻한 블루, 틸, 퍼플까지. 손바닥에 쏙 들어오는 Polaroid Go를 좋아하는 색으로 골라보세요.", box: {left: 967, top: 729, w: 535, h: 261}, photoBox: {left: 0.0, top: 0.0, w: 280.5, h: 221.1}, titleBox: {left: 300.3, top: 62.7, w: 148.8}, descBox: {left: 300.3, top: 130.9, w: 194.3}, photo: goBr, alt: "Small camera. Your color." },
    },
  },
};
