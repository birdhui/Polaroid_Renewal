/*
 * Cameras 메인 마지막 장면 — 잔디 언덕 위 Polaroid Now
 *
 * 배경 이미지(bg-hill.webp: 하늘 + 잔디 언덕, 카메라는 지운 그림)는 DOM 에 깔고,
 * 이 장면은 그 위에 투명하게 겹쳐 그린다.
 *   · 잔디: 잎 하나하나를 한 번에 그림(인스턴싱). 잎 색은 배경 이미지에서 그 자리 색을 그대로 가져와 그림과 어긋나지 않음
 *           바람에 잔잔히 흔들리고, 마우스가 지나간 자리는 바깥으로 눕고 천천히 일어남
 *   · 카메라: 3D 모델(polaroid-now-hill.glb, Draco 압축)을 언덕 위 가운데에 놓고, 마우스 쪽을 살짝 돌아봄 (좌우 · 위아래)
 *     — modelUrl 을 넘길 때만. 지금 Cameras 페이지는 넘기지 않아 카메라 없이 잔디 언덕만 보임
 *
 * 좌표: 화면 카메라(hillCam)는 원점에서 -z 를 바라봄. 배경 이미지의 카메라 자리에 맞춰
 *       카메라 모델은 거리 1, 잔디 바닥 높이 -GROUND_H, 언덕 마루는 거리 CREST_Z 까지.
 *       (이미지 1790×879 기준: 카메라 밑면 y≈760, 언덕 마루 y≈562 → 세로 화각 30° 에서 계산한 값)
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
// 마지막 장면 카메라 모델은 Draco 압축 — 디코더는 three 패키지에 들어 있는 파일을 그대로 씀 (새 패키지 없음)
import dracoWrapperUrl from 'three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url';
import dracoWasmUrl from 'three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url';

/** Vite 가 붙인 파일 이름으로 디코더를 불러오도록 경로만 바꿔 주는 DRACOLoader */
class LocalDracoLoader extends DRACOLoader {
  _loadLibrary(name, responseType) {
    const url = { 'draco_wasm_wrapper.js': dracoWrapperUrl, 'draco_decoder.wasm': dracoWasmUrl }[name];
    const loader = new THREE.FileLoader(this.manager);
    loader.setResponseType(responseType);
    loader.setWithCredentials(this.withCredentials);
    return new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
  }
}

const FOV = 30;
const TAN = Math.tan((FOV / 2) * (Math.PI / 180));
const IMG_ASPECT = 1790 / 879; // 배경 이미지 비율
const GROUND_H = (760 / 879 - 0.5) * 2 * TAN; // 카메라 거리 1 에서 바닥 높이
const CREST_Z = GROUND_H / ((562 / 879 - 0.5) * 2 * TAN); // 언덕 마루까지 거리
const NEAR_Z = GROUND_H / TAN; // 화면 맨 아래에 닿는 바닥 거리
const CAM_W = 0.1128; // 카메라 실제 폭 (m)
const HERO_W = (400 / 879) * 2 * TAN; // 거리 1 에서 이미지 속 카메라가 차지하는 폭
const HERO_K = 0.74; // 비스듬히 놓여 깊이까지 보이므로 실제 몸 폭은 그보다 좁게
const HERO_Z = 1.32; // 카메라가 앉은 거리 — 언덕 위쪽(화면에서 더 위)에 앉도록 조금 뒤로
const HERO_GROW = HERO_Z / 1.07; // 뒤로 간 만큼 키워 화면 속 크기는 그대로
/*
 * 마우스 상호작용 — 랜딩 hero 잔디(features/landing-camera/engine/grassHero.js)와 같은 방식
 *  · 바닥 위 "미는 힘 지도"(캔버스 텍스처)에 마우스가 지나간 자리를 부드러운 붓으로 칠함 (빠르게 움직여도 끊기지 않게 사이를 메움)
 *  · 지도는 매 프레임 조금씩 어두워져 약 1초에 걸쳐 잎이 다시 일어남
 *  · 잎은 지도의 기울기 반대쪽(=마우스에서 멀어지는 쪽)으로 눕고, 줄기는 원호로 휘어 키가 자연스럽게 낮아짐
 *  · 바람: 들판을 가로질러 지나가는 돌풍 물결(노이즈) + 잎마다 잔떨림
 * 랜딩 잔디보다 잎이 약 1/6 크기라, 붓 크기 · 메움 간격도 같은 비율로 줄임
 */
