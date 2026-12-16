import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CameraDetail, { boxForContent, containRect, contentBox, detailFrontRect, drawnRect } from '@/pages/Compare/components/CameraDetail/CameraDetail.jsx';
import { COMPARE_PRODUCTS } from '@/pages/Compare/data/compareProducts.js';
import {
  BIG_CAMERA,
  CAMERA_MODEL,
  FINDER_CAMERAS,
  getComposition,
  getGridState,
  getTrio,
} from '@/pages/Compare/data/compareFinderCameras.js';
import ChoiceCard from './ChoiceCard.jsx';
import CompareGuide from './CompareGuide.jsx';
import RulerCard from './RulerCard.jsx';
import styles from './CompareQuestions.module.css';

/*
 * 카메라 모션 — Vitra 의자 고르기 화면을 영상으로 보고 맞춘 값이다. (시안에 모션 수치가 없어서 임시값이다)
 * 선택이 바뀌면 ① 카메라들이 아주 빠르게 가운데로 모이고 ② 새 자리로 퍼지며 감속해서 자리 잡는다. 돌지 않는다.
 * 어울리는 카메라 3대는 큰 자리로 퍼진다.
 */
// 마우스 패럴랙스 — 예전 히어로에 썼던 값 그대로 (Framer "Motion Parallax Pro" 참고, 시안에서 확정된 수치는 아니다)
//  마우스 반대 방향으로 움직이고, 카메라마다 깊이(PARALLAX_DEPTHS)가 달라 움직이는 양이 다르다. 터치 기기·동작 줄이기 설정에서는 끈다.
const PARALLAX_REACH = 34; // 화면 가로 1920 기준 최대 이동량(px). 화면 폭에 비례해 줄고 늘어난다
const PARALLAX_EASE = 0.07; // 클수록 마우스를 빨리 따라온다
const PARALLAX_DEPTHS = [0.7, 1.05, 0.85, 1.15, 0.65, 0.95, 1.25, 1.1, 0.75, 1.2, 0.8, 1, 0.7, 0.9];
const ENTER_PUSH = 620; // 카메라가 들어오기 시작하는 거리 (1920 x 1080 기준 px)
const ENTER_STAGGER = 160; // 가운데 카메라와 가장 바깥 카메라의 출발 시간 차(ms)
const GATHER_DURATION = 170; // ① 가운데로 모이는 시간(ms) — 빠르다
const SPREAD_DURATION = 720; // ② 새 자리로 퍼지는 시간(ms) — 처음엔 빠르고 끝으로 갈수록 느려진다
const STAGGER = 110; // 카메라마다 퍼지기 시작하는 시간이 어긋나는 최대 시간(ms)
const GATHER_SCALE = 0.5; // 가운데로 모였을 때의 크기 비율
const SPREAD_FROM_SCALE = 0.45; // 가운데에서 퍼지기 시작할 때의 크기 비율
const CLUSTER_RADIUS = [50, 170]; // 모이는 지점이 가운데에서 흩어지는 거리(시안 px) — 한 점이 아니라 뭉치로 모인다
const SETTLE_DELAY = 160; // 눈금을 움직이다 멈춘 뒤 카메라가 반응하기까지 (드래그 중 계속 움직이는 것을 막는다)
const CENTER = { x: 960, y: 500 }; // 카메라가 모이는 중심 (1920 x 1080 화면의 가운데 위쪽)
const OPEN_FLIGHT = 520; // 누른 카메라가 상세 창 정면 사진 자리로 커지며 옮겨 가는 시간(ms) — 참고 영상에서 잰 값
const OPEN_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'; // 오른쪽 흰 칸이 열리는 것과 같은 곡선 (CameraDetail.module.css 의 panel-in)
const RETURN_HOLD = 380; // 상세를 닫은 뒤 카메라가 큰 채로 머무는 시간(ms) — 참고 영상에서 잰 값
const RETURN_SHRINK = 320; // 카메라가 원래 자리로 줄어들며 돌아가는 시간(ms)
const RETURN_EASE = 'cubic-bezier(0.55, 0, 0.25, 1)'; // 천천히 출발해 빠르게 줄어들고 끝에서 부드럽게 멈춤
const FOCUS_DIM = 550; // 추천 카메라를 누른 뒤 주변 카메라가 바래는 동안 기다렸다가 상세 창을 띄우는 시간(ms) — 시안 없는 임시값

