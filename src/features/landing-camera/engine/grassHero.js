/**
 * 잔디 히어로 (담당: 곽세희) — 아티팩트 프로토타입의 grass-hero.js 이식본.
 * 히어로 배경으로 잔디 위에 놓인 Polaroid Now 를 따로 그린다. polaroidScene.js 가 startGrassHero 로 띄우고 매 프레임 frame(보임 정도)를 부른다.
 */
/* =====================================================================
   잔디 히어로 시안 — 잔디 위에 놓인 Polaroid Now
   · 잔디: 잎 하나하나를 한 번에 그림(인스턴싱). 셰이더로 바람(지나가는 돌풍 + 잔떨림)에 흔들림
   · 마우스: 바닥 위 마우스 자리에 '미는 힘'을 그려 두고(캔버스 지도), 잎이 그 반대쪽으로 눕고 천천히 일어남
   · 빛: 해(방향광) + 하늘 위의 가림판(구멍 뚫린 판) → 대각선 빛줄기와 나뭇잎 사이로 새는 얼룩 빛이
         잔디와 카메라에 똑같이 떨어짐 (실제 그림자 계산이라 카메라 그림자·빛 경계가 서로 맞음)
   · 카메라 둘레의 잎은 카메라 쪽으로 파고들지 않고 바깥으로 살짝 눕고, 바닥 가장자리를 잎이 조금 덮어 '얹혀 있는' 느낌
   ===================================================================== */
/* =====================================================================
   히어로 배경: 잔디 위에 놓인 Polaroid Now (잔디 시안을 히어로에 옮김)
   · 히어로 3D 카메라(scene.js)와 같은 화면 투영·같은 자세로 그림 → 책상 사진 대신 이 캔버스가 히어로 배경이 됨
   · 잔디·바닥·가림판·먼지는 모두 W(카메라 몸 기준 틀) 안에 있음: W = 카메라 피벗 × (정면이 살짝 왼쪽을 보게 돌린 만큼 되돌림) × (바닥 높이)
     → 히어로 카메라가 살짝 흔들리거나 떠나며 돌아도 잔디가 카메라 밑에 그대로 붙어 있음
   · 이 캔버스에도 같은 카메라 모델(복제)을 그려 잔디·빛줄기와 실제로 어우러지게 하고, 그동안 scene.js 의 카메라는 숨김
     (히어로를 벗어나 배경이 옅어지는 중간에 scene.js 카메라로 넘겨받음 — 자세·투영이 같아 자리는 그대로)
   · 바람(돌풍 물결·잔떨림) · 마우스가 지나가면 풀이 눕고 천천히 일어남 · 대각선 빛줄기와 잎 사이 얼룩 빛(실제 그림자) · 갈대 · 빛 먼지 · 사진 보정
   ===================================================================== */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function startGrassHero(opt) {
// 페이지를 떠나면(opt.signal) 이벤트를 풀고 렌더러를 정리
const signal = opt.signal;
const P = (window.__landingPause = window.__landingPause || { on: false, q: [] });   // 랜딩을 멈춰 둔 동안(다른 페이지)엔 창 이벤트 무시
const addEventListener = (type, fn, o) => window.addEventListener(type, (e) => { if (!P.on) fn(e); }, { ...(o && typeof o === 'object' ? o : { capture: !!o }), signal });
const requestAnimationFrame = (fn) => (signal && signal.aborted ? 0 : window.requestAnimationFrame((t) => { if (P.on) P.q.push(fn); else fn(t); }));
const G = { bx: 0.0, bz: -0.15, ba: -0.45, bw: 0.024, sr: 7 };   // 빛줄기: 좁고 또렷하게 (히어로는 카메라가 커서 같은 폭도 넓어 보임)
const LITE = !!opt.LITE;
const canvas = opt.canvas;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.debug.checkShaderErrors = false;   // scene.js 와 같은 이유
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LITE ? 1.25 : 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;   // 그림자 지도는 카메라가 움직였을 때만 다시 그림 (히어로의 카메라는 멈춰 있어 매 프레임 같은 그림자를 다시 그리던 비용 절약 — 결과는 같음)
renderer.shadowMap.type = THREE.PCFSoftShadowMap;   // 전: VSM — 노트북 GPU(Windows)에서 그늘에 흰 점이 끓고 뿌옇게 새어 나왔음. PCF 는 어느 GPU 에서나 같게 나옴

const scene = new THREE.Scene();
const BG = new THREE.Color(0x142010);
scene.background = BG;
scene.fog = new THREE.Fog(0x142010, 12, 24);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.12;
const W = new THREE.Group(); W.matrixAutoUpdate = false; scene.add(W);
const lastWM = new THREE.Matrix4().makeScale(0, 0, 0);   // 그림자 갱신 판단용 (처음엔 꼭 한 번 그리도록)
let camHolder = null;
const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 60); camera.matrixAutoUpdate = false;

/* ---------- 빛 ---------- */
const hemi = new THREE.HemisphereLight(0xb8cf9a, 0x1a2a0c, 0.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd9a2, 6.6);
const SUN_DIR = new THREE.Vector3(-0.66, 0.6, 0.3).normalize();   // 왼쪽 앞 위에서 비스듬히 → 카메라 정면·윗면이 빛을 받음 (레퍼런스)
sun.position.copy(SUN_DIR).multiplyScalar(12);
sun.target.position.set(0, 0, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 1, far: 30 });
sun.shadow.radius = G.sr; sun.shadow.blurSamples = 16; sun.shadow.bias = -0.0004;
const fill = { position: new THREE.Vector3(), target: new THREE.Object3D() };   // 화면 쪽에서 오는 부드러운 흰 빛: 카메라 정면이 그늘에서도 맑게
scene.add(sun, sun.target);
const _v = new THREE.Vector3();

/* 가림판: 해와 바닥 사이에 떠 있는 보이지 않는 판. 대각선 띠 모양으로 뚫려 있고 띠 가장자리에 잎 모양 구멍이 흩어져 있음
   → 바닥에는 대각선 빛줄기 + 얼룩 빛. 판 자체는 화면에 그려지지 않고 그림자만 만듦 */