const SCALE = 0.16; // 랜딩 잔디 대비 크기
const PUSH_R = 0.42 * SCALE; // 붓 반지름 (m)
const PUSH_STEP = 0.05 * SCALE; // 빠르게 움직일 때 메우는 간격 (m)
const FIELD = { x0: -1.9, z0: -2.8, sx: 3.8, sz: 3.8 }; // 힘 지도가 덮는 바닥 범위 (x, z)
const PS = 512; // 힘 지도 해상도

const grassVert = /* glsl */ `
  attribute vec4 aRoot;   // x, z, 키, 폭
  attribute vec3 aVar;    // 방향(라디안), 기울기, 흔들림 위상
  uniform mat4 uFinalVP;  // 다 올라온 뒤의 화면 투영 (잎 색을 배경 이미지에서 고를 때)
  uniform vec4 uCover;    // 화면 uv → 이미지 uv (배율 x, y · 이동 x, y)
  uniform sampler2D uImg;
  uniform float uTime;
  uniform float uWind;
  uniform float uGround;
  uniform sampler2D uPush;  // 마우스가 미는 힘 지도
  uniform vec4 uField;      // 힘 지도 범위 (x0, z0, sx, sz)
  uniform vec4 uHero;       // 카메라 바닥: 가운데 x, z · 좌우 회전(라디안) · 사용 여부(0/1)
  uniform vec2 uHeroHalf;   // 카메라 바닥 반폭 · 반깊이
  float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
  varying vec3 vCol;
  varying float vT;
  void main() {
    float t = position.y;               // 0(뿌리) → 1(끝)
    float side = position.x;            // -1 · 1
    vec2 root = aRoot.xy;
    float hgt = aRoot.z;
    // 카메라가 놓인 자리: 몸 바닥(돌아간 사각형) 안의 잎은 없애고, 테두리 바로 밖은 짧게 → 아래 모서리만 살짝 덮음
    //  (카메라가 마우스를 따라 돌면 같이 돎 — 고정된 자리만 비우면 몸 옆면이 키 큰 잎 속에 묻혀 잔디 밑으로 꺼진 것처럼 보임)
    if (uHero.w > 0.5) {
      vec2 d = root - uHero.xy;
      float c = cos(uHero.z), s = sin(uHero.z);
      vec2 q = abs(vec2(c * d.x - s * d.y, s * d.x + c * d.y)) - uHeroHalf;
      float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
      hgt *= sd < 0.0 ? 0.0 : mix(0.55, 1.0, smoothstep(0.0, 0.05, sd));
    }
    vec2 fd = vec2(cos(aVar.x), sin(aVar.x)); // 잎이 원래 기운 방향
    // 바람: 들판을 가로질러 지나가는 돌풍 물결 + 잎마다 잔떨림 (랜딩 잔디와 같은 식, 잎 크기 비율만큼 촘촘하게)
    vec2 wd = normalize(vec2(0.9, 0.42));
    vec2 rp = root / ${SCALE.toFixed(2)};
    float gust = vn(rp * 0.55 - wd * uTime * 0.9) * 0.75 + vn(rp * 1.7 - wd * uTime * 1.6) * 0.25;
    float flut = sin(uTime * (2.2 + aVar.z * 0.25) + aVar.z * 6.0 + dot(rp, vec2(3.1, 1.7)));
    float wAmt = ((0.12 + 0.75 * gust * gust) + flut * 0.05) * uWind;
    // 마우스: 힘 지도의 기울기 반대쪽(마우스에서 멀어지는 쪽)으로 눕힘
    vec2 uv = (root - uField.xy) / uField.zw; float e = 1.5 / ${PS}.0;
    float p = texture2D(uPush, uv).r;
    vec2 gr = vec2(texture2D(uPush, uv + vec2(e, 0)).r - texture2D(uPush, uv - vec2(e, 0)).r, texture2D(uPush, uv + vec2(0, e)).r - texture2D(uPush, uv - vec2(0, e)).r);
    float gl = length(gr); vec2 away = gl > 1e-5 ? -gr / gl : fd;
    vec2 lean = fd * aVar.y + wd * wAmt + away * p * 2.4;
    float A = clamp(length(lean), 0.02, 1.55);
    vec2 ld = normalize(lean + 1e-5);
    // 잎 모양: 원호로 휘고(휠수록 키가 낮아짐) 끝으로 갈수록 가늘어짐
    float at = A * t;
    float hor = hgt * (1.0 - cos(at)) / A, ver = hgt * sin(at) / A;
    float w = aRoot.w * (1.0 - 0.9 * pow(t, 1.3));
    vec2 across = vec2(-fd.y, fd.x);
    vec3 pos;
    pos.xz = root + ld * hor + across * side * w * 0.5;
    pos.y = uGround + ver;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    // 잎 색: 다 올라온 화면에서 뿌리 자리의 배경 이미지 색
    vec4 c = uFinalVP * vec4(root.x, uGround + hgt * 0.6, root.y, 1.0);
    vec2 suv = c.xy / c.w * 0.5 + 0.5;
    vec2 iuv = (suv - 0.5) * uCover.xy + 0.5 + uCover.zw;
    vCol = texture2D(uImg, clamp(iuv, 0.001, 0.999)).rgb;
    vT = t;
  }`;