const easeIn = (t) => t * t * t;
const easeOut = (t) => 1 - (1 - t) ** 4;
const lerp = (a, b, t) => a + (b - a) * t;

/** 카메라마다 정해 두는 모이는 지점 (가운데 둘레의 뭉치 안) */
const clusterPoint = (order) => {
  const angle = order * 2.399963; // 황금각: 고르게 흩어진다
  const radius = lerp(CLUSTER_RADIUS[0], CLUSTER_RADIUS[1], (order * 0.6180339887) % 1);
  return { cx: CENTER.x + Math.cos(angle) * radius, cy: CENTER.y + Math.sin(angle) * radius };
};

/** 지금 자리(from) → 가운데 뭉치 → 새 자리(to). time 은 이 카메라의 모션이 시작된 뒤 흐른 시간(ms) */
function move(from, to, cluster, time) {
  if (time < GATHER_DURATION) {
    const e = easeIn(Math.max(0, time) / GATHER_DURATION);
    return {
      cx: lerp(from.cx, cluster.cx, e),
      cy: lerp(from.cy, cluster.cy, e),
      size: lerp(from.size, from.size * GATHER_SCALE, e),
      op: from.op,
      z: to.z,
    };
  }
  const e = easeOut(Math.min(1, (time - GATHER_DURATION) / SPREAD_DURATION));
  return {
    cx: lerp(cluster.cx, to.cx, e),
    cy: lerp(cluster.cy, to.cy, e),
    size: lerp(to.size * SPREAD_FROM_SCALE, to.size, e),
    op: lerp(from.op * GATHER_SCALE, to.op, Math.min(1, e * 2)), // 퍼지는 초반에 빠르게 나타난다
    z: to.z,
  };
}

/** 질문마다 답하는 방식(step.ui)에 맞는 카드 — 눈금이면 RulerCard, 나머지는 버튼 카드(ChoiceCard) */
function QuestionCard({ variant, ...props }) {
  return variant === 'ruler' || !variant ? <RulerCard {...props} /> : <ChoiceCard variant={variant} {...props} />;
}

/**
 * Compare 질문 화면 (Figma 3510:654) — 카메라가 배경에 깔리고 아래에 질문 카드가 있다. 카드는 질문마다 답하는 방식에 맞춰 눈금 카드나 버튼 카드가 된다(Figma 3655:1622).
 * 눈금을 좌우로 끌면 가운데 검은 선 위의 문구가 선택지로 바뀌고, 그 선택에 어울리는 카메라 3대가 가운데에 크게 모인다. (카메라는 가운데로 확 모였다가 새 자리로 퍼진다)
 * 단, 첫 질문에 답하기 전까지는 카메라가 격자로 그대로 멈춰 있고, 첫 질문에 답한 뒤부터 3대 추천 모양으로 바뀐다.
 * 질문이 열릴 때마다(맨 처음 질문 제외 — 첫 질문은 번호 없이 눈금 카드가 아래에서 올라온다) 먼저 눈금 카드 자리에 질문 번호 "2 / 5" 같은 번호가 잠깐 나온다 (Figma 3537:838). 그동안 카메라는 그 질문에 어울리는 배치로 모여 있고, 번호가 사라지면 눈금 카드가 나타난다.
 * 질문은 compareSteps.js 의 STEP 01~05 를 한 장씩 보여 준다.
 * 가운데에 크게 모인 추천 카메라 3대를 누르면 카메라 상세 창(CameraDetail)이 화면을 덮으며 열린다. (참고: Vitra 제품 상세) ">" 로 선택을 확정하고 다음 질문(마지막이면 결과)으로, "<" 로 이전 질문으로 간다.
 */
const BETWEEN_MS = 900; // 진척도를 보여 주는 시간(ms) — 상자가 덮이고(0.3초) 번호가 올라온 뒤 잠깐 머문다. 시안 없는 임시값

