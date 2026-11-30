import { useLayoutEffect, useRef } from 'react';
import styles from './HistoryFrame.module.css';

// 히스토리 페이지 완성본(public/assets/history/history.html)을 공통 헤더 아래에 표시
export default function HistoryPage() {
  const frame = useRef(null);

  useLayoutEffect(() => {
    const el = frame.current;
    // 헤더 아래 남은 높이만큼만 차지 → 바깥 페이지는 스크롤되지 않고 HTML 안에서만 스크롤
    const fit = () => { el.style.height = `${Math.max(0, window.innerHeight - el.getBoundingClientRect().top - window.scrollY)}px`; };
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    fit();
    window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); document.documentElement.style.overflow = prev; };
  }, []);

  return <iframe ref={frame} className={styles.frame} src="/assets/history/history.html" title="Polaroid History" />;
}