function goboTex() {
  // 나뭇잎 사이로 들어오는 빛: 가장자리가 불규칙하게 일렁이는 빛줄기 + 가장자리를 파고드는 잎 그림자 덩어리 + 아주 작은 빛 조각
  // (전: 곧은 직사각형 띠 + 동그란 구멍 → 그림자가 직선이고 동그라미가 떠 보였음)
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ph = Array.from({ length: 12 }, () => R() * 6.283);
  const edge = (x, k) => {                                              // 여러 겹의 물결 → 자연스럽게 들쭉날쭉한 가장자리
    const u = x / S; let v = 0;
    v += Math.sin(u * 5.1 + ph[k]) * 0.42 + Math.sin(u * 11.7 + ph[k + 1]) * 0.26 + Math.sin(u * 27.3 + ph[k + 2]) * 0.16 + Math.sin(u * 61.0 + ph[k + 3]) * 0.09;
    return v;
  };
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  g.save(); g.translate(S * 0.5, S * 0.5); g.rotate(G.ba);
  const bw = S * G.bw, amp = bw * 0.55;
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  g.beginPath();
  for (let x = -S; x <= S; x += 6) g.lineTo(x, -bw / 2 + edge(x, 0) * amp);
  for (let x = S; x >= -S; x -= 6) g.lineTo(x, bw / 2 + edge(x, 4) * amp);
  g.closePath(); g.fill();
  // 빛 조각: 가장자리 바로 바깥에 아주 작고 길쭉한 틈 (잎 사이로 새는 빛) — 크기·모양을 들쭉날쭉하게
  for (let i = 0; i < 260; i++) {
    const x = (R() * 2 - 1) * S * 0.75, top = R() < 0.5, base = top ? -bw / 2 + edge(x, 0) * amp : bw / 2 + edge(x, 4) * amp;
    const y = base + (top ? -1 : 1) * Math.pow(R(), 1.8) * bw * 0.55, r = S * (0.0012 + 0.0028 * R());
    g.beginPath(); g.ellipse(x, y, r * (1.6 + R() * 1.6), r * (0.6 + R() * 0.5), R() * 3.14, 0, 6.283); g.fill();
  }
  // 잎 그림자: 가장자리에서 빛줄기 안쪽으로 파고드는 잎 덩어리 (가지 끝처럼 무리 지어)
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff';
  for (let k = 0; k < 46; k++) {
    const x0 = (R() * 2 - 1) * S * 0.8, top = R() < 0.5, base = top ? -bw / 2 + edge(x0, 0) * amp : bw / 2 + edge(x0, 4) * amp;
    const dir = top ? 1 : -1, reach = bw * (0.15 + R() * 0.4), n = 6 + Math.floor(R() * 12);
    for (let j = 0; j < n; j++) {
      const t = R(), x = x0 + (R() - 0.5) * bw * 0.5, y = base + dir * t * reach, r = S * (0.0018 + 0.0042 * R()) * (1 - 0.5 * t);
      g.beginPath(); g.ellipse(x, y, r * (1.8 + R()), r * (0.7 + R() * 0.4), R() * 3.14, 0, 6.283); g.fill();
    }
  }
  g.restore();
  // 살짝 뭉개서 모서리를 둥글게 (작게 줄였다 키움 — 모든 브라우저에서 같은 결과)
  const q = document.createElement('canvas'); q.width = q.height = S / 4; const qg = q.getContext('2d'); qg.imageSmoothingEnabled = true; qg.drawImage(c, 0, 0, S / 4, S / 4);
  g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = true; g.drawImage(q, 0, 0, S, S); g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
const gTex = goboTex();
const gobo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ alphaMap: gTex, alphaTest: 0.5, colorWrite: false, depthWrite: false, color: 0xff00ff, side: THREE.DoubleSide }));
gobo.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: gTex, alphaTest: 0.5 });
gobo.castShadow = false; gobo.visible = false;   // 빛줄기는 그림자 지도 대신 '빛 지도'로 직접 비춤 (cookie) — 노트북 GPU 에서 그림자 지도가 그늘에 흰 점·뿌연 빛을 냈음
const BEAM_AT = new THREE.Vector3(G.bx, 0, G.bz);   // 빛줄기가 지나가는 바닥 위 점 (카메라 앞쪽을 비스듬히 가로지름)
gobo.position.copy(BEAM_AT).addScaledVector(SUN_DIR, 4.2);
gobo.lookAt(gobo.position.clone().add(SUN_DIR));
W.add(gobo);

/* ---------- 바닥 (잎 사이로 보이는 흙·짧은 풀) ---------- */
function groundTex() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#1d3a10'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const l = 18 + Math.random() * 30; g.strokeStyle = `hsla(${90 + Math.random() * 25},55%,${l}%,0.5)`; g.lineWidth = 1 + Math.random() * 1.5; const x = Math.random() * S, y = Math.random() * S, a = Math.random() * 6.28, r = 3 + Math.random() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), cookie(new THREE.MeshStandardMaterial({ map: groundTex(), roughness: 1, color: 0xc8d6a0 })));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; W.add(ground);

/* ---------- 마우스가 미는 힘 지도 ---------- */
const FIELD = { x0: -7, z0: -9, sx: 15, sz: 15 };
const PS = 256, pc = document.createElement('canvas'); pc.width = pc.height = PS; const px = pc.getContext('2d');
px.fillStyle = '#000'; px.fillRect(0, 0, PS, PS);
const pushTex = new THREE.CanvasTexture(pc); pushTex.colorSpace = THREE.NoColorSpace; pushTex.minFilter = pushTex.magFilter = THREE.LinearFilter; pushTex.generateMipmaps = false; pushTex.flipY = false;   // 캔버스 위쪽 = 지도 z0 쪽 (뒤집지 않음)
const mouse = { x: 0, y: 0, on: false, wx: 0, wz: 0, pwx: null, pwz: null };
addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight * 2 - 1); mouse.on = true; }, { passive: true });
addEventListener('pointerleave', () => { mouse.on = false; mouse.pwx = null; });
document.addEventListener('mouseleave', () => { mouse.on = false; mouse.pwx = null; }, { signal });
/* 빛 지도(쿠키): 햇빛을 화면 조각마다 '가림판 구멍을 지나왔는가'로 직접 곱함 → 빛줄기·잎 사이 빛이 어느 GPU 에서나 같게 나옴
   (카메라가 잔디에 드리우는 그림자만 그림자 지도로 그림) */
