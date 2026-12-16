/**
 * Compare 페이지 스텝 데이터 — 질문 5개(STEP 01~05). 문구·선택지·답변 방식은 Figma "Frame 299" 질문표 기준이다.
 * 선택지 id 는 compareRecommendations.js 의 점수표 키와 같아야 한다. 표시 문구만 바꿀 때는 id 를 그대로 둔다.
 * 선택지: id = 추천 점수 계산에 쓰는 내부 값 / label = 질문 카드에 보이는 문구(시안 그대로) / answer = 문장형 답변
 * ui = 질문 카드 모양 (Figma 3655:1622 질문 카드)
 *  - 'cards'   선택 카드 (ChoiceCard) — STEP 01
 *  - 'ruler'   눈금 슬라이더 (RulerCard) — STEP 02 · STEP 05
 *  - 'buttons' 버튼 (ChoiceCard) — STEP 03
 *  - 'yesno'   YES / NO 버튼 (ChoiceCard) — STEP 04
 * 선택지는 왼쪽부터 순서대로 놓인다. (휴대성은 왼쪽에서 오른쪽으로 갈수록 중요도가 높아지고, 예산은 금액이 커진다)
 */
export const COMPARE_STEPS = [
  {
    id: 'subject',
    label: 'STEP 01',
    title: '촬영 대상',
    question: '어떤 순간을 폴라로이드로 남기고 싶나요?',
    answerType: '선택 카드 (1개)',
    ui: 'cards',
    options: [
      { id: 'people', label: '인물', answer: '사람을 찍고 싶어요.' },
      { id: 'landscape', label: '풍경', answer: '풍경을 찍고 싶어요.' },
      { id: 'objects', label: '소품', answer: '소품을 찍고 싶어요.' },
      { id: 'variety', label: '다양하게', answer: '여러 가지를 다양하게 찍고 싶어요.' },
    ],
  },
  {
    id: 'portability',
    label: 'STEP 02',
    title: '휴대성',
    question: '카메라를 고를 때 휴대성이 얼마나 중요한가요?',
    answerType: '3단계 눈금 슬라이더 (왼쪽 → 오른쪽으로 중요도가 높아짐)',
    ui: 'ruler',
    options: [
      { id: 'none', label: '중요하지않음', answer: '휴대성은 중요하지 않아요.' },
      { id: 'important', label: '중요', answer: '휴대성이 중요해요.' },
      { id: 'critical', label: '매우 중요', answer: '휴대성이 매우 중요해요.' },
    ],
  },
  {
    id: 'method',
    label: 'STEP 03',
    title: '촬영 방식',
    question: '어떤 방식으로 사진을 찍고 싶나요?',
    answerType: '버튼 (1개)',
    ui: 'buttons',
    options: [
      { id: 'easy', label: '간편하게', answer: '간편하게 찍고 싶어요.' },
      { id: 'creative', label: '다양하게 연출', answer: '다양하게 연출해서 찍고 싶어요.' },
      { id: 'manual', label: '직접 조절 선택', answer: '직접 조절하며 찍고 싶어요.' },
    ],
  },
  {
    id: 'assist',
    label: 'STEP 04',
    title: '촬영 보조',
    question: '촬영 전에 초점이나 밝기 문제를 알려주면 좋겠나요?',
    answerType: 'YES / NO',
    ui: 'yesno', // 시안: 버튼에 글자 대신 ✓ / ✕ 아이콘 (icon). label 은 스크린리더가 읽는다
    options: [
      { id: 'yes', label: '필요해요', icon: 'check', answer: '촬영 전에 알려 주면 좋겠어요.' },
      { id: 'no', label: '없어도 괜찮아요', icon: 'close', answer: '알려 주지 않아도 괜찮아요.' },
    ],
  },
  {
    id: 'budget',
    label: 'STEP 05',
    title: '구매 예산',
    question: '카메라 본체 예산은 어느 정도인가요?',
    answerType: '5단계 눈금 선택',
    ui: 'ruler',
    options: [
      { id: 'under200k', label: '20만원 이하', answer: '20만 원 이하로 생각하고 있어요.' },
      { id: 'under300k', label: '30만원 이하', answer: '30만 원 이하로 생각하고 있어요.' },
      { id: 'under400k', label: '40만원 이하', answer: '40만 원 이하로 생각하고 있어요.' },
      { id: 'under500k', label: '50만원 이하', answer: '50만 원 이하로 생각하고 있어요.' },
      { id: 'unlimited', label: '제한없음', answer: '예산 제한은 없어요.' },
    ],
  },
];