export default function CompareQuestions({ steps, answers, stepIndex, locked = false, onChoose, onBack }) {
  const step = steps[stepIndex];
  const answeredIndex = Math.max(0, step.options.findIndex((option) => option.id === answers[step.id]));
  // 눈금을 움직이는 동안의 선택지. 질문이 바뀌면 이전에 답한 선택지(없으면 첫 번째)에서 다시 시작한다.
  const [preview, setPreview] = useState({ stepId: step.id, index: answeredIndex });
  const index = preview.stepId === step.id ? preview.index : answeredIndex;
  const [touchedStep, setTouchedStep] = useState(null); // 눈금을 움직여 본 질문
  // 답을 고르면 다음 질문으로 넘어가기 전에 카드 가운데에 진척도("2 / 5")를 잠깐 보여 준다 (PM 레퍼런스: Vitra Chair Finder)
  const [between, setBetween] = useState(null); // 보여 줄 다음 질문 번호 (null = 안 보임)
  const betweenTimer = useRef(0);
  useEffect(() => () => clearTimeout(betweenTimer.current), []);
  const answerAndGo = (stepId, optionId) => {
    if (between) return;
    if (stepIndex >= steps.length - 1) {
      onChoose(stepId, optionId); // 마지막 질문은 바로 결과(로딩)로
      return;
    }
    // 답은 진척도가 뜨는 순간 바로 넘긴다 — 다음 질문으로 바뀌는 데 걸리는 시간(useCompareSteps 의 ADVANCE_DELAY)이 진척도 뒤에서 지나가서,
    // 진척도가 걷히면 곧바로 다음 질문이 보인다. (전: 진척도가 걷힌 뒤에 답을 넘겨서 이전 질문이 잠깐 다시 보였다가 넘어갔음)
    setBetween(stepIndex + 2);
    onChoose(stepId, optionId);
    betweenTimer.current = setTimeout(() => setBetween(null), BETWEEN_MS);
  };
  const setIndex = (next) => {
    setPreview({ stepId: step.id, index: next });
    setTouchedStep(step.id);
  };

  // 눈금이 멈춘 뒤에야 카메라가 반응한다
  const [settled, setSettled] = useState({ stepId: step.id, index });
  useEffect(() => {
    const timer = setTimeout(() => setSettled({ stepId: step.id, index }), SETTLE_DELAY);
    return () => clearTimeout(timer);
  }, [step.id, index]);

  // 질문 카드는 처음부터 제자리에 놓여 있다 (올라오는 모션 없음).
  // 몇 번째 질문인지는 카드 아래 점(Figma 4910:2563)으로 보여 준다 — 질문 사이에 번호 카드를 따로 띄우지 않는다.

  // 첫 질문 안내 (Figma 4861:2494): 찾아보기로 처음 들어와 아직 아무것도 답하지 않았을 때만 보여 준다.
  // 어두운 곳을 누르거나, 첫 질문에서 선택지를 고르면(답하면) 내려간다.
  const [guideOpen, setGuideOpen] = useState(() => stepIndex === 0 && !answers[step.id]);
  const showGuide = guideOpen && stepIndex === 0 && !answers[step.id] && touchedStep !== step.id;
  const closeGuide = useCallback(() => setGuideOpen(false), []);

  const option = step.options[Math.min(settled.stepId === step.id ? settled.index : index, step.options.length - 1)];
  // 카메라는 첫 질문에 답하기 전까지는 격자로 그대로 멈춰 있고(trio 가 null), 첫 질문에 답한 뒤부터 어울리는 3대를 추천하는 모양으로 바뀐다.
  // 3대는 최종 결과와 같은 점수 계산으로 고른다: 앞에서 답한 질문들 + 지금 질문에서 눈금이 가리키는 선택지.
  // - 첫 질문: 아직 아무것도 고르지 않았으면 카메라는 가만히 있다. 고르면(">" 를 누르기 전이라도) 고른 선택지를 따라 바뀐다.
  // - 둘째 질문부터: 처음엔 앞에서 답한 선택들로 고른 3대를 보여 주고, 눈금을 움직이면 가리키는 선택지까지 넣어 다시 고른다.
  const partial = useMemo(() => {
    if (stepIndex === 0 && !answers[step.id] && touchedStep !== step.id) return null;
    const picked = {};
    steps.slice(0, stepIndex).forEach((earlier) => {
      if (answers[earlier.id]) picked[earlier.id] = answers[earlier.id];
    });
    if (stepIndex === 0 || touchedStep === step.id) picked[step.id] = option.id;
    return picked;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, step.id, option.id, touchedStep, answers]);
  const trio = useMemo(() => (partial ? getTrio(partial) : null), [partial]);
  const pickIds = trio ? trio.map((model) => BIG_CAMERA[model]) : []; // 가운데 큰 자리에 있는 카메라 — 누르면 상세 창이 열린다

  // 카메라 상세 창 (열려 있으면 모델 id)
  // 추천 카메라를 누르면 먼저 나머지 카메라들이 흑백으로 바래며 연해지고(focusId), FOCUS_DIM 뒤에 상세 창이 뜬다. (참고: Vitra 추천 결과)
  const [detailId, setDetailId] = useState(null);
  const [focusId, setFocusId] = useState(null);
  const [detailSrc, setDetailSrc] = useState(null);
  const openTimer = useRef(0);
  useEffect(() => () => clearTimeout(openTimer.current), []);
  const openDetail = (model) => {
    if (focusId) return;
    setFocusId(model);
    setDetailSrc(cameraRefs.current[BIG_CAMERA[model]]?.src ?? null); // 상세 창에서도 누른 카메라와 같은 색 사진을 보여 준다
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    openTimer.current = setTimeout(() => startFlight(model), reduce ? 0 : FOCUS_DIM);
  };
  // 주변 카메라가 바랜 뒤: 나머지 카메라는 사라지고, 누른 카메라만 상세 창의 정면 사진 자리(왼쪽 가운데)로 커지며 옮겨 간 다음 상세 창이 열린다.
  // (참고: Vitra 추천 결과에서 의자를 눌렀을 때) 좁은 화면(상세 창이 세로 배치)이나 동작 줄이기 설정이면 바로 연다.
  const startFlight = (model) => {
    const el = cameraRefs.current[BIG_CAMERA[model]];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el || !el.naturalWidth || reduce || window.innerWidth <= 900) {
      setDetailId(model);
      return;
    }
    const from = containRect(el.getBoundingClientRect(), el.naturalWidth, el.naturalHeight);
    const to = detailFrontRect(el.naturalWidth, el.naturalHeight);
    setFlight({ kind: 'open', model, id: BIG_CAMERA[model], src: el.currentSrc || el.src, from, to });
    setDetailId(model); // 상세 창은 카메라가 옮겨 가기 시작할 때 함께 열린다 — 회색 바탕 위로 카메라가 오고, 오른쪽 흰 칸이 오른쪽에서 왼쪽으로 넓어진다
  };
  // 상세 창을 닫으면 (참고: Vitra 제품 상세 닫기)
  //  1) 창이 사라지고, 상세의 정면 사진 자리에 카메라가 크게 남아 잠깐 머문다 (RETURN_HOLD)
  //  2) 카메라가 원래 자리로 줄어들며 돌아간다 (RETURN_SHRINK)
  //  3) 다 돌아오면 주변 카메라 색이 다시 돌아온다
  // 정면 사진이 화면 밖으로 스크롤돼 있었거나 동작 줄이기 설정이면 바로 닫는다.
  const [flight, setFlight] = useState(null); // 옮겨 가는 카메라 { kind: 'open' | 'close', model, id, src, from, to }
  const flyerRef = useRef(null);
  const closeDetail = (info) => {
    clearTimeout(openTimer.current);
    const id = focusId ? BIG_CAMERA[focusId] : null;
    const el = id ? cameraRefs.current[id] : null;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setDetailId(null);
    if (!info?.from || !el || !el.naturalWidth || reduce) {
      setFocusId(null); // 창이 닫히면 카메라 색이 다시 돌아온다
      return;
    }
    const to = containRect(el.getBoundingClientRect(), el.naturalWidth, el.naturalHeight);
    // 출발 자리: 상세 360° 사진 속 카메라가 그려진 부분에 이 카메라 사진의 카메라 부분을 겹친다 (사진마다 여백이 달라 상자끼리 맞추면 튐)
    const from = info.drawn ? boxForContent(info.drawn, contentBox(el)) : info.from;
    setFlight({ kind: 'close', id, src: el.currentSrc || el.src, from, to });
  };
  useEffect(() => {
    const flyer = flyerRef.current;
    if (!flight || !flyer) return undefined;
    const box = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    const opening = flight.kind === 'open';
    // 여는 카메라의 도착 자리: 상세 360° 사진 속 카메라가 실제로 그려진 부분에 맞춘다 (계산한 사진 상자로 가면 도착 순간 커졌다 작아지며 튐)
    // 360° 사진이 아직 안 불러졌으면 계산한 자리로 간다.
    let to = flight.to;
    if (opening) {
      const front = document.querySelector('[role="dialog"] [data-front]');
      const drawn = front && front.complete && front.naturalWidth ? drawnRect(front) : null;
      if (drawn) to = boxForContent(drawn, contentBox(flyer));
    }
    const animation = flyer.animate([box(flight.from), box(to)], {
      duration: opening ? OPEN_FLIGHT : RETURN_SHRINK,
      delay: opening ? 0 : RETURN_HOLD,
      easing: opening ? OPEN_EASE : RETURN_EASE,
      fill: 'both',
    });
    animation.onfinish = () => {
      if (opening) {
        setFlight(null); // 상세 창의 정면 사진이 같은 자리에 있으므로 옮겨 온 카메라를 치우고 사진을 보인다
        return;
      }
      setFlight(null);
      setFocusId(null);
    };
    return () => animation.cancel();
  }, [flight]);
  const focusCamera = focusId ? BIG_CAMERA[focusId] : null;
  const trioKey = trio ? trio.join('|') : 'grid';

  // ---- 카메라 모션 ----
  const cameraRefs = useRef({});
  const current = useRef(getGridState()); // 지금 화면에 그려진 각 카메라의 상태
  const frame = useRef(0);
  const started = useRef(false);
  const shownKey = useRef(null); // 지금 화면에 그려진 배치(trioKey). 같은 배치로 다시 불리면(개발 모드의 두 번 실행 등) 모션 없이 그대로 둔다

  const paint = (id, state) => {
    const el = cameraRefs.current[id];
    if (!el) return;
    el.style.setProperty('--cx', state.cx.toFixed(1));
    el.style.setProperty('--cy', state.cy.toFixed(1));
    el.style.setProperty('--size', state.size.toFixed(1));
    el.style.setProperty('--op', state.op.toFixed(3));
    el.style.zIndex = String(state.z);
    // 움직이는 동안 넣었던 px 값을 지우고 다시 CSS 계산(화면 크기를 따라감)으로 돌려놓는다
    el.style.removeProperty('translate');
    el.style.removeProperty('scale');
  };

  // 움직이는 동안(약 0.9초)에는 프레임마다 위치·크기를 px 로 바로 넣는다.
  // CSS 변수(--cx 등)로 넣으면 브라우저가 매 프레임 카메라마다 화면 크기 단위(cqw)가 섞인 계산식을 다시 풀어서 버벅인다.
  // 화면 배율(--kx --ky --k)은 움직이기 시작할 때 한 번만 잰다 (scaleProbe). 다 움직이면 paint() 로 CSS 변수 방식으로 돌아간다.
  const scaleProbe = useRef(null);
  const measureScale = () => {
    const probe = scaleProbe.current;
    const kx = probe ? probe.offsetWidth / 1000 : 1;
    const ky = probe ? probe.offsetHeight / 1000 : 1;
    return { kx, ky, k: Math.min(kx, ky) };
  };
  const paintMoving = (id, state, scale, mouse) => {
    const el = cameraRefs.current[id];
    if (!el) return;
    const depth = Number(el.style.getPropertyValue('--depth')) || 1;
    const x = state.cx * scale.kx - 110 * scale.k + mouse.x * depth;
    const y = state.cy * scale.ky - 110 * scale.k + mouse.y * depth;
    el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    el.style.scale = (state.size / 220).toFixed(4);
    const op = state.op.toFixed(3);
    if (el.style.getPropertyValue('--op') !== op) el.style.setProperty('--op', op);
    const z = String(state.z);
    if (el.style.zIndex !== z) el.style.zIndex = z;
  };

  useEffect(() => {
    const targets = trio ? getComposition(trio) : getGridState();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cancelAnimationFrame(frame.current);
    // 처음 열릴 때는 모였다 퍼지는 모션 없이 바로 제자리에 둔다 — 대신 CSS(camera-enter)로 화면 바깥에서 들어온다.
    if (reduce || !started.current || shownKey.current === trioKey) {
      FINDER_CAMERAS.forEach((camera) => {
        current.current[camera.id] = targets[camera.id];
        paint(camera.id, targets[camera.id]);
      });
      started.current = true;
      shownKey.current = trioKey;
      return undefined;
    }
    shownKey.current = trioKey;
    const from = Object.fromEntries(FINDER_CAMERAS.map((camera) => [camera.id, { ...current.current[camera.id] }]));
    const t0 = performance.now();
    const clusters = FINDER_CAMERAS.map((camera, order) => clusterPoint(order));
    started.current = true;
    const stage = stageRef.current;
    const scale = measureScale();
    // 움직이는 동안에는 흐림·그림자를 잠깐 끈다 (CSS: .stage[data-moving]) — 멈춘 뒤 다시 서서히 들어온다
    if (stage) stage.dataset.moving = 'true';
    const finish = () => {
      FINDER_CAMERAS.forEach((camera) => {
        current.current[camera.id] = targets[camera.id];
        paint(camera.id, targets[camera.id]);
      });
      if (stage) delete stage.dataset.moving;
    };
    const tick = (now) => {
      let running = false;
      const mouse = {
        x: parseFloat(stage?.style.getPropertyValue('--mx')) || 0,
        y: parseFloat(stage?.style.getPropertyValue('--my')) || 0,
      };
      FINDER_CAMERAS.forEach((camera, order) => {
        const wait = ((order * 0.6180339887) % 1) * STAGGER;
        const time = now - t0;
        const own = time - (time > GATHER_DURATION ? wait : 0); // 모이는 건 다 같이, 퍼지는 건 조금씩 어긋나게
        if (own < GATHER_DURATION + SPREAD_DURATION) running = true;
        const state =
          time <= 0 ? from[camera.id] : own >= GATHER_DURATION + SPREAD_DURATION ? targets[camera.id] : move(from[camera.id], targets[camera.id], clusters[order], own);
        current.current[camera.id] = state;
        paintMoving(camera.id, state, scale, mouse);
      });
      if (running) frame.current = requestAnimationFrame(tick);
      else finish();
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame.current);
      // 중간에 다른 답으로 바뀌면 지금 자리(px)를 CSS 변수로 옮겨 두고 새 모션이 거기서 이어 간다
      FINDER_CAMERAS.forEach((camera) => paint(camera.id, current.current[camera.id]));
      if (stage) delete stage.dataset.moving;
    };
    // trio 가 바뀔 때만 다시 돈다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trioKey]);

  const grid = useMemo(() => getGridState(), []);
  const stageRef = useRef(null);
  useEffect(() => {
    const stage = stageRef.current;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!stage || !canHover || reduce) return undefined;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frameId = 0;
    const tick = () => {
      currentX += (targetX - currentX) * PARALLAX_EASE;
      currentY += (targetY - currentY) * PARALLAX_EASE;
      stage.style.setProperty('--mx', `${currentX.toFixed(2)}px`);
      stage.style.setProperty('--my', `${currentY.toFixed(2)}px`);
      frameId = Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > 0.05 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frameId) frameId = requestAnimationFrame(tick);
    };
    // 질문 카드(박스) 위에서 마우스를 움직일 때는 화면이 따라 움직이지 않는다 — 들어온 그 자리에 멈춰 있다 (PM 요청)
    const onCard = (x, y) => {
      const card = stage.closest('[data-compare-questions]')?.querySelector('[data-kind]');
      if (!card) return false;
      const r = card.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    const onMove = (event) => {
      if (onCard(event.clientX, event.clientY)) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const nx = Math.max(-1, Math.min(1, (event.clientX / width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, (event.clientY / height - 0.5) * 2));
      const reach = PARALLAX_REACH * Math.min(width / 1920, 1);
      targetX = -nx * reach;
      targetY = -ny * reach;
      wake();
    };
    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      wake();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);
  // 질문 화면이 처음 열릴 때 카메라가 화면 바깥에서 들어와 자리를 잡는다. (CompareQuestions.module.css 의 camera-enter)
  // 화면 가운데(960, 540)에서 카메라 쪽으로 뻗은 방향으로, 화면 밖까지 밀어낸 자리에서 출발한다. 가운데에 가까운 카메라부터 조금씩 먼저 움직인다.
  const enter = useMemo(() => {
    const far = Math.hypot(960, 540);
    return Object.fromEntries(
      FINDER_CAMERAS.map((camera) => {
        const dx = grid[camera.id].cx - 960;
        const dy = grid[camera.id].cy - 540;
        const dist = Math.hypot(dx, dy) || 1;
        const push = ENTER_PUSH + dist * 0.35; // 바깥 카메라일수록 조금 더 멀리서
        return [
          camera.id,
          {
            ex: dist > 1 ? (dx / dist) * push : 0,
            ey: dist > 1 ? (dy / dist) * push : -push,
            delay: Math.round((dist / far) * ENTER_STAGGER),
          },
        ];
      }),
    );
  }, [grid]);

  return (
    <section className={styles.questions} aria-label="카메라 찾기 질문" data-compare-questions="">
      <div className={styles.scene} aria-hidden="true">
        <div ref={stageRef} className={styles.stage} data-focus={Boolean(focusCamera)} data-opening={flight?.kind === 'open' || Boolean(detailId)} data-picks={pickIds.length > 0}>
          <span ref={scaleProbe} className={styles.scaleProbe} />
          {FINDER_CAMERAS.map((camera, index) => (
            <img
              key={camera.id}
              ref={(el) => {
                cameraRefs.current[camera.id] = el;
              }}
              className={pickIds.includes(camera.id) ? `${styles.camera} ${styles.cameraPick}` : styles.camera}
              data-focused={camera.id === focusCamera}
              data-flying={flight?.id === camera.id}
              onClick={pickIds.includes(camera.id) ? () => openDetail(CAMERA_MODEL[camera.id]) : undefined}
              src={camera.src}
              alt=""
              draggable="false"
              style={{
                '--cx': grid[camera.id].cx,
                '--cy': grid[camera.id].cy,
                '--size': grid[camera.id].size,
                '--op': grid[camera.id].op,
                '--ex': enter[camera.id].ex.toFixed(1),
                '--ey': enter[camera.id].ey.toFixed(1),
                '--enter-delay': `${enter[camera.id].delay}ms`,
                '--depth': PARALLAX_DEPTHS[index % PARALLAX_DEPTHS.length],
              }}
            />
          ))}
        </div>
      </div>
      {trio ? (
        <ul className={styles.srOnly} aria-label="추천 카메라">
          {trio.map((model) => (
            <li key={model}>
              <button type="button" onClick={() => openDetail(model)}>
                {COMPARE_PRODUCTS[model].name} 자세히 보기
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {showGuide ? <CompareGuide cardSelector="[data-compare-questions] [data-kind]" onClose={closeGuide} /> : null}
      {detailId ? (
        <CameraDetail
          productId={detailId}
          answers={partial ?? {}}
          steps={steps}
          onClose={closeDetail}
          imageSrc={detailSrc}
          flight={flight?.kind === 'open'}
        />
      ) : null}
      {flight ? (
        <img
          ref={flyerRef}
          className={styles.flyer}
          src={flight.src}
          alt=""
          aria-hidden="true"
          style={{ left: flight.from.left, top: flight.from.top, width: flight.from.width, height: flight.from.height }}
        />
      ) : null}
      <QuestionCard
        key={step.id}
        variant={step.ui}
        title={step.question}
        options={step.options}
        index={index}
        onIndexChange={setIndex}
        // 버튼 질문은 답하기 전에는 아무것도 눌려 있지 않게 보여 준다 (이미 답했거나 이번에 고른 경우에만 표시)
        picked={Boolean(answers[step.id]) || touchedStep === step.id}
        canGoBack={stepIndex > 0}
        locked={locked || Boolean(between)}
        onBack={onBack}
        onConfirm={(picked) => answerAndGo(step.id, step.options[Number.isInteger(picked) ? picked : index].id)}
        isLast={stepIndex === steps.length - 1}
      />
      {/* 진척도 — 답을 고른 뒤 다음 질문 전까지만, 카드와 같은 상자 가운데에 "2 / 5" (지금 번호 크게 · 사선 옅게 · 전체 작게) */}
      {between ? (
        <div className={`${styles.card} ${styles.between}`} role="status" aria-label={`질문 ${between} / ${steps.length}`}>
          <p className={styles.counter} aria-hidden="true">
            <span className={styles.counterNow}>{between}</span>
            <svg className={styles.counterSlash} viewBox="0 0 20 33" preserveAspectRatio="none" focusable="false">
              <line x1="0" y1="33" x2="20" y2="0" />
            </svg>
            <span className={styles.counterTotal}>{steps.length}</span>
          </p>
        </div>
      ) : null}
    </section>
  );
}
