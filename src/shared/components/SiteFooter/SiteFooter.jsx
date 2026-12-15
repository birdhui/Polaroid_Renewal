import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import logo from '@/assets/shared/images/footer-logo.svg';
import wordmark from '@/assets/shared/images/footer-wordmark.svg';
import { SIGNATURE_INK, SIGNATURE_SIZE, SIGNATURE_STROKE_WIDTH, SIGNATURE_STROKES, SIGNATURE_SWASH } from './signatureStrokes.js';
import styles from './SiteFooter.module.css';

/**
 * 공통 Footer (Figma 2158:1056, Cameras Now 시안과 같은 1920×1080 화면) — 메인(Landing)을 뺀 모든 서브페이지에 쓴다.
 * (공통 파일, 담당: 정준혁)
 * - 왼쪽 위 로고 · 소개 문구 · 저작권, 왼쪽 아래 큰 워드마크, 오른쪽 아래 링크 3열, 오른쪽 에드윈 랜드 서명
 * - 서명: 푸터가 화면에 들어오면 Edwin Land 철자 순서대로 펜으로 쓰듯 한 번 써지고, 다 쓴 서명은 그대로 남는다 (반복하지 않음).
 *   위로 올라가 서명이 화면에서 완전히 벗어났다가 다시 내려오면 그때 처음부터 다시 써진다. (보고 있는 동안 지워지지 않게, 완전히 벗어났을 때만 비움)
 *   휘갈겨 쓰는 느낌: 단어마다 펜이 점점 빨라지며 쓰고(끝으로 갈수록 휙), 펜 끝에 은은한 빛이 따라가고, 다 쓴 뒤 아래에 밑줄 획을 한 번에 그어 올린다.
 *   서명 선은 펜 압력이 느껴지는 벡터 잉크(SIGNATURE_INK): 눌러 쓴 곳은 굵고, 휙 그은 곳은 가늘고, 단어 끝은 머리카락처럼 빠진다.
 *   움직임 줄이기 설정이면 완성된 서명(밑줄 포함)을 그대로 보여 준다.
 */

const TAGLINE = ['지나간 순간을, 손에 남는 한 장으로.', '89년을 지나온 폴라로이드는 오늘도 당신이 간직하고 싶은 순간을 한 장의 사진에 담습니다.'];
const COPYRIGHT = '© 2026 Polaroid. Made by four';

// 링크가 정해진 항목만 이동한다. to: 사이트 안 페이지 / href: 바깥 사이트(새 창). 약관은 주소가 확정되면 href 를 채운다
const COLUMNS = [
  {
    title: 'QUICK LINKS',
    x: 1382.5,
    items: [
      { label: 'Brand', to: ROUTES.landing },
      { label: 'History', to: ROUTES.history },
      { label: 'Cameras', to: ROUTES.cameras },
      { label: 'Film', to: ROUTES.film },
      { label: 'Compare', to: ROUTES.compare },
    ],
  },
  {
    title: 'SOCIALS',
    x: 1529,
    // 폴라로이드 공식 계정 (PM 요청 — Linkedin 은 빼고 TikTok 으로)
    items: [
      { label: 'Instagram', href: 'https://www.instagram.com/polaroid/' },
      { label: 'TikTok', href: 'https://www.tiktok.com/@polaroid' },
      { label: 'YouTube', href: 'https://www.youtube.com/c/PolaroidOfficial' },
    ],
  },
  { title: 'LEGAL', x: 1675, items: [{ label: 'Terms of Service' }, { label: 'Privacy Policy' }, { label: 'Imprint' }] },
];