const grassFrag = /* glsl */ `
  varying vec3 vCol;
  varying float vT;
  uniform float uOpacity;
  void main() {
    vec3 col = vCol * mix(0.62, 1.18, vT);   // 뿌리는 어둡게, 끝은 빛을 받아 밝게
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }`;

export function createHill({ renderer, imgUrl, modelUrl, onReady }) {
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 20);
  const refProj = new THREE.Matrix4(); // 화면 이동(view offset) 없는 투영

  // 빛: 배경 이미지처럼 맑은 낮 — 왼쪽 앞 위에서 오는 햇빛 + 하늘빛
  scene.add(new THREE.HemisphereLight(0xdceaff, 0x5b7a35, 0.95));
  const sunL = new THREE.DirectionalLight(0xffe7c4, 2.3);
  sunL.position.set(-0.8, 1.2, 0.9);
  scene.add(sunL);
  const fill = new THREE.DirectionalLight(0xe8f0ff, 0.6);
  fill.position.set(0.9, 0.3, 0.6);
  scene.add(fill);

  /* ---------- 잔디 ---------- */
  const imgTex = new THREE.TextureLoader().load(imgUrl, () => onReady?.());
  imgTex.colorSpace = THREE.SRGBColorSpace;
  const uni = {
    uFinalVP: { value: refProj },
    uCover: { value: new THREE.Vector4(1, 1, 0, 0) },
    uImg: { value: imgTex },
    uTime: { value: 0 },
    uWind: { value: 1 },
    uGround: { value: -GROUND_H },
    uPush: { value: null },
    uField: { value: new THREE.Vector4(FIELD.x0, FIELD.z0, FIELD.sx, FIELD.sz) },
    uOpacity: { value: 1 },
    uHero: { value: new THREE.Vector4(0, 0, 0, 0) },
    uHeroHalf: { value: new THREE.Vector2(0, 0) },
  };
  // 미는 힘 지도 (캔버스 위쪽 = z0 쪽, 뒤집지 않음)
  const pc = document.createElement('canvas');
  pc.width = pc.height = PS;
  const px = pc.getContext('2d');
  px.fillStyle = '#000';
  px.fillRect(0, 0, PS, PS);
  const pushTex = new THREE.CanvasTexture(pc);
  pushTex.colorSpace = THREE.NoColorSpace;
  pushTex.minFilter = pushTex.magFilter = THREE.LinearFilter;
  pushTex.generateMipmaps = false;
  pushTex.flipY = false;
  uni.uPush.value = pushTex;
  const SEG = 7;
  const base = new THREE.InstancedBufferGeometry();
  const bpos = [];
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    bpos.push(-1, t, 0, 1, t, 0);
  }
  const bidx = [];
  for (let i = 0; i < SEG; i++) {
    const a = i * 2;
    bidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  base.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3));
  base.setIndex(bidx);
  const lowEnd = (navigator.hardwareConcurrency || 8) <= 4;
  const N = lowEnd ? 14000 : 26000;
  const roots = new Float32Array(N * 4);
  const vars = new Float32Array(N * 3);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const zNear = NEAR_Z * 0.92;
  const zFar = CREST_Z;
  let n = 0;
  while (n < N) {
    // 바닥 넓이가 거리에 비례해 넓어지므로, 거리 분포도 그만큼 → 바닥 위에 고르게
    const z = Math.sqrt(zNear * zNear + rnd() * (zFar * zFar - zNear * zNear));
    const x = (rnd() * 2 - 1) * z * TAN * 2.5;
    // 카메라 자리 · 둘레 잎 키는 셰이더가 카메라 바닥 모양을 따라 정함 (uHero)
    roots.set([x, -z, 0.016 + rnd() * 0.02, 0.0032 + rnd() * 0.0026], n * 4);
    vars.set([rnd() * Math.PI * 2, rnd() * 0.35, rnd() * 6.283], n * 3);
    n++;
  }
  base.setAttribute('aRoot', new THREE.InstancedBufferAttribute(roots, 4));
  base.setAttribute('aVar', new THREE.InstancedBufferAttribute(vars, 3));
  base.instanceCount = N;
  const grassMat = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: grassVert,
    fragmentShader: grassFrag,
    side: THREE.DoubleSide,
    transparent: true,
  });
  const grass = new THREE.Mesh(base, grassMat);
  grass.frustumCulled = false;
  grass.renderOrder = 1;
  scene.add(grass);

  // 카메라 밑의 옅은 접지 그림자
  const shC = document.createElement('canvas');
  shC.width = shC.height = 128;
  const sg = shC.getContext('2d');
  const grd = sg.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(10,25,5,.55)');
  grd.addColorStop(1, 'rgba(10,25,5,0)');
  sg.fillStyle = grd;
  sg.fillRect(0, 0, 128, 128);
  const shTex = new THREE.CanvasTexture(shC);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(HERO_W * 1.25, 0.32),
    // 몸이 바닥보다 살짝 내려가도 그 위에 그림자가 덮이지 않게(색이 어두워지지 않게): 불투명 순서로 몸보다 먼저 그리고, 깊이는 남기지 않음
    new THREE.MeshBasicMaterial({
      map: shTex,
      transparent: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );
  shadow.renderOrder = -1;
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.setScalar(HERO_GROW);
  shadow.position.set(0.02, -GROUND_H + 0.001, -HERO_Z - 0.01);
  shadow.visible = false; // 카메라 모델이 놓일 때만
  scene.add(shadow);

  /* ---------- 카메라 모델 ---------- */
  /*
   * hero(바닥 위 몸 가운데 · 좌우 회전) → tilt(앞뒤 기울기) → 모델
   *  바닥 가운데를 축으로 아주 조금만 기울임 → 앞이 들리는 높이 · 뒤가 묻히는 깊이가 각각 몸 둘레 짧은 잎보다 낮아
   *  어느 쪽도 보이지 않음 (앞모서리를 축으로 크게 기울이면 몸이 길어 뒤쪽이 잔디 밑으로 깊이 꺼짐)
   */
  const hero = new THREE.Group();
  hero.visible = false;
  scene.add(hero);
  const tilt = new THREE.Group();
  hero.add(tilt);
  const HERO_RY = -0.42; // 정면이 살짝 왼쪽을 보게 (배경 이미지의 카메라 자세)
  const HERO_RX = -0.03; // 아주 살짝 뒤로 기댄 자세 — 무게중심이 뒤쪽
  const HERO_RX_MOUSE = 0.02; // 마우스 위아래에 따라 더 기대거나 덜 기댐 (항상 뒤로 기댄 쪽)
  const setModel = (model) => {
    const m = model.clone(true);
    const box = new THREE.Box3().setFromObject(m);
    const c = box.getCenter(new THREE.Vector3());
    // 바닥 가운데가 원점에 오게 (앞 = 렌즈 쪽 = +z)
    m.position.set(-c.x, -box.min.y, -c.z);
    const k = (HERO_W * HERO_K * HERO_GROW) / CAM_W;
    hero.scale.setScalar(k);
    const size = box.getSize(new THREE.Vector3());
    uni.uHeroHalf.value.set((size.x * k) / 2, (size.z * k) / 2);
    uni.uHero.value.set(0, -HERO_Z, HERO_RY, 1);
    tilt.add(m);
    hero.visible = true;
    shadow.visible = true;
  };
  // 마지막 장면 카메라 모델 (polaroid-now-hill.glb) — modelUrl 을 넘길 때만 놓음 (지금은 넘기지 않아 카메라 없이 잔디 언덕만)
  if (modelUrl) {
    const draco = new LocalDracoLoader();
    const gltfLoader = new GLTFLoader().setDRACOLoader(draco);
    gltfLoader.load(modelUrl, (gltf) => {
      setModel(gltf.scene);
      draco.dispose();
      onReady?.();
    });
  }

  /* ---------- 마우스 ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), GROUND_H);
  const hit = new THREE.Vector3();
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: false, hx: 0, hz: 0, pwx: null, pwz: null };
  let lastPaint = -1e9;
  const pointer = (nx, ny) => {
    // nx, ny: 화면 기준 -1 ~ 1 (위가 +) — 바닥 위 자리는 다 올라온 화면 기준으로 구함
    mouse.tx = nx;
    mouse.ty = ny;
    ndc.set(nx, ny);
    const saved = cam.projectionMatrix.clone();
    cam.projectionMatrix.copy(refProj);
    cam.projectionMatrixInverse.copy(refProj).invert();
    ray.setFromCamera(ndc, cam);
    cam.projectionMatrix.copy(saved);
    cam.projectionMatrixInverse.copy(saved).invert();
    mouse.on = !!ray.ray.intersectPlane(ground, hit);
    if (mouse.on) {
      mouse.hx = hit.x;
      mouse.hz = hit.z;
    }
  };
  const leave = () => {
    mouse.on = false;
    mouse.pwx = null;
  };
  const brush = (x, z) => {
    const u = ((x - FIELD.x0) / FIELD.sx) * PS;
    const v = ((z - FIELD.z0) / FIELD.sz) * PS;
    const r = (PUSH_R / FIELD.sx) * PS;
    const g = px.createRadialGradient(u, v, 0, u, v, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    px.fillStyle = g;
    px.beginPath();
    px.arc(u, v, r, 0, 6.283);
    px.fill();
  };
  // 매 프레임: 지도를 조금씩 어둡게(잎이 다시 일어남, 약 1초) + 마우스 자리에 칠함 (가만히 있어도 그 자리는 눌려 있음)
  const paintPush = (dt, time) => {
    px.globalCompositeOperation = 'source-over';
    px.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 1.6).toFixed(3)})`;
    px.fillRect(0, 0, PS, PS);
    if (mouse.on) {
      const steps = mouse.pwx == null ? 1 : Math.min(12, 1 + Math.ceil(Math.hypot(mouse.hx - mouse.pwx, mouse.hz - mouse.pwz) / PUSH_STEP));
      for (let i = 0; i < steps; i++) {
        const k = steps === 1 ? 1 : (i + 1) / steps;
        brush(mouse.pwx == null ? mouse.hx : mouse.pwx + (mouse.hx - mouse.pwx) * k, mouse.pwz == null ? mouse.hz : mouse.pwz + (mouse.hz - mouse.pwz) * k);
      }
      mouse.pwx = mouse.hx;
      mouse.pwz = mouse.hz;
      lastPaint = time;
    }
    pushTex.needsUpdate = true;
  };
  let lastT = 0;

  /* ---------- 화면 크기 ---------- */
  const resize = (vw, vh) => {
    const a = vw / vh;
    cam.aspect = a;
    // 배경은 object-fit: cover → 화면이 이미지보다 넓으면 위아래가 잘리며 확대됨
    cam.zoom = a > IMG_ASPECT ? a / IMG_ASPECT : 1;
    cam.clearViewOffset();
    cam.updateProjectionMatrix();
    refProj.copy(cam.projectionMatrix);
    uni.uCover.value.set(a > IMG_ASPECT ? 1 : a / IMG_ASPECT, a > IMG_ASPECT ? IMG_ASPECT / a : 1, 0, 0);
  };

  /**
   * @param {number} shiftPx 배경 이미지가 아직 아래로 내려가 있는 만큼 (px) — 같이 내려 그림
   * @param {number} time ms
   * @param {boolean} reduce 움직임 줄이기
   */
  const update = (shiftPx, vw, vh, time, reduce) => {
    if (shiftPx > 0.5) cam.setViewOffset(vw, vh, 0, -shiftPx, vw, vh);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    uni.uTime.value = reduce ? 0 : time * 0.001;
    uni.uWind.value = reduce ? 0 : 1;
    const dt = Math.min(0.1, lastT ? (time - lastT) / 1000 : 0.016);
    lastT = time;
    paintPush(dt, time);
    // 카메라: 언덕 위에 앉은 채 마우스 쪽을 살짝만 돌아봄 (좌우 약 11° · 위아래 약 5°)
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;
    // 마우스가 위면 렌즈가 조금 위를, 아래면 조금 아래를 봄
    const ry = HERO_RY + mouse.x * 0.2;
    hero.position.set(0, -GROUND_H, -HERO_Z);
    hero.rotation.set(0, ry, 0);
    tilt.rotation.x = HERO_RX - mouse.y * HERO_RX_MOUSE;
    uni.uHero.value.z = ry; // 몸 밑 잔디 비우기도 같이 돎
  };

  const settling = () =>
    Math.abs(mouse.tx - mouse.x) > 0.001 || Math.abs(mouse.ty - mouse.y) > 0.001 || mouse.on || performance.now() - lastPaint < 2500;

  const dispose = () => {
    base.dispose();
    grassMat.dispose();
    imgTex.dispose();
    pushTex.dispose();
    shTex.dispose();
    shadow.geometry.dispose();
    shadow.material.dispose();
    pmrem.dispose();
  };

  return { scene, cam, resize, update, pointer, leave, settling, dispose };
}
