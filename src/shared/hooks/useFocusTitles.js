import { useEffect } from 'react';

/**
 * 서브페이지 섹션 제목 초점 효과 (공통 — Film 의 FocusTitle 과 같은 값)
 * 제목이 화면 아래에서 올라오는 동안 은은하게 흐렸다가(최대 2px) 선명해진다. 스크롤 위치에 그대로 묶여 있어 되돌리면 다시 흐려진다.
 * - 진행도 p: 제목 위쪽이 화면 아래에서 (제목 높이의 75%, 최대 화면 22%)만큼 올라온 지점이 0, 거기서 focusDistance 만큼 더 오르면 1.6
 * - 흐림 = 2px × (1 − p/1.6), 투명도 = min(1, p × 4)  → 처음 잠깐 나타나고, 흐림은 천천히 걷힘
 * - 히어로 제목에는 쓰지 않는다 (페이지 첫 화면은 아래 PageFocusIn 이 맡음). 동작 줄이기 설정이면 끈다.
 * 사용: useFocusTitles(rootRef, '.find h2, .help-script')  — rootRef 안에서 selector 에 맞는 제목들
 */
export function mountFocusTitles(root, selector) {
  if (!root || typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {};
  const els = [...root.querySelectorAll(selector)];
  if (!els.length) return () => {};
  const last = new Map();
  let frame = 0;

  const update = () => {
    frame = 0;
    const vh = window.innerHeight;
    for (const el of els) {
      const { top, height } = el.getBoundingClientRect();
      if (!height) continue; // 숨은 제목
      const inset = Math.min(height * 0.75, vh * 0.22);
      const focusDistance = Math.max(height, Math.min(280, Math.max(160, vh * 0.3)));
      const p = Math.max(0, Math.min(1.6, (vh - top - inset) / focusDistance));
      const f = Math.min(1, p / 1.6);
      const o = Math.min(1, p * 4);
      const key = `${f.toFixed(3)}|${o.toFixed(3)}`;
      if (last.get(el) === key) continue;
      last.set(el, key);
      el.style.filter = f >= 1 ? '' : `blur(${(2 * (1 - f)).toFixed(2)}px)`;
      el.style.opacity = o >= 1 ? '' : o.toFixed(3);
    }
  };
  const request = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  els.forEach((el) => {
    el.style.transition = 'filter 280ms ease-out, opacity 120ms ease-out';
  });
  update();
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  const late = window.setTimeout(request, 400); // 글꼴·이미지가 늦게 와서 자리가 바뀐 경우
  return () => {
    window.removeEventListener('scroll', request);
    window.removeEventListener('resize', request);
    window.clearTimeout(late);
    if (frame) window.cancelAnimationFrame(frame);
    els.forEach((el) => {
      el.style.filter = '';
      el.style.opacity = '';
      el.style.transition = '';
    });
  };
}

export function useFocusTitles(rootRef, selector) {
  useEffect(() => mountFocusTitles(rootRef.current, selector), [rootRef, selector]);
}
