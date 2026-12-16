import { useCallback, useEffect, useRef, useState } from 'react';
import CompareFinder from '@/pages/Compare/components/CompareFinder/CompareFinder.jsx';
import CompareHero from '@/pages/Compare/components/CompareHero/CompareHero.jsx';
import useScrollLock from '@/pages/Compare/hooks/useScrollLock.js';
import styles from './ComparePage.module.css';

/**
 * Compare — 나에게 맞는 카메라 찾기 (feat/compare)
 * 순서: 히어로(카메라 원 두 겹이 돌며 문구가 나타남) → "찾아보기" → 질문(STEP 01~05) → 로딩 → 추천 결과.
 * "찾아보기"를 누르면 스크롤로 내려가지 않고 그 자리에서 바로 질문 화면으로 바뀐다. (카메라 선 드로잉 화면은 뺐다)
 * 질문을 마치면 같은 자리에서 로딩 화면 → 추천 결과로 바뀐다. (스크롤은 히어로와 질문하는 동안 잠그고, 결과가 나오면 푼다)
 * 결과 화면 위에는 히어로를 다시 붙이지 않는다. 결과에서 아래로 스크롤하면 푸터로 갈 수 있다.
 * 이 페이지에서는 스크롤바를 보이지 않게 한다. (스크롤 자체는 휠·터치로 가능)
 * 페이지 전용 컴포넌트는 ./components/, 훅은 ./hooks/, 데이터는 ./data/ 에 둔다.
 */
const HERO_EXIT = 700; // 카메라 원이 퍼지며 사라지는 시간 (CompareHero.module.css 의 --exit 과 같게)
const HERO_GAP = 180; // 다 사라진 뒤 흰 화면으로 머무는 시간

/*
 * 뒤로 가기로 돌아오면 추천 결과(Best matches)를 되살린다.
 * 결과에서 카메라 상세 → "제품 보러가기" 로 제품 페이지에 갔다가 브라우저 뒤로 가기를 누르면, 히어로부터 다시 시작하지 않고 보던 결과로 돌아온다.
 * 결과의 답은 지금 방문 기록 칸(history.state)에 함께 적어 둔다 — 메뉴나 주소로 새로 들어오면 새 기록 칸이라 처음(히어로)부터 시작한다.
 * (라우터가 쓰는 history.state 의 다른 값은 그대로 두고 compareResult 만 더한다)
 */
const STATE_FIELD = 'compareResult';
function readSaved() {
  try {
    return window.history.state?.[STATE_FIELD] ?? null;
  } catch {
    return null;
  }
}
function writeSaved(answers) {
  try {
    const { [STATE_FIELD]: _old, ...rest } = window.history.state ?? {};
    window.history.replaceState(answers ? { ...rest, [STATE_FIELD]: answers } : rest, '');
  } catch {
    // 기록을 못 고치는 환경이면 되살리기만 빠진다
  }
}

export default function ComparePage() {
  const pageRef = useRef(null);
  const [restored] = useState(readSaved); // 뒤로 가기로 돌아왔으면 그때 보던 결과의 답
  const [phase, setPhase] = useState(restored ? 'finder' : 'hero'); // hero | finder
  const [stage, setStage] = useState(restored ? 'result' : 'chat'); // chat | loading | result
  const saveResult = useCallback((answers) => writeSaved(answers), []);
  const [finderRun, setFinderRun] = useState(0); // 결과의 "다시보기" — 값이 바뀌면 질문 화면을 처음 상태로 새로 시작한다

  // 히어로와 질문하는 동안(채팅·로딩)에는 한 화면에 고정해 둔다. 히어로를 스크롤해도 아래 푸터만 올라오는 일이 없게 하려는 것이다.
  // 결과가 나오면 풀어서 큰 결과 카드와 푸터까지 볼 수 있게 한다.
  useScrollLock(stage !== 'result', pageRef);

  // 새로고침이나 다른 페이지에서 들어올 때 브라우저·라우터가 예전 스크롤 위치(결과 화면 쪽)를 되살리면, 처음 화면(히어로)에서는 스크롤이 잠겨 있어
  // 히어로 아랫부분과 푸터만 보인 채 움직일 수 없게 된다. 처음 열릴 때는 항상 맨 위에서 시작한다.
  // (되살리는 동작이 이 효과보다 나중에 일어날 수 있어 한 프레임 뒤에도 한 번 더 맞춘다)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const frame = requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, []);

  // "찾아보기": 카메라 원이 바깥으로 퍼지며 사라지고(HERO_EXIT) → 흰 화면이 잠깐(HERO_GAP) → 질문 화면에서 카메라가 바깥에서 들어와 자리를 잡는다.
  // (참고: Vitra Office Chair Finder 시작 전환. 질문 화면의 들어오기 모션은 CompareQuestions.module.css 의 camera-enter)
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef(0);
  useEffect(() => () => clearTimeout(leaveTimer.current), []);
  const startFinder = useCallback(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setLeaving(true);
    leaveTimer.current = setTimeout(
      () => {
        window.scrollTo(0, 0); // 히어로를 조금 스크롤해 둔 상태였어도 질문 화면이 맨 위에 오게 한다
        setPhase('finder');
        setLeaving(false);
      },
      reduce ? 0 : HERO_EXIT + HERO_GAP,
    );
  }, []);

  return (
    <div ref={pageRef} className={styles.page}>
      {phase !== 'finder' ? <CompareHero onStart={startFinder} leaving={leaving} /> : null}
      {phase === 'finder' ? (
        <div>
          <CompareFinder key={finderRun} onStageChange={setStage} restored={finderRun === 0 ? restored : null} onResult={saveResult} />
        </div>
      ) : null}
    </div>
  );
}
