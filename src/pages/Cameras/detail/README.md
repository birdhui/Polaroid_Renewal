# Cameras › 카메라 상세 페이지 (6종 공통 틀)

- 담당: 임희지
- 브랜치: `feat/cameras-now`
- 경로 (모두 소문자): `/cameras/now` · `/cameras/now-plus` · `/cameras/flip` · `/cameras/i2` · `/cameras/mod` · `/cameras/go`
  - `src/app/routes.js` 의 `CAMERA_SLUGS` 에 있는 카메라만 주소가 생기고, 나머지 `/cameras/...` 주소는 404 로 간다.
- 디자인: Figma "Main Page" 의 Now Gen 3 · NOW+ Gen 3 · Flip · I-2 · Mod · Go Gen 3 프레임 (구조는 6종 모두 같다)

## 파일

| 파일 | 역할 |
| --- | --- |
| `CameraDetailPage.jsx` | 공통 틀. 스크롤·문구 등장·커버 확장·시차·카드 스택 모션은 Now Gen 3 그대로 |
| `CameraDetailPage.module.css` | 공통 스타일 (Figma 1646 프레임 기준 `--u` 단위) |
| `cameraDetails.js` | 카메라별 문구 (커버 3줄, 인용구, About, Highlights, 기능 카드 4개, 하단 링크 2줄) |

## 이미지 넣는 법

`src/assets/cameras/<slug>/figma/` 에 아래 이름으로 넣으면 코드 수정 없이 연결된다. 파일이 없으면 회색 자리만 보인다.

| 파일 이름 | 자리 |
| --- | --- |
| `cover` | 커버 전체 폭 사진 |
| `about-1`, `about-2` | About 아래 제품 컷 2장 (잘리지 않게 contain) |
| `stack-1` ~ `stack-4` | Highlights 기능 카드 (01)~(04) 오른쪽 사진 |

확장자는 `.webp` 권장 (`.png`, `.jpg` 도 된다). slug 는 `now`, `now-plus`, `flip`, `i2`, `mod`, `go`.

### 영상으로 바꾸기

`stack-1` ~ `stack-4` 자리는 같은 폴더에 `stack-N.mp4` (또는 `.webm`)를 넣으면 사진 대신 소리 없는 반복 영상이 된다.
같은 이름의 사진(`stack-N.webp`)은 영상이 뜨기 전의 첫 화면(poster)으로 쓰이니 함께 둔다. 영상은 화면에 보일 때만 재생된다.
영상은 가볍게(가로 1080px 안팎, 수 MB 이하) 만들어 넣는 것을 권장한다.

## 카메라 추가·문구 수정

1. 문구: `cameraDetails.js` 에서 해당 카메라 항목만 고친다. Tip 이 없는 카드는 `tip` 줄을 지우면 된다.
2. 새 카메라: `cameraDetails.js` 에 항목을 추가하고, `src/app/routes.js` 의 `CAMERA_SLUGS` 에 slug 를 추가한다(공통 파일 — PM 과 협의).

## 작업 규칙

- 작업 전 `git branch --show-current` 가 `feat/cameras-now` 인지 확인한다.
- 이 폴더와 Cameras 에셋 폴더 밖의 공통 파일(`src/app/`, `src/shared/`, 루트 설정)은 담당자·PM 과 협의한 뒤 수정한다.
- 커밋 형식: `feat(cameras): 변경 내용 요약`
- `npm run build` 확인 후 `develop` 으로 PR 을 올린다. `main`·`develop` 에 직접 Push 하지 않는다.
