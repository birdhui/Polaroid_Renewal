/**
 * Compare 추천 점수표 — 프로젝트 초기 추천안이다. (공식 폴라로이드 추천 순위가 아니다)
 * 질문 5개(compareSteps.js)의 답마다 카메라 6종(compareProducts.js)에 점수를 더해, 합계가 높은 순서로 3개를 추천한다.
 * 계산은 utils/getRecommendations.js 의 rankCameras() 가 하고, 질문 화면의 실시간 추천과 최종 결과가 같은 계산을 쓴다.
 *
 *  STEP 01 촬영 대상 · STEP 03 촬영 방식 · STEP 04 촬영 보조 — 제품 기능에 맞춰 정한 0~3점 표
 *  STEP 02 휴대성 — 제품의 실제 무게·크기(specs)로 계산한 휴대성 지수(0~1)에 중요도 배율을 곱한다
 *  STEP 05 구매 예산 — 국내 판매가(specs.priceKrw)가 예산을 넘으면 크게 깎는다
 */
export const RANK_LABELS = ['BEST MATCH', 'GOOD MATCH', 'ALTERNATIVE'];

/** 점수가 같을 때의 순서 */
export const MODEL_ORDER = ['go', 'now', 'nowPlus', 'flip', 'mod', 'i2'];

/** 질문마다 점수에 곱하는 비중 — 촬영 방식이 추천에 가장 크게 작용한다 */
export const STEP_WEIGHTS = { subject: 1, method: 1.5, assist: 1 };

/**
 * STEP 01 촬영 대상 (0~3점)
 * - 인물: Flip(초음파 자동 초점) · I-2(LiDAR 자동 초점)가 거리에 맞춰 초점을 잡아 주고, Go 는 셀프 촬영용 거울이 있다
 * - 풍경: I-2 는 조리개·셔터를 직접 정할 수 있고, Now 계열·Flip·Mod 는 먼 거리용 렌즈로 자동 전환된다. Go 는 작은 필름·고정 초점
 * - 소품: 가까운 거리용 렌즈가 있는 Now+(앱 수동 모드) · Flip · I-2 가 알맞고, 고정 초점인 Go 는 맞지 않는다
 * - 다양하게: 촬영 모드가 많은 Now+(앱) · Mod(창작 모드 다이얼)가 알맞다
 */
export const SUBJECT_SCORES = {
  people: { go: 2, now: 2, nowPlus: 2, flip: 3, mod: 2, i2: 3 },
  landscape: { go: 1, now: 2, nowPlus: 2, flip: 2, mod: 2, i2: 3 },
  objects: { go: 0, now: 2, nowPlus: 3, flip: 3, mod: 2, i2: 3 },
  variety: { go: 2, now: 2, nowPlus: 3, flip: 2, mod: 3, i2: 2 },
};

/**
 * STEP 03 촬영 방식 (0~3점)
 * - 간편하게: 설정 없이 찍는 Go · Now, 자동 초점과 노출 경고가 있는 Flip
 * - 다양하게 연출: 앱 연동 모드가 많은 Now+, 창작 모드 다이얼이 있는 Mod
 * - 직접 조절: 본체 수동 조작부가 있는 I-2, 앱 수동 모드가 있는 Now+
 */
export const METHOD_SCORES = {
  easy: { go: 3, now: 3, nowPlus: 2, flip: 3, mod: 2, i2: 0 },
  creative: { go: 1, now: 1, nowPlus: 3, flip: 1, mod: 3, i2: 2 },
  manual: { go: 0, now: 0, nowPlus: 2, flip: 1, mod: 1, i2: 3 },
};

/**
 * STEP 04 촬영 보조 (0~3점)
 * - 필요해요: Flip 은 노출 과다·부족 경고를 주고, I-2 는 뷰파인더 안 디스플레이로 설정을 확인할 수 있다
 * - 없어도 괜찮아요: 점수에 영향을 주지 않는다 (경고 기능이 없는 카메라를 따로 올려 주지 않는다)
 */
export const ASSIST_SCORES = {
  yes: { go: 0, now: 0, nowPlus: 0, flip: 3, mod: 0, i2: 2 },
  no: { go: 0, now: 0, nowPlus: 0, flip: 0, mod: 0, i2: 0 },
};

/**
 * STEP 02 휴대성 — 휴대성 지수(0~1, 가벼울수록·작을수록 1)에 곱하는 배율
 * - 중요하지 않음: 0 → 휴대성이 추천에 영향을 주지 않는다. 무거운 카메라에 점수를 더 주지도 않는다
 * - 중요 / 매우 중요: 실제 무게·크기에 비례해 차등 반영하고, 매우 중요는 그 차이를 두 배로 키운다
 * 휴대성 지수는 무게 60% · 부피 40% 로 계산한다 (가장 가벼운·작은 모델 1, 가장 무거운·큰 모델 0)
 */
export const PORTABILITY_MULTIPLIER = { none: 0, important: 3, critical: 6 };
export const PORTABILITY_MIX = { weight: 0.6, volume: 0.4 };

/**
 * STEP 05 구매 예산 — 본체 가격 상한(원). null 은 제한 없음
 * 예산을 넘는 카메라는 OVER_BUDGET_PENALTY 를 받아 예산 안의 카메라보다 뒤로 간다. (예산 안 모델이 3개보다 적으면 넘는 모델이 뒤를 채운다)
 * 넘는 금액이 클수록 10만 원마다 OVER_BUDGET_STEP 만큼 더 깎는다.
 * 국내 판매가가 확인되지 않은 카메라(priceKrw 가 null)는 예산을 정했을 때 예산 안이라고 보지 않는다.
 */
export const BUDGET_LIMITS = { under200k: 200_000, under300k: 300_000, under400k: 400_000, under500k: 500_000, unlimited: null };
export const OVER_BUDGET_PENALTY = 8;
export const OVER_BUDGET_STEP = 0.5;
