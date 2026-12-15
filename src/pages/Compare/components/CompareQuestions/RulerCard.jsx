import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import styles from './CompareQuestions.module.css';

/* 슬라이더 움직임 (참고 영상) — 임시값, 느낌 보면서 조절 */
const ADVANCE_DELAY = 450; // 놓은 뒤 손잡이가 자리 잡는 것을 보여 주고 넘어가기까지(ms) — 시안 없는 임시값
const DRAG_THRESHOLD = 4; // 이만큼(px) 이상 움직여야 끄는 것으로 본다
const FOLLOW_DRAG_MS = 45; // 끄는 동안 손가락을 따라오는 지연(작을수록 딱 붙는다)
const FOLLOW_SNAP_MS = 130; // 놓았을 때 가까운 선택지로 미끄러져 멈추는 시간 상수

/* 이전 / 다음 버튼 — #151515 꺾쇠(< · >). 마우스를 올리면 가로선이 그려져 화살표(← · →)로 바뀐다 (참고: Vitra Chair Finder) */
function Chevron({ direction }) {
  const left = direction === 'left';
  return (
    <svg className={styles.chevron} viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      <path className={styles.chevronHead} d={left ? 'M13.5 7 8.5 12l5 5' : 'M10.5 7l5 5-5 5'} />
      <path className={styles.chevronLine} d={left ? 'M8.5 12h9' : 'M15.5 12h-9'} pathLength="1" />
    </svg>
  );
}

/**
 * 슬라이더 카드 — 좌우 화살표 + 질문 제목 + 끌어서 고르는 슬라이더 (참고 영상).
 * 막대 아래에 선택지가 모두 깔려 있고, 흰 동그라미 손잡이를 좌우로 끌면 막대가 손잡이까지 검게 채워지며 지금 가리키는 선택지만 진하게 보인다.
 * 놓으면 가장 가까운 선택지에 딱 맞게 멈추고, 잠깐 뒤 다음 질문으로 넘어간다 (">" 를 누르지 않아도 됨 · 깜빡임 없음). 막대를 누르면 그 자리로 손잡이가 옮겨 간다.
 * 키보드는 슬라이더에 포커스를 두고 ← → 로 고르고, ">" 나 Enter 로 확정한다.
 */
