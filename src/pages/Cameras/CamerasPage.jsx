import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import { initSkyScene, TOTAL } from './sky/skyScene.js';
import { createAurora } from './sky/auroraBg.js';
import heroImg from '@/assets/cameras/sky/hero-sky-pano.webp'; // hero (렌즈 속 하늘): Blender 로 렌더한 360° 하늘 파노라마 — 구름만, 옆으로 천천히 흘려 움직이는 하늘로 씀 (6480×810)
import bgHero from '@/assets/cameras/sky/bg-sky-pink.webp'; // 첫 화면(hero · B 장면) 분홍 구름이 옅게 지나가는 파란 하늘 (사용자 제공 1920×1080)
import bgDay from '@/assets/cameras/sky/bg-day.webp'; // 해가 떠오르며 밝아진 하늘 (같은 구름)
import bgSea from '@/assets/cameras/sky/bg-sky-tall.webp'; // G 이후 긴 하늘 (G 하늘 → 하늘 한 화면 → 잔디 언덕 하늘, 3 화면 높이)
import bgHill from '@/assets/cameras/sky/bg-hill.webp'; // 마지막 장면 잔디 잎 색을 고르는 그림 (하늘 + 잔디 언덕, 카메라는 지움)
import bgHillGrass from '@/assets/cameras/sky/bg-hill-grass.webp'; // 마지막 장면: 하늘 부분이 투명한 잔디 언덕 (카메라는 3D 로 따로 그림)
import iconShutter from '@/assets/cameras/sky/icon-shutter.png';
/* 떠 있는 필름 사진 (Figma "이미지 제작2" 에서 사진 부분만 잘라 512px) — 필름마다 다른 사진, skyScene 의 FILMS[].p 순서 */
const FILM_PHOTO_NAMES = ['grandma', 'watermelon', 'bubbles', 'dog', 'snow-kids', 'mother', 'sofa', 'sisters', 'daisies', 'snow-girl', 'tent', 'xmas-dog', 'train', 'cheers', 'sunset', 'snow-tree'];
const filmGlob = import.meta.glob('/src/assets/cameras/sky/films/*.jpg', { eager: true, import: 'default' });
const FILM_PHOTOS = FILM_PHOTO_NAMES.map((n) => filmGlob[`/src/assets/cameras/sky/films/film-${n}.jpg`]);
import cameraGlb from '@/assets/cameras/sky/polaroid-now.glb?url';
import filmGlb from '@/assets/cameras/sky/polaroid-film.glb?url';
import camNow from '@/assets/cameras/main/m-now.webp';
import camNowPlus from '@/assets/cameras/main/m-now-plus.webp';
import camFlip from '@/assets/cameras/main/m-600.webp';
import camMod from '@/assets/cameras/main/m-mod.webp';
import camI2 from '@/assets/cameras/main/m-i2.webp';
import camGo from '@/assets/cameras/main/m-go.webp';
import styles from './CamerasSky.module.css';

/* footer 위 문구: 단어마다 흐릿하게 → 선명하게 차례로 나타남 (i = 나타나는 순서) */
function Words({ text, from = 0 }) {
  const ws = text.split(' ');
  return ws.map((w, k) => (
    <span key={k}>
      <span className="w" style={{ '--i': from + k }}>
        {w}
      </span>
      {k < ws.length - 1 ? ' ' : ''}
    </span>
  ));
}

/* 카메라 소개 문구의 모델 이름 (모두 흰색) */
const C_NAMES = ['Now', 'Now+', 'Flip', 'Mod', 'I-2', 'Go'];

/**
 * Cameras 메인(/cameras) — Figma "camera-main_" (레퍼런스: thetinypod.com)
 * 하늘 위 스크롤 장면: 렌즈 속 밤구름 → 하늘로 빠져나오는 카메라 → 모델 소개 → 구름 바다 → 잔디 위 카메라 → 푸터
 * 장면 · 3D 동작은 sky/skyScene.js 에 있다. (이전 메인은 CamerasPageV1.jsx 에 그대로 보관)
 */
const FONT_OUTFIT = 'https://fonts.googleapis.com/css2?family=Outfit:wght@100..900&display=swap';
const FONT_PRETENDARD =
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