/* 서명 쓰기 타이밍 (ms) */
const WRITE_MS = 1000; // 서명 전체를 쓰는 시간 — 휘갈겨 쓰듯 빠르게 (전 1300, 획 길이에 비례해 나눔)
const RETRACE_SPEED = 5; // 이미 쓴 선을 되짚는 구간은 이만큼 빨리 지나간다 (멈칫해 보이지 않게)
const SPEED_CURVE = 0.78; // 단어 안에서 펜이 빨라지는 정도: 지난 시간 ∝ (쓴 길이)^0.78 → 처음엔 조금 천천히, 끝으로 갈수록 휙 (1 이면 일정한 속도)
const LIFT_MS = 45; // 글자 안에서 펜을 잠깐 뗄 때
const WORD_GAP_MS = 150; // Edwin 과 Land 사이에 펜을 떼는 시간
const SWASH_GAP_MS = 70; // 서명을 다 쓰고 밑줄을 긋기 전 잠깐
/*
 * 펜을 새로 대는 획(앞 획 끝에서 이어지지 않는 획)은 시작점 뒤쪽으로 펜 반지름만큼 '들어오는 길'을 붙인다.
 * 펜 끝(마스크 획)은 굵은 둥근 원이라, 획 시작점에서 바로 그리기 시작하면 첫 순간 원 하나만큼의 잉크가 한꺼번에 드러나
 * 획 자리에 '점'을 먼저 찍고 쓰는 것처럼 보였다 (특히 Land 의 L 윗부분). 들어오는 길은 잉크가 없는 빈 곳이라,
 * 펜 원이 바깥에서 들어오며 획 끝부터 차례로 드러난다 → 획을 따라 처음부터 써진다.
 */
