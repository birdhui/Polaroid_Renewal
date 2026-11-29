import { useEffect, useState } from 'react';
import styles from './CompareBackButton.module.css';

/** 공통 헤더(SiteHeader) 요소 — 헤더 컴포넌트는 고치지 않고, History 처럼 표시값(data-*)만 달아서 모양을 바꾼다. */
const findHeader = () => document.querySelector('header[data-tone]');

/**
 * 추천 결과 화면 전용 헤더 모양 (Figma 3686:2104)
 *  - 공통 헤더에 data-logo="center" 를 달아 로고를 가운데로 옮긴다. (결과 화면을 벗어나면 원래대로 되돌린다)
 *  - 헤더 왼쪽 자리에 ← 버튼을 둔다. 헤더가 스크롤로 숨으면 같이 숨고, 헤더 글자색(흰색/검정)도 따라간다.
 *  - ← 를 누르면 onBack 을 부른다.
 */
export default function CompareBackButton({ onBack }) {
  const [state, setState] = useState({ hidden: false, tone: 'dark' });

  useEffect(() => {
    const header = findHeader();
    if (!header) return undefined;
    header.dataset.logo = 'center';
    const sync = () => setState({ hidden: header.dataset.hidden === 'true', tone: header.dataset.tone ?? 'dark' });
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(header, { attributes: true, attributeFilter: ['data-hidden', 'data-tone'] });
    return () => {
      observer.disconnect();
      delete header.dataset.logo;
    };
  }, []);

  return (
    <button
      type="button"
      className={styles.back}
      data-hidden={state.hidden}
      data-tone={state.tone}
      onClick={onBack}
      aria-label="마지막 질문으로 돌아가기"
    >
      <span aria-hidden="true">←</span>
    </button>
  );
}