const UC = { uToLocal: { value: new THREE.Matrix4() } };
function cookie(m) {
  const prev = m.onBeforeCompile, key0 = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    Object.assign(sh.uniforms, GU, UC);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uToLocal; varying vec3 vCk;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vCk = (uToLocal * modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCk;\n' + LIT)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= smoothstep(0.22, 0.78, litAt(vCk, 0.0));'));
  };
  m.customProgramCacheKey = () => 'ck|' + (key0 ? key0.call(m) : '') + '|' + m.type;
  m.needsUpdate = true; return m;
}
const WInv = new THREE.Matrix4(), ray = new THREE.Raycaster(), gplane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.08), hit = new THREE.Vector3();
function paintPush(dt) {
  px.globalCompositeOperation = 'source-over';
  px.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 1.6).toFixed(3)})`; px.fillRect(0, 0, PS, PS);     // 천천히 다시 일어남 (약 1초)
  if (mouse.on) {
    ray.setFromCamera(mouse, camera); ray.ray.applyMatrix4(WInv);
    if (ray.ray.intersectPlane(gplane, hit)) {
      const steps = mouse.pwx == null ? 1 : Math.min(12, 1 + Math.ceil(Math.hypot(hit.x - mouse.pwx, hit.z - mouse.pwz) / 0.05));
      for (let i = 0; i < steps; i++) {
        const k = steps === 1 ? 1 : (i + 1) / steps, x = mouse.pwx == null ? hit.x : mouse.pwx + (hit.x - mouse.pwx) * k, z = mouse.pwz == null ? hit.z : mouse.pwz + (hit.z - mouse.pwz) * k;
        const u = (x - FIELD.x0) / FIELD.sx * PS, v = (z - FIELD.z0) / FIELD.sz * PS, r = 0.42 / FIELD.sx * PS;
        const gr = px.createRadialGradient(u, v, 0, u, v, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        px.fillStyle = gr; px.beginPath(); px.arc(u, v, r, 0, 6.283); px.fill();
      }
      mouse.pwx = hit.x; mouse.pwz = hit.z;
    }
  }
  pushTex.needsUpdate = true;
}

/* ---------- 잔디 ---------- */
const DQ = typeof location !== 'undefined' ? location.search : '';   // [진단용] ?gseg= · ?gn= · ?gpush=all
const U = { uTime: { value: 0 }, uPush: { value: pushTex }, uField: { value: new THREE.Vector4(FIELD.x0, FIELD.z0, FIELD.sx, FIELD.sz) } };
function bladeGeo() {
  const SEG = +(DQ.match(/[?&]gseg=(\d+)/) || [])[1] || 7, pos = [], idx = [];
  for (let i = 0; i < SEG; i++) { const t = i / SEG; pos.push(-0.5, t, 0, 0.5, t, 0); }
  pos.push(0, 1, 0);
  for (let i = 0; i < SEG - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const a = (SEG - 1) * 2; idx.push(a, a + 1, SEG * 2);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
function grassMat() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.78, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = '#define PUSHALL ' + (/gpush=all/.test(DQ) ? 'true' : 'false') + '\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aBlade; attribute vec4 aVar; attribute vec4 aHair;
      uniform float uTime; uniform sampler2D uPush; uniform vec4 uField;
      varying float vT; varying float vKind; varying float vRand; varying float vH;
      float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
      vec3 gPos; vec3 gNrm;`)
    .replace('#include <beginnormal_vertex>', `
      {
        float t = position.y, h = aBlade.w, kind = aVar.z;
        vec2 root = aBlade.xy;
        float yaw = aBlade.z; vec2 fd = vec2(cos(yaw), sin(yaw));
        bool hair = kind > 2.5, reed = kind > 1.5;
        // 바람: 들판을 가로질러 지나가는 돌풍 물결 + 잎마다 잔떨림 (갈대는 키가 커서 더 크고 느리게 흔들림)
        vec2 wd = normalize(vec2(0.9, 0.42));
        float gust = vn(root * 0.55 - wd * uTime * 0.9) * 0.75 + vn(root * 1.7 - wd * uTime * 1.6) * 0.25;
        float ph = hair ? aHair.w : aVar.y;
        float flut = sin(uTime * (reed ? 1.1 + ph * 0.5 : 2.2 + ph * 1.6) + ph * 40.0 + dot(root, vec2(3.1, 1.7)));
        float wAmt = (0.12 + 0.75 * gust * gust) * (reed ? 0.75 : kind > 0.5 ? 1.35 : 1.0) + flut * (reed ? 0.07 : kind > 0.5 ? 0.09 : 0.05);
        vec2 uv = (root - uField.xy) / uField.zw; float e = 1.5 / 256.0;
        float p = texture2D(uPush, uv).r;
        vec2 away = fd;
        if (p > 0.0 || PUSHALL) {   // 마우스가 민 자리에서만 기울기(4번 더 읽기)를 구함 — p 가 0 이면 away 는 결과에 쓰이지 않으므로 그림은 같음. 풀잎 하나의 정점들은 같은 길로 가서 분기 비용 없음
          vec2 gr = vec2(texture2D(uPush, uv + vec2(e, 0)).r - texture2D(uPush, uv - vec2(e, 0)).r, texture2D(uPush, uv + vec2(0, e)).r - texture2D(uPush, uv - vec2(0, e)).r);
          float gl = length(gr); away = gl > 1e-5 ? -gr / gl : fd;
        }
        vec2 lean = fd * aVar.w + wd * wAmt + away * p * (reed ? 0.9 : 2.4);
        float A = clamp(length(lean), 0.02, 1.55);
        vec2 ld = normalize(lean + 1e-5);
        vec3 side = vec3(-fd.y, 0.0, fd.x);
        if (!hair) {
          float at = A * t;
          float hor = h * (1.0 - cos(at)) / A, ver = h * sin(at) / A;
          float w = aVar.x * (reed ? (1.0 - 0.5 * t) : kind > 0.5 ? (0.35 + 1.6 * smoothstep(0.62, 0.8, t) * (1.0 - smoothstep(0.86, 1.0, t))) : (1.0 - 0.9 * pow(t, 1.3)));
          gPos = vec3(root.x, 0.0, root.y) + vec3(ld.x * hor, ver, ld.y * hor) + side * position.x * w;
          vec3 tg = normalize(vec3(ld.x * sin(at), cos(at), ld.y * sin(at)));
          gNrm = normalize(mix(cross(side, tg), vec3(0.0, 1.0, 0.0), 0.6));
        } else {
          // 갈대 이삭의 털: 줄기(같은 뿌리·키·휨)의 윗부분 s0 지점에서 바깥으로 뻗어 나와 끝이 처짐 → 솜털 같은 이삭
          float s0 = aHair.x, an = aHair.y, L = aHair.z, at = A * s0;
          vec3 P0 = vec3(root.x, 0.0, root.y) + vec3(ld.x * h * (1.0 - cos(at)) / A, h * sin(at) / A, ld.y * h * (1.0 - cos(at)) / A);
          vec3 tg = normalize(vec3(ld.x * sin(at), cos(at), ld.y * sin(at)));
          vec3 bx = normalize(cross(tg, vec3(0.0, 0.0, 1.0) + vec3(0.001))), by = cross(tg, bx);
          vec3 ov = bx * cos(an) + by * sin(an);
          vec3 dir = normalize(tg * 0.75 + ov * 0.6 + vec3(wd.x, 0.0, wd.y) * 0.25 * (0.4 + gust));
          vec3 droop = vec3(0.0, -1.0, 0.0) * 0.35 + vec3(wd.x, 0.0, wd.y) * 0.25;
          float q = t * L;
          vec3 sd2 = normalize(cross(dir, vec3(0.0, 1.0, 0.0)) + vec3(0.0001));
          gPos = P0 + dir * q + droop * q * q / max(L, 1e-3) + sd2 * position.x * aVar.x * (1.0 - 0.7 * t);
          gNrm = normalize(mix(cross(sd2, dir), vec3(0.0, 1.0, 0.0), 0.7));
        }
        vT = t; vKind = kind; vRand = aVar.y; vH = h;
      }
      vec3 objectNormal = gNrm;
      #ifdef USE_TANGENT
      vec3 objectTangent = vec3(1.0, 0.0, 0.0);
      #endif`)
    .replace('#include <begin_vertex>', 'vec3 transformed = gPos;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vT; varying float vKind; varying float vRand; varying float vH;`)
    .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
      float dry = step(0.88, fract(vRand * 7.31));                                   // 잎 열 장 중 한 장은 마른 잎(누런빛)
      vec3 base = mix(vec3(0.030, 0.062, 0.016), vec3(0.048, 0.090, 0.022), vRand);
      vec3 tip = mix(vec3(0.20, 0.34, 0.07), vec3(0.30, 0.40, 0.10), fract(vRand * 3.7));
      tip = mix(tip, vec3(0.46, 0.42, 0.20), dry * 0.8);
      vec3 gc = mix(base, tip, smoothstep(0.0, 0.95, vT));
      if (vKind > 0.5 && vKind < 1.5) gc = mix(vec3(0.05, 0.09, 0.025), vec3(0.42, 0.42, 0.22), smoothstep(0.35, 1.0, vT));   // 이삭: 끝이 볏짚색
      if (vKind > 1.5 && vKind < 2.5) gc = mix(vec3(0.07, 0.09, 0.03), vec3(0.36, 0.31, 0.18), vT);                          // 갈대 줄기: 아래 초록 → 위 마른 갈색
      if (vKind > 2.5) gc = mix(vec3(0.42, 0.36, 0.24), vec3(0.78, 0.72, 0.58), vT);                                         // 갈대 이삭 털: 은빛 도는 베이지
      vec4 diffuseColor = vec4(gc, opacity);`)
    // 잎이 빛을 받으면 얇은 잎을 빛이 투과해 끝이 환하게 빛남 (해가 비치는 곳에서만 = 그림자 값 이용)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float sh = smoothstep(0.22, 0.78, litAt(vCk, 0.0));   // 빛 지도(가림판을 바닥에 비춘 것)로 판단 — 그림자 지도를 쓰지 않음
        vec3 trans = (vKind > 0.5 ? vec3(1.0, 0.86, 0.55) : vec3(0.55, 0.85, 0.22)) * directionalLights[0].color * sh * (vKind > 2.5 ? 1.0 : pow(vT, 1.5)) * (vKind > 2.5 ? 0.55 : vKind > 0.5 ? 0.30 : 0.18);
        reflectedLight.directDiffuse += min(trans * diffuseColor.rgb * 4.0, vec3(0.6)); }   // 잎 끝 투과광: 세기를 낮추고 상한을 둠 (가는 잎 끝이 한두 화소만 하얗게 튀어 번쩍이던 것 방지)`);
  };
  m.customProgramCacheKey = () => 'grass3';
  cookie(m);
  return m;
}

