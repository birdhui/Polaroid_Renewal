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

/**
 * 카메라 매치(%) — 지금까지의 답에 이 카메라가 얼마나 맞는지. 상세 창의 "카메라 매치"에 쓴다. (참고: Vitra "Chair match")
 * 답한 질문마다 0~1 로 맞는 정도를 매기고, 추천 점수와 같은 비중으로 평균 낸다.
 *  - 촬영 대상·방식·보조: 그 답에서 이 카메라 점수 ÷ 그 답에서 가장 높은 점수
 *  - 휴대성: 휴대성 지수 (중요하지 않음이면 매치에 넣지 않는다)
 *  - 예산: 예산 안이면 1, 넘거나 가격 미확정이면 0 (제한 없음이면 넣지 않는다)
 *  - 촬영 보조 "없어도 괜찮아요"는 어떤 카메라든 맞으므로 매치에 넣지 않는다
 * @returns {{ percent: number|null, items: { stepId: string, fit: number }[] }} 답한 질문이 없으면 percent 는 null
 */
export function getMatch(id, answers = {}) {
  const items = [];
  const tableFit = (table, answer) => {
    const row = table[answer];
    const best = Math.max(...Object.values(row));
    return best > 0 ? row[id] / best : 1;
  };
  if (SUBJECT_SCORES[answers.subject]) items.push({ stepId: 'subject', fit: tableFit(SUBJECT_SCORES, answers.subject), weight: STEP_WEIGHTS.subject });
  if (PORTABILITY_MULTIPLIER[answers.portability]) {
    items.push({ stepId: 'portability', fit: PORTABILITY_INDEX[id], weight: PORTABILITY_MULTIPLIER[answers.portability] / 3 });
  }
  if (METHOD_SCORES[answers.method]) items.push({ stepId: 'method', fit: tableFit(METHOD_SCORES, answers.method), weight: STEP_WEIGHTS.method });
  if (answers.assist === 'yes') items.push({ stepId: 'assist', fit: tableFit(ASSIST_SCORES, 'yes'), weight: STEP_WEIGHTS.assist });
  if (BUDGET_LIMITS[answers.budget] != null) items.push({ stepId: 'budget', fit: budgetScore(id, answers.budget) === 0 ? 1 : 0, weight: 1 });

  const total = items.reduce((sum, item) => sum + item.weight, 0);
  const percent = total ? Math.round((items.reduce((sum, item) => sum + item.fit * item.weight, 0) / total) * 100) : null;
  return { percent, items: items.map(({ stepId, fit }) => ({ stepId, fit })) };
}
