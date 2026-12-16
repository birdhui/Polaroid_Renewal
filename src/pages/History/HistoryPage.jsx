import { useRef } from 'react';
import { useHistoryFrame } from './useHistoryFrame.js';
import styles from './HistoryPage.module.css';

const FACTORY_URL = `${import.meta.env.BASE_URL}assets/history/factory-history.html`;

export default function HistoryPage() {
  const rootRef = useRef(null);
  const frameRef = useRef(null);
  const connectFrame = useHistoryFrame(rootRef, frameRef);

  return (
    <section ref={rootRef} className={styles.page} aria-label="Polaroid History">
      <iframe
        ref={frameRef}
        className={styles.frame}
        src={FACTORY_URL}
        title="폴라로이드 공장과 즉석사진의 역사"
        onLoad={connectFrame}
      />
    </section>
  );
}
