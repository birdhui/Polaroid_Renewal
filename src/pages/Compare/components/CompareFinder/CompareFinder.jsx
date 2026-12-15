import { useEffect, useRef, useState } from 'react';
import CompareQuestions from '@/pages/Compare/components/CompareQuestions/CompareQuestions.jsx';
import CompareRingLoading from '@/pages/Compare/components/CompareRingLoading/CompareRingLoading.jsx';
import CompareResult from '@/pages/Compare/components/CompareResult/CompareResult.jsx';
import useCompareSteps from '@/pages/Compare/hooks/useCompareSteps.js';
import styles from './CompareFinder.module.css';

/** 마지막 대답을 고른 뒤 로딩 화면으로 바뀌기까지 기다리는 시간(ms) — 고른 답이 잠깐 보이게 한다. 시안 값이 없는 임시값이다. */
const HANDOFF_DELAY = 900;

/**
 * Compare 섹션 — 눈금 카드형 질문(STEP 01~05, Figma 3510:654) → 로딩 → 추천 결과가 한 화면 크기의 같은 자리에서 차례로 바뀐다.
 * 마지막 질문까지 마치면 질문 화면이 그 자리에서 로딩 화면(히어로와 같은 카메라 원이 더 빠르게 도는 화면)으로, 로딩이 끝나면 그 자리에서 추천 결과로 바뀐다.
 * 결과 화면 제목 줄 왼쪽의 ← 를 누르면 마지막 질문으로 돌아간다. 지금 어느 화면인지는 onStageChange('chat' | 'loading' | 'result')로 알려 준다.
 */
export default function CompareFinder({ onStageChange, restored = null, onResult }) {
  const { steps, answers, stepIndex, submitted, choose, back, reopen } = useCompareSteps(undefined, restored);
  const resultRef = useRef(null);
  // 로딩 화면을 다 보여 준 뒤에만 결과를 보여 준다. (뒤로 가기로 돌아와 결과를 되살릴 때는 로딩 없이 바로 결과)
  const [loaded, setLoaded] = useState(Boolean(submitted));
  const [handedOff, setHandedOff] = useState(Boolean(submitted)); // 마지막 답을 잠깐 보여 준 뒤 로딩으로 넘어갔는지
  const skipHandoff = useRef(Boolean(submitted)); // 되살린 결과는 처음 한 번 HANDOFF 를 건너뛴다

  useEffect(() => {
    if (skipHandoff.current) {
      skipHandoff.current = false;
      return undefined;
    }
    if (!submitted) {
      setLoaded(false);
      setHandedOff(false);
      return undefined;
    }
    const timer = setTimeout(() => setHandedOff(true), HANDOFF_DELAY);
    return () => clearTimeout(timer);
  }, [submitted]);

  const stage = !submitted || !handedOff ? 'chat' : loaded ? 'result' : 'loading';

  useEffect(() => {
    onStageChange?.(stage);
  }, [stage, onStageChange]);

  // 결과가 보이는 동안의 답을 페이지에 알려 둔다 (제품 보러가기로 나갔다가 뒤로 가기로 오면 결과를 되살린다). 결과를 벗어나면 null.
  useEffect(() => {
    onResult?.(stage === 'result' ? answers : null);
  }, [stage, answers, onResult]);

  // 결과가 나타나면 키보드·스크린리더 사용자가 결과로 이어서 읽을 수 있게 포커스만 옮긴다. (화면은 움직이지 않는다)
  useEffect(() => {
    if (stage === 'result') resultRef.current?.focus({ preventScroll: true });
  }, [stage]);

  // 결과 화면의 ←: 바로 전 단계(마지막 질문)로 돌아간다. 고른 답은 그대로 보인다.
  const backToLastQuestion = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    reopen();
  };

  return (
    <div className={styles.stage} data-stage={stage}>
      {stage === 'chat' ? (
        <CompareQuestions
          steps={steps}
          answers={answers}
          stepIndex={stepIndex}
          locked={Boolean(submitted)}
          onChoose={(stepId, optionId) => choose(optionId, stepId)}
          onBack={back}
        />
      ) : null}
      {stage === 'loading' ? <CompareRingLoading onDone={() => setLoaded(true)} /> : null}
      {stage === 'result' ? <CompareResult ref={resultRef} selection={submitted} onBack={backToLastQuestion} /> : null}
    </div>
  );
}
