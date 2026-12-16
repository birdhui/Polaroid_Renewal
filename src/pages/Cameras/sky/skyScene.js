/*
 * Cameras 메인(/cameras) — 하늘 스크롤 장면
 *
 * 구조 (레퍼런스 thetinypod.com 처럼 "화면 고정 + 스크롤 진행률"):
 *   .track(세로로 긴 구간) 안에 .stage(화면 한 장, sticky)가 고정되고,
 *   스크롤 위치(u, 단위 vh)에 따라 배경 · 3D 카메라 · 3D 필름 · 문구 · 카드가 바뀐다.
 *
 * 장면 순서 (u = 스크롤한 거리, 화면 높이 100 = 1장)
 *   A    0 ~  70  밤구름 + "Say hello to your Polaroid."  (= 렌즈 안에 비친 구름)
 *   B   25 ~ 330  렌즈가 작아지며(카메라가 뒤로 빠지며) 회전 → "Take a moment… / Make it yours." 에 맞춰 회전이 느려지며 멈춤
 *   C  330 ~ 540  카메라가 회전하며 오른쪽으로, 왼쪽에 문구 · 위에 필름 2장
 *                  C 문구가 뜨면 태양이 왼쪽 아래에서 아치를 그리며 오른쪽으로 이동해 E 에서 오른쪽 위에 이른다
 *   D  540 ~ 700  같은 하늘 배경에서 아래로 스크롤되듯 E 로 이어짐
 *   E  660 ~1080  모델 소개: 아래로 스크롤 → 카드 6개가 좌우로 넘어가고, 3D 필름이 위에서 내려옴
 *   F 1065 ~1225  하늘 배경 아래로 이어진 구름 바다로 스크롤되듯 내려감 (두 배경의 구름이 겹쳐 이어짐)
 *   G 1170 ~1225  구름 바다 + 가운데 문구, 떠 있는 필름
 *      1225 ~1425  문구는 가운데 그대로, 긴 하늘 배경만 올라가며 하늘 한 화면이 지나감 (G 가 자리 잡자마자 바로)
 *   H 1385 ~1425  마지막 하늘에 닿으며 아래에서 잔디 언덕이 올라옴 (문구는 옅어지며 사라짐) → 언덕 위 3D 카메라 · 잔디가 마우스를 따라 움직임 → 이후 푸터 (hillScene.js)
 *
 * 3D: three 로 카메라(polaroid-now.glb, 사용자 제공 .blend 에서 내보냄)와 필름(polaroid-film.glb, Blender 로 제작)을 그린다.
 *     배경(하늘 · 구름 · 잔디)은 Figma 이미지 레이어(DOM)이고, 캔버스는 투명하게 그 위에 얹는다.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createHill } from './hillScene.js';

/** 스크롤 구간 전체 길이 (vh) */
/*
 * 렌즈를 빠져나와 카메라가 돌아 B 자리에 서는 구간(u 20~ARRIVE)은 스크롤을 SPIN_SLOW 배 길게 받아 천천히 돌게 함.
 * 아래 장면 시점들은 모두 "늘리기 전" 타임라인 기준이고, 실제 스크롤 위치는 그만큼 뒤로 밀림 (mapU 참고).
 */
/** 카메라가 B 자리(가운데, "Take a moment… / Make it yours" 사이)에 도착하는 시점 — 위치 · 회전이 함께 끝남 */
const ARRIVE = 190;
const SPIN_A = 20;
const SPIN_B = ARRIVE; // 도착 이후(문구가 나오는 구간)는 늘리지 않음
const SPIN_SLOW = 2.2;
const SPIN_EXTRA = (SPIN_B - SPIN_A) * (SPIN_SLOW - 1);
/** 실제 스크롤 위치(vh) → 장면 타임라인 */
const mapU = (r) => (r < SPIN_A ? r : r < SPIN_A + (SPIN_B - SPIN_A) * SPIN_SLOW ? SPIN_A + (r - SPIN_A) / SPIN_SLOW : r - SPIN_EXTRA);
/** 스크롤 구간 전체 길이 (vh) */
/*
 * 흰 배경 (레퍼런스 thetinypod 처럼): B 구름 장면에서 카메라가 돌기 시작하면 흰 배경이 아래에서 위로 밀려 올라와 하늘을 덮고,
 * 카메라 소개(C)부터 footer 전까지 흰 배경 위에서 이어짐 → 아래쪽 구름 바다 · 잔디 언덕 장면은 쓰지 않음 (코드는 남겨 둠)
 */
const WHITE_BG = true;
const WHITE_IN = [340, 430]; // 흰 배경이 C 문구와 함께 아래 → 위로 올라오는 구간 (카메라가 B → C 로 돌기 시작 ~ C 장면)
/** 스크롤 구간이 끝나는 시점 — 흰 배경: 카드 구간(E)이 끝나면 바로 끝나 푸터로 이어짐
 *  (구름 바다 · 잔디 언덕을 쓸 때는 잔디 언덕이 다 올라오는 1425) */
const SCENE_END = WHITE_BG ? 1060 : 1425;
export const TOTAL = SCENE_END + SPIN_EXTRA;

/*
 * G 이후 긴 하늘 배경(bg-sky-tall.webp): G 하늘 → 하늘 한 화면(같은 하늘 이미지) → 잔디 언덕 장면의 하늘,
 * 세 화면 높이를 이음매 색을 맞춰 세로로 이어 붙인 그림(이미지 1790×879 ×3). 문구는 그대로 두고 이 배경만 스크롤과 같은 속도로 올라가며,
 * 마지막 한 장에 닿을 때 아래에서 잔디 언덕이 같이 올라옴.
 */
