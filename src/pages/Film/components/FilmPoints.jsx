import framesPhoto from '@/assets/film/studio/point-frames.png';
import temperaturePhoto from '@/assets/film/studio/point-temperature.png';
import timePhoto from '@/assets/film/studio/point-time.png';
import styles from './FilmPoints.module.css';

const points = [
  {
    title: ['같은 순간,', '다른 프레임'],
    copy: ['화이트부터 블랙, 컬러와 라운드 프레임까지. 같은 사진도 어떤 프레임에 담느냐에 따라 다른 분위기가 됩니다. 당신의 순간에 어울리는 프레임을 선택해 보세요.'],
    photo: framesPhoto,
    alt: '검은 프레임의 인화 사진에 담긴 아이와 어른',
    labels: [[50, 'White'], [75, 'Black'], [100, 'Color']],
  },
  {
    title: ['온도가 만드는', '사진의 색'],
    copy: [
      '환경에 따라 달라지는 결과물은 폴라로이드 필름이 가진 아날로그한 매력 중 하나입니다.',
      '폴라로이드 필름은 온도 변화에 민감합니다. 약 20도 이상 28도 이하의 온도가 최적의 촬영 온도입니다. 추운 곳에 있다면, 체온으로 필름을 따뜻하게 해보세요. 작은 온도 차이가 한 장의 결과를 바꿀 수 있습니다.',
    ],
    photo: temperaturePhoto,
    alt: '푸른빛이 도는 폴라로이드 인물 사진',
    labels: [[50, '10℃'], [75, '28℃'], [100, '32℃']],
  },
  {
    title: ['시간이 더하는', '한 장의 깊이'],
    copy: ['폴라로이드 필름은 촬영 후에도 색과 톤이 서서히 안정됩니다. 15분 만에 모습을 드러낸 사진은 이후에도 시간을 품어갑니다. 한순간의 기록이 오래 간직할 한 장으로 남는 과정.'],
    photo: timePhoto,
    alt: '해변에서 아이를 들어 올리는 모습을 담은 폴라로이드 사진',
    labels: [[0, '5min'], [75, '30days']],
  },
];

const ticks = Array.from({ length: 37 }, (_, index) => index);

export default function FilmPoints() {
  return (
    <section className={styles.points} aria-label="폴라로이드 필름의 세 가지 특징" tabIndex={0}>
      {points.map(({ title, copy, photo, alt, labels }, index) => (
        <article className={styles.panel} key={title[0]}>
          <span className={styles.tag} lang="en">Point 0{index + 1}</span>
          <div className={styles.copy} lang="ko">
            <h2>{title[0]}<br />{title[1]}</h2>
            {copy.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <figure className={styles.print} data-point={index + 1}>
            <img src={photo} alt={alt} loading="lazy" />
          </figure>
          <div className={styles.scale} lang="en">
            <div className={styles.ticks} aria-hidden="true">
              {ticks.map(tick => <span key={tick} data-major={tick % 9 === 0} />)}
            </div>
            <div className={styles.labels}>
              {labels.map(([position, label]) => (
                <span key={label} style={{ '--position': position + '%' }}>{label}</span>
              ))}
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}