let grassMesh = null;
function buildGrass(inCam) {
  const N = Math.round((LITE ? 100000 : 240000) * (+(DQ.match(/[?&]gn=([\d.]+)/) || [])[1] || 1)), NW = LITE ? 350 : 700, NR = LITE ? 110 : 220, HR = 26;
  const tot = N + NW + NR * (1 + HR) + 14000;
  const geo = bladeGeo(), B = new Float32Array(tot * 4), V = new Float32Array(tot * 4), Hh = new Float32Array(tot * 4);
  let n = 0, s = 12345; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const clump = (x, z) => Math.sin(x * 3.7 + Math.sin(z * 2.9) * 2.0) * 1.3 + Math.cos(z * 4.1 - x * 1.6) * 1.1;   // 풀이 뭉쳐 같은 쪽으로 눕는 결
  const put = (x, z, kind) => {
    const c = inCam(x, z);
    if (c < 0) return false;
    if (kind === 1 && x * x + z * z < 1.6) return false;   // 키 큰 이삭은 카메라 가까이에 두지 않음 (휘어 넘어오며 카메라 앞을 가렸음)
    let yaw, lean;
    if (kind === 0) { yaw = R() < 0.55 ? clump(x, z) * 0.6 + (R() - 0.5) * 2.2 : R() * 6.283; lean = 0.08 + R() * 0.32; }
    else if (kind === 1) { yaw = 0.4 + (R() - 0.5) * 1.6; lean = 0.35 + R() * 0.45; }
    else { yaw = 0.45 + (R() - 0.5) * 0.9; lean = 0.12 + R() * 0.25; }
    if (c > 0 && kind === 0) lean *= 1 - 0.5 * c;
    const near = c > 0.5 ? 1 - 0.5 * (c - 0.5) : 1;   // 카메라 바로 옆 풀은 짧게: 바닥 가장자리만 살짝 덮고, 필름 출구·몸체 아래쪽을 가리지 않게 (전: 긴 풀이 카메라 앞을 덮어 스크롤할 때 카메라 안에 풀이 보이는 것처럼 보였음)   // 카메라 바로 옆 풀도 다른 풀과 같은 방향·결로 서 있게 (전: 카메라 바깥쪽으로 빙 둘러 눕혀 빗질한 것처럼 보였음) — 오히려 조금 더 꼿꼿하게
    const h = (kind === 2 ? 1.2 + R() * 1.0 : kind === 1 ? 0.45 + R() * 0.5 : (0.10 + R() * 0.13) * (1 + 0.3 * Math.max(0, Math.sin(x * 1.3 + z * 0.7)))) * (kind < 2 ? near : 1);
    B[n * 4] = x; B[n * 4 + 1] = z; B[n * 4 + 2] = yaw; B[n * 4 + 3] = h;
    V[n * 4] = kind === 2 ? 0.009 : kind === 1 ? 0.006 + R() * 0.004 : 0.0055 + R() * 0.0055; V[n * 4 + 1] = R(); V[n * 4 + 2] = kind; V[n * 4 + 3] = lean;
    n++; return true;
  };
  for (let i = 0; n < N && i < N * 3; i++) { const x = (R() * 2 - 1) * 6.2, z = -8.5 + Math.pow(R(), 0.8) * (innerWidth < innerHeight ? 14 : 11.5); put(x, z, 0); }
  const n0 = n;
  for (let i = 0; n < n0 + NW && i < NW * 4; i++) { const x = (R() * 2 - 1) * 5.5, z = -7 + R() * 9.5; put(x, z, 1); }
  // 갈대: 뒤쪽과 양옆에 무리 지어 (카메라 가까이·앞쪽은 비움). 줄기 하나 + 이삭 털 HR 가닥
  const groups = [[-2.6, -2.4], [2.4, -2.8], [-1.2, -4.0], [0.9, -4.6], [3.4, -1.0], [-3.4, 0.2], [-3.6, -4.4], [3.6, -4.8]];
  for (let r = 0; r < NR; r++) {
    const g = groups[r % groups.length], x = g[0] + (R() - 0.5) * 1.1, z = g[1] + (R() - 0.5) * 1.0;
    const k = n; if (!put(x, z, 2)) continue;
    for (let j = 0; j < HR; j++) {
      B.set(B.subarray(k * 4, k * 4 + 4), n * 4); V.set(V.subarray(k * 4, k * 4 + 4), n * 4);
      V[n * 4] = 0.0035; V[n * 4 + 2] = 3;
      Hh[n * 4] = 0.58 + 0.41 * (j / HR) + R() * 0.02; Hh[n * 4 + 1] = R() * 6.283; Hh[n * 4 + 2] = 0.08 + R() * 0.14 * (1.15 - j / HR); Hh[n * 4 + 3] = V[k * 4 + 1];
      n++;
    }
  }
  // 풀밭을 1×1 칸으로 나눠 칸마다 따로 그림 → 화면 밖 칸은 three.js 가 통째로 건너뜀(frustum culling). 풀 모양·배치는 그대로
  // 전: 2×2 칸 + 넉넉한 여백(±1.2, 높이 3.4) → 화면에 보이는 풀은 39% 인데 96% 를 그렸음 (노트북 GPU 에서 히어로가 30fps 로 떨어진 원인)
  // 지금: 칸마다 실제 풀잎으로 경계를 잼. 풀잎의 어느 점도 뿌리에서 잎 길이(갈대는 이삭 털 포함)보다 멀어질 수 없으므로, 그 길이만큼 둘러싼 상자는 바람·마우스에 휘어도 정확함
  const CS = /[?&]gcs=2/.test(location.search) ? 2.0 : 1.0, buckets = new Map();
  for (let i = 0; i < n; i++) { const key = Math.floor(B[i * 4] / CS) + ',' + Math.floor(B[i * 4 + 1] / CS); let b = buckets.get(key); if (!b) buckets.set(key, (b = [])); b.push(i); }
  const mat = grassMat(), group = new THREE.Group();
  for (const [key, ids] of buckets) {
    const [cx, cz] = key.split(',').map(Number);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', geo.getAttribute('position')); g.setIndex(geo.getIndex());
    const pick = (src) => { const a = new Float32Array(ids.length * 4); ids.forEach((id, j) => a.set(src.subarray(id * 4, id * 4 + 4), j * 4)); return new THREE.InstancedBufferAttribute(a, 4); };
    g.setAttribute('aBlade', pick(B)); g.setAttribute('aVar', pick(V)); g.setAttribute('aHair', pick(Hh)); g.instanceCount = ids.length;
    if (CS === 2.0) g.boundingBox = new THREE.Box3(new THREE.Vector3(cx * CS - 1.2, -0.4, cz * CS - 1.2), new THREE.Vector3((cx + 1) * CS + 1.2, 3.4, (cz + 1) * CS + 1.2));   // 비교용(?gcs=2): 예전 경계
    else {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, L = 0;
      for (const id of ids) { const x = B[id * 4], z = B[id * 4 + 1], kind = V[id * 4 + 2], len = B[id * 4 + 3] + (kind > 1.5 ? 0.4 : 0) + 0.02;   // 잎 길이 (+갈대 이삭 털 · 잎 폭 여유)
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; if (len > L) L = len; }
      g.boundingBox = new THREE.Box3(new THREE.Vector3(x0 - L, -L, z0 - L), new THREE.Vector3(x1 + L, L, z1 + L));
    }
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = true; mesh.receiveShadow = true; mesh.castShadow = false; group.add(mesh);
  }
  W.add(group); grassMesh = group;
}

