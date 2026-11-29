import { useEffect, useRef, useState } from 'react';
import CompareHero from '@/pages/Compare/components/CompareHero/CompareHero.jsx';

/**
 * 마지막 질문 뒤 추천 결과가 나오기 전에 보이는 로딩 화면.
 * 히어로의 카메라 원 화면을 그대로 쓰고(CompareHero mode="loading"), 원만 히어로보다 빠르게 돈다.
 * 등장 모션(문구가 먼저 → 카메라가 연하게 보이며 다가옴)도 히어로와 같다. 정해진 시간이 지나면 흐려지며 사라지고 onDone 을 한 번 부른다.
 * 시간 값은 시안이 없는 임시값이다. (등장 모션 약 1.35초 + 도는 모습을 보여 주는 시간)
 */
const TIMING = {
  hold: 3600, // 화면이 나타나고 사라지기 시작할 때까지
  leave: 350, // 흐려지며 사라지는 시간 (CompareHero.module.css 의 .hero transition 과 같게)
  reducedMotionHold: 1500,
};

export default function CompareRingLoading({ onDone }) {
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      const timer = setTimeout(() => doneRef.current?.(), TIMING.reducedMotionHold);
      return () => clearTimeout(timer);
    }
    const leaveTimer = setTimeout(() => setLeaving(true), TIMING.hold);
    const doneTimer = setTimeout(() => doneRef.current?.(), TIMING.hold + TIMING.leave);
    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  return <CompareHero mode="loading" leaving={leaving} />;
}
