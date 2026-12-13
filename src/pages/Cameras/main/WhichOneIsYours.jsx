import { useState } from 'react';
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

// 기본 사진에서 카메라가 차지하는 영역 (가로 · 세로 비율, 사진 투명 영역 기준으로 잰 값) — 치수선을 카메라 끝에 맞추려고
const BOX = {
  now: [0.082, 0.019, 0.918, 0.981],
  nowPlus: [0.092, 0.059, 0.887, 0.95],
  flip: [0.03, 0.067, 0.969, 0.948],
  mod: [0.073, 0.009, 0.926, 0.991],
  i2: [0.022, 0.019, 0.978, 0.981],
  go: [0.062, 0.098, 0.922, 0.923],
};

// 색 이름 (화면 표시용)
const COLOR_NAME = {
  white: 'White', black: 'Black', teal: 'Teal', pink: 'Pink', coral: 'Coral', 'light-blue': 'Light Blue', purple: 'Purple',
  yellow: 'Yellow', 'arctic-blue': 'Arctic Blue', graphite: 'Graphite',
};

// 미리보기 상자 (Figma 필름 페이지와 같은 765 × 692) 안에서의 배치 — 단위는 상자 폭 765 기준 px
const PW = 765;
const PH = 692;
const MM = 2.35; // 1mm 당 px (가장 큰 Flip 163.5mm ≈ 384px)

const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export default function WhichOneIsYours() {
  const [model, setModel] = useState('now');
  const p = COMPARE_PRODUCTS[model];
  const [colorByModel, setColorByModel] = useState({});
  const colorId = colorByModel[model] ?? p.defaultColor ?? p.colors[0].id;
  const color = p.colors.find((c) => c.id === colorId) ?? p.colors[0];

  // 카메라 크기: 실제 가로 · 높이(mm)를 같은 배율로 → 모델끼리 크기가 비교됨
  const [wMm, hMm] = p.specs.sizeMm;
  const [bx0, by0, bx1, by1] = BOX[model];
  const camW = wMm * MM; // 카메라가 보일 폭 (px)
  const img = camW / (bx1 - bx0); // 사진(정사각형) 한 변
  const camH = img * (by1 - by0);
  const cx = PW / 2 - 30; // 치수선 자리만큼 살짝 왼쪽
  const cy = PH / 2 - 20;
  const camL = cx - camW / 2;
  const camT = cy - camH / 2;
  const imgL = camL - img * bx0;
  const imgT = camT - img * by0;
  const u = (v) => `${((v / PW) * 100).toFixed(3)}cqw`; // 상자 폭 기준 단위

  const pick = (id) => setColorByModel((m) => ({ ...m, [model]: id }));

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
            <span>{p.price ?? '가격 미정'}</span>
          </div>
          <img
            key={`${model}-${color.id}`}
            className={styles.cam}
            src={color.image}
            alt={`${p.name} ${COLOR_NAME[color.id] ?? color.id}`}
            style={{ left: u(imgL), top: u(imgT), width: u(img), height: u(img) }}
          />
          {/* 가로 치수 (카메라 아래) */}
          <div key={`w-${model}`} className={`${styles.dim} ${styles.h}`} style={{ left: u(camL), top: u(camT + camH + 34), width: u(camW) }}>
            <i className={styles.a} />
            <i className={styles.b} />
            <span>{fmt(wMm)} mm</span>
          </div>
          {/* 높이 치수 (카메라 오른쪽) */}
          <div key={`h-${model}`} className={`${styles.dim} ${styles.v}`} style={{ left: u(camL + camW + 44), top: u(camT), height: u(camH) }}>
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
                    onClick={() => setModel(id)}
                  >
                    <img src={m.image} alt="" />
                    <span className={styles.txt}>
                      <span className={styles.tag}>{SHORT[id]}</span>
                      <span className={styles.cmp}>
                        <span>
                          <small>{m.summary}</small>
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
            <div className={`${styles.opts} ${styles.colors}`} role="radiogroup" aria-label="색">
              {p.colors.map((c) => {
                const on = c.id === color.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className={`${styles.opt} ${on ? styles.on : ''}`}
                    onClick={() => pick(c.id)}
                  >
                    <i className={styles.chip} style={{ background: c.hex }} />
                    {COLOR_NAME[c.id] ?? c.id}
                  </button>
                );
              })}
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