/* ---------- 카메라 모델: scene.js 의 히어로 모델을 복제 (재질은 같은 것을 함께 씀 → 색·질감 동일) ---------- */
const camC = new THREE.Vector3();
const YAW = opt.yaw ?? -0.5, SINK = 0.03;          // 히어로 자세의 좌우 돌림 · 바닥이 잔디 속으로 3% 묻힘
{
  const clone = opt.model.clone(true);
  const drop = []; clone.traverse((o) => { if (o.isLight || o.isCamera) drop.push(o); else if (o.isMesh) { o.castShadow = true; o.receiveShadow = true;
    // 잔디 장면 전용 재질 사본: 초록 반사광·보정에 바디가 탁해지지 않게 색을 조금 밝고 맑게 (scene.js 원본 재질은 그대로)
    if (o.material && !Array.isArray(o.material)) { const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; if (/ABS|Ivory/i.test(m.name)) { m.color.lerp(new THREE.Color(1, 1, 1), 0.35); if ('envMapIntensity' in m) m.envMapIntensity = 0.55; } o.material = cookie(m); } } });
  drop.forEach((o) => o.parent && o.parent.remove(o));
  const holder = new THREE.Group(); camHolder = holder; holder.add(clone); holder.rotation.y = YAW; holder.position.set(0, 0.5 - SINK, 0); W.add(holder);
  // 카메라 바닥 크기: 실제로 보이는 불투명 몸체만으로 잼 (전: 숨겨 둔 출력 사진·플래시 빛까지 포함돼 바닥 자리가 실제보다 커서 카메라 둘레에 풀이 없이 비어 보였음)
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3(), tb = new THREE.Box3(), inv = new THREE.Matrix4().copy(clone.matrixWorld).invert(), mm = new THREE.Matrix4();
  clone.traverseVisible((o) => { if (!o.isMesh || !o.geometry) return; const m = o.material; if (!m || (m.transparent && m.opacity < 0.5) || m.opacity === 0 || m.colorWrite === false) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(mm.multiplyMatrices(clone.matrix, mm.copy(inv).multiply(o.matrixWorld))); box.union(tb); });
  if (box.isEmpty()) box.setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  const hw = size.x / 2, hd = size.z / 2, cy = Math.cos(-YAW), sy = Math.sin(-YAW);
  buildGrass((x, z) => {
    const lx = x * cy - z * sy, lz = x * sy + z * cy, d = Math.max(Math.abs(lx) - hw, Math.abs(lz) - hd);
    if (d < -0.025) return -1;
    return d < 0.22 ? 1 - Math.max(0, d) / 0.22 : 0;
  });
}

/* ---------- 화면 ---------- */
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  const pr = renderer.getPixelRatio(), W = Math.round(w * pr), H = Math.round(h * pr);
  rtA.setSize(W, H); rtB.setSize(W, H); rtQ1.setSize(W >> 2, H >> 2); rtQ2.setSize(W >> 2, H >> 2);
  for (const p of [passH, passV]) p.material.uniforms.uRes.value.set(W, H);
  pBright.u.uRes.value.set(W, H); pBH.u.uRes.value.set(W >> 2, H >> 2); pBV.u.uRes.value.set(W >> 2, H >> 2);
  passH.material.uniforms.uDir.value.set(1, 0); passV.material.uniforms.uDir.value.set(0, 1);
}
/* ---------- 빛 판정(가림판 구멍을 지나는가) — 공기 중 빛줄기·먼지 반짝임이 바닥의 빛줄기와 같은 자리에 생기도록 ---------- */
gobo.updateMatrixWorld(true);
// 공기 중 빛줄기·먼지용 빛 지도: 가림판 그림을 작게(256) 줄여 흐린 것 — 밉맵에 기대지 않음
// (노트북 GPU 에서 밉맵 단계 읽기가 그림과 달라 화면 전체가 뿌옇고 흰 점이 끓었음)
const litMap = (() => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const q = document.createElement('canvas'); q.width = q.height = 160; q.getContext('2d').drawImage(gTex.image, 0, 0, 160, 160);
  g.imageSmoothingEnabled = true; g.drawImage(q, 0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; })();
const GU = { tGobo: { value: litMap }, uGInv: { value: gobo.matrixWorld.clone().invert() }, uGN: { value: SUN_DIR.clone() }, uGP: { value: gobo.position.clone() }, uSun: { value: SUN_DIR.clone() } };

const LIT = `uniform sampler2D tGobo; uniform mat4 uGInv; uniform vec3 uGN, uGP, uSun;
  float litAt(vec3 p, float soft){ float s = dot(uGN, uGP - p) / dot(uGN, uSun); vec3 q = p + uSun * s;
    vec2 l = (uGInv * vec4(q, 1.0)).xy / 40.0 + 0.5; if (any(lessThan(l, vec2(0.0))) || any(greaterThan(l, vec2(1.0)))) return 0.0;
    return clamp(1.0 - textureLod(tGobo, l, 0.0).a, 0.0, 1.0); }`;