const SKY_W = 1790;
const SKY_H = 879; // 한 화면(타일) 높이 (이미지 px)
const SKY_TILES = 3;
// 위쪽 하늘 배경(bg-dawn · bg-day, 같은 구름) 크기와 구름띠가 본격적으로 덮이기 시작하는 높이 (그림 높이 비율)
const SKY_IMG_W = 1672;
const SKY_IMG_H = 941;
const CLOUD_TOP = 0.765;
// 긴 하늘이 2 타일 올라가는 구간 (구름 바다 · 잔디 언덕을 쓸 때) — 장면 끝(SCENE_END)과 따로 고정해야
//  흰 배경에서 장면 끝이 1225 보다 앞이어도 구간이 거꾸로 되어 위쪽 하늘이 화면 밖으로 밀려나지 않음
const SKY_SCROLL = [1225, 1425];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// 렌즈 속 hero 가 보이는 구간: 렌즈 유리 반지름 / 화면 반대각선 이 [0] 이하로 작아지면 옅어지기 시작해 [1] 에서 다 사라짐
const LENS_HERO = [0.15, 0.09];
const seg = (u, a, b) => clamp((u - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eo3 = (t) => 1 - Math.pow(1 - t, 3);
const eo4 = (t) => 1 - Math.pow(1 - t, 4);
const D2R = Math.PI / 180;
/** 들어오고(a→b) 나가는(c→d) 불투명도 */
const inOut = (u, a, b, c, d) => Math.min(eio(seg(u, a, b)), 1 - eio(seg(u, c, d)));

const FOV = 30;
const TAN = Math.tan((FOV / 2) * D2R);
const CAM_W = 0.1128; // 카메라 실제 폭 (m)
const FILM_W = 0.088; // 필름 실제 폭 (m)

/*
 * 필름 배치 — Figma camera-main_ 의 필름 위치(1920×1080 기준, 가운데 좌표)를 따름.
 *  w: 화면에서의 폭(px), rz: 화면 기울기(도), ry/rx: 3D 기울기, p: 사진(0 아이들 / 1 아빠와 아기), sec: 장면
 *  portrait: 세로 화면(모바일)용 위치 (900 폭 기준)
 */
// 필름마다 다른 사진(p: CamerasPage 의 FILM_PHOTOS 순서, Figma "이미지 제작2") — 같은 화면에 같은 사진이 두 번 나오지 않음
//   필름은 카메라 소개(C) 위쪽 2장만 (모델 소개 · '같은 하루에도~' 섹션에는 없음)
const FILMS = [
  // (지금은 떠 있는 필름 없음 — 필요하면 { sec: 'C' | 'E' | 'G', x, y, w, rz, ry, rx, p, sp, px, py } 를 추가)
];

export function initSkyScene(root, { cameraUrl, filmUrl, photoUrls, heroUrl, nightUrl, hillUrl, hillCameraUrl }) {
  const $ = (s) => root.querySelector(s);
  const track = $('.track');
  const stage = $('.stage');
  const canvas = $('canvas.gl');
  const sun = $('.sun');
  const seam = $('.seam');
  const glow = $('.glow');
  const hillFade = $('.hillFade');
  const white = $('.white');
  const camShadow = $('.camShadow');
  // 공통 헤더(GNB): hero · "Take a moment… / Make it yours" 구간은 어두운 하늘이라 흰 글자로
  //   (SiteHeader 가 배경 밝기를 자동으로 읽지만, 이 페이지 배경은 클릭을 막지 않게 해 두어 밝은 바탕으로 읽힘 → data-history-theme 로 직접 지정)
  const gnb = document.querySelector('header');
  let gnbDark = null;
  let heroTop = true; // 렌즈 속 밤하늘(hero)이 아직 GNB 자리까지 덮고 있는지 → GNB 흰 글자
  const sunRays = $('.sun .rays');
  const lens = $('.lens');
  const fog = $('.fog');
  const bg = {
    skyA: $('.bg.skyA'),
    skyB: $('.bg.skyB'),
    sea: $('.bg.sea'),
    hill: $('.bg.hill'),
  };
  const tx = {
    a: $('.t-a'),
    bl: $('.t-bl'),
    br: $('.t-br'),
    c: $('.t-c'),
    e: $('.t-e'),
    g: $('.t-g'),
  };
  const rail = $('.rail');
  const cards = [...root.querySelectorAll('.card')];
  const dots = [...root.querySelectorAll('.dots button')];
  const cardsWrap = $('.cards');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 화면 크기 · 디자인 좌표 ---------- */
  let vw = 0;
  let vh = 0;
  let s = 1;
  let cs = 1;
  let portrait = false;
  let tileH = 1;
  let ovPct = 24; // 위 하늘 · 아래 긴 하늘이 겹치는 높이 (화면 %) — measure 에서 구름띠 높이로 계산
  let eShift = 1;
  // 카드 줄이 움직이기 전(이동 0) 각 카드 가운데 · 점 표시 가운데의 화면 x (px)
  const cardC0 = [0, 1, 2, 3, 4, 5];
  let dotsX = 0;
  let cardGeoDirty = true;
  const measureCards = () => {
    const wrapLeft = cardsWrap.getBoundingClientRect().left; // 위아래로만 움직이므로 가로 위치는 그대로
    cards.forEach((c, i) => {
      cardC0[i] = wrapLeft + c.offsetLeft + c.offsetWidth / 2;
    });
    // 카드가 멈추는 기준 x: 가로 화면은 점 표시 위, 세로 화면(반응형)은 처음 Now 카드 자리 — 카드가 차례로 그 자리에 와서 온전히 보임
    dotsX = portrait ? cardC0[0] : stage.getBoundingClientRect().left + vw / 2 - 91 * s + 55; // 카드가 멈추는 자리는 예전 그대로(예전 점 표시 가운데) — 번호 인디케이터는 폭이 바뀌어 기준으로 쓰지 않음
    cardGeoDirty = false;
  };
  let dotLock = null; // { i: 누른 점, u: 도착할 장면 위치, until: 안전 시간 }
  let trackTop = 0;
  const measure = () => {
    cardGeoDirty = true;
    vw = stage.clientWidth;
    vh = stage.clientHeight;
    portrait = vw / vh < 0.9;
    s = portrait ? vw / 900 : Math.min(vw / 1920, vh / 1080);
    cs = s * (portrait ? 1.5 : 1); // 카드 배율 (세로 화면은 크게)
    stage.style.setProperty('--s', `${s}px`);
    stage.style.setProperty('--cs', `${cs}px`);
    trackTop = track.getBoundingClientRect().top + window.scrollY;
    renderer.setSize(vw, vh, false);
    cam.aspect = vw / vh;
    cam.updateProjectionMatrix();
    hill.resize(vw, vh);
    // 긴 하늘: 한 타일이 화면을 cover 로 덮는 크기
    const sc = Math.max(vw / SKY_W, vh / SKY_H);
    tileH = SKY_H * sc;
    Object.assign(bg.sea.style, {
      width: `${SKY_W * sc}px`,
      height: `${SKY_H * SKY_TILES * sc}px`,
      left: `${(vw - SKY_W * sc) / 2}px`,
    });
    // 두 배경이 겹치는 높이 = 위 하늘 배경에서 구름띠가 화면에 차지하는 높이 (구름 위 맑은 하늘은 흐려지지 않게)
    //  하늘 배경은 화면을 cover 로 덮고 가운데 정렬 → 구름띠 윗선의 화면 위치를 계산
    const iw = bg.skyB.naturalWidth || SKY_IMG_W;
    const ih = bg.skyB.naturalHeight || SKY_IMG_H;
    const hd = ih * Math.max(vw / iw, vh / ih);
    const cloudY = (vh - hd) / 2 + CLOUD_TOP * hd;
    ovPct = Math.min(40, Math.max(12, ((vh - cloudY) / vh) * 100));
    const ovPx = (ovPct / 100) * vh;
    seam.style.height = `${(ovPx * 1.2).toFixed(1)}px`; // 이음매 안개도 구름띠 범위 안에서만
    // 아래 긴 하늘은 겹치는 구간 위쪽에서 서서히 나타나 3/4 지점에서 완전히 덮음
    //  (끝에서야 다 덮으면 위 그림의 밝은 구름 아랫부분이 위 그림 끝줄에서 끊겨 보임)
    const m = `linear-gradient(to bottom, transparent 0px, rgb(0 0 0 / .12) ${ovPx * 0.2}px, rgb(0 0 0 / .45) ${ovPx * 0.4}px, rgb(0 0 0 / .8) ${ovPx * 0.6}px, #000 ${ovPx * 0.75}px)`;
    bg.sea.style.webkitMaskImage = m;
    bg.sea.style.maskImage = m;
    sizeSky();
  };
  /** 디자인 좌표(1920×1080, 세로 화면은 900 폭 · 가운데 기준) → 화면 px */
  const sx = (x) => (portrait ? vw / 2 + x * s : vw / 2 + (x - 960) * s);
  const sy = (y) => (portrait ? vh / 2 + y * s : vh / 2 + (y - 540) * s);
  /** 화면 px 위치 · 원하는 폭(px)에 물체가 보이도록 하는 3D 위치 */
  const place = (obj, screenX, screenY, widthPx, realW) => {
    const dist = (realW * vh) / (Math.max(1, widthPx) * 2 * TAN);
    const k = (2 * dist * TAN) / vh;
    obj.position.set((screenX - vw / 2) * k, -(screenY - vh / 2) * k, -dist);
    return dist;
  };

  /* ---------- three ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.0008, 50);
  scene.add(new THREE.HemisphereLight(0xe4edff, 0x9a8f80, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(0.6, 1.0, 1.2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe6ff, 0.9);
  rim.position.set(-1, 0.3, -0.6);
  scene.add(rim);

  // 마지막 장면: 잔디 언덕 위 카메라 (따로 그린 뒤 그 위에 이 장면을 겹침)
  const hill = createHill({ renderer, imgUrl: hillUrl, modelUrl: hillCameraUrl, onReady: () => kick() });
  let hillOn = false;
  let hillShift = 0;

  // 카메라: camGroup(위치 · 회전) → offset(회전 중심 맞춤) → 모델
  const camGroup = new THREE.Group();
  const offset = new THREE.Group();
  camGroup.add(offset);
  camGroup.visible = false;
  scene.add(camGroup);
  const lensC = new THREE.Vector3(); // 렌즈 유리 가운데 (모델 좌표)
  const bodyC = new THREE.Vector3(); // 몸체 가운데
  let lensR = 0.0108; // 렌즈 유리 반지름 (m)
  let camReady = false;
  let lensDisc = null;
  const lensW = new THREE.Vector3();
  const camBox = new THREE.Box3(); // 카메라 그림자 자리 계산용
  const boxP = new THREE.Vector3();
  const ROLL0 = -Math.PI * 0.9; // 처음 렌즈 접사 때 카메라가 굴러(roll) 있는 각도
  const LENS_FILL = 0.62; // 처음 렌즈 유리 반지름 = 화면 대각선 × 이 값 (화면을 다 덮음)
  /*
   * 하늘 (hero · "Take a moment…" 장면 배경): Blender 로 렌더한 360° 하늘 파노라마(흰 뭉게구름이 떠 있는 파란 하늘)를
   * 화면 크기 캔버스에 잘라 그린다.
   *  · 옆으로 천천히 흘려 구름이 움직이는 하늘 (360° 라 끝과 처음이 이어져 끊김 없음)
   *  · 렌즈 속 hero 는 따로 그리지 않고, 3D 렌즈 유리 자리를 투명하게 뚫어 이 하늘이 비쳐 보이게 함 (캔버스 한 장 · 텍스처 업로드 없음)
   *    렌즈 원 안에는 어두운 렌즈 유리에 비친 밤하늘(Blender 로 렌더한 어두운 구름 하늘 파노라마)을 깨끗하게 그림 (대각선 반사광 없음)
   *    (레퍼런스 thetinypod 처럼 처음은 어둡고 실제 같은 구름)
   * 캔버스는 화면 크기(최대 2배 밀도)로만 그리고, 가만히 있을 땐 30fps 로만 다시 그려 가볍게.
   */
  const skyCv = bg.skyA;
  const skyCtx = skyCv.getContext('2d', { alpha: false });
  const pano = new Image();
  pano.decoding = 'async';
  pano.onload = () => {
    skyKey = '';
    kick();
  };
  pano.src = heroUrl;
  const night = new Image(); // 렌즈 속 밤하늘 (57°~8° 와 비슷한 58°~8°)
  night.decoding = 'async';
  night.onload = () => {
    skyKey = '';
    kick();
  };
  night.src = nightUrl;
  const NIGHT_TOP = 58;
  const NIGHT_DEG = 50;
  // 낮 하늘: takram three-clouds(MIT, WebGL 물리 기반 볼류메트릭 구름)로 렌더한 360° 하늘 파노라마 — 하늘을 올려다본 모습(하늘에 떠 있는 구름).
  //   낮은 적운층(아랫면이 어두운 구름)보다 높은 2.6km 에서 위쪽(5°~57°)만 찍어, 화면엔 햇빛을 받은 높은 구름만 보임 → 어두운 먹구름 없음
  //   이미지만 흘려 보내므로 실시간 부하 없음
  const PANO_TOP = 57; // 파노라마 맨 위 위도 (°)
  const PANO_DEG = 52; // 파노라마 세로 범위 (57° ~ 5°)
  const VIEW_DEG = 45; // 화면 세로에 보이는 범위 (°)
  const SKY_SPEED = 0.006; // 구름이 흐르는 속도 (파노라마 px / ms)
  let skyKey = '';
  let skyDrawnAt = -1;
  const LOOK = 34.5; // 낮 하늘: 화면 가운데 위도 (57° ~ 12° 가 보임 — 올려다본 하늘)
  const NIGHT_LOOK = 34.5; // 렌즈 속 밤하늘: 화면 가운데 위도 (그대로)
  const DAY_START = 0.02; // 낮 하늘이 처음 보이는 방위 (파노라마 폭 비율) — 해를 등진 쪽(구름이 가장 하얗게 빛남)
  /*
   * 파노라마를 끝없이 이어 그리기 — 이음매가 안 보이고, 렉이 없게
   * - 전: 파노라마 끝과 처음 두 조각을 화면에 따로 늘려 그려서, 두 조각이 만나는 소수점 위치의 화소가 양쪽에서 반씩만 칠해져
   *   반투명한 세로 줄이 생겼음. 또 가로 1만 px 넘는 사진 한 장을 그대로 그려, 그래픽카드가 한 번에 올릴 수 있는 크기
   *   (보통 8192 · 16384px)를 넘는 노트북에서는 느린 경로로 그려질 수 있었음.
   * - 지금: 불러온 뒤 가로 2048px 조각(ImageBitmap)으로 미리 잘라 두는데, 각 조각 오른쪽에 다음 조각 앞부분 OVERLAP px 를 덧붙이고
   *   마지막 조각엔 파노라마 처음 부분을 덧붙인다. 화면에는 보이는 조각(2~3장)만 그리고, 조각끼리 겹쳐 그려지므로 이음매 화소가
   *   늘 완전히 칠해진다 → 세로 줄 없음. 그리는 횟수는 전과 같다 (프레임마다 따로 복사하는 일 없음).
   *   조각이 준비되기 전(불러온 직후 잠깐)에는 전처럼 원본에서 두 조각으로 그린다.
   */
  const TILE = 2048;
  const OVERLAP = 4;
  const tiles = new Map();
  const prepareTiles = (img) => {
    if (tiles.has(img) || typeof createImageBitmap !== 'function') return;
    tiles.set(img, null);
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const jobs = [];
    for (let x = 0; x < iw; x += TILE) {
      const w = Math.min(TILE, iw - x);
      const c = document.createElement('canvas');
      c.width = w + OVERLAP;
      c.height = ih;
      const cctx = c.getContext('2d');
      const own = Math.min(w + OVERLAP, iw - x);
      cctx.drawImage(img, x, 0, own, ih, 0, 0, own, ih);
      if (own < w + OVERLAP) cctx.drawImage(img, 0, 0, w + OVERLAP - own, ih, own, 0, w + OVERLAP - own, ih); // 파노라마 처음 부분을 이어 붙임
      jobs.push(createImageBitmap(c).then((bmp) => ({ x, w, bmp })));
    }
    Promise.all(jobs)
      .then((list) => {
        tiles.set(img, list);
        skyKey = '';
        kick();
      })
      .catch(() => {});
  };
  const drawWrapped = (img, sx, sy, sw, sh, dw, dh) => {
    prepareTiles(img);
    const iw = img.naturalWidth;
    const list = tiles.get(img);
    if (!list) {
      const w1 = Math.min(sw, iw - sx);
      skyCtx.drawImage(img, sx, sy, w1, sh, 0, 0, (w1 / sw) * dw, dh);
      if (w1 < sw) skyCtx.drawImage(img, 0, sy, sw - w1, sh, (w1 / sw) * dw, 0, ((sw - w1) / sw) * dw, dh);
      return;
    }
    const k = dw / sw;
    for (let lap = 0; lap < 2; lap += 1) {
      const base = lap * iw; // 화면이 파노라마 끝을 넘으면 처음 조각들을 한 바퀴 뒤 자리에 다시 그림
      for (const t of list) {
        const tx = t.x + base;
        if (tx + t.w + OVERLAP <= sx || tx >= sx + sw) continue;
        skyCtx.drawImage(t.bmp, 0, sy, t.w + OVERLAP, sh, (tx - sx) * k, 0, (t.w + OVERLAP) * k, dh);
      }
    }
  };
  const drawSky = (time, lens) => {
    if (!pano.complete || !pano.naturalWidth) return;
    const t = reduce ? 0 : time;
    const look = LOOK;
    const zoom = 1;
    const key = lens ? `${lens.x.toFixed(1)}|${lens.y.toFixed(1)}|${lens.r.toFixed(1)}|${lens.k.toFixed(3)}|${skyCv.width}` : `-|${skyCv.width}`;
    if (key === skyKey && skyDrawnAt >= 0 && t - skyDrawnAt < 33) return; // 스크롤이 멈춰 있으면 30fps 로만
    skyKey = key;
    skyDrawnAt = t;
    const W = skyCv.width;
    const H = skyCv.height;
    const pw = pano.naturalWidth;
    const ph = pano.naturalHeight;
    const ppd = ph / PANO_DEG;
    const wh = (VIEW_DEG * ppd) / zoom; // 화면에 담기는 파노라마 높이 (px)
    const ww = (wh * W) / H;
    const cy = (PANO_TOP - look) * ppd; // 화면 가운데의 파노라마 y
    const y0 = clamp(cy - wh / 2, 0, ph - wh);
    const drift = t * SKY_SPEED;
    let x0 = (pw * DAY_START + drift - ww / 2) % pw;
    if (x0 < 0) x0 += pw;
    drawWrapped(pano, x0, y0, ww, wh, W, H);
    // 렌즈 원 안: 어두운 렌즈 유리에 비친 밤하늘 + 가장자리만 살짝 어둡게
    if (lens && lens.k > 0.001) {
      const q = W / vw; // 캔버스 px / CSS px
      const x = lens.x * q;
      const y = lens.y * q;
      const r = lens.r * q;
      skyCtx.save();
      skyCtx.beginPath();
      skyCtx.arc(x, y, r, 0, Math.PI * 2);
      skyCtx.clip();
      skyCtx.globalAlpha = lens.k;
      if (night.complete && night.naturalWidth) {
        // 밤하늘: 낮 하늘과 같은 자리 · 같은 속도로 흐름
        const nw = night.naturalWidth;
        const nppd = night.naturalHeight / NIGHT_DEG;
        const nh = VIEW_DEG * nppd;
        const nww = (nh * W) / H;
        const ny0 = clamp((NIGHT_TOP - NIGHT_LOOK) * nppd - nh / 2, 0, night.naturalHeight - nh);
        let nx0 = (((pw * 0.4 + drift - ww / 2) / pw) * nw) % nw; // 밤하늘은 예전 그대로의 자리에서 같은 속도로 흐름
        if (nx0 < 0) nx0 += nw;
        drawWrapped(night, nx0, ny0, nww, nh, W, H);
      } else {
        skyCtx.fillStyle = 'rgba(6, 10, 32, 0.8)';
        skyCtx.fillRect(0, 0, W, H);
      }
      const vg = skyCtx.createRadialGradient(x, y, r * 0.35, x, y, r);
      vg.addColorStop(0, 'rgba(4, 6, 20, 0)');
      vg.addColorStop(1, 'rgba(4, 6, 20, 0.45)');
      skyCtx.fillStyle = vg;
      skyCtx.fillRect(0, 0, W, H);
      skyCtx.restore();
    }
  };
  const sizeSky = () => {
    const k = Math.min(2, window.devicePixelRatio || 1); // 화면 밀도 그대로(최대 2배) — 전: 1.25배로 그려 늘려 보여 구름이 뭉개지고 계단처럼 보였음
    const W = Math.round(vw * k);
    const H = Math.round(vh * k);
    if (skyCv.width !== W || skyCv.height !== H) {
      skyCv.width = W;
      skyCv.height = H;
      skyCtx.imageSmoothingQuality = 'high';
      skyKey = '';
    }
  };
  /*
   * 렌즈 속 hero: 렌즈 유리 자리의 3D 그림을 지워(투명) 뒤의 하늘 캔버스가 보이게 함.
   * uOpacity 1 → 완전히 뚫림(하늘만), 0 → 실제 렌즈 유리. 몸체에 가려지는 부분은 그대로 (깊이 검사).
   */
  const lensUni = { uOpacity: { value: 1 } };
  const lensMat = new THREE.ShaderMaterial({
    uniforms: lensUni,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uOpacity; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, uOpacity); }',
  });

  /*
   * 정면 플래시: 랜딩(메인) 카메라와 같은 방법 — Blender 의 프레넬 렌즈(동심원 홈) + 알루미늄 반사판 셰이더는 glTF 로 옮겨지지 않아
   * 평면처럼(비어 보이게) 나오므로, 랜딩에서 구워 둔 텍스처(public/assets/landing-camera/flash-*.webp)를 커버에 입힌다.
   */
  const flashTex = ['map', 'normal', 'mr'].map((k, i) => {
    const t = new THREE.TextureLoader().load(`/assets/landing-camera/flash-${k}.webp`, () => kick());
    t.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    return t;
  });
  const setupFlash = (model) => {
    let cover = null;
    model.traverse((o) => {
      if (o.isMesh && /Fresnel_Cover/i.test(o.name + (o.material && o.material.name))) cover = o;
    });
    if (!cover) return;
    model.updateMatrixWorld(true);
    const toModel = new THREE.Matrix4().copy(model.matrixWorld).invert().multiply(cover.matrixWorld);
    const g = cover.geometry.clone(); // 양자화된 좌표 → 아래 uv 계산용으로 따로
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    const pts = [];
    const bb = new THREE.Box3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toModel);
      pts.push(v.x, v.y);
      bb.expandByPoint(v);
    }
    const c = bb.getCenter(new THREE.Vector3());
    const sz = bb.getSize(new THREE.Vector3());
    const rad = Math.max(sz.x, sz.y) / 2;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = ((pts[i * 2] - c.x) / rad) * 0.5 + 0.5;
      uv[i * 2 + 1] = ((pts[i * 2 + 1] - c.y) / rad) * 0.5 + 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    cover.geometry = g;
    cover.material = new THREE.MeshPhysicalMaterial({
      map: flashTex[0], normalMap: flashTex[1], normalScale: new THREE.Vector2(1, 1),
      metalnessMap: flashTex[2], roughnessMap: flashTex[2], metalness: 1, roughness: 1,
      clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 1.6,
    });
    // 커버 뒤 부품은 텍스처에 구워 넣었으므로 숨김 (겹쳐 깜빡이지 않게)
    model.traverse((o) => {
      if (o.isMesh && /Flash_Cup|Flash_Reflector|Reflective_?Foil|SilverBacking/i.test(o.name)) o.visible = false;
    });
    // 필름 토출구 위 'i-Type FILM' 양각 글자 — 웹에서는 작은 네모 돌기 여러 개로 보여 숨김 (메인 페이지 카메라와 같게)
    model.traverse((o) => {
      if (/Tray_Text_iType/i.test(o.name)) o.visible = false;
    });
  };

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    cameraUrl,
    (gltf) => {
      const model = gltf.scene;
      model.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        const name = m?.name || '';
        if (name === 'Lens_Photo_MulticoatedGlass') {
          o.material = new THREE.MeshPhysicalMaterial({
            color: 0x18272c, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.6,
            clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8, depthWrite: false,
          });
        } else if (name === 'Lens_Photo_InternalBlueGlass') {
          o.material = new THREE.MeshStandardMaterial({ color: 0x08303a, roughness: 0.12, metalness: 0.4 });
        } else if (m && 'transmission' in m && m.transmission > 0) {
          m.transmission = 0; // 투명 캔버스 위라 굴절 패스 대신 반투명으로
          m.transparent = true;
          m.opacity = 0.5;
        }
      });
      setupFlash(model);
      const box = new THREE.Box3().setFromObject(model);
      box.getCenter(bodyC);
      const glass = model.getObjectByName('Front_Lens_Glass');
      if (glass) {
        const gb = new THREE.Box3().setFromObject(glass);
        gb.getCenter(lensC);
        lensC.z = gb.max.z;
        lensR = (gb.max.x - gb.min.x) / 2;
      } else lensC.set(bodyC.x, bodyC.y, box.max.z);
      offset.add(model);
      // 렌즈 유리 위에 hero 이미지를 붙인 원판 — 카메라와 같이 움직이고 회전하며, 몸체에 가려진다
      lensDisc = new THREE.Mesh(new THREE.CircleGeometry(lensR, 96), lensMat);
      lensDisc.position.set(lensC.x, lensC.y, lensC.z + 0.00005);
      lensDisc.renderOrder = 2;
      offset.add(lensDisc);
      camReady = true;
      camGroup.visible = true;
      kick();
    },
    undefined,
    () => {},
  );

  // 필름
  const films = [];
  const texLoader = new THREE.TextureLoader();
  const usedPhotos = new Set(FILMS.map((c) => c.p)); // 실제로 쓰는 사진만 불러옴
  const photos = photoUrls.map((url, i) => {
    if (!usedPhotos.has(i)) return null;
    const t = texLoader.load(url, () => kick());
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = 4;
    return t;
  });
  if (FILMS.length) loader.load(filmUrl, (gltf) => {
    FILMS.forEach((cfg, i) => {
      const g = new THREE.Group();
      const inner = gltf.scene.clone(true);
      inner.rotation.x = Math.PI / 2; // Blender(Z 위) → 화면을 바라보게
      inner.traverse((o) => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        if (o.material.name === 'Film_Photo') {
          o.material.map = photos[cfg.p];
          o.material.roughness = 0.22;
          o.material.polygonOffset = true; // 테두리 면과 겹쳐 깜빡이지 않게
          o.material.polygonOffsetFactor = -2;
          o.material.polygonOffsetUnits = -2;
          o.material.needsUpdate = true;
        }
      });
      g.add(inner);
      g.visible = false;
      scene.add(g);
      films.push({ g, cfg, phase: i * 1.7 });
    });
    kick();
  });

  /* ---------- 스크롤 → u ---------- */
  let tu = 0; // 목표
  let cu = 0; // 부드럽게 따라가는 현재 값
  const readScroll = () => {
    tu = clamp(((window.scrollY - trackTop) / vh) * 100, 0, TOTAL);
  };

  /* ---------- 장면 적용 ---------- */
  const setOp = (el, v) => {
    el.style.opacity = v.toFixed(3);
    el.style.visibility = v < 0.002 ? 'hidden' : 'visible';
  };
  let activeCard = -1;

  const apply = (u, time) => {
    /* 배경 */
    // 렌즈를 통해 나온 장면(B)부터 카메라 소개(C) · 모델 소개(E)까지 같은 하늘 배경 하나로 끊김 없이 이어짐
    // C → E: 같은 하늘 배경 그대로, 내용만 아래로 스크롤되듯 이어짐 (번쩍임 · 끊김 없음)
    // E → G: 하늘 배경 아래에 구름 바다 배경이 이어 붙어 있어, 한 화면 아래로 스크롤되듯 내려감 (번쩍임 없음)
    //   하늘 배경 아래쪽 구름띠와 구름 바다 위쪽 구름을 OV 만큼 겹쳐 서서히 섞고, 그 이음매에 옅은 구름 안개를 얹어 한 덩어리로 보이게 함
    const pF = seg(u, 1065, 1225);
    const scr2 = pF * pF * (3 - 2 * pF); // 0 → 1
    const OV = ovPct; // 두 배경이 겹치는 높이 (%) — 화면에서 구름띠가 차지하는 높이 (resize 에서 계산)
    // G → H: 문구는 가운데 그대로, 긴 하늘 배경만 스크롤과 같은 속도로 올라감 → 오른쪽 구름 · 왼쪽 구름이 차례로 지나가고
    //   마지막 원본 하늘에 닿을 때 아래에서 잔디 언덕이 같이 올라옴 (하늘 · 구름이 한 장으로 이어져 끊김 없음)
    const skyOff = seg(u, SKY_SCROLL[0], SKY_SCROLL[1]) * (SKY_TILES - 1) * tileH; // 긴 하늘이 올라간 거리 (px)
    const skyY = -scr2 * (100 - OV) - (skyOff / vh) * 100; // 위쪽 새벽/낮 하늘 배경 위치 (%)
    setOp(bg.skyA, 1); // 구름 바다 위쪽 이음매 뒤에 남겨 비지 않게
    bg.skyA.style.transform = `translateY(${skyY.toFixed(2)}%)`;
    // 해 뜨기 전(새벽 하늘) → 해가 떠오를수록 같은 구름의 밝은 하늘로 (해가 가장 높이 오를 때 다 밝아지고 그대로 유지)
    const tSun = seg(u, 430, 700); // 해의 아치 진행 (아래 태양과 같은 값)
    const dayV = eio(seg(u, 400, 430 + 270 * 0.55));
    setOp(bg.skyB, WHITE_BG ? 0 : dayV); // 흰 배경을 쓸 땐 하늘 → 흰 배경으로 바로 넘어감
    bg.skyB.style.transform = bg.skyA.style.transform;
    setOp(bg.sea, seg(u, 1065, 1095)); // H 에서도 잔디 언덕 위쪽 이음매 뒤에 남김
    bg.sea.style.transform = `translateY(${((1 - scr2) * (1 - OV / 100) * vh + (vh - tileH) / 2 - skyOff).toFixed(1)}px)`;
    setOp(seam, skyOff > vh ? 0 : seg(u, 1065, 1095));
    seam.style.transform = `translateY(${(((100 - OV) * (1 - scr2) + OV * 0.6) * vh) / 100 - skyOff}px) translateY(-50%)`; // 안개 가운데 = 아래 하늘이 거의 다 덮는 곳
    hillShift = Math.max(0, (SKY_TILES - 1) * tileH - skyOff); // 잔디 언덕이 아직 아래로 내려가 있는 만큼 (px) — 긴 하늘과 같은 속도
    hillOn = !WHITE_BG && hillShift < vh; // 흰 배경에서는 잔디 언덕을 그리지 않음
    setOp(bg.hill, hillOn ? 1 : 0);
    // 잔디 아래쪽을 푸터 색으로 서서히 이어줌 (잔디 언덕과 같이 아래에서 올라옴)
    setOp(hillFade, hillOn ? 1 : 0);
    hillFade.style.transform = `translateY(${hillShift.toFixed(1)}px)`;
    bg.hill.style.transform = `translateY(${hillShift.toFixed(1)}px)`;
    // 흰 배경: 카메라가 B → C 로 돌기 시작하면 흰 배경이 C 문구("Now, Now+ …")와 함께 아래에서 위로 올라와 하늘을 덮음 (레퍼런스 thetinypod)
    setOp(fog, 0);
    const wIn = WHITE_BG ? eio(seg(u, WHITE_IN[0], WHITE_IN[1])) : 0;
    setOp(white, wIn > 0 ? 1 : 0);
    if (wIn > 0) white.style.transform = `translateY(${((1 - wIn) * 100).toFixed(2)}%)`;
    const skyOn = !WHITE_BG || wIn < 1;
    setOp(bg.skyA, skyOn ? 1 : 0);
    const skyDraw = skyOn; // 하늘은 렌즈 위치를 계산한 뒤(아래 카메라 부분) 그림
    let lensTint = null;

    /* C → E 스크롤: 한 화면 높이만큼 C 내용은 위로 올라가고, E 내용은 아래에서 올라옴 */
    const pS = seg(u, 540, 700);
    const scr = pS * pS * (3 - 2 * pS); // 0 → 1
    /* 문구 */
    setOp(tx.a, 1 - eio(seg(u, 22, 60)));
    tx.a.style.transform = `translate(-50%, -50%) scale(${1 + 0.06 * seg(u, 22, 60)})`;
    const oB = inOut(u, ARRIVE - 35, ARRIVE, 330, 360); // 카메라가 B 자리에 멈춰 서는 것과 동시에 (도착과 함께 다 보임)
    setOp(tx.bl, oB);
    setOp(tx.br, oB);
    const slideB = (1 - eo3(seg(u, ARRIVE - 35, ARRIVE + 5))) * 24;
    tx.bl.style.transform = `translate(calc(-50% + ${slideB}px), -50%)`;
    tx.br.style.transform = `translate(calc(-50% - ${slideB}px), -50%)`;
    // C 문구: 흰 배경 위에 붙어 같이 올라옴
    setOp(tx.c, scr >= 1 || wIn <= 0 ? 0 : 1);
    tx.c.style.transform = `translateY(${(1 - wIn) * vh - scr * vh}px)`;
    const oE = scr <= 0 || scr2 >= 1 ? 0 : 1;
    // 카드: 세로 스크롤을 그대로 가로로 — 왼쪽 문구와 카드 줄이 함께 왼쪽으로 흘러가며(문구는 화면 밖으로) 6개가 차례로 지나감
    //   끝에서는 마지막 카드 오른쪽 끝이 왼쪽 문구 시작선과 대칭 자리(가운데 + 793)에 멈춤
    const tH = seg(u, E_A, E_B);
    const h = tH * 0.6 + tH * tH * (3 - 2 * tH) * 0.4; // 거의 일정한 속도, 양 끝만 살짝 부드럽게
    // 카드 줄은 각 카드가 차례로 아래 점 표시 위를 지나가도록 흐름 — 마지막(Go) 카드가 점 표시 위에 올 때까지
    if (cardGeoDirty) measureCards();
    const shiftMax = Math.max(1, cardC0[5] - dotsX);
    const shift = h * shiftMax;
    eShift = shiftMax;
    setOp(tx.e, oE);
    tx.e.style.transform = `translate(${portrait ? 0 : -shift}px, ${(1 - scr) * vh - scr2 * vh}px)`;
    setOp(cardsWrap, oE);
    cardsWrap.style.transform = `translateY(${(1 - scr) * vh - scr2 * vh}px)`;
    rail.style.transform = `translateX(${-shift}px)`;
    // 지금 점 표시 바로 위에 온 카드가 진하게 바뀜
    let idx = 0;
    for (let i = 1; i < 6; i++) if (Math.abs(cardC0[i] - shift - dotsX) < Math.abs(cardC0[idx] - shift - dotsX)) idx = i;
    // 점을 눌러 이동하는 동안에는 중간 모델을 거치지 않고 누른 모델만 켜 둠 (도착하거나 직접 스크롤하면 풀림)
    if (dotLock) {
      if (Math.abs(u - dotLock.u) < 0.6 || performance.now() > dotLock.until) dotLock = null;
      else idx = dotLock.i;
    }
    if (idx !== activeCard) {
      activeCard = idx;
      cards.forEach((c, i) => c.classList.toggle('on', i === idx));
      dots.forEach((d, i) => d.classList.toggle('on', i === idx));
    }
    // 화면 가운데에 그대로 — 구름들이 지나간 뒤 잔디 언덕이 올라올 때 살짝 위로 옅어지며 사라짐
    const gEnd = WHITE_BG ? 0 : seg(u, SKY_SCROLL[1] - 45, SKY_SCROLL[1] - 5); // 흰 배경: 사라지지 않고 페이지와 함께 위로
    if (tx.g) {
      // G 문구 (흰 배경에서는 쓰지 않음)
      setOp(tx.g, scr2 <= 0 || gEnd >= 1 ? 0 : 1 - eio(gEnd));
      tx.g.style.transform = `translate(-50%, calc(-50% + ${(1 - scr2) * vh - gEnd * 0.1 * vh}px))`;
    }

    /* 카메라 */
    // 렌즈 접사 구간만 아주 가까운 near, 그 뒤로는 깊이 정밀도를 위해 near 를 넉넉히
    const near = u < 200 ? 0.0008 : 0.02;
    if (cam.near !== near) {
      cam.near = near;
      cam.updateProjectionMatrix();
    }
    if (camReady) {
      const tPull = eio(seg(u, 25, 160));
      // 회전 중심: 처음엔 렌즈, 뒤로 빠질수록 몸체 가운데
      const k = eio(seg(u, 60, 190));
      offset.position.set(-lerp(lensC.x, bodyC.x, k), -lerp(lensC.y, bodyC.y, k), -lerp(lensC.z, bodyC.z, k));
      // B 자세 (Figma 03): 가운데, 폭 240, 왼쪽 앞을 보는 3/4 뷰
      const B = portrait ? { x: 0, y: 0, w: 380 } : { x: 960, y: 552, w: 240 };
      const C = portrait ? { x: 60, y: -120, w: 480 } : { x: 1298, y: 540, w: 430 };
      const rotB = { y: -0.55, x: 0.32, z: -0.28 };
      const rotC = { y: -0.28 - Math.PI * 4, x: 0.12, z: 0.1 }; // B 에서 같은 방향(왼쪽)으로 한 바퀴 더
      // 렌즈 접사 거리: 렌즈 유리가 화면 대각선보다 크게
      const diag = Math.hypot(vw, vh);
      const d0 = (lensR * vh) / (2 * TAN * LENS_FILL * diag);
      const dB = (CAM_W * vh) / (B.w * s * 2 * TAN);
      // 위치
      const tC = eio(seg(u, 330, 470));
      const tD = 0; // (예전: 구름 속으로 내려가던 움직임 — 이제는 화면과 함께 위로 스크롤)
      const dist = d0 * Math.pow(dB / d0, tPull);
      const kxy = (2 * dist * TAN) / vh;
      const bx = (sx(B.x) - vw / 2) * kxy * seg(u, 60, 190);
      const by = -(sy(B.y) - vh / 2) * kxy * seg(u, 60, 190);
      camGroup.position.set(bx, by, -dist);
      if (tC > 0) {
        const posB = camGroup.position.clone();
        place(camGroup, lerp(sx(B.x), sx(C.x), tC), lerp(sy(B.y), sy(C.y), tC) - scr * vh, lerp(B.w, C.w, tC) * s, CAM_W);
        if (tC < 1) camGroup.position.lerpVectors(posB, camGroup.position, Math.min(1, tC * 1.6));
      }
      // 회전 — 모두 한 방향으로만 돈다 (되돌아가는 움직임 없음)
      //  · roll: 렌즈를 축으로 굴러 있던 카메라가 바로 서며 빠져나옴
      //  · yaw: 왼쪽으로 한 바퀴 넘게 돌며 B 자리로 이동 — 자리에 도착하는 순간(ARRIVE) 회전도 함께 끝나 정면 3/4 자세로 멈춤
      //    (도착한 뒤 제자리에서 더 돌지 않음 → 바로 B 문구가 나옴)
      const tRoll = eo3(seg(u, 25, ARRIVE)); // 렌즈를 빠져나오며 바로 서기 시작 (기울어진 채로 나오지 않게)
      const tYaw = eio(seg(u, 55, ARRIVE));
      let ry = (rotB.y - Math.PI * 2) * tYaw;
      let rx = rotB.x * eio(seg(u, 90, ARRIVE));
      let rz = lerp(ROLL0, rotB.z, tRoll);
      if (tC > 0) {
        ry = lerp(rotB.y - Math.PI * 2, rotC.y, tC);
        rx = lerp(rotB.x, rotC.x, tC);
        rz = lerp(rotB.z, rotC.z, tC);
      }
      rx += tD * 0.7;
      camGroup.rotation.set(rx, ry, rz, 'ZXY');
      // (B · C 정지 구간에서 위아래로 둥둥 뜨던 움직임은 없앰 — 카메라가 제자리에 가만히)
      camGroup.visible = u < 700;
      // 흰 배경 위 카메라 밑 옅은 그림자 — 화면에 보이는 카메라 아래 가운데를 따라감
      const shOp = WHITE_BG && camGroup.visible ? eio(seg(u, WHITE_IN[1] - 15, WHITE_IN[1] + 45)) * (1 - scr) : 0;
      setOp(camShadow, shOp);
      if (shOp > 0) {
        camGroup.updateMatrixWorld(true);
        camBox.setFromObject(camGroup);
        const cxw = (camBox.min.x + camBox.max.x) / 2;
        const czw = (camBox.min.z + camBox.max.z) / 2;
        boxP.set(camBox.min.x, camBox.min.y, czw).project(cam);
        const xl = (boxP.x * 0.5 + 0.5) * vw;
        boxP.set(camBox.max.x, camBox.min.y, czw).project(cam);
        const xr = (boxP.x * 0.5 + 0.5) * vw;
        boxP.set(cxw, camBox.min.y, czw).project(cam);
        const shX = (boxP.x * 0.5 + 0.5) * vw;
        const shW = Math.abs(xr - xl);
        const shY = (0.5 - boxP.y * 0.5) * vh + shW * 0.1; // 카메라 아래쪽에서 살짝 떨어진 바닥
        camShadow.style.width = `${(shW * 1.05).toFixed(1)}px`;
        camShadow.style.transform = `translate(${shX.toFixed(1)}px, ${shY.toFixed(1)}px) translate(-50%, -50%)`;
      }

      // 렌즈 속 hero 이미지: 빠져나오는 동안 렌즈에 붙어 같이 움직이다가 서서히 사라지며 렌즈 유리가 드러남
      // 렌즈 유리가 화면을 다 덮는 동안(= 아직 렌즈 속)만 hero 가 보이고, 카메라가 빠져나와 렌즈가 화면보다 작아지기 시작하면
      // 빠르게 사라져 실제 렌즈 유리가 드러남 (전: 스크롤 u 115 → 175 고정 — 렌즈 밖으로 나온 뒤에도 렌즈 속에 hero 가 남아 보였음)
      let lensOp = 0;
      if (u < 190) {
        camGroup.updateMatrixWorld(true);
        lensDisc.getWorldPosition(lensW);
        const wd0 = Math.max(-lensW.z, 1e-5);
        const rNow = (lensR * vh) / (2 * wd0 * TAN); // 지금 렌즈 유리 반지름 (px)
        const cover = rNow / (Math.hypot(vw, vh) / 2); // 1 이상이면 화면을 다 덮음
        lensOp = 1 - eio(clamp((LENS_HERO[0] - cover) / (LENS_HERO[0] - LENS_HERO[1]), 0, 1));
      }
      lensDisc.visible = lensOp > 0.002;
      // 렌즈 유리 자리를 뚫어 뒤의 하늘이 보임 (렌즈가 작아지면 서서히 실제 유리로)
      lensUni.uOpacity.value = lensOp;
      // GNB 자리(화면 위 띠)에 렌즈(밤하늘 · 검은 렌즈 테)가 아직 걸려 있으면 hero 위로 봄
      if (u < 190) {
        camGroup.updateMatrixWorld(true);
        lensDisc.getWorldPosition(lensW);
        const wd = Math.max(-lensW.z, 1e-5);
        lensW.project(cam);
        const rGlass = (lensR * vh) / (2 * wd * TAN); // 렌즈 유리 반지름 (px)
        const R = rGlass * 1.12; // 렌즈 유리 + 바깥 검은 테 가장자리
        const lx = (lensW.x * 0.5 + 0.5) * vw;
        const ly = (0.5 - lensW.y * 0.5) * vh; // 위쪽 기준
        const dx = Math.max(0, -lx, lx - vw);
        const dy = Math.max(0, ly - 72); // GNB 띠: 위에서 72px
        heroTop = Math.hypot(dx, dy) < R;
        // 하늘 캔버스의 렌즈 원 (어두운 렌즈 유리에 비친 하늘) — 실제 유리가 드러나는 만큼 옅어짐
        lensTint = lensOp > 0.002 ? { x: lx, y: ly, r: rGlass * 1.002, k: lensOp } : null;
      } else heroTop = false;
    } else {
      heroTop = true; // 3D 준비 전: 하늘(배경 캔버스)만 — 렌즈 속처럼 화면 전체를 어둡게
      lensTint = { x: vw / 2, y: vh / 2, r: Math.hypot(vw, vh), k: 1 };
    }
    if (skyDraw) drawSky(time, lensTint);
    // GNB: 렌즈 속 밤하늘(hero) 위에서는 흰 글자, 렌즈를 빠져나와 밝은 배경이 보이면 검은 글자
    const dark = heroTop;
    if (gnb && dark !== gnbDark) {
      gnbDark = dark;
      if (dark) gnb.dataset.historyTheme = 'dark';
      else delete gnb.dataset.historyTheme;
    }

    /* 태양 — 카메라 소개(C) 문구가 뜨면 왼쪽 아래 구름 위로 떠올라 아치를 그리고, 모델 소개(E)에 들어서면 오른쪽 구름 뒤로 진다
     *  (구름 뒤로 가려지는 건 .sunSky 의 아래쪽 가림막, 지면서 빛도 함께 약해짐) */
    {
      const tS = tSun;
      const op = Math.min(seg(u, 400, 460), 1 - eio(seg(tS, 0.8, 1)), 1 - scr2);
      setOp(sun, op);
      // 해 쪽 구름이 밝아짐: 해가 구름 가까이(낮게) 있을 때 더 밝고, 높이 오르면 은은하게
      const elev = Math.sin(Math.PI * tS);
      setOp(glow, op * lerp(1, 0.5, elev));
      if (op > 0) {
        glow.style.setProperty('--gx', `${(lerp(0.07, 0.86, tS) * 100).toFixed(2)}%`);
        const sxp = lerp(0.07, 0.86, tS) * vw;
        const syp = (lerp(0.88, 0.92, tS) - 0.62 * Math.sin(Math.PI * tS)) * vh;
        sun.style.transform = `translate(${sxp.toFixed(1)}px, ${syp.toFixed(1)}px) translate(-50%, -50%)`;
        sunRays.style.transform = `rotate(${((reduce ? 0 : time * 0.003) + tS * 30).toFixed(2)}deg)`;
      }
    }

    /* 필름 */
    films.forEach((f) => {
      const c = f.cfg;
      let vis = false;
      let x = portrait ? c.px : c.x;
      let y = portrait ? c.py : c.y;
      let rzD = c.rz;
      let ryA = c.ry;
      if (c.sec === 'C') {
        const tin = eo3(seg(u, 390, 480));
        vis = u > 385 && u < 700;
        y = y - (1 - tin) * 700 - (scr * vh) / s; // 위에서 내려와 자리 잡음
        rzD += (1 - tin) * 40 * Math.sign(c.rz);
        ryA += (1 - tin) * 1.2;
      } else if (c.sec === 'E') {
        vis = u > 545 && u < 1225;
        // 스크롤을 내리면 늘 위로: 카드와 함께 아래에서 올라와(D), 머무는 동안에도 천천히 위로 떠오르고,
        // F(1065~) 에서는 배경보다 빠르게(앞에 있는 물체처럼) 위로 지나가 화면 밖으로
        // 모두 같은 속도로 천천히 떠올라 서로 · 카드와 겹치지 않음
        y = y + (1 - scr) * (vh / s) - (Math.min(u, 1065) - 800) * 0.25 - (scr2 * vh * 1.8) / s;
        rzD += (Math.min(u, 1065) - 800) * 0.03;
        ryA += reduce ? 0 : Math.sin(u * 0.025 + f.phase) * 0.5;
      } else {
        // 스크롤을 내리면 늘 아래에서 위로(올리면 위에서 아래로): 들어올 땐 아래에서 올라오고, 이후엔 하늘보다 조금 빠르게(앞에 있는 물체처럼) 위로 지나감
        //   G2 는 한 화면 아래에서 뒤따라 올라와 다음 하늘 화면의 좌우를 채움
        const gUp = (Math.max(0, u - 1225) * vh * 1.25 * (0.9 + 0.2 * c.sp)) / 100; // 위로 올라간 거리 (px)
        vis = u > 1065 && gUp < vh * (c.g2 ? 2.6 : 1.5);
        y = y + (1 - scr2) * (vh / s) + (c.g2 ? (vh * 1.15) / s : 0) - gUp / s;
        ryA += reduce ? 0 : Math.sin(time * 0.0009 + f.phase) * 0.25;
        y += reduce ? 0 : Math.sin(time * 0.0012 + f.phase) * 8;
      }
      f.g.visible = vis;
      if (!vis) return;
      place(f.g, sx(x), sy(y), c.w * s * (portrait ? 1.4 : 1), FILM_W);
      f.g.rotation.set(c.rx, ryA, rzD * -D2R, 'ZXY');
    });
  };

  /* ---------- 루프 ---------- */
  let raf = 0;
  let running = false;
  let inView = true;
  let lastActive = 0;
  let lastT = 0;
  const frame = (time) => {
    raf = 0;
    const diff = tu - cu;
    // 스크롤을 부드럽게 따라가되 화면 갱신 속도와 상관없이 같은 빠르기로 (무거운 장면에서 끌리듯 느려지지 않게)
    const dt = Math.min(100, lastT ? time - lastT : 16);
    lastT = time;
    const tau = mapU(cu) > 1150 ? 45 : 75; // ms — 마지막 장면들은 더 바로바로
    cu = Math.abs(diff) < 0.02 || reduce ? tu : cu + diff * (1 - Math.exp(-dt / tau));
    const mu = mapU(cu); // 장면 타임라인 위치
    apply(mu, time);
    if (hillOn) {
      // 잔디 언덕을 먼저 그리고, 그 위에 필름 등 기존 장면을 겹침
      hill.update(hillShift, vw, vh, time, reduce);
      renderer.render(hill.scene, hill.cam);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, cam);
      renderer.autoClear = true;
    } else renderer.render(scene, cam);
    // 움직임이 남아 있거나(스크롤 따라잡기) 떠 있는 장면이면 계속, 아니면 잠시 쉼
    const floating = mu < 780 // 하늘 구름이 흐르는 hero · B 장면도 계속 그림 || (!WHITE_BG && mu > 1160) || (hillOn && hill.settling()); // 잔디 언덕은 바람에 계속 흔들림
    if (Math.abs(tu - cu) > 0.01) lastActive = time;
    if (inView && (time - lastActive < 400 || (floating && !reduce))) raf = requestAnimationFrame(frame);
    else running = false;
  };
  function kick() {
    if (running || !inView) return;
    running = true;
    raf = requestAnimationFrame((t) => {
      lastActive = t;
      lastT = 0;
      frame(t);
    });
  }
  const onScroll = () => {
    readScroll();
    kick();
  };
  // 마우스: 잔디 언덕 장면에서 잔디를 눕힘
  const onPointer = (e) => {
    if (!hillOn) return;
    const r = stage.getBoundingClientRect();
    hill.pointer(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    kick();
  };
  // 카드 아래 점 표시: 누르면 그 모델 카드가 강조되는 스크롤 위치로 부드럽게 이동 (카드 줄이 그 자리까지 흘러감)
  const E_A = 720;
  const E_B = 1040;
  const easeH = (t) => t * 0.6 + t * t * (3 - 2 * t) * 0.4; // 위 카드 이동과 같은 식
  // 카드 줄 이동 비율(0~1) → 그 자리가 되는 실제 스크롤 위치 (h → tH 는 단조 증가 → 이분법)
  const scrollForShift = (frac) => {
    const target = clamp(frac, 0, 1);
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      if (easeH(mid) < target) lo = mid;
      else hi = mid;
    }
    const sceneU = E_A + ((lo + hi) / 2) * (E_B - E_A);
    const scrollU = sceneU + SPIN_EXTRA; // 장면 타임라인 → 실제 스크롤 위치 (렌즈 회전 구간만큼 뒤)
    return { sceneU, top: trackTop + (scrollU / 100) * vh };
  };
  const goCard = (i, smooth = true) => {
    if (cardGeoDirty) measureCards();
    const shiftMax = Math.max(1, cardC0[5] - dotsX);
    const { sceneU, top } = scrollForShift((cardC0[i] - dotsX) / shiftMax);
    dotLock = { i, u: sceneU, until: performance.now() + 2500 };
    window.scrollTo({ top, behavior: reduce || !smooth ? 'auto' : 'smooth' });
    kick();
  };
  const onDot = (e) => {
    const i = dots.indexOf(e.currentTarget);
    if (i >= 0) goCard(i);
  };

  /*
   * 카드 줄 드래그 (반응형 · 터치/마우스): 옆으로 끌면 카드 줄이 손가락을 따라 움직이고(= 그만큼 페이지 스크롤),
   * 놓으면 가장 가까운 카드로 부드럽게 맞춤. 세로로 끌면 원래대로 페이지 스크롤 (CSS touch-action: pan-y).
   */
  let drag = null;
  let dragMoved = false;
  const curShift = () => {
    const shiftMax = Math.max(1, cardC0[5] - dotsX);
    const sceneU = ((window.scrollY - trackTop) / vh) * 100 - SPIN_EXTRA;
    return easeH(seg(sceneU, E_A, E_B)) * shiftMax;
  };
  const onDragStart = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (cardGeoDirty) measureCards();
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, s0: curShift(), on: false };
    dragMoved = false;
  };
  const onDragMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.on) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return; // 세로 움직임은 페이지 스크롤에 맡김
      drag.on = true;
      dragMoved = true;
      dotLock = null;
      cardsWrap.setPointerCapture?.(e.pointerId);
      cardsWrap.classList.add('dragging');
    }
    const shiftMax = Math.max(1, cardC0[5] - dotsX);
    window.scrollTo({ top: scrollForShift((drag.s0 - dx) / shiftMax).top, behavior: 'auto' });
    kick();
  };
  const onDragEnd = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const was = drag.on;
    drag = null;
    cardsWrap.classList.remove('dragging');
    if (!was) return;
    // 가장 가까운 카드로 맞춤
    const sh = curShift();
    let best = 0;
    for (let i = 1; i < 6; i++) if (Math.abs(cardC0[i] - dotsX - sh) < Math.abs(cardC0[best] - dotsX - sh)) best = i;
    goCard(best);
  };
  // 끌고 난 뒤 손을 뗄 때 카드 링크가 눌리지 않게
  const onCardClick = (e) => {
    if (dragMoved) {
      e.preventDefault();
      e.stopPropagation();
      dragMoved = false;
    }
  };
  cardsWrap.addEventListener('pointerdown', onDragStart);
  window.addEventListener('pointermove', onDragMove, { passive: true });
  window.addEventListener('pointerup', onDragEnd);
  window.addEventListener('pointercancel', onDragEnd);
  cardsWrap.addEventListener('click', onCardClick, true);
  cardsWrap.addEventListener('dragstart', (e) => e.preventDefault()); // 이미지 · 링크 기본 끌기 막음
  // 이동 중에 사용자가 직접 스크롤하면 고정을 풀어 지금 위치의 모델을 보여줌
  const unlockDot = () => {
    dotLock = null;
  };
  ['wheel', 'touchstart', 'keydown'].forEach((t) => window.addEventListener(t, unlockDot, { passive: true }));
  dots.forEach((d) => d.addEventListener('click', onDot));

  const onResize = () => {
    measure();
    readScroll();
    cu = tu;
    kick();
  };
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) kick();
  });
  io.observe(track);

  measure();
  readScroll();
  cu = tu;
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  if (!bg.skyB.complete) bg.skyB.addEventListener('load', onResize, { once: true }); // 그림 크기를 알고 나서 겹치는 높이 다시 계산
  window.addEventListener('pointermove', onPointer, { passive: true });
  const onLeave = () => hill.leave();
  document.addEventListener('mouseleave', onLeave);
  kick();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      bg.skyB.removeEventListener('load', onResize);
      if (gnb) delete gnb.dataset.historyTheme;
      dots.forEach((d) => d.removeEventListener('click', onDot));
      window.removeEventListener('pointermove', onDragMove);
      window.removeEventListener('pointerup', onDragEnd);
      window.removeEventListener('pointercancel', onDragEnd);
      ['wheel', 'touchstart', 'keydown'].forEach((t) => window.removeEventListener(t, unlockDot));
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('mouseleave', onLeave);
      hill.dispose();
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose());
        }
      });
      photos.forEach((t) => t?.dispose());
      lensMat.dispose();
      flashTex.forEach((t) => t.dispose());
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