/* 모델 카드 — 이름 · 한 줄 소개. Now · Now+ · Flip 소개는 Figma, MOD · I-2 · GO 는 기존 메인 링의 소개 문구 */
const MODELS = [
  { name: 'Now', desc: '처음 시작하는 폴라로이드', img: camNow, to: ROUTES.camerasNow },
  { name: 'Now+', desc: '나만의 방식으로 즐기는 촬영', img: camNowPlus, to: ROUTES.camerasNowPlus },
  { name: 'Flip', desc: '초점 걱정 없이 담는 순간', img: camFlip, to: ROUTES.camerasFlip },
  { name: 'Mod', desc: '앱 없이 다이얼 하나로 즐기는 4가지 아날로그 효과', img: camMod, to: ROUTES.camerasMod },
  { name: 'I-2', desc: '가장 선명한 렌즈와 완벽한 수동 제어', img: camI2, to: ROUTES.camerasI2 },
  { name: 'Go', desc: '주머니에 쏙, 휴대성을 생각한 즉석카메라', img: camGo, to: ROUTES.camerasGo },
];

/* Figma 의 뷰파인더 아이콘 (흰 바탕 · 네 모서리 · 주황 점) */
function ViewfinderIcon() {
  return (
    <svg className="ico-vf" viewBox="0 0 55 38" aria-hidden="true">
      {/* 흰 배경 위: 진한 바탕 · 흰 모서리 (옆 셔터 아이콘과 같은 진한 색) */}
      <rect width="55" height="38" rx="10" fill="#151515" />
      <path d="M8 15V7h8M8 22v8h8M39 7h8v8M39 30h8v-8" fill="none" stroke="#fff" strokeWidth="1.5" />
      <circle cx="27.5" cy="18.5" r="3.5" fill="#ff7700" />
    </svg>
  );
}

