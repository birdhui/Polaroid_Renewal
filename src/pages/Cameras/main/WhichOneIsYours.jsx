import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { COMPARE_PRODUCTS } from '@/pages/Compare/data/compareProducts.js';
import rainbow from '@/assets/cameras/yours/rainbow.webp';
import styles from './WhichOneIsYours.module.css';

/*
 * Which one's yours? — 필름 페이지의 같은 이름 섹션을 카메라에 맞춘 것.
 * 왼쪽: 고른 모델 · 색의 카메라 사진과 실제 크기 치수선(가로 · 높이, mm), 오른쪽: 모델 6개 → 색 → 구매하기.
 * 모델 · 색 · 가격 · 크기 · 필름은 Compare 페이지 데이터(compareProducts.js)를 그대로 씀.
 */

// 모델 순서 (Cameras 메인 카드와 같음)
const ORDER = ['now', 'nowPlus', 'flip', 'mod', 'i2', 'go'];
const SHORT = { now: 'Now', nowPlus: 'Now+', flip: 'Flip', mod: 'Mod', i2: 'I-2', go: 'Go' };
// 고른 모델에 보이는 한 줄 설명 (핵심만)
const POINT = {
  now: '기본에 충실한 자동 카메라',
  nowPlus: '앱으로 촬영 설정까지',
  flip: '자동 초점 · 노출 경고',
  mod: '4가지 창작 모드',
  i2: '수동 조절 전문가용',
  go: '가장 작고 가벼운 카메라',
};

// 카메라 정면 사진: Polaroid 공식 360° 보기 사진(Compare 상세의 360° 60장)의 첫 장 = 정면, 960×960
const FRONT = Object.fromEntries(
  Object.entries(import.meta.glob('../../../assets/cameras/yours/front-*.webp', { eager: true, import: 'default' })).map(([k, v]) => [
    k.slice(k.lastIndexOf('/front-') + 7, -5),
    v,
  ]),
);
const front = (name) => FRONT[name];

// 모델별 색 [이름(360° 사진 폴더), 표시 이름, 칩 색(Compare 데이터의 색)]
const CAMS = {
  now: {
    def: 'pebble-white',
    colors: [
      ['pebble-white', 'Pebble White', '#e9e7e0'], ['black', 'Black', '#494a4c'], ['teal', 'Teal', '#00aea3'], ['pink', 'Pink', '#f2b5ba'],
      ['coral', 'Coral', '#f59c7a'], ['arctic-blue', 'Arctic Blue', '#acdbe3'], ['purple', 'Purple', '#a48aba'], ['yellow', 'Yellow', '#ecde60'],
    ],
  },
  nowPlus: { def: 'white', colors: [['white', 'White', '#ffffff'], ['black', 'Black', '#000000'], ['coral', 'Coral', '#f67952'], ['arctic-blue', 'Arctic Blue', '#82cada']] },
  flip: { def: 'white', colors: [['white', 'White', '#ffffff'], ['black', 'Black', '#3a3a3a']] },
  mod: { def: 'graphite', colors: [['graphite', 'Graphite', '#555555']] },
  i2: { def: 'black', colors: [['black', 'Black', '#1c1c1c']] },
  go: {
    def: 'white',
    colors: [['white', 'White', '#f0f0f0'], ['black', 'Black', '#3e3e3e'], ['teal', 'Teal', '#4ebcb0'], ['light-blue', 'Light Blue', '#87a5b7'], ['purple', 'Purple', '#ba91d4']],
  },
};
const FILE = { now: 'now', nowPlus: 'now-plus', flip: 'flip', mod: 'mod', i2: 'i2', go: 'go' };
const imgOf = (model, color) => front(`${FILE[model]}-${color}`);

// 정면 사진에서 카메라가 차지하는 영역 (사진 폭 · 높이 비율, 투명 영역 기준으로 잰 값) — 치수선을 카메라 끝에 맞추려고
const BOX = {
  now: [0.177, 0.116, 0.824, 0.86],
  nowPlus: [0.175, 0.115, 0.824, 0.86],
  flip: [0.182, 0.222, 0.817, 0.823],
  mod: [0.171, 0.111, 0.827, 0.868],
  i2: [0.169, 0.161, 0.831, 0.826],
  go: [0.159, 0.145, 0.835, 0.793],
};

// 왼쪽 상자에 적는 가격: 국내 공식 수입사(씨앤씨글로벌)가 공식 판매처(29CM · 카카오 선물하기 · 오늘의집 '공식')에서 파는 카메라 단품가 (2026년 12월 확인)
//   Now·Now+ 는 3세대, Go 는 3세대. Mod 는 국내 출시 전이라 원화 가격이 없음 → '가격 미정'
//   (비교 페이지 데이터 COMPARE_PRODUCTS 의 price 는 그대로 둠 — 이 상자만 바뀜)
const PRICE = {
  now: '₩ 227,900',
  nowPlus: '₩ 262,900',
  flip: '₩ 384,900',
  go: '₩ 159,000',
  i2: '₩ 1,049,900',
  mod: null,
};

// 미리보기 상자 안에서의 배치 — 단위는 상자 폭 765 기준 px (가로는 상자 폭에 비례, 세로는 상자 가운데 기준)
const PW = 765;
const PH = 692;
// 카메라 크기: 실제 크기 순서는 지키되 차이는 줄여서 (모델을 바꿀 때 너무 커졌다 작아졌다 하지 않게)
//   보이는 폭 = 250 × (실제 가로 / 150mm)^0.35 → Go(105mm) ≈ 221px, Now(150mm) 250px, Flip(163.5mm) ≈ 258px
const BASE_W = 250;
const BASE_MM = 150;
const SPREAD = 0.35;

