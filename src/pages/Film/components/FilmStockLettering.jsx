import { useEffect, useId, useRef, useState } from 'react';
import styles from './FilmStockSection.module.css';

// Stroke centers use the coordinate system of each original lettering image.
const writingTimeScale = 0.8;

const strokesByStock = {
  '600': [
    ['M903 193 C974 99 813 131 714 184 C574 257 465 342 412 437 C348 515 334 570 426 583 C510 596 600 557 666 506 C718 463 770 408 763 372 C758 334 679 336 600 359 C524 382 453 424 401 475', 75, 0, 1020],
    ['M738 461 C808 435 843 398 897 354 C967 289 1081 249 1138 285 C1186 311 1156 398 1111 452 C1047 531 947 596 853 575 C784 560 773 518 803 467 C853 386 925 322 995 299', 71, 935, 725],
    ['M1094 455 C1171 428 1215 397 1265 350 C1331 289 1441 246 1496 284 C1549 323 1503 413 1458 456 C1392 535 1284 596 1194 575 C1127 562 1125 521 1152 464 C1191 391 1276 324 1345 299', 71, 1570, 725],
    ['M1490 431 Q1537 456 1617 419', 44, 2230, 155],
  ],
  'sx-70': [
    ['M407 105 C518 34 453 24 371 47 C281 62 173 109 150 137 C118 183 269 149 350 183 C440 220 245 289 129 308 C33 328 5 303 48 272 Q81 243 121 228', 40, 0, 720],
    ['M465 125 C496 107 477 293 588 225', 36, 685, 250],
    ['M628 78 C550 124 409 228 339 302', 35, 910, 380],
    ['M608 181 Q666 169 720 160', 30, 1280, 140],
    ['M754 104 C815 83 949 52 963 77 C965 99 844 191 748 290 C822 214 874 177 980 151', 39, 1400, 575],
    ['M1124 119 C1093 88 979 145 958 202 C932 270 1034 219 1089 181 C1114 160 1144 121 1124 119 C1113 179 1155 180 1185 154', 38, 1910, 510],
  ],
  go: [
    ['M1074 226 C1129 105 1105 88 984 157 C789 270 589 453 577 576 C557 684 748 596 892 501 C954 459 1010 414 987 420 C934 427 858 445 813 461', 58, 0, 990],
    ['M996 421 C973 459 876 536 879 570 C885 579 959 536 1061 475', 49, 920, 360],
    ['M1089 465 C1058 456 1010 505 1014 535 C1016 557 1070 526 1093 502 C1112 482 1105 462 1089 465 C1105 472 1102 509 1177 501 C1241 494 1311 460 1395 437', 47, 1210, 580],
  ],
  'i-type': [
    ['M269 522 C333 489 412 414 462 341 C423 395 379 463 414 477 C449 489 504 454 552 425', 51, 0, 330],
    ['M495 269 L526 243', 48, 340, 95],
    ['M613 380 Q671 372 725 366', 39, 450, 110],
    ['M766 257 C863 186 1121 127 1220 127 C1266 124 1274 142 1239 172', 57, 590, 410],
    ['M1052 151 C981 249 817 410 800 468 C772 536 936 421 1067 335 C1026 375 1005 416 1036 420 C1087 421 1146 369 1194 325 C1168 382 1072 516 924 613 C929 585 1013 516 1102 464 C1203 407 1311 364 1386 290', 59, 1000, 680],
    ['M1385 291 C1320 367 1237 494 1178 570 C1219 512 1290 401 1377 345 C1481 278 1475 365 1363 416 C1403 415 1493 379 1552 365', 58, 1680, 590],
    ['M1550 366 C1593 350 1648 321 1651 293 C1638 257 1552 307 1543 352 C1532 409 1606 403 1703 378 C1822 346 1908 315 1978 292', 49, 2240, 550],
  ],
};

export default function FilmStockLettering({ stockId, lettering }) {
  const { src, width, height, strokeTransform, clip } = lettering;
  const maskId = useId();
  const thinInk = stockId === '600' || stockId === 'sx-70';
  const artworkRef = useRef(null);
  const [phase, setPhase] = useState('waiting');
  const strokes = strokesByStock[stockId];
  const writingEnd = Math.max(...strokes.map(([, , delay, duration]) => delay + duration));

  useEffect(() => {
    const artwork = artworkRef.current;

    if (!window.IntersectionObserver) {
      setPhase('complete');
      return;
    }

    const entryThreshold = 0.2;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < entryThreshold) return;
      setPhase('writing');
      observer.disconnect();
    }, { threshold: [0, entryThreshold] });

    observer.observe(artwork);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.lettering} ref={artworkRef} data-writing={phase} data-lettering-stock={stockId} aria-hidden="true">
      <svg className={styles.ink} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          {thinInk && (
            <filter id={`${maskId}-thin-ink`} primitiveUnits="userSpaceOnUse">
              <feMorphology operator="erode" radius={stockId === '600' ? 4 : 3} />
            </filter>
          )}
          {clip && <clipPath id={`${maskId}-outline`}><path d={clip} /></clipPath>}
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
            <g transform={strokeTransform}>
              {strokes.map(([path, thickness, delay, duration]) => (
                <path
                  className={styles.stroke}
                  d={path}
                  key={path}
                  pathLength="1"
                  strokeWidth={thickness * 1.4}
                  style={{ animationDelay: `${delay * writingTimeScale}ms`, animationDuration: `${duration * writingTimeScale}ms` }}
                />
              ))}
            </g>
          </mask>
        </defs>
        <g clipPath={clip ? `url(#${maskId}-outline)` : undefined}
          filter={thinInk ? `url(#${maskId}-thin-ink)` : undefined}>
          <image className={styles.maskedInk} href={src} width={width} height={height} mask={`url(#${maskId})`} />
          <image className={styles.finishedInk} href={src} width={width} height={height}
            style={{ '--writing-end': `${writingEnd * writingTimeScale - (stockId === '600' ? 0 : 120)}ms` }}
            onAnimationEnd={() => setPhase('complete')} />
        </g>
      </svg>
    </div>
  );
}
