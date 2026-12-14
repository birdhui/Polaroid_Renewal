import FilmIntroFrame from './components/FilmIntroFrame.jsx';
import styles from './FilmPage.module.css';

export default function FilmPage() {
  return (
    <div className={styles.page}>
      {/* 인트로부터 FAQ 까지 한 흐름: public/assets/film/intro/index.html */}
      <FilmIntroFrame />
    </div>
  );
}