const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export default function WhichOneIsYours() {
  const [model, setModel] = useState('now');
  const p = COMPARE_PRODUCTS[model];
  const [pickedColor, setPickedColor] = useState(null); // 고른 색 — 모델을 바꾸면 그 모델의 기본 색으로 초기화
  const cam = CAMS[model];
  const colorId = pickedColor ?? cam.def;
  const [cId, cName] = cam.colors.find((c) => c[0] === colorId) ?? cam.colors[0];

  const [wMm, hMm] = p.specs.sizeMm;
  const [bx0, by0, bx1, by1] = BOX[model];
  const camW = BASE_W * Math.pow(wMm / BASE_MM, SPREAD); // 카메라가 보일 폭 (px, 미리보기 폭 765 기준)
  const img = camW / (bx1 - bx0); // 사진(정사각형) 한 변
  const camH = img * (by1 - by0);
  const cx = PW / 2; // 카메라 가운데 = 상자 가운데 (모델이 바뀌어도 가운데 고정)
  const cy = PH / 2;
  const camL = cx - camW / 2;
  const camT = cy - camH / 2;
  const imgL = camL - img * bx0;
  const imgT = camT - img * by0;
  const u = (v) => `${((v / PW) * 100).toFixed(3)}cqw`; // 상자 폭 기준 단위
  // 세로 위치는 상자 높이의 가운데에서부터 — 상자 높이가 오른쪽 선택 영역에 맞춰 바뀌어도 카메라가 늘 위아래 가운데
  const v = (y) => `calc(50% + ${u(y - cy)})`;

  const pick = (id) => setPickedColor(id);
  const chooseModel = (id) => {
    setModel(id);
    setPickedColor(null); // 다른 모델로 바꾸면 고른 색을 기억하지 않음
  };

  // 정면 사진 21장을 미리 받아 디코드해 둠 → 색 · 모델을 바꿀 때 빈 화면(깜빡임) 없이 바로 바뀜
  useEffect(() => {
    const keep = Object.values(FRONT).map((src) => {
      const im = new Image();
      im.src = src;
      im.decode?.().catch(() => {});
      return im;
    });
    return () => keep.splice(0);
  }, []);

  return (
    <section className={styles.root} aria-labelledby="cameras-yours-title">
      <h2 id="cameras-yours-title" className={styles.title}>
        Which one&apos;s yours?
      </h2>
      <div className={styles.body}>
        {/* 왼쪽: 카메라 사진 + 치수선 */}
        <div className={styles.preview}>
          <div className={styles.meta}>
            <strong>{p.name}</strong>
            <span>{PRICE[model] ?? '가격 미정'}</span>
          </div>
          <img
            key={model}
            className={styles.cam}
            src={imgOf(model, cId)}
            alt={`${p.name} ${cName}`}
            style={{ left: u(imgL), top: v(imgT), width: u(img), height: u(img) }}
          />
          {/* 가로 치수 (카메라 아래) */}
          <div key={`w-${model}`} className={`${styles.dim} ${styles.h}`} style={{ left: u(camL), top: v(camT + camH + 34), width: u(camW) }}>
            <i className={styles.a} />
            <i className={styles.b} />
            <span>{fmt(wMm)} mm</span>
          </div>
          {/* 높이 치수 (카메라 오른쪽) */}
          <div key={`h-${model}`} className={`${styles.dim} ${styles.v}`} style={{ left: u(camL + camW + 44), top: v(camT), height: u(camH) }}>
            <i className={styles.a} />
            <i className={styles.b} />
            <span>{fmt(hMm)} mm</span>
          </div>
        </div>

        {/* 오른쪽: 모델 → 색 → 구매하기 */}
        <div className={styles.ctl}>
          <div className={styles.grp}>
            <h3>
              <span className={styles.sq} aria-hidden="true" />
              Choose Model
            </h3>
            <div className={`${styles.opts} ${styles.models}`} role="radiogroup" aria-label="모델">
              {ORDER.map((id) => {
                const m = COMPARE_PRODUCTS[id];
                const on = id === model;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className={`${styles.opt} ${on ? styles.on : ''}`}
                    onClick={() => chooseModel(id)}
                  >
                    <img src={imgOf(id, CAMS[id].def)} alt="" />
                    <span className={styles.txt}>
                      <span className={styles.tag}>{SHORT[id]}</span>
                      <span className={styles.cmp}>
                        <span>
                          <small>{POINT[id]}</small>
                          <small className={styles.film}>필름 {m.film}</small>
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={styles.grp}>
            <h3>
              <img src={rainbow} alt="" />
              Choose Color
            </h3>
            <div className={styles.chips} role="radiogroup" aria-label="색">
              {cam.colors.map(([id, name, hex]) => {
                const on = id === cId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={name}
                    title={name}
                    className={`${styles.chip} ${on ? styles.on : ''}`}
                    style={{ '--c': hex }}
                    onClick={() => pick(id)}
                  />
                );
              })}
              <span className={styles.cname}>{cName}</span>
            </div>
          </div>

          <Link className={styles.buy} to={p.detailPath}>
            구매하기
          </Link>
        </div>
      </div>
    </section>
  );
}
