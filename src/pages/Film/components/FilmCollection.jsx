import { useRef, useState } from 'react';
import filmPrint from '@/assets/film/studio/film-print.png';
import film600Print from '@/assets/film/studio/600-print.png';
import sx70Print from '@/assets/film/studio/sx-70-print.png';
import goPrint from '@/assets/film/go/go-santa-dog-print.png';
import { go as goStock } from './FilmGoSection.jsx';
import { iType } from './FilmITypeSection.jsx';
import { Dimensions } from './FilmStockSection.jsx';
import pageStyles from '../FilmPage.module.css';
import styles from './FilmCollection.module.css';

const assets = import.meta.glob('/src/assets/film/collection/*.png', { eager: true, import: 'default' });
const image = name => assets['/src/assets/film/collection/' + name + '.png'];
const shop = 'https://www.polaroid.com/en_us/film/';

const cameras = [
  ['Now', 'now'], ['Now+', 'now-plus'], ['Flip', 'flip'],
  ['I-2', 'i2'], ['Mod', 'mod'], ['Go', 'go-camera'],
];

const films = [
  { id: 'itype', name: 'i-Type', shop: 'itype-film', price: 18.99, camera: [0, 1, 2, 3, 4], frames: ['White', 'Black', 'Color'] },
  { id: 'film600', name: '600', shop: '600-film', price: 20.99, camera: [0, 1, 2, 3, 4], frames: ['White', 'Round'] },
  { id: 'sx70', name: 'SX-70', shop: 'sx-70-film', price: 21.99, camera: [3], frames: ['White'] },
  { id: 'go', name: 'Go', shop: 'go-film', price: 21.99, camera: [5], frames: ['White', 'Black'] },
];

const sorting = [['popular', '많이 팔린 순'], ['high', '가격 높은 순'], ['low', '가격 낮은 순']];

