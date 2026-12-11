import FilmIntroFrame from './components/FilmIntroFrame.jsx';
import styles from './FilmPage.module.css';

/* 스크롤은 브라우저 자체 스크롤만 씀 (예전의 휠 감속 애니메이션 · 등장 효과 감시는 새 흐름에서 쓰지 않아 뺌) */
export default function FilmPage() {
  return (
    <div className={styles.page}>
      {/* 인트로부터 FAQ 까지 한 흐름: public/assets/film/intro/index.html (이전 섹션 컴포넌트들은 components/ 에 그대로 둠) */}
      <FilmIntroFrame />
    </div>
  );
}