/* ---------- 사진처럼 마무리: 위·아래 초점 흐림 · 공기 중 빛줄기 · 빛 번짐(블룸) · 보정 · 필름 입자 ---------- */
const HF = { type: THREE.HalfFloatType };
// 멀티샘플(4) 끔: 인텔 Arc 등에서 반정밀도+멀티샘플 화면을 합칠 때 가는 잔디 잎 가장자리에 흰 점이 생기고 번짐(블룸)으로 뿌옇게 퍼졌음
const rtA = new THREE.WebGLRenderTarget(1, 1, { samples: LITE ? 2 : 4, ...HF }) /* 장면을 그리는 타깃에 MSAA: 캔버스의 antialias 는 렌더 타깃에는 적용되지 않아 카메라 가장자리에 계단이 보였음 */, rtB = new THREE.WebGLRenderTarget(1, 1, HF);
const rtQ1 = new THREE.WebGLRenderTarget(1, 1, HF), rtQ2 = new THREE.WebGLRenderTarget(1, 1, HF);
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SAFE = 'vec4 sf(vec4 v){ return (any(isnan(v)) || any(isinf(v))) ? vec4(0.0) : min(v, vec4(4.0)); }';
const fsPass = (mat) => { const sc = new THREE.Scene(); sc.add(new THREE.Mesh(fsGeo, mat)); return { sc, u: mat.uniforms }; };
// 블룸: 밝은 부분만 뽑아 1/4 크기에서 넓게 흐림
const pBright = fsPass(new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uRes: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false,
  fragmentShader: SAFE + `uniform sampler2D tSrc; uniform vec2 uRes; varying vec2 vUv;
    void main(){ vec4 c = vec4(0.0); for (int i = 0; i < 4; i++) { vec2 o = (vec2(i % 2, i / 2) - 0.5) * 2.0 / uRes; c += sf(texture2D(tSrc, vUv + o)); }
      c /= 4.0; float l = dot(c.rgb, vec3(0.3, 0.55, 0.15)); gl_FragColor = vec4(c.rgb * smoothstep(1.6, 3.2, l), 1.0); }` }));
const gauss = (dir) => fsPass(new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uRes: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false,
  fragmentShader: SAFE + `uniform sampler2D tSrc; uniform vec2 uRes; varying vec2 vUv;
    void main(){ vec4 a = vec4(0.0); float ws = 0.0; for (int i = -8; i <= 8; i++) { float f = float(i), w = exp(-f * f / 32.0); a += sf(texture2D(tSrc, vUv + vec2(${dir}) / uRes * f * 1.5)) * w; ws += w; } gl_FragColor = a / ws; }` }));