const LEAD = SIGNATURE_STROKE_WIDTH / 2;
const nums = (d) => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const STROKES = SIGNATURE_STROKES.map((stroke, i) => {
  const p = nums(stroke.d);
  const prev = i > 0 ? nums(SIGNATURE_STROKES[i - 1].d) : null;
  if (prev && prev[prev.length - 2] === p[0] && prev[prev.length - 1] === p[1]) return { ...stroke, lead: 0 }; // 앞 획에서 이어짐
  const l = Math.hypot(p[2] - p[0], p[3] - p[1]) || 1;
  const ax = p[0] - ((p[2] - p[0]) / l) * LEAD;
  const ay = p[1] - ((p[3] - p[1]) / l) * LEAD;
  return { ...stroke, lead: LEAD, d: `M${ax.toFixed(1)} ${ay.toFixed(1)} L${stroke.d.slice(1).trim()}` };
});
const SWASH_MS = 320; // 밑줄을 그어 올리는 시간 (처음에 빠르고 끝에서 살짝 풀림)
const SWASH_EASE = 'cubic-bezier(.33, 1, .68, 1)'; // = easeOutCubic (펜 끝 빛도 같은 곡선으로 따라감)
function useSignatureWrite(svgRef) {
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const paths = [...svg.querySelectorAll('[data-stroke]')];
    const full = svg.querySelector('[data-full]');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const swash = svg.querySelector('[data-swash]');
    const nib = svg.querySelector('[data-nib]');
    const eff = (s) => (s.fast ? s.len / RETRACE_SPEED : s.len);
    const total = STROKES.reduce((sum, s) => sum + eff(s), 0);
    const wordLen = STROKES.reduce((m, s) => ((m[s.word] = (m[s.word] || 0) + eff(s)), m), []);
    // 획 길이를 실제 길이(px 단위)로 재서 점선 간격으로 쓴다.
    // (전: pathLength="1" 로 길이를 1로 맞추고 점선 '1 1' 을 썼는데, iOS 사파리는 마스크 안 경로의 pathLength 를 무시해
    //  점선이 1px 간격으로 잘게 끊겨 서명이 회색 점선처럼 깨져 보였음)
    const lens = paths.map((p) => p.getTotalLength());
    const swashLen = swash ? swash.getTotalLength() : 0;
    // 점선 간격: 선 L + 빈칸 (L + GAP). 숨길 때는 오프셋을 L + GAP/2 로 둬서, 선 조각이 획 시작점보다 앞(획 밖)에서 끝나게 한다.
    // (전: 간격 L L · 오프셋 L 이라 길이 0 인 선 조각 끝이 정확히 획 시작점에 걸려, 둥근 펜 끝(linecap round)이
    //  아직 쓰지 않은 획 자리 — 특히 Land 첫 획 위 — 에 미리 '점'으로 찍혀 보였음. 브라우저에 따라 보이거나 안 보임)
    const GAP = 4;
    const dash = (p, L) => {
      p.style.strokeDasharray = `${L} ${L + GAP}`;
    };
    const hidden = (L) => L + GAP / 2;
    paths.forEach((p, i) => dash(p, lens[i]));
    if (swash) dash(swash, swashLen);
    const hideStrokes = () => {
      paths.forEach((p, i) => (p.style.strokeDashoffset = String(hidden(lens[i]))));
      if (swash) swash.style.strokeDashoffset = String(hidden(swashLen));
    };
    let anims = [];
    let raf = 0;
    let running = false;

    const clear = () => {
      window.cancelAnimationFrame(raf);
      anims.forEach((a) => a.cancel());
      anims = [];
      if (nib) nib.style.opacity = '0';
    };
    const showComplete = () => {
      clear();
      paths.forEach((p) => (p.style.strokeDashoffset = '0'));
      if (swash) swash.style.strokeDashoffset = '0';
      full.style.opacity = '1';
      svg.style.opacity = '1';
    };

    const write = () => {
      clear();
      svg.style.opacity = '1';
      full.style.opacity = '0';
      const plan = []; // 펜 끝 빛이 따라갈 일정: [경로, 시작, 길이(ms), 경로 길이, 이징]
      let t = 0;
      let wordStart = 0;
      let wordDone = 0; // 이 단어에서 이미 쓴 길이
      STROKES.forEach((s, i) => {
        if (i === 0 || STROKES[i - 1].word !== s.word) {
          if (i > 0) t += WORD_GAP_MS;
          wordStart = t;
          wordDone = 0;
        } else if (s.lift) t += LIFT_MS;
        // 단어 안에서 쓴 길이 → 시각: (길이 비율)^SPEED_CURVE 로 펜이 점점 빨라짐. 획 안은 일정한 속도라 이음매에서 멈칫하지 않음
        const W = (WRITE_MS * wordLen[s.word]) / total;
        const a = wordStart + W * Math.pow(wordDone / wordLen[s.word], SPEED_CURVE);
        wordDone += eff(s);
        const b = wordStart + W * Math.pow(wordDone / wordLen[s.word], SPEED_CURVE);
        const start = Math.max(t, a);
        const dur = Math.max(12, b - start);
        anims.push(paths[i].animate([{ strokeDashoffset: hidden(lens[i]) }, { strokeDashoffset: 0 }], { duration: dur, delay: start, easing: 'linear', fill: 'both' }));
        plan.push([paths[i], start, dur, lens[i], false, s.lead]);
        t = start + dur;
      });
      // 다 쓴 순간 서명 전체를 겹쳐, 획이 덮지 못한 작은 부분까지 깔끔하게 채운다
      anims.push(full.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: t, fill: 'both' }));
      // 밑줄: 서명 아래를 한 번에 휙 그어 올림
      if (swash) {
        t += SWASH_GAP_MS;
        anims.push(swash.animate([{ strokeDashoffset: hidden(swashLen) }, { strokeDashoffset: 0 }], { duration: SWASH_MS, delay: t, easing: SWASH_EASE, fill: 'both' }));
        plan.push([swash, t, SWASH_MS, swashLen, true]);
        t += SWASH_MS;
      }
      // 다 쓴 뒤에는 그대로 둔다 (전: 2.6초 머문 뒤 사라졌다가 다시 쓰기를 계속 반복). 마지막 모습은 fill: 'both' 로 유지됨
      // 펜 끝 빛: 지금 쓰고 있는 획의 끝을 따라감 (펜을 뗀 사이에는 꺼짐)
      // 시계는 획 애니메이션 자체의 시간(currentTime)을 쓴다 — 전: performance.now() 로 따로 재서, 첫 프레임이 늦게 그려지면
      // 빛이 잉크보다 먼저 다음 획 자리로 가 '점'처럼 미리 찍혀 보였음
      if (nib) {
        const clock = anims[0];
        const end = t;
        const step = () => {
          const el = Number(clock?.currentTime ?? 0);
          const seg = plan.find(([, st, d]) => el >= st && el < st + d);
          if (seg) {
            const [p, st, d, L, eased, lead = 0] = seg;
            const k = (el - st) / d;
            const at = (eased ? 1 - Math.pow(1 - k, 3) : k) * L;
            const pt = p.getPointAtLength(Math.max(at, lead));
            nib.setAttribute('cx', pt.x.toFixed(1));
            nib.setAttribute('cy', pt.y.toFixed(1));
            nib.style.opacity = at < lead / 2 ? '0' : '1'; // 들어오는 길 앞쪽에서는 펜 끝 빛을 켜지 않는다
          } else nib.style.opacity = '0';
          if (el < end && running) raf = window.requestAnimationFrame(step);
          else nib.style.opacity = '0';
        };
        raf = window.requestAnimationFrame(step);
      }
    };

    if (reduce) {
      showComplete();
      return undefined;
    }

    // 처음에는 비어 있다가, 서명이 60% 이상 보이면 처음부터 한 번 쓴다.
    // 서명이 화면에서 완전히 벗어나면(위로 스크롤해 올라가면) 비워 두고, 다시 내려와 보이면 그때 다시 쓴다
    hideStrokes();
    full.style.opacity = '0';
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6 && !running) {
          running = true;
          write();
        } else if (!entry.isIntersecting && running) {
          running = false;
          clear();
          hideStrokes();
          full.style.opacity = '0';
        }
      },
      { threshold: [0, 0.6] },
    );
    io.observe(svg);
    return () => {
      running = false;
      io.disconnect();
      clear();
    };
  }, [svgRef]);
}

