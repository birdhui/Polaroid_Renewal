import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/app/routes.js';
import { initSkyScene, TOTAL } from './sky/skyScene.js';
import bgNight from '@/assets/cameras/sky/bg-night.webp';
import bgDusk from '@/assets/cameras/sky/bg-dusk.webp';
import bgSky from '@/assets/cameras/sky/bg-sky.webp';
import bgSea from '@/assets/cameras/sky/bg-cloudsea.webp';
import bgGrass from '@/assets/cameras/sky/bg-grass.webp';
import iconShutter from '@/assets/cameras/sky/icon-shutter.png';
import photoKids from '@/assets/cameras/sky/film-photo-kids.jpg';
import photoBaby from '@/assets/cameras/sky/film-photo-baby.jpg';
import cameraGlb from '@/assets/cameras/sky/polaroid-now.glb?url';
import filmGlb from '@/assets/cameras/sky/polaroid-film.glb?url';
import camNow from '@/assets/cameras/main/m-now.webp';
import camNowPlus from '@/assets/cameras/main/m-now-plus.webp';
import camFlip from '@/assets/cameras/main/m-600.webp';
import camMod from '@/assets/cameras/main/m-mod.webp';
import camI2 from '@/assets/cameras/main/m-i2.webp';
import camGo from '@/assets/cameras/main/m-go.webp';
import styles from './CamerasSky.module.css';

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
      <rect width="55" height="38" rx="10" fill="#fff" />
      <path d="M8 15V7h8M8 22v8h8M39 7h8v8M39 30h8v-8" fill="none" stroke="#151515" strokeWidth="1.5" />
      <circle cx="27.5" cy="18.5" r="3.5" fill="#ff7700" />
    </svg>
  );
}

export default function CamerasPage() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const scene = initSkyScene(rootRef.current, {
      cameraUrl: cameraGlb,
      filmUrl: filmGlb,
      photoUrls: [photoKids, photoBaby],
    });
    return () => scene.destroy();
  }, []);

  return (
    <div ref={rootRef} className={styles.root}>
      <link rel="stylesheet" href={FONT_OUTFIT} />
      <link rel="stylesheet" href={FONT_PRETENDARD} />
      <h1 className="sr-only">Polaroid Cameras</h1>

      <section className="track" style={{ height: `calc(${TOTAL}vh + 100vh)` }} aria-label="Polaroid 카메라 소개">
        <div className="stage">
          {/* 배경 (Figma 이미지) */}
          <img className="bg dusk" src={bgDusk} alt="" />
          <img className="bg skyA" src={bgSky} alt="" />
          <img className="bg skyB" src={bgSky} alt="" />
          <img className="bg sea" src={bgSea} alt="" />
          <img className="bg grass" src={bgGrass} alt="" />

          {/* 3D 카메라 · 필름 */}
          <canvas className="gl" aria-hidden="true" />

          {/* 렌즈 속 밤구름 (렌즈 위치에 맞춰 둥글게 잘림) */}
          <div className="lens" style={{ backgroundImage: `url(${bgNight})` }} aria-hidden="true" />
          {/* 구름 통과 */}
          <div className="fog" aria-hidden="true" />

          {/* A */}
          <p className="t-a">Say hello to your Polaroid.</p>
          {/* B */}
          <p className="t-bl">Take a moment...</p>
          <p className="t-br">Make it yours.</p>
          {/* C */}
          <div className="t-c">
            <p>
              <span>Now,</span> <b>Now+,</b> <span>Flip, Mod, I-2, Go.</span>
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
            <div className="dots" aria-hidden="true">
              {MODELS.map((m) => (
                <i key={m.name}>{m.name}</i>
              ))}
            </div>
          </div>
          {/* G */}
          <div className="t-g">
            <p>일상의 작은 순간부터,</p>
            <p>특별하게 간직하고 싶은 날까지.</p>
            <p>저마다의 시선으로 바라보고,</p>
            <p>나만의 방식으로 기록하세요.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
