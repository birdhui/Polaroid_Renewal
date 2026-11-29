import {
  ASSIST_SCORES,
  BUDGET_LIMITS,
  METHOD_SCORES,
  MODEL_ORDER,
  OVER_BUDGET_PENALTY,
  OVER_BUDGET_STEP,
  PORTABILITY_MIX,
  PORTABILITY_MULTIPLIER,
  RANK_LABELS,
  STEP_WEIGHTS,
  SUBJECT_SCORES,
} from '@/pages/Compare/data/compareRecommendations.js';
import { COMPARE_PRODUCTS } from '@/pages/Compare/data/compareProducts.js';

/* ---- 휴대성 지수: 실제 무게·부피로 0~1 (가장 가볍고 작은 모델 1, 가장 무겁고 큰 모델 0) ---- */
const volumeOf = ({ sizeMm: [length, width, height] }) => (length * width * height) / 1_000_000; // 리터
const range = (values) => [Math.min(...values), Math.max(...values)];
const specsList = MODEL_ORDER.map((id) => COMPARE_PRODUCTS[id].specs);
const [minWeight, maxWeight] = range(specsList.map((specs) => specs.weightGrams));
const [minVolume, maxVolume] = range(specsList.map(volumeOf));

export const PORTABILITY_INDEX = Object.fromEntries(
  MODEL_ORDER.map((id) => {
    const { specs } = COMPARE_PRODUCTS[id];
    const light = (maxWeight - specs.weightGrams) / (maxWeight - minWeight);
    const small = (maxVolume - volumeOf(specs)) / (maxVolume - minVolume);
    return [id, PORTABILITY_MIX.weight * light + PORTABILITY_MIX.volume * small];
  }),
);

/** 예산 점수 — 예산 안이면 0, 넘거나 가격이 확인되지 않았으면 깎는다 */
function budgetScore(id, budget) {
  const limit = BUDGET_LIMITS[budget];
  if (limit == null) return 0; // 아직 답하지 않았거나 제한 없음
  const price = COMPARE_PRODUCTS[id].specs.priceKrw;
  if (price == null) return -OVER_BUDGET_PENALTY; // 가격 미확정
  if (price <= limit) return 0;
  return -OVER_BUDGET_PENALTY - ((price - limit) / 100_000) * OVER_BUDGET_STEP;
}

/**
 * 지금까지의 답(일부만 있어도 된다)으로 카메라 6종의 점수를 매겨 높은 순서로 돌려준다.
 * 질문 화면의 실시간 추천(눈금을 움직일 때마다)과 최종 추천 결과가 모두 이 함수를 쓴다.
 * @param {{ subject?: string, portability?: string, method?: string, assist?: string, budget?: string }} answers
 * @returns {{ id: string, score: number }[]}
 */
export function rankCameras(answers = {}) {
  const { subject, portability, method, assist, budget } = answers;
  return MODEL_ORDER.map((id) => {
    const score =
      (SUBJECT_SCORES[subject]?.[id] ?? 0) * STEP_WEIGHTS.subject +
      (PORTABILITY_MULTIPLIER[portability] ?? 0) * PORTABILITY_INDEX[id] +
      (METHOD_SCORES[method]?.[id] ?? 0) * STEP_WEIGHTS.method +
      (ASSIST_SCORES[assist]?.[id] ?? 0) * STEP_WEIGHTS.assist +
      budgetScore(id, budget);
    return { id, score };
  }).sort((a, b) => b.score - a.score || MODEL_ORDER.indexOf(a.id) - MODEL_ORDER.indexOf(b.id));
}

/**
 * STEP 01~05 선택값으로 추천 카메라 3개를 순서대로 돌려준다.
 * @param {{ subject: string, portability: string, method: string, assist: string, budget: string }} selection
 * @returns {{ rank: number, rankLabel: string, product: object, score: number }[]}
 */
export default function getRecommendations(selection) {
  return rankCameras(selection)
    .slice(0, 3)
    .map(({ id, score }, index) => ({ rank: index + 1, rankLabel: RANK_LABELS[index], product: COMPARE_PRODUCTS[id], score }));
}