export default function SiteFooter() {
  const svgRef = useRef(null);
  const maskId = `sig-${useId().replace(/:/g, '')}`;
  const swashMaskId = `${maskId}-sw`;
  const glowId = `${maskId}-glow`;
  useSignatureWrite(svgRef);

  return (
    <footer className={styles.footer}>
      {/* 푸터 글꼴: Outfit (ExtraLight·Medium). React 19 가 <head> 로 올리고 한 번만 불러온다 */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@200;500&display=swap" precedence="default" />
      <div className={styles.stage}>
        <Link to={ROUTES.landing} className={styles.logo} aria-label="Polaroid 홈으로 이동">
          <img src={logo} alt="" width="102" height="28" loading="lazy" />
        </Link>
        <p className={styles.tagline}>
          {TAGLINE.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </p>
        <p className={styles.copyright}>{COPYRIGHT}</p>

        <svg
          ref={svgRef}
          className={styles.signature}
          viewBox={`0 0 ${SIGNATURE_SIZE.w} ${SIGNATURE_SIZE.h}`}
          role="img"
          aria-label="Edwin Land 서명"
        >
          <defs>
            <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={SIGNATURE_SIZE.w} height={SIGNATURE_SIZE.h}>
              {STROKES.map((s) => (
                <path
                  key={s.d}
                  data-stroke=""
                  d={s.d}
                  className={styles.maskStroke}
                  strokeWidth={SIGNATURE_STROKE_WIDTH}
                />
              ))}
            </mask>
            {/* 밑줄 획: 중심선을 따라 펜이 지나간 자리만 드러남 */}
            <mask id={swashMaskId} maskUnits="userSpaceOnUse" x="0" y="300" width={SIGNATURE_SIZE.w} height="400">
              <path data-swash="" d={SIGNATURE_SWASH.line} className={styles.maskStroke} strokeWidth={SIGNATURE_STROKE_WIDTH} />
            </mask>
            {/* 펜 끝 빛: 작고 밝은 점 + 넓게 번지는 빛 */}
            <filter id={glowId} x="-200%" y="-200%" width="500%" height="500%">
              <feGaussianBlur stdDeviation="14" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* 펜 잉크: 펜 끝(마스크 획)이 지나간 자리만 드러남 */}
          <path d={SIGNATURE_INK} fill="#fdfdfd" fillRule="evenodd" mask={`url(#${maskId})`} />
          <path data-full="" d={SIGNATURE_INK} fill="#fdfdfd" fillRule="evenodd" />
          <path d={SIGNATURE_SWASH.shape} fill="#fdfdfd" mask={`url(#${swashMaskId})`} />
          <circle data-nib="" className={styles.nib} r="11" filter={`url(#${glowId})`} />
        </svg>

        <img className={styles.wordmark} src={wordmark} alt="" aria-hidden="true" loading="lazy" />

        <nav className={styles.columns} aria-label="푸터 메뉴">
          {COLUMNS.map((column) => (
            <div key={column.title} className={styles.column} style={{ '--x': column.x }}>
              <p className={styles.heading}>{column.title}</p>
              <ul>
                {column.items.map((item) => (
                  <li key={item.label} className={styles.item}>
                    {item.to ? (
                      <Link to={item.to} className={styles.link}>
                        {item.label}
                      </Link>
                    ) : item.href ? (
                      <a href={item.href} className={styles.link} target="_blank" rel="noopener noreferrer">
                        {item.label}
                        <span className={styles.srOnly}> (새 창)</span>
                      </a>
                    ) : (
                      <span>{item.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