export default function CamerasPage() {
  const rootRef = useRef(null);
  const auroraRef = useRef(null);
  const outroRef = useRef(null);

  useLayoutEffect(() => {
    const scene = initSkyScene(rootRef.current, {
      cameraUrl: cameraGlb,
      filmUrl: filmGlb,
      photoUrls: FILM_PHOTOS,
      heroUrl: heroImg,
      hillUrl: bgHill,
    });
    return () => scene.destroy();
  }, []);

  // footer 위 섹션 배경: 랜딩("From Moment to Memory")과 같은 오로라 — 화면에 보일 때만 그림
  useEffect(() => {
    const canvas = auroraRef.current;
    if (!canvas) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const aurora = createAurora(canvas, { reduce });
    const io = new IntersectionObserver(([e]) => aurora.setActive(e.isIntersecting));
    io.observe(canvas);
    // 문구: 섹션이 40% 보이면 단어가 차례로 나타남 · 다시 위로 올라가 섹션이 화면 아래로 빠지면 처음 상태로 (다음에 내려올 때 다시 재생)
    const outro = outroRef.current;
    const io2 = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) outro.classList.add('in');
        else if (e.boundingClientRect.top > 0) outro.classList.remove('in');
      },
      { threshold: 0.4 },
    );
    io2.observe(outro);
    const onPointer = (e) => aurora.pointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      io.disconnect();
      io2.disconnect();
      window.removeEventListener('pointermove', onPointer);
      aurora.destroy();
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.root}>
      <link rel="stylesheet" href={FONT_OUTFIT} />
      <link rel="stylesheet" href={FONT_PRETENDARD} />

      <section className="track" style={{ height: `calc(${TOTAL}vh + 100vh)` }} aria-label="Polaroid 카메라 소개">
        <div className="stage">
          {/* 배경 (Figma 이미지) */}
          <img className="bg skyA" src={bgHero} alt="" />
          <img className="bg skyB" src={bgDay} alt="" />
          {/* 해 쪽 구름이 밝아지는 빛 */}
          <div className="glow" aria-hidden="true" />
          <img className="bg sea" src={bgSea} alt="" />
          {/* 하늘 배경과 구름 바다 배경이 이어지는 곳의 옅은 구름 안개 */}
          <div className="seam" aria-hidden="true" />
          <img className="bg hill" src={bgHillGrass} alt="" />

          {/* 태양 (카메라 소개 → 모델 소개 동안 구름 위로 떠올라 아치를 그리고, 오른쪽 구름 뒤로 짐) */}
          <div className="sunSky" aria-hidden="true">
            <div className="sun">
              <i className="rays" />
            </div>
          </div>
          {/* 흰 배경: 카메라가 돌기 시작하면 아래에서 위로 밀려 올라와 하늘을 덮고, footer 전까지 이어짐 */}
          <div className="white" aria-hidden="true" />
          {/* 흰 배경 위 카메라 밑 옅은 그림자 */}
          <div className="camShadow" aria-hidden="true" />
          {/* 3D 카메라 · 필름 */}
          <canvas className="gl" aria-hidden="true" />
          {/* 구름 통과 (하늘 → 흰 배경으로 넘어갈 때 카메라 앞을 지나가는 구름) */}
          <canvas className="cloudPass" aria-hidden="true" />
          {/* 마지막 장면: 잔디 아래쪽 → 푸터 색 그라데이션 */}
          <div className="hillFade" aria-hidden="true" />

          {/* hero 하늘 (구름이 흐르는 캔버스 — 3D 준비 전엔 화면 전체 자리 표시, 준비되면 3D 렌즈 유리 위 이미지로 쓰임) */}
          <div className="lens" aria-hidden="true">
            <canvas className="heroSky" width={1440} height={810} />
          </div>
          {/* 구름 통과 */}
          <div className="fog" aria-hidden="true" />

          {/* A */}
          {/* 페이지 제목 (화면에는 보이지 않음) */}
          <h1 className="sr-only">Polaroid Instant Cameras</h1>
          <p className="t-a">Say hello to your Polaroid.</p>
          {/* B */}
          <p className="t-bl">Take a moment...</p>
          <p className="t-br">Make it yours</p>
          {/* C */}
          <div className="t-c">
            <p>
              {C_NAMES.map((n, i) => (
                <span key={n}>
                  <span className="nm">
                    {n}
                    {i < C_NAMES.length - 1 ? ',' : '.'}
                  </span>
                  {i < C_NAMES.length - 1 ? ' ' : ''}
                </span>
              ))}
            </p>
            <p>
              <span>Different ways to</span>
              <i className="ico-shutter">
                <img src={iconShutter} alt="" />
              </i>
              <span>capture.</span>
            </p>
            <p>
              <span>Find the</span>
              <ViewfinderIcon />
              <span>one for you.</span>
            </p>
          </div>
          {/* E */}
          <div className="t-e">
            <h2>
              <b>여섯 가지 폴라로이드,</b>
              <br />
              <span>저마다의 개성을 담다.</span>
            </h2>
            <p className="sub">
              <span>어떤 카메라를 선택할지 고민되나요?</span>
              <br />
              나에게 맞는 폴라로이드를 찾아보세요.
            </p>
            <Link to={ROUTES.compare} className="more">
              Find &amp; Compare <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="cards">
            <ul className="rail">
              {MODELS.map((m) => (
                <li key={m.name} className="card">
                  <Link to={m.to} aria-label={`Polaroid ${m.name}`}>
                    <span className="arrow" aria-hidden="true">
                      ↗
                    </span>
                    <img src={m.img} alt="" />
                    <strong>{m.name}</strong>
                    <span className="desc">{m.desc}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="dots">
              {MODELS.map((m) => (
                <button type="button" key={m.name} aria-label={`${m.name} 카드로 이동`} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* footer 위 마무리 문구 (Figma "camera-" 의 footer 위 섹션) — 배경은 랜딩과 같은 오로라 */}
      <section ref={outroRef} className="outro" aria-labelledby="cameras-outro-title">
        <canvas ref={auroraRef} className="outroBg" aria-hidden="true" />
        <div className="outroText">
          <h2 id="cameras-outro-title">
            <Words text="Every Moment, Your Way" />
          </h2>
          <p>
            <Words text="서로 다른 기능과 개성으로 완성되는 다양한 촬영 경험." from={5} />
            <br />
            <Words text="당신의 시선에 어울리는" from={12} />{' '}
            <span className="w" style={{ '--i': 15 }}>
              <em>폴라로이드</em>를
            </span>{' '}
            <span className="w" style={{ '--i': 16 }}>
              만나보세요.
            </span>
          </p>
        </div>
      </section>
    </div>
  );
}