function Options({ id, title, choices, selected, onChange, stock = false }) {
  return (
    <fieldset id={id} className={styles.options}>
      <legend><img alt="" src={image(stock ? 'frame-icon' : 'rainbow')} />{title}</legend>
      <div className={stock ? styles.sizes : styles.swatches}>
        {choices.map(({ value, label, detail }) => (
          <button type="button" key={value} aria-pressed={selected === value} onClick={() => onChange(value)}>
            <img alt="" src={image('frame-icon')} />
            <span><span>{label}</span>{detail && <small>Compatible with your<br />{detail}</small>}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const sizePrints = {
  itype: [filmPrint, '두 사람이 담긴 폴라로이드 인화 사진'],
  film600: [film600Print, '나란히 앉은 두 아이'],
  sx70: [sx70Print, '보드게임이 놓인 테이블 앞의 아이'],
  go: [goPrint, '산타 모자를 쓴 강아지'],
};

function FilmPreview({ film, color, frame }) {
  const stock = film.id === 'go' ? goStock : iType;
  const [src, alt] = sizePrints[film.id];

  return (
    <figure className={styles.preview} aria-label={film.name + ' ' + color + ' film dimensions'}>
      <div key={film.id} className={pageStyles.sample + ' ' + styles.dimensionSample} data-stock={stock.id}>
        <div className={pageStyles.sampleCrop + ' ' + styles.dimensionPrint} data-full-print={film.id !== 'itype'}
          data-frame={frame} data-film={film.id} style={frame === 'Round' ? { '--round-paper': 'url("' + src + '")' } : undefined}>
          <img src={src} alt={alt} data-bw={color === 'B & W'} />
          {(frame === 'Black' || frame === 'Color') && (
            <span className={styles.tintedFrame} aria-hidden="true">
              <img src={src} alt="" />
            </span>
          )}
          {(color === 'B & W' || frame === 'Black') && (
            <span className={styles.innerPhoto} data-bw={color === 'B & W'} aria-hidden="true">
              <img src={src} alt="" />
            </span>
          )}
        </div>
        <Dimensions dimensions={stock.vertical} vertical />
        <Dimensions dimensions={stock.horizontal} />
      </div>
    </figure>
  );
}

export default function FilmCollection() {
  const [film, setFilm] = useState(films[0]);
  const [color, setColor] = useState('Color');
  const [frame, setFrame] = useState('White');
  const [order, setOrder] = useState('');
  const [camera, setCamera] = useState([]);
  const dialogRef = useRef(null);
  const detailRef = useRef(null);
  const filterCount = camera.length + Number(Boolean(order));

  const products = films.filter(stock => !camera.length || camera.some(item => stock.camera.includes(item)));
  if (order === 'high' || order === 'low') {
    const direction = order === 'high' ? -1 : 1;
    products.sort((first, second) => direction * (first.price - second.price));
  }

  function selectFilm(id) {
    const stock = films.find(item => item.id === id);
    setFilm(stock);
    setFrame(value => stock.frames.includes(value) ? value : 'White');
  }

  function openFilm(id) {
    selectFilm(id);
    detailRef.current.focus({ preventScroll: true });
    detailRef.current.scrollIntoView();
  }

  return (
    <>
      <section id="film-types" className={styles.collection} aria-labelledby="find-film-title">
        <h2 id="find-film-title" lang="en">Find your Film</h2>
        <p>카메라에 따라 필요한 필름도 달라집니다.<br />나에게 맞는 필름을 알아보세요.</p>
        <div className={styles.products} lang="en">
          <div className={styles.filterRow}>
            <button type="button" aria-haspopup="dialog" onClick={() => dialogRef.current.showModal()}>Filters <span>{filterCount}</span></button>
          </div>
          <div className={styles.cards}>
            {products.map(item => (
              <button type="button" className={styles.card} key={item.id} onClick={() => openFilm(item.id)}>
                <span className={styles.arrow} aria-hidden="true">↗</span>
                <img src={image(item.id)} alt="" loading="lazy" />
                <span>{item.name} Film</span>
              </button>
            ))}
          </div>
        </div>
        <dialog className={styles.dialog} ref={dialogRef} aria-labelledby="film-filters-title">
          <h3 id="film-filters-title" lang="en">Filters</h3>
          <details>
            <summary lang="en">SORT BY</summary>
            <div className={styles.sort}>
              {sorting.map(([value, label]) => (
                <label key={value}>
                  <input type="radio" name="film-sort" value={value} checked={order === value}
                    onChange={() => setOrder(value)} /> {label}
                </label>
              ))}
            </div>
          </details>
          <details>
            <summary lang="en">INSTANT CAMERA TYPE</summary>
            <div className={styles.cameraOptions} lang="en">
              {cameras.map(([name, asset], index) => (
                <button key={asset} type="button" aria-pressed={camera.includes(index)} onClick={() => setCamera(items =>
                  items.includes(index) ? items.filter(item => item !== index) : [...items, index])}>
                  <img alt="" src={image(asset)} />
                  {name.toUpperCase()}
                </button>
              ))}
            </div>
          </details>
          <div className={styles.dialogActions}>
            <button type="button" onClick={() => { setCamera([]); setOrder(''); }}>초기화</button>
            <button type="button" onClick={() => dialogRef.current.close()}>닫기</button>
          </div>
        </dialog>
      </section>
      <section className={styles.details} aria-labelledby="choose-film-title" ref={detailRef} tabIndex={-1}>
        <h2 id="choose-film-title" lang="en">Which one's yours?</h2>
        <div className={styles.detailGrid} lang="en">
          <FilmPreview film={film} color={color} frame={frame} />
          <div className={styles.controls}>
            <Options stock title="Film Size" selected={film.id} onChange={selectFilm}
              choices={films.map(item => ({ value: item.id, label: item.name,
                detail: item.id === film.id ? item.camera.map(index => cameras[index][0]).join(', ') : undefined }))} />
            <Options id="film-colors" title="Choose Film Color" selected={color} onChange={setColor}
              choices={['Color', 'B & W'].map(value => ({ value, label: value }))} />
            <Options id="film-frames" title="Choose Frame Color" selected={frame} onChange={setFrame}
              choices={film.frames.map(value => ({ value, label: value }))} />
            <a className={styles.purchase} href={shop + film.shop} lang="ko">구매하기</a>
          </div>
        </div>
      </section>
    </>
  );
}