const pBH = gauss('1.0, 0.0'), pBV = gauss('0.0, 1.0');
const blurMat = (last) => new THREE.ShaderMaterial({
  uniforms: Object.assign({ tSrc: { value: null }, tBloom: { value: null }, uDir: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uTime: U.uTime,
    uInvPV: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uWInv: { value: new THREE.Matrix4() }, uVolK: { value: 1 }, uBloomK: { value: 1 }, uGrainK: { value: 1 } }, GU),
  vertexShader: VS,
  fragmentShader: SAFE + (last ? LIT : '') + `uniform sampler2D tSrc, tBloom; uniform vec2 uDir, uRes; uniform float uTime; uniform mat4 uInvPV, uWInv; uniform vec3 uCam; uniform float uVolK, uBloomK, uGrainK; varying vec2 vUv;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      float y = vUv.y;
      float r = 0.7 + 7.5 * smoothstep(0.55, 1.0, y) + 2.6 * smoothstep(0.3, 0.0, y);    // 전체가 아주 살짝 부드럽고, 위(먼 곳)는 많이 · 아래(가까운 곳)는 조금 흐림
      vec4 acc = vec4(0.0); float ws = 0.0;
      for (int i = -6; i <= 6; i++) { float fi = float(i), w = exp(-fi * fi / 18.0); acc += sf(texture2D(tSrc, vUv + uDir / uRes * fi * r / 6.0 * 1.6)) * w; ws += w; }
      vec4 c = acc / ws;
      ${last ? `
      // 공기 중 빛줄기: 시선을 따라 바닥까지 걸어가며, 가림판 구멍을 지나온 햇빛이 닿는 공기만큼 더함 (바닥 가까이 짙게)
      { vec4 wp = uInvPV * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 rdW = normalize(wp.xyz / wp.w - uCam);
        vec3 cam = (uWInv * vec4(uCam, 1.0)).xyz, rd = normalize(mat3(uWInv) * rdW);   // 잔디 바닥 기준 좌표로 (바닥이 기울어 있어도 맞게)
        if (rd.y < -0.01) {
          float t0 = max(0.0, (2.8 - cam.y) / rd.y), t1 = -cam.y / rd.y, st = (t1 - t0) / 22.0, j = 0.5 + 0.25 * (h21(floor(vUv * uRes * 0.5)) - 0.5);   // 시작점 흔들림은 아주 작게, 시간에 따라 끓지 않게
          float sh = 0.0;
          for (int i = 0; i < 22; i++) { vec3 p = cam + rd * (t0 + (float(i) + j) * st); sh += litAt(p, 4.0) * exp(-p.y * 1.1); }
          c.rgb += vec3(1.0, 0.82, 0.55) * min(sh * st * 0.045, 0.12) * uVolK;
        } }
      c.rgb += sf(texture2D(tBloom, vUv)).rgb * 0.3 * uBloomK;                       // 밝은 곳이 번져 보이는 빛 (렌즈 번짐)
      vec2 q = vUv - vec2(0.5, 0.52); c.rgb *= 1.0 - 0.22 * smoothstep(0.18, 0.75, dot(q * vec2(1.0, 1.25), q * vec2(1.0, 1.25)) * 2.0);
      c.rgb *= mix(1.0, 0.85, smoothstep(0.72, 1.0, y));
      gl_FragColor = c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // 사진 보정: 대비를 낮춰 부드럽게(필름처럼 그늘을 살짝 들어 올림), 밝은 곳은 따뜻하게, 채도는 조금 낮춤
      vec3 g = gl_FragColor.rgb;
      g = g * 0.985 + 0.008 * vec3(0.9, 1.0, 0.86);   // 그늘은 거의 들어 올리지 않음 → 빛과 그늘의 명암이 또렷하게
      float L = dot(g, vec3(0.299, 0.587, 0.114));
      g = mix(vec3(L), g, 0.97);
      g *= mix(vec3(0.97, 1.0, 0.99), vec3(1.015, 1.0, 0.975), smoothstep(0.35, 0.9, L));   // 밝은 곳(카메라 바디)이 노랗게 뜨지 않게 따뜻함은 아주 살짝만
      g += (h21(vUv * uRes + fract(uTime * 1.3) * 91.0) - 0.5) * 0.025 * uGrainK;       // 필름 입자
      gl_FragColor.rgb = (any(isnan(g)) || any(isinf(g))) ? vec3(0.0) : clamp(g, 0.0, 1.0);` : 'gl_FragColor = c;'}
    }`,
  depthTest: false, depthWrite: false, toneMapped: !!last,
});
const passH = new THREE.Mesh(fsGeo, blurMat(false)), passV = new THREE.Mesh(fsGeo, blurMat(true));
const sH = new THREE.Scene(); sH.add(passH); const sV = new THREE.Scene(); sV.add(passV);
addEventListener('resize', resize); resize();
let last = performance.now(), t0 = last;
const Ry = new THREE.Matrix4().makeRotationY(-YAW), Tg = new THREE.Matrix4().makeTranslation(0, -(0.5 - SINK), 0), mc = new THREE.Vector3();
let ok = true;
// 점검용: 주소 끝 #g=direct,novol,... 로 장면 요소를 하나씩 끄고 켬 (실제 기기 GPU 에서 원인 찾기). #g= 가 있으면 화면 왼쪽 아래에 GPU 정보·오류 표시
let dbgEl = null;
const readDbg = () => { const m = /[#&]g=([^&]*)/.exec(location.hash); window.__GDBG = m ? Object.fromEntries(m[1].split(',').filter(Boolean).map((k) => [k, 1])) : {}; return !!m; };
if (readDbg()) { try { const gl = renderer.getContext(), di = gl.getExtension('WEBGL_debug_renderer_info');
  dbgEl = document.createElement('pre'); dbgEl.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;margin:0;padding:6px 8px;font:11px/1.4 monospace;color:#0f0;background:rgba(0,0,0,.75);pointer-events:none;white-space:pre-wrap;max-width:60vw';
  dbgEl.textContent = ['gpu: ' + (di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : '?'), 'cbf: ' + !!gl.getExtension('EXT_color_buffer_float') + ' hfl: ' + !!gl.getExtension('OES_texture_half_float_linear') + ' ffl: ' + !!gl.getExtension('OES_texture_float_linear'), 'flags: ' + Object.keys(window.__GDBG).join(',')].join('\n');
  document.body.appendChild(dbgEl); } catch (e) {} }
addEventListener('hashchange', readDbg);
// 점검용 단축키 (Alt + 숫자): 1 후처리 없이 · 2 공기 빛줄기 · 3 번짐 · 4 잔디 · 5 바닥 · 6 먼지 · 7 카메라 · 8 주변광 · 9 입자 · 0 정보 표시
addEventListener('keydown', (e) => {
  if (!e.altKey || !/^Digit\d$/.test(e.code)) return; e.preventDefault();
  const k = ['info', 'direct', 'novol', 'nobloom', 'nograss', 'noground', 'nomotes', 'nocam', 'noenv', 'nograin'][+e.code.slice(5)];
  const D = window.__GDBG = window.__GDBG || {}; D[k] = D[k] ? 0 : 1;
  if (!dbgEl) { dbgEl = document.createElement('pre'); dbgEl.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;margin:0;padding:6px 8px;font:12px/1.4 monospace;color:#0f0;background:rgba(0,0,0,.8);pointer-events:none;white-space:pre-wrap;max-width:70vw'; document.body.appendChild(dbgEl); }
  let info = ''; try { const gl = renderer.getContext(), di = gl.getExtension('WEBGL_debug_renderer_info'); info = (di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : '?') + '\ncbf ' + !!gl.getExtension('EXT_color_buffer_float') + ' hfl ' + !!gl.getExtension('OES_texture_half_float_linear') + ' ffl ' + !!gl.getExtension('OES_texture_float_linear') + ' ok ' + ok; } catch (er) {}
  dbgEl.textContent = info + '\nON: ' + Object.keys(D).filter((x) => D[x]).join(',');
});
const TOP = opt.top || null, tctx = TOP && TOP.getContext('2d'), MK = document.createElement('canvas'), mctx = MK.getContext('2d');
const maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); let maskHide = null;
// 위 겹 마스크(카메라 모양)의 셰이더도 미리 준비 — 처음 그릴 때 그 자리에서 컴파일하며 멈추지 않게
const maskWarm = () => { let m = null; camHolder && camHolder.traverse((o) => { if (!m && o.isMesh) m = o; }); if (!m) return null; const sc = new THREE.Scene(); sc.add(new THREE.Mesh(m.geometry, maskMat)); return renderer.compileAsync(sc, camera); };
const camBoxL = new THREE.Box3(), _cv = new THREE.Vector3(); let camBoxOk = false;
function camRect(pr) {   // 카메라(위 겹에 옮길 부분)의 화면 사각형 — 캔버스 픽셀 단위, 넉넉한 여백 포함
  if (!camHolder) return { x: 0, y: 0, w: canvas.width, h: canvas.height };
  if (!camBoxOk) { camBoxL.setFromObject(camHolder, true).applyMatrix4(WInv); camBoxOk = !camBoxL.isEmpty(); if (!camBoxOk) return { x: 0, y: 0, w: canvas.width, h: canvas.height }; }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    _cv.set(i & 1 ? camBoxL.max.x : camBoxL.min.x, i & 2 ? camBoxL.max.y : camBoxL.min.y, i & 4 ? camBoxL.max.z : camBoxL.min.z).applyMatrix4(W.matrixWorld).project(camera);
    if (_cv.z > 1) return { x: 0, y: 0, w: canvas.width, h: canvas.height };   // 카메라 뒤쪽 — 안전하게 전체
    x0 = Math.min(x0, _cv.x); x1 = Math.max(x1, _cv.x); y0 = Math.min(y0, _cv.y); y1 = Math.max(y1, _cv.y);
  }
  const CW = canvas.width, CH = canvas.height, pad = 16 * pr;
  const L = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * CW - pad)), Rr = Math.min(CW, Math.ceil((x1 * 0.5 + 0.5) * CW + pad));
  const T = Math.max(0, Math.floor((0.5 - y1 * 0.5) * CH - pad)), Bt = Math.min(CH, Math.ceil((0.5 - y0 * 0.5) * CH + pad));
  return { x: L, y: T, w: Math.max(0, Rr - L), h: Math.max(0, Bt - T) };
}
function frame(vis) {
  if (!ok) return false;
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (vis <= 0.003) { if (TOP && TOP.style.opacity !== '0') TOP.style.opacity = '0'; return true; }
  try {
    const sc = opt.camera, pv = opt.pivot;
    sc.updateMatrixWorld(); pv.updateMatrixWorld(true);
    if (camera.aspect !== sc.aspect) { camera.aspect = sc.aspect; }
    camera.projectionMatrix.copy(sc.projectionMatrix); camera.projectionMatrixInverse.copy(sc.projectionMatrixInverse);
    camera.matrix.copy(sc.matrixWorld); camera.matrixWorldNeedsUpdate = true; camera.updateMatrixWorld(true); camera.position.setFromMatrixPosition(camera.matrixWorld);
    W.matrix.copy(pv.matrixWorld).multiply(Ry).multiply(Tg); if (!W.matrix.equals(lastWM)) { lastWM.copy(W.matrix); renderer.shadowMap.needsUpdate = true; } W.matrixWorldNeedsUpdate = true; W.updateMatrixWorld(true); WInv.copy(W.matrixWorld).invert(); UC.uToLocal.value = WInv;
    sun.position.copy(W.localToWorld(_v.copy(SUN_DIR).multiplyScalar(12))); sun.target.position.copy(W.localToWorld(_v.set(0, 0, 0))); sun.target.updateMatrixWorld();
    fill.position.copy(camera.position).add(_v.set(0, 2, 0)); fill.target.position.setFromMatrixPosition(pv.matrixWorld); fill.target.updateMatrixWorld();
    U.uTime.value = (now - t0) / 1000;
    const D = window.__GDBG || {};
    if (grassMesh) grassMesh.visible = !D.nograss; ground.visible = !D.noground; if (camHolder) camHolder.visible = !D.nocam;
    { const u = passV.material.uniforms; u.uVolK.value = D.novol ? 0 : 1; u.uBloomK.value = D.nobloom ? 0 : 1; u.uGrainK.value = D.nograin ? 0 : 1; }
    scene.environmentIntensity = D.noenv ? 0 : 0.12; hemi.intensity = D.nohemi ? 0 : 0.1;
    if (D.direct) { renderer.setRenderTarget(null); renderer.render(scene, camera); return true; }
    paintPush(dt);
    
    renderer.setRenderTarget(rtA); renderer.render(scene, camera);
    pBright.u.tSrc.value = rtA.texture; renderer.setRenderTarget(rtQ1); renderer.render(pBright.sc, fsCam);
    pBH.u.tSrc.value = rtQ1.texture; renderer.setRenderTarget(rtQ2); renderer.render(pBH.sc, fsCam);
    pBV.u.tSrc.value = rtQ2.texture; renderer.setRenderTarget(rtQ1); renderer.render(pBV.sc, fsCam);
    passH.material.uniforms.tSrc.value = rtA.texture; renderer.setRenderTarget(rtB); renderer.render(sH, fsCam);
    const uv = passV.material.uniforms; uv.tSrc.value = rtB.texture; uv.tBloom.value = rtQ1.texture;
    uv.uInvPV.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); uv.uCam.value.copy(camera.position); uv.uWInv.value.copy(WInv);
    // 카메라 모양(마스크)을 먼저 그려 복사해 두고 → 최종 화면을 그린 뒤, 위 캔버스에 '카메라 모양 안쪽만' 옮겨 그림
    if (TOP) {
      if (TOP.width !== canvas.width || TOP.height !== canvas.height) { TOP.width = MK.width = canvas.width; TOP.height = MK.height = canvas.height; }
      const fade = Math.min(1, Math.max(0, (vis - 0.15) / 0.7)), topOp = fade * fade * (3 - 2 * fade);
      // 카메라가 화면에서 차지하는 사각형만 마스크·복사 (전: 화면 전체를 두 번 복사 — 메인 스레드를 가장 오래 붙잡던 작업이라 마우스 커서까지 늦게 따라왔음). 결과 그림은 같음
      const pr = renderer.getPixelRatio(), R = camRect(pr), show = topOp > 0.003 && R.w > 0 && R.h > 0;   // 위 겹(잔디 장면의 카메라): 배경이 옅어지는 동안 천천히 걷힘 → 아래의 원래 카메라로 서서히 넘어감
      if (show) {
        const keep = W.children.map((c) => c.visible); W.children.forEach((c) => { c.visible = c === camHolder; });
        if (!maskHide) { maskHide = []; camHolder.traverse((o) => { if (o.isMesh) { const m = o.material; if (!m || (m.transparent && m.opacity < 0.5) || m.opacity === 0 || m.colorWrite === false || m.visible === false) maskHide.push(o); } else if (o.isSprite || o.isPoints || o.isLine) maskHide.push(o); }); }   // 비치거나 숨은 부분(플래시 빛·출력 사진 등)은 카메라 모양에서 뺌
        const hv = maskHide.map((o) => o.visible); maskHide.forEach((o) => { o.visible = false; });
        const bg = scene.background, fg = scene.fog, tm = renderer.toneMapping, au = renderer.shadowMap.autoUpdate;
        scene.background = null; scene.fog = null; scene.overrideMaterial = maskMat; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0);
        renderer.setScissorTest(true); renderer.setScissor(R.x / pr, (canvas.height - R.y - R.h) / pr, R.w / pr, R.h / pr); renderer.clear(); renderer.render(scene, camera); renderer.setScissorTest(false);
        mctx.clearRect(0, 0, MK.width, MK.height); mctx.drawImage(canvas, R.x, R.y, R.w, R.h, R.x, R.y, R.w, R.h);
        maskHide.forEach((o, i) => { o.visible = hv[i]; });
        W.children.forEach((c, i) => { c.visible = keep[i]; }); scene.background = bg; scene.fog = fg; scene.overrideMaterial = null; renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = au;
      }
      renderer.setRenderTarget(null); renderer.render(sV, fsCam);
      if (show) { tctx.globalCompositeOperation = 'source-over'; tctx.clearRect(0, 0, TOP.width, TOP.height); tctx.drawImage(canvas, R.x, R.y, R.w, R.h, R.x, R.y, R.w, R.h); tctx.globalCompositeOperation = 'destination-in'; tctx.drawImage(MK, R.x, R.y, R.w, R.h, R.x, R.y, R.w, R.h); tctx.globalCompositeOperation = 'source-over'; }
      const op = show ? topOp.toFixed(3) : '0'; if (TOP.style.opacity !== op) TOP.style.opacity = op;
      if (TOP.style.filter !== canvas.style.filter) TOP.style.filter = canvas.style.filter;
    } else { renderer.setRenderTarget(null); renderer.render(sV, fsCam); }
    if (!live) { live = true; requestAnimationFrame(() => { document.documentElement.dataset.grassLive = ''; }); }   // 첫 장면을 그렸으면 포스터를 걷음
    return true;
  } catch (e) { console.error('[grass]', e); if (dbgEl) dbgEl.textContent += '\nERR ' + (e && e.message); ok = false; return false; }
}
// 셰이더 미리 준비: 처음 그릴 때 한꺼번에 컴파일하느라 화면이 멈추지 않게, 로딩 화면이 떠 있는 동안 병렬로(KHR_parallel_shader_compile) 컴파일
let live = false;
const ready = (async () => {
  try {
    opt.pivot.updateMatrixWorld(true); opt.camera.updateMatrixWorld();
    camera.projectionMatrix.copy(opt.camera.projectionMatrix); camera.projectionMatrixInverse.copy(opt.camera.projectionMatrixInverse);
    camera.matrix.copy(opt.camera.matrixWorld); camera.matrixWorldNeedsUpdate = true; camera.updateMatrixWorld(true);
    await Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(sH, fsCam), renderer.compileAsync(sV, fsCam), renderer.compileAsync(pBright.sc, fsCam), renderer.compileAsync(pBH.sc, fsCam), renderer.compileAsync(pBV.sc, fsCam), maskWarm()]);
  } catch (e) {}
})();
if (signal) signal.addEventListener('abort', () => { ok = false; try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { /* 이미 정리됨 */ } const R = document.documentElement; delete R.dataset.grass; delete R.dataset.grassLive; delete window.__GDBG; });
return { frame, ready, get ok() { return ok; } };
}
