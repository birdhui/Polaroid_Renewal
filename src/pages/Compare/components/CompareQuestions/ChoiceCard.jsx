import { useRef } from 'react';
import styles from './CompareQuestions.module.css';

function Chevron({ direction }) {
  return (
    <svg className={styles.chevron} viewBox="0 0 12 22" focusable="false" aria-hidden="true">
      <path d={direction === 'left' ? 'M10 1.5 1.5 11 10 20.5' : 'M2 1.5 10.5 11 2 20.5'} />
    </svg>
  );
}

/* 선택된 버튼의 체크 표시 (시안: akar-icons:check) */
function Check() {
  return (
    <svg className={styles.choiceCheck} viewBox="0 0 18 18" focusable="false" aria-hidden="true">
      <path d="M4.2 9.4 7.4 12.4 13.8 5.6" />
    </svg>
  );
}

/* YES / NO 버튼 아이콘 (시안 3655:1394) — ✓ 약 31 x 25, ✕ 약 26 x 26, 얇은 선 */
function AnswerIcon({ name }) {
  return name === 'check' ? (
    <svg className={styles.answerIcon} data-icon="check" viewBox="0 0 31 25" focusable="false" aria-hidden="true">
      <path d="M2 12.5 11 21.5 29 3" />
    </svg>
  ) : (
    <svg className={styles.answerIcon} data-icon="close" viewBox="0 0 26 26" focusable="false" aria-hidden="true">
      <path d="M2 2 24 24M24 2 2 24" />
    </svg>
  );
}

/**
 * 버튼 카드 — 좌우 화살표 + 질문 제목 + 선택지 버튼 (Figma 3655:1622)
 *  - variant 'cards'   : STEP 01 선택 카드 — 117 x 45 버튼 4개, 왼쪽에 체크 박스
 *  - variant 'buttons' : STEP 03 버튼 — 150 x 47 버튼 3개, 왼쪽에 체크 박스
 *  - variant 'yesno'   : STEP 04 YES / NO — 150 x 61 버튼 2개, 글자 대신 ✓ / ✕ 아이콘 (option.icon)
 * 버튼을 누르면 그 선택지가 골라지고(#151515 배경 · 흰 체크) 바로 다음 질문(마지막이면 결과)으로 넘어간다.
 * 답하기 전에는 아무 버튼도 눌려 있지 않고, ">" 도 고른 뒤에만 쓸 수 있다.
 * 키보드 ← → 로 고를 때는 넘어가지 않고, ">" 나 Enter·Space 로 확정한다.
 * 키보드는 버튼 묶음(radiogroup) 안에서 ← → 로 고른다.
 */
export default function ChoiceCard({ variant, title, options, index, onIndexChange, canGoBack, locked, onBack, onConfirm, isLast, rise = false, picked = true }) {
  const buttons = useRef([]);
  const last = options.length - 1;

  const choose = (next) => {
    const clamped = Math.min(last, Math.max(0, next));
    if (locked) return;
    if (clamped !== index) onIndexChange(clamped);
    buttons.current[clamped]?.focus();
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') choose(index - 1);
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') choose(index + 1);
    else if (event.key === 'Home') choose(0);
    else if (event.key === 'End') choose(last);
    else return;
    event.preventDefault();
  };

  return (
    <div className={`${styles.card} ${rise ? styles.cardRise : ''}`} data-kind="choice" data-locked={locked}>
      <button type="button" className={styles.arrow} data-side="left" onClick={onBack} disabled={!canGoBack || locked} aria-label="이전 질문">
        <Chevron direction="left" />
      </button>
      <h2 className={styles.title} key={title}>
        {title}
      </h2>
      <button
        type="button"
        className={styles.arrow}
        data-side="right"
        onClick={() => onConfirm()}
        disabled={locked || !picked}
        aria-label={isLast ? '선택 완료하고 결과 보기' : '선택하고 다음 질문'}
      >
        <Chevron direction="right" />
      </button>

      <div className={styles.choices} data-variant={variant} role="radiogroup" aria-label={title} onKeyDown={onKeyDown}>
        {options.map((option, optionIndex) => {
          const selected = picked && optionIndex === index; // 답하기 전에는 모두 흰 버튼
          return (
            <button
              key={option.id}
              ref={(el) => {
                buttons.current[optionIndex] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              className={styles.choice}
              data-selected={selected}
              onClick={() => {
                if (locked) return;
                choose(optionIndex);
                onConfirm(optionIndex);
              }}
            >
              {variant !== 'yesno' ? (
                <span className={styles.choiceBox} aria-hidden="true">
                  {selected ? <Check /> : null}
                </span>
              ) : null}
              {option.icon ? (
                <>
                  <AnswerIcon name={option.icon} />
                  <span className={styles.srOnlyText}>{option.label}</span>
                </>
              ) : (
                <span className={styles.choiceLabel}>{option.label}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