export default function RulerCard({ title, options, index, onIndexChange, canGoBack, locked, onBack, onConfirm, isLast }) {
  const sliderRef = useRef(null);
  const railRef = useRef(null);
  const stopsRef = useRef(null);
  const knobRef = useRef(null);
  const drag = useRef(null);
  const motion = useRef({ target: index, current: index, frame: 0, time: 0, dragging: false });
  const [dragging, setDragging] = useState(false);
  const last = options.length - 1;

  /* 프레임마다: 손잡이 자리(0~1)를 CSS 변수로 넣는다. 막대 채움은 손잡이를 따라간다 */
  const render = useCallback(() => {
    const t = last > 0 ? motion.current.current / last : 0;
    railRef.current?.style.setProperty('--t', t.toFixed(4));
  }, [last]);

  const step = useCallback(
    (now) => {
      const m = motion.current;
      const dt = Math.min(64, now - (m.time || now));
      m.time = now;
      const follow = m.dragging ? FOLLOW_DRAG_MS : FOLLOW_SNAP_MS;
      m.current += (m.target - m.current) * (1 - Math.exp(-dt / follow));
      if (Math.abs(m.target - m.current) < 0.0005) m.current = m.target;
      render();
      if (m.current === m.target) {
        m.frame = 0;
        m.time = 0;
      } else {
        m.frame = requestAnimationFrame(step);
      }
    },
    [render],
  );

  const kick = useCallback(() => {
    const m = motion.current;
    if (!m.frame) m.frame = requestAnimationFrame(step);
  }, [step]);

  useLayoutEffect(() => {
    render();
  }, [render]);
  useEffect(() => () => cancelAnimationFrame(motion.current.frame), []);
  // 눈금을 놓으면 손잡이가 선택지에 딱 맞게 멈춘 뒤(ADVANCE_DELAY) 바로 다음 질문으로 넘어간다 — ">" 를 누르지 않아도 된다 (PM 요청)
  // 넘어가기 전에 다시 잡으면 취소된다. 키보드 ← → 는 고르기만 하고, Enter 로 넘어간다.
  const advanceTimer = useRef(0);
  useEffect(() => () => clearTimeout(advanceTimer.current), []);
  useEffect(() => {
    if (!motion.current.dragging && motion.current.target !== index) {
      motion.current.target = index;
      kick();
    }
  }, [index, kick]);

  /* 손가락(마우스) 가로 위치 → 손잡이 자리(0 ~ 마지막 선택지). 손잡이는 첫 선택지부터 마지막 선택지 사이에서만 움직인다 */
  const positionAt = (clientX, grab = 0) => {
    const stops = stopsRef.current?.getBoundingClientRect();
    if (!stops || stops.width <= 0) return motion.current.target;
    const t = (clientX + grab - stops.left) / stops.width;
    return Math.min(1, Math.max(0, t)) * last;
  };
  const choose = (next) => {
    const clamped = Math.min(last, Math.max(0, next));
    motion.current.target = clamped;
    kick();
    if (clamped !== index) onIndexChange(clamped);
  };
  const follow = (position) => {
    motion.current.target = position;
    kick();
    const nearest = Math.round(position);
    if (nearest !== index) onIndexChange(nearest);
  };

  const onPointerDown = (event) => {
    if (locked || event.button > 0) return;
    clearTimeout(advanceTimer.current);
    const knob = knobRef.current.getBoundingClientRect();
    const center = knob.left + knob.width / 2;
    const onKnob = Math.abs(event.clientX - center) <= knob.width / 2 + 4;
    // 손잡이를 잡았으면 잡은 자리 그대로 따라오고, 막대를 눌렀으면 손잡이가 그 자리로 옮겨 온다
    drag.current = { startX: event.clientX, grab: onKnob ? center - event.clientX : 0, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!onKnob) {
      drag.current.moved = true;
      setDragging(true);
      motion.current.dragging = true;
      follow(positionAt(event.clientX));
    }
  };
  const onPointerMove = (event) => {
    const state = drag.current;
    if (!state) return;
    if (!state.moved && Math.abs(event.clientX - state.startX) < DRAG_THRESHOLD) return;
    state.moved = true;
    setDragging(true);
    motion.current.dragging = true;
    follow(positionAt(event.clientX, state.grab));
  };
  const onPointerUp = (event) => {
    const state = drag.current;
    drag.current = null;
    if (!state) return;
    setDragging(false);
    motion.current.dragging = false;
    const picked = Math.round(Math.min(last, Math.max(0, motion.current.target)));
    motion.current.target = picked; // 놓으면 가까운 선택지에 딱 맞게 멈춘다
    kick();
    if (picked !== index || event.type === 'pointerup') onIndexChange(picked); // 놓은 자리를 '골랐다'로 친다
    if (event.type === 'pointerup') advanceTimer.current = setTimeout(() => onConfirm(picked), ADVANCE_DELAY);
  };
  const onKeyDown = (event) => {
    if (locked) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') choose(index - 1);
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') choose(index + 1);
    else if (event.key === 'Home') choose(0);
    else if (event.key === 'End') choose(last);
    else if (event.key === 'Enter') onConfirm();
    else return;
    event.preventDefault();
  };

  const text = options[index].rulerLabel ?? options[index].label;

  return (
    <div className={styles.card} data-kind="ruler" data-locked={locked}>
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
        disabled={locked}
        aria-label={isLast ? '선택 완료하고 결과 보기' : '선택하고 다음 질문'}
      >
        <Chevron direction="right" />
      </button>

      <div
        ref={sliderRef}
        className={styles.ruler}
        data-dragging={dragging}
        role="slider"
        tabIndex={0}
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={index}
        aria-valuetext={text}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        {/* 막대 (PM 첨부 레퍼런스) — 선택지 수만큼 칸으로 나뉘고, 왼쪽부터 손잡이까지 검게 채워진다. 선택지 문구는 막대 위, 각 칸 가운데 */}
        <div ref={railRef} className={styles.rail} style={{ '--t': last > 0 ? index / last : 0, '--n': options.length }}>
          <span className={styles.railFill} aria-hidden="true" />
          {options.slice(1).map((option, i) => (
            <span key={option.id} className={styles.railGap} style={{ '--g': (i + 1) / options.length }} aria-hidden="true" />
          ))}
          {/* 선택지 자리 = 각 칸의 가운데. 손잡이와 문구가 이 안에서 0~100% 로 놓인다 */}
          <div ref={stopsRef} className={styles.stops} aria-hidden="true">
            {options.map((option, i) => (
              <span
                key={option.id}
                className={styles.stopLabel}
                data-dist={Math.min(Math.abs(i - index), 2)}
                style={{ '--k': last > 0 ? i / last : 0 }}
              >
                {option.rulerLabel ?? option.label}
              </span>
            ))}
            <span ref={knobRef} className={styles.knob}>
              <span className={styles.knobGrip} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
