import { useCallback, useEffect, useRef } from 'react';

/** Keep the supplied standalone artwork isolated, with one app-level scroll position.
 * The shared layout remains responsible for navigation, cursor and footer. */
export function useHistoryFrame(rootRef, frameRef) {
  const disconnectRef = useRef(null);

  const connect = useCallback(() => {
    disconnectRef.current?.();
    const root = rootRef.current;
    const frame = frameRef.current;
    const win = frame?.contentWindow;
    const doc = frame?.contentDocument;
    if (!root || !win || !doc?.body) return;

    const controller = new AbortController();
    const { signal } = controller;
    const header = document.querySelector('header');
    const flow = doc.getElementById('weare');
    const coarsePointer = win.matchMedia('(pointer: coarse)');
    let maxScroll = 0;
    let heroLight = win.__headerOverWhite?.() ?? false;
    let resizeRaf = 0;
    let scrollRaf = 0;
    let pageTop = 0;
    let pageHeight = 0;
    let flowTop = Infinity;
    let headerEdge = 0;
    let pendingFrameScroll = null;

    const frameY = () => Math.min(maxScroll, Math.max(0, window.scrollY - pageTop));
    const menuOpen = () => header?.dataset.open === 'true';

    const updateTone = () => {
      if (!header) return;
      const overFooter = pageTop + pageHeight - window.scrollY < headerEdge * 0.6;
      const light = !overFooter && !win.__jrDark &&
        (heroLight || flowTop - frameY() < headerEdge);
      const theme = light ? 'light' : 'dark';
      if (header.dataset.historyTheme !== theme) header.dataset.historyTheme = theme;
    };

    const syncFromPage = () => {
      scrollRaf = 0;
      const y = frameY();
      // Avoid touching the inner scroll during native touch momentum unless needed.
      if (Math.abs(win.scrollY - y) > 1) {
        pendingFrameScroll = y;
        win.scrollTo(0, y);
      }
      updateTone();
    };
    const scheduleSync = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(syncFromPage);
    };
    const syncFromFrame = () => {
      // Programmatic synchronization also emits scroll. Ignore it to avoid feedback
      // and to let the outer page continue naturally into the shared footer.
      if (pendingFrameScroll !== null && Math.abs(win.scrollY - pendingFrameScroll) <= 1) {
        pendingFrameScroll = null;
        updateTone();
        return;
      }
      if (!coarsePointer.matches && Math.abs(win.scrollY - frameY()) > 1 && !menuOpen()) {
        window.scrollTo(0, pageTop + win.scrollY);
      }
      updateTone();
    };
    const measure = () => {
      resizeRaf = 0;
      const height = Math.max(win.innerHeight, doc.documentElement.scrollHeight, doc.body.scrollHeight);
      pageTop = root.getBoundingClientRect().top + window.scrollY;
      pageHeight = height;
      flowTop = flow ? flow.getBoundingClientRect().top + win.scrollY : Infinity;
      headerEdge = (header?.offsetHeight ?? 0) + 20;
      if (root.style.height !== `${height}px`) root.style.height = `${height}px`;
      maxScroll = height - win.innerHeight;
      syncFromPage();
    };
    const scheduleMeasure = () => {
      if (!resizeRaf) resizeRaf = requestAnimationFrame(measure);
    };
    const wheel = (event) => {
      if (event.ctrlKey) return; // Preserve browser zoom gestures.
      event.preventDefault();
      if (menuOpen()) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      window.scrollBy(event.deltaX * unit, event.deltaY * unit);
    };
    const keydown = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest('input, textarea, select, button, a, [contenteditable]')) return;
      const page = window.innerHeight * 0.9;
      const deltas = { ArrowDown: 40, ArrowUp: -40, PageDown: page, PageUp: -page, ' ': event.shiftKey ? -page : page };
      if (!(event.key in deltas) && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      if (menuOpen()) return;
      if (event.key === 'Home') window.scrollTo(0, 0);
      else if (event.key === 'End') window.scrollTo(0, document.documentElement.scrollHeight);
      else window.scrollBy(0, deltas[event.key]);
    };
    const touchmove = (event) => {
      if (menuOpen()) event.preventDefault();
    };
    const activateFrameControl = (event) => {
      if (!coarsePointer.matches || menuOpen()) return;
      const rect = frame.getBoundingClientRect();
      const element = doc.elementFromPoint(event.clientX - rect.left, event.clientY - rect.top);
      element?.closest('.hz-yrs button')?.click();
    };

    win.__pfHeaderTone = (light) => { heroLight = light; updateTone(); };
    // The supplied journey changes its background after its scroll easing settles.
    win.__applyTone = updateTone;
    win.__historyScrollTo = (top, behavior = 'auto') => {
      if (!menuOpen()) window.scrollTo({ top: pageTop + Math.min(maxScroll, Math.max(0, top)), behavior });
    };
    // Preserve native outer-page touch momentum while allowing taps on the year ruler.
    root.addEventListener('click', activateFrameControl, { signal });
    window.addEventListener('scroll', scheduleSync, { passive: true, signal });
    window.addEventListener('resize', scheduleMeasure, { signal });
    win.addEventListener('scroll', syncFromFrame, { passive: true, signal });
    win.addEventListener('wheel', wheel, { passive: false, signal });
    win.addEventListener('keydown', keydown, { signal });
    win.addEventListener('touchmove', touchmove, { passive: false, signal });
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(doc.body);
    measure();

    disconnectRef.current = () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(resizeRaf);
      cancelAnimationFrame(scrollRaf);
      delete win.__pfHeaderTone;
      delete win.__applyTone;
      delete win.__historyScrollTo;
      if (header) delete header.dataset.historyTheme;
    };
  }, [rootRef, frameRef]);

  useEffect(() => () => {
    disconnectRef.current?.();
    disconnectRef.current = null;
  }, []);

  return connect;
}
