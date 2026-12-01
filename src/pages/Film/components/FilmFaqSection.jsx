import { useEffect, useRef, useState } from 'react';
import divider from '@/assets/film/faq-divider.svg';
import openDivider from '@/assets/film/faq-open-divider.svg';
import barnPhoto from '@/assets/film/faq-film-barn.png';
import distortionPhoto from '@/assets/film/faq-film-distortion.png';
import verticalStreakPhoto from '@/assets/film/faq-film-vertical-streak.png';
import blueCastPhoto from '@/assets/film/faq-film-blue-cast.png';
import styles from './FilmFaqSection.module.css';

const cursorPhotos = [barnPhoto, distortionPhoto, verticalStreakPhoto, blueCastPhoto];

const introLines = [
  '사진이 기대했던 것과 다르게 나왔나요?',
  '필름을 찍고 현상할 때 자주 겪는 문제의 원인과 해결 방법을 모았어요.',
  '다음 촬영에 도움이 될 다양한 팁을 확인해보세요.',
];

const questions = [
  {
    question: '사진에 얼룩이 생기거나 이미지가 왜곡돼요.',
    answer: [
      '사진이 카메라에서 나온 뒤에도 필름 안에서는 현상이 계속돼요. 이때 강한 빛에 노출되거나 사진을 흔들면',
      '아래쪽 가장자리에 얼룩이나 왜곡이 생길 수 있어요. 사진이 나오면 밝은 빛을 가리고,',
      '흔들지 않은 채 현상될 때까지 기다려 주세요.',
    ],
  },
  {
    question: '사진의 일부가 비어 있어요.',
    answer: ['현상액이 사진 전체에 고르게 퍼지지 않았을 수 있어요. 필름의 사용 기한과 보관 상태를 확인하고 카메라 롤러를 닦아 주세요.'],
  },
  {
    question: '사진에 세로 줄무늬가 보여요.',
    answer: ['필름을 오래 두거나 잘못 보관하면 현상액 상태가 달라져 세로 줄무늬가 생길 수 있어요. 사용 기한과 보관 상태를 확인해 주세요.'],
  },
  {
    question: '필름 사진이 전체적으로 푸르고 색이 흐려요.',
    answer: ['추운 곳에서는 현상이 느려져 사진에 푸른 기가 돌 수 있어요. 추운 날에는 카메라와 막 나온 사진을 겉옷 안쪽에 보관해 주세요.'],
  },
];

export default function FilmFaqSection({ revealLine: RevealLine }) {
  const [openQuestion, setOpenQuestion] = useState(null);

  const [photoOrigin, setPhotoOrigin] = useState(null);
  const photoRef = useRef(null);

  useEffect(() => {
    if (!photoOrigin) return;
    const photo = photoRef.current;

    function movePhoto(event) {
      photo.style.left = event.clientX + 'px';
      photo.style.top = event.clientY + 'px';
    }

    function dismissPhoto(event) {
      if (!event.target.closest('button, a, input, select, textarea, label, summary, [contenteditable="true"]')) {
        setPhotoOrigin(null);
      }
    }

    movePhoto(photoOrigin);
    window.addEventListener('pointermove', movePhoto, { passive: true });
    window.addEventListener('click', dismissPhoto);
    return () => {
      window.removeEventListener('pointermove', movePhoto);
      window.removeEventListener('click', dismissPhoto);
    };
  }, [photoOrigin]);

  function toggleQuestion(index, event) {
    const isOpening = openQuestion !== index;
    setOpenQuestion(isOpening ? index : null);
    setPhotoOrigin(cursorPhotos[index] && isOpening && event.detail > 0
      ? { clientX: event.clientX, clientY: event.clientY }
      : null);
  }

  return (
    <section className={styles.section} id="film-faq" aria-labelledby="film-faq-title">
      <div className={styles.stage}>
        <div>
          <div data-film-reveal={RevealLine ? true : undefined}>
            <h2 className={styles.title} id="film-faq-title" lang="en">
              {RevealLine ? (
                <>
                  <RevealLine>Any questions?</RevealLine>
                  <RevealLine delay={85}>We got you.</RevealLine>
                </>
              ) : <>Any questions?<br />We got you.</>}
            </h2>
            <p className={styles.intro} lang="ko">
              {introLines.map((line, index) => RevealLine
                ? <RevealLine key={line} delay={170 + index * 72}>{line}</RevealLine>
                : <span key={line}>{line}</span>)}
            </p>
          </div>
          <a
            className={styles.more}
            href="https://support.polaroid.com/hc/en-us/sections/115003366847-Troubleshooting"
            lang="en"
          >
            More FAQs →
          </a>
        </div>

        <div className={styles.questions}>
          {questions.map(({ question, answer }, index) => {
            const isOpen = openQuestion === index;
            const answerId = `film-faq-answer-${index}`;
            return (
              <div className={styles.item} data-open={isOpen} key={question}>
                <button className={styles.question} type="button" aria-expanded={isOpen}
                  aria-controls={answerId} onClick={event => toggleQuestion(index, event)}>
                  {question}
                  <span className={styles.icon} aria-hidden="true">
                    <svg viewBox="0 0 14 14"><path d="M1 7h12M7 1v12" /></svg>
                  </span>
                </button>
                <div className={styles.panel} id={answerId} aria-hidden={!isOpen}>
                  <div className={styles.panelInner}>
                    <p className={styles.answer}>{answer.map(line => <span key={line}>{line}</span>)}</p>
                  </div>
                </div>
                <div className={styles.divider} aria-hidden="true">
                  <img className={styles.closedDivider} src={divider} alt="" width={637} height={1} />
                  <img className={styles.openDivider} src={openDivider} alt="" width={637} height={1} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {photoOrigin && (
        <div className={styles.cursorPhoto} ref={photoRef} data-incomplete={openQuestion === 1} data-vertical-streak={openQuestion === 2} data-barn={openQuestion === 0} data-blue-cast={openQuestion === 3} aria-hidden="true">
          <img src={cursorPhotos[openQuestion]} alt="" />
        </div>
      )}
    </section>
  );
}
