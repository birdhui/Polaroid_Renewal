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
 *   D  540 ~ 670  구름 속으로 (통과)
 *   E  660 ~1080  모델 소개: 아래로 스크롤 → 카드 6개가 좌우로 넘어가고, 3D 필름이 위에서 내려옴
 *   F 1060 ~1190  다시 구름 속으로
 *   G 1170 ~1390  구름 바다 + 가운데 문구, 떠 있는 필름
 *   H 1390 ~1560  구름 아래로 내려가며 잔디 위 카메라(랜딩 hero 장면, 문구 없음)가 나타남 → 이후 푸터
 *
 * 3D: three 로 카메라(polaroid-now.glb, 사용자 제공 .blend 에서 내보냄)와 필름(polaroid-film.glb, Blender 로 제작)을 그린다.
 *     배경(하늘 · 구름 · 잔디)은 Figma 이미지 레이어(DOM)이고, 캔버스는 투명하게 그 위에 얹는다.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** 스크롤 구간 전체 길이 (vh) */
export const TOTAL = 1640;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (u, a, b) => clamp((u - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eo3 = (t) => 1 - Math.pow(1 - t, 3);
const eo4 = (t) => 1 - Math.pow(1 - t, 4);
const ei2 = (t) => t * t;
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
const FILMS = [
  // C: 필름 2장 (위 가운데)
  { sec: 'C', x: 845, y: 190, w: 150, rz: 7, ry: 0.55, rx: 0.1, p: 0, px: 330, py: -330 },
  { sec: 'C', x: 1025, y: 182, w: 150, rz: -7, ry: -0.55, rx: 0.1, p: 1, px: 570, py: -330 },
  // E: 모델 소개 — 위에서 내려오는 필름
  { sec: 'E', x: 228, y: 189, w: 170, rz: -17, ry: 0.25, rx: 0.15, p: 0, sp: 1.0, px: 140, py: -520 },
  { sec: 'E', x: 480, y: 254, w: 100, rz: 8, ry: -0.3, rx: 0.1, p: 1, sp: 0.7, px: 760, py: -420 },
  { sec: 'E', x: 506, y: 888, w: 170, rz: 41, ry: 0.35, rx: -0.15, p: 1, sp: 1.15, px: 170, py: 420 },
  { sec: 'E', x: 1655, y: 949, w: 110, rz: 12.5, ry: -0.25, rx: 0.1, p: 1, sp: 0.8, px: 760, py: 520 },
  // G: 구름 바다 — 떠 있는 필름
  { sec: 'G', x: 520, y: 358, w: 100, rz: 8, ry: -0.3, rx: 0.1, p: 1, sp: 0.6, px: 700, py: -470 },
  { sec: 'G', x: 481, y: 789, w: 120, rz: 41, ry: 0.3, rx: -0.1, p: 1, sp: 0.9, px: 150, py: 80 },
  { sec: 'G', x: 1601, y: 266, w: 100, rz: 12.5, ry: -0.25, rx: 0.1, p: 1, sp: 0.7, px: 760, py: -120 },
  { sec: 'G', x: 290, y: 266, w: 170, rz: -17, ry: 0.25, rx: 0.15, p: 0, sp: 1.0, px: 170, py: -380 },
  { sec: 'G', x: 1581, y: 674, w: 170, rz: -17, ry: -0.25, rx: 0.1, p: 0, sp: 1.1, px: 720, py: 140 },
];

export function initSkyScene(root, { cameraUrl, filmUrl, photoUrls }) {
  const $ = (s) => root.querySelector(s);
  const track = $('.track');
  const stage = $('.stage');
  const canvas = $('canvas.gl');
  const lens = $('.lens');
  const fog = $('.fog');
  const bg = {
    dusk: $('.bg.dusk'),
    skyA: $('.bg.skyA'),
    skyB: $('.bg.skyB'),
    sea: $('.bg.sea'),
    grass: $('.bg.grass'),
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
  const dots = [...root.querySelectorAll('.dots i')];
  const cardsWrap = $('.cards');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 화면 크기 · 디자인 좌표 ---------- */
  let vw = 0;
  let vh = 0;
  let s = 1;
  let cs = 1;
  let portrait = false;
  let trackTop = 0;
  const measure = () => {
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
        } else if (name.startsWith('Front_Flash_Fresnel')) {
          o.material = new THREE.MeshPhysicalMaterial({ color: 0xf4f6f8, roughness: 0.25, transparent: true, opacity: 0.55, clearcoat: 1 });
        } else if (m && 'transmission' in m && m.transmission > 0) {
          m.transmission = 0; // 투명 캔버스 위라 굴절 패스 대신 반투명으로
          m.transparent = true;
          m.opacity = 0.5;
        }
      });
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
  const photos = photoUrls.map((url) => {
    const t = texLoader.load(url, () => kick());
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = 4;
    return t;
  });
  loader.load(filmUrl, (gltf) => {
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
  const tmpV = new THREE.Vector3();

  const apply = (u, time) => {
    /* 배경 */
    setOp(bg.dusk, 1 - seg(u, 330, 400));
    const zoomD = ei2(seg(u, 545, 635));
    setOp(bg.skyA, Math.min(seg(u, 330, 400), 1 - seg(u, 615, 625)));
    bg.skyA.style.transform = `scale(${1 + 2.4 * zoomD})`;
    const inE = eo3(seg(u, 610, 720));
    const zoomF = ei2(seg(u, 1065, 1150));
    setOp(bg.skyB, Math.min(seg(u, 610, 620), 1 - seg(u, 1130, 1140)));
    bg.skyB.style.transform = `scale(${(1.25 - 0.25 * inE) * (1 + 2.4 * zoomF)})`;
    const inG = eo3(seg(u, 1125, 1230));
    const upH = eio(seg(u, 1385, 1465));
    setOp(bg.sea, Math.min(seg(u, 1125, 1135), 1 - seg(u, 1450, 1460)));
    bg.sea.style.transform = `scale(${(1.22 - 0.22 * inG) * (1 + 0.9 * upH)})`; // 구름 속으로 내려가며 확대
    const inH = eo3(seg(u, 1445, 1580));
    setOp(bg.grass, seg(u, 1445, 1455));
    bg.grass.style.transform = `translateY(${22 * (1 - inH)}%) scale(${1.18 - 0.18 * inH})`;
    const fogV = Math.max(
      Math.min(eio(seg(u, 560, 615)), 1 - eio(seg(u, 625, 690))),
      Math.min(eio(seg(u, 1080, 1135)), 1 - eio(seg(u, 1145, 1210))),
      Math.min(eio(seg(u, 1395, 1450)), 1 - eio(seg(u, 1462, 1545))),
    );
    setOp(fog, fogV);

    /* 문구 */
    setOp(tx.a, 1 - eio(seg(u, 22, 60)));
    tx.a.style.transform = `translate(-50%, -50%) scale(${1 + 0.06 * seg(u, 22, 60)})`;
    const oB = inOut(u, 205, 250, 330, 360);
    setOp(tx.bl, oB);
    setOp(tx.br, oB);
    const slideB = (1 - eo3(seg(u, 205, 255))) * 24;
    tx.bl.style.transform = `translate(${slideB}px, -50%)`;
    tx.br.style.transform = `translate(${-slideB}px, -50%)`;
    const oC = inOut(u, 420, 470, 545, 580);
    setOp(tx.c, oC);
    tx.c.style.transform = `translateY(${(1 - eo3(seg(u, 420, 475))) * 24 - 30 * seg(u, 545, 580)}px)`;
    const oE = inOut(u, 670, 720, 1065, 1100);
    setOp(tx.e, oE);
    tx.e.style.transform = `translateY(${(1 - eo3(seg(u, 670, 725))) * 24}px)`;
    setOp(cardsWrap, inOut(u, 680, 740, 1065, 1100));
    cardsWrap.style.transform = `translateY(${-40 * s * seg(u, 1065, 1100)}px)`;
    // 카드: 오른쪽에서 들어온 뒤(slideIn), 스크롤에 따라 왼쪽으로 3칸 넘어감 → 6개 모두 지나감
    const slideIn = (1 - eo3(seg(u, 680, 750))) * 140 * cs;
    const h = eio(seg(u, 740, 1020));
    const step = (358 + 50) * cs;
    rail.style.transform = `translateX(${slideIn - h * 3 * step}px)`;
    const idx = Math.min(5, Math.floor(seg(u, 735, 1030) * 6));
    if (idx !== activeCard) {
      activeCard = idx;
      cards.forEach((c, i) => c.classList.toggle('on', i === idx));
      dots.forEach((d, i) => d.classList.toggle('on', i === idx));
    }
    const oG = inOut(u, 1215, 1265, 1385, 1420);
    setOp(tx.g, oG);
    tx.g.style.transform = `translate(-50%, ${(1 - eo3(seg(u, 1215, 1270))) * 24 - 40 * seg(u, 1385, 1420)}px)`;

    /* 카메라 */
    // 렌즈 접사 구간만 아주 가까운 near, 그 뒤로는 깊이 정밀도를 위해 near 를 넉넉히
    const near = u < 200 ? 0.0008 : 0.02;
    if (cam.near !== near) {
      cam.near = near;
      cam.updateProjectionMatrix();
    }
    let lensOp = 0;
    if (camReady) {
      const tPull = eio(seg(u, 25, 160));
      // 회전 중심: 처음엔 렌즈, 뒤로 빠질수록 몸체 가운데
      const k = eio(seg(u, 60, 190));
      offset.position.set(-lerp(lensC.x, bodyC.x, k), -lerp(lensC.y, bodyC.y, k), -lerp(lensC.z, bodyC.z, k));
      // B 자세 (Figma 03): 가운데, 폭 240, 왼쪽 앞을 보는 3/4 뷰
      const B = portrait ? { x: 0, y: 0, w: 380 } : { x: 960, y: 552, w: 240 };
      const C = portrait ? { x: 60, y: -120, w: 480 } : { x: 1298, y: 628, w: 430 };
      const rotB = { y: -0.55, x: 0.32, z: -0.28 };
      const rotC = { y: -0.28 - Math.PI * 2, x: 0.12, z: 0.1 };
      // 렌즈 접사 거리: 렌즈 유리가 화면 대각선보다 크게
      const diag = Math.hypot(vw, vh);
      const d0 = (lensR * vh) / (2 * TAN * 0.62 * diag);
      const dB = (CAM_W * vh) / (B.w * s * 2 * TAN);
      // 위치
      const tC = eio(seg(u, 330, 470));
      const tD = ei2(seg(u, 540, 650));
      const dist = d0 * Math.pow(dB / d0, tPull);
      const kxy = (2 * dist * TAN) / vh;
      const bx = (sx(B.x) - vw / 2) * kxy * seg(u, 60, 190);
      const by = -(sy(B.y) - vh / 2) * kxy * seg(u, 60, 190);
      camGroup.position.set(bx, by, -dist);
      if (tC > 0) {
        const posB = camGroup.position.clone();
        place(camGroup, lerp(sx(B.x), sx(C.x), tC), lerp(sy(B.y), sy(C.y), tC) + tD * vh * 0.9, lerp(B.w, C.w, tC) * s * (1 - 0.35 * tD), CAM_W);
        if (tC < 1) camGroup.position.lerpVectors(posB, camGroup.position, Math.min(1, tC * 1.6));
      }
      // 회전: 렌즈를 축으로 돌며 빠져나오고(roll), 문구가 나올 때 천천히 멈추는 회전(yaw)
      const tRot = eio(seg(u, 90, 235));
      const roll = -(1 - eo3(seg(u, 25, 170))) * Math.PI * 0.9;
      const spin = -(1 - eo4(seg(u, 105, 255))) * Math.PI * 2 * seg(u, 105, 125);
      let ry = lerp(0, rotB.y, tRot) + spin;
      let rx = lerp(0, rotB.x, tRot);
      let rz = lerp(0, rotB.z, tRot) + roll;
      if (tC > 0) {
        ry = lerp(rotB.y, rotC.y, tC);
        rx = lerp(rotB.x, rotC.x, tC);
        rz = lerp(rotB.z, rotC.z, tC);
      }
      rx += tD * 0.7;
      camGroup.rotation.set(rx, ry, rz, 'ZXY');
      // 잔잔한 떠 있음 (B · C 정지 구간)
      const hover = reduce ? 0 : Math.sin(time * 0.0011) * 0.004 * seg(u, 200, 260) * (1 - tD);
      camGroup.position.y += hover * (2 * Math.abs(camGroup.position.z) * TAN);
      camGroup.visible = u < 680;

      // 렌즈 속 밤구름: 렌즈 위치 · 크기에 맞춘 원으로 잘라 보여 줌
      lensOp = 1 - eio(seg(u, 120, 158));
      if (lensOp > 0) {
        camGroup.updateMatrixWorld(true);
        tmpV.copy(lensC).applyMatrix4(offset.matrixWorld);
        const wd = Math.max(-tmpV.z, 1e-4); // 카메라에서 렌즈까지 거리
        tmpV.project(cam);
        const cx = (tmpV.x * 0.5 + 0.5) * vw;
        const cy = (-tmpV.y * 0.5 + 0.5) * vh;
        const r = (lensR * 0.92 * vh) / (2 * wd * TAN);
        lens.style.clipPath = `circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
      }
    } else {
      lensOp = 1;
      lens.style.clipPath = 'none';
    }
    setOp(lens, lensOp);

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
        const tout = ei2(seg(u, 540, 600));
        vis = u > 385 && u < 610;
        y = y - (1 - tin) * 700 - tout * 900;
        rzD += (1 - tin) * 40 * Math.sign(c.rz);
        ryA += (1 - tin) * 1.2;
      } else if (c.sec === 'E') {
        vis = u > 650 && u < 1110;
        y = y + (u - 900) * 3 * c.sp;
        rzD += (u - 900) * 0.12 * c.sp;
        ryA += reduce ? 0 : Math.sin(u * 0.025 + f.phase) * 0.5;
      } else {
        vis = u > 1160 && u < 1470;
        y = y + (1290 - u) * 1.3 * c.sp - ei2(seg(u, 1385, 1465)) * 1100;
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
  const frame = (time) => {
    raf = 0;
    const diff = tu - cu;
    cu = Math.abs(diff) < 0.02 ? tu : cu + diff * (reduce ? 1 : 0.11);
    apply(cu, time);
    renderer.render(scene, cam);
    // 움직임이 남아 있거나(스크롤 따라잡기) 떠 있는 장면이면 계속, 아니면 잠시 쉼
    const floating = (cu > 200 && cu < 540) || (cu > 1160 && cu < 1470);
    if (Math.abs(tu - cu) > 0.01) lastActive = time;
    if (inView && (time - lastActive < 400 || (floating && !reduce))) raf = requestAnimationFrame(frame);
    else running = false;
  };
  function kick() {
    if (running || !inView) return;
    running = true;
    raf = requestAnimationFrame((t) => {
      lastActive = t;
      frame(t);
    });
  }
  const onScroll = () => {
    readScroll();
    kick();
  };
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
  kick();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose());
        }
      });
      photos.forEach((t) => t.dispose());
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
