<!--
  타이틀 사진 자리
  - docs/readme/cover.jpg 를 원하는 사진으로 바꾸면 됩니다(같은 이름으로 덮어쓰기).
  - 지금 사진: 랜딩 첫 화면(1920×1080 화면을 2400×1350 으로 캡처)
-->
<p align="center">
  <img src="docs/readme/cover.jpg" alt="Polaroid 리뉴얼 — 잔디 위 Polaroid Now Gen 3 와 polaroid 타이틀" width="100%">
</p>

<h1 align="center">Polaroid 리뉴얼</h1>

<p align="center">
  지나가는 순간을, 손에 남는 기록으로. — From Moment to Memory<br>
  셔터를 누르는 순간부터 한 장의 사진이 손에 남기까지, 폴라로이드의 이야기를 스크롤로 따라가는 인터랙티브 브랜드 웹사이트
</p>

<p align="center">
  <a href="https://polaroid-renewal.vercel.app"><strong>사이트 보기 →</strong></a>
</p>

<br>
<br>

## 프로젝트 소개

즉석카메라 브랜드 **Polaroid**의 웹사이트를 새롭게 풀어 본 **6인 협업 UX/UI 리뉴얼 프로젝트**입니다.
제품을 나열하는 쇼핑몰 대신, 카메라 한 대가 사진을 뱉어 내고 그 사진이 현상되기까지의 시간을 스크롤로 경험하게 했습니다. 그 흐름 위에 브랜드의 역사, 카메라 둘러보기, 내게 맞는 카메라 찾기, 필름 이야기를 각각의 페이지로 이었습니다.

| | |
|---|---|
| 성격 | 비공식 브랜드 리뉴얼 콘셉트(팀 포트폴리오) |
| 인원 | 6명 — 페이지별로 기획 · UX/UI 디자인 · 인터랙션 · 프런트엔드 개발을 나눠 맡음 |
| 페이지 | Landing · History · Cameras(+ 카메라 상세 6종) · Compare · Film |
| 대응 | 데스크톱, 태블릿, 모바일 반응형 |
| 언어 | 브랜드 카피는 영문, 설명과 안내는 한국어 |

<br>
<br>

## 페이지 구성

| 페이지 | 주소 | 무엇을 경험하나요 |
|---|---|---|
| **Landing** | `/` | 뷰파인더 로딩 → 잔디 위의 Polaroid Now Gen 3. 셔터를 누르면 필름이 나와 천천히 현상되고, 1943년의 질문으로 되감겨 즉석사진의 탄생 · 진화 · 2008년의 멈춤 · 재탄생을 지나 다시 Now 로 돌아옵니다. 컬러 · 자동초점 · 이중노출 · 셀프타이머를 3D 카메라로 직접 다뤄 봅니다. |
| **History** | `/history` | 편광 기술에서 시작해 즉석사진의 탄생, 일상으로 이어진 혁신, 멈춰 선 시간과 다시 쓰는 역사까지 스크롤로 따라가는 연대기 |
| **Cameras** | `/cameras` | 밤하늘 구름이 흐르는 렌즈 속 히어로에서 시작해 라인업을 둘러보고, *Which one's yours?* 에서 모델과 색상을 골라 크기 · 가격을 비교한 뒤 Polaroid 공식 사이트로 이어집니다. |
| **카메라 상세** | `/cameras/:slug` | Now · Now+ · Flip · Mod · I-2 · Go 6종의 기능 · 색상 · 사양 페이지 |
| **Compare** | `/compare` | 5개의 질문에 답하면 진척도(2 / 5)를 지나 *Best matches* 3대를 매치율과 함께 추천합니다. 카메라를 누르면 360° 로 돌려 보는 상세 창이 열립니다. |
| **Film** | `/film` | 필름이 현상되는 4단계(Develop · Mark · Compare · Inspect), 온도가 만드는 사진의 색, *Find your Film*, 필름 · 프레임 컬러 · Color / B&W 를 골라 보는 *Which one's yours?* |

<br>
<br>

## 주요 인터랙션

- **스크롤로 쓰는 이야기 (Landing)**: 스크롤 위치 하나가 3D 카메라의 회전 · 필름 배출 · 현상 · 장면 전환을 함께 움직입니다. 장면 순서는 `src/pages/Landing/data/landingScenes.js` 에 있습니다.
- **3D 카메라**: Three.js 로 그린 Polaroid Now 를 색상 변경, 자동초점, 이중노출, 셀프타이머까지 직접 조작합니다.
- **필름 효과**: 사진이 하얗게 나왔다가 천천히 드러나는 현상, 되감기(Rewind), 도면 전환, 2.5D 책상 공간.
- **하늘 파노라마 (Cameras)**: Blender 로 렌더한 360° 밤 · 낮 구름 하늘이 끝없이 흐르고, 렌즈 안팎으로 두 하늘이 바뀝니다. 큰 파노라마는 조각으로 나눠 그려 이음매와 버벅임을 줄였습니다.
- **카메라 찾기 (Compare)**: 답을 고르면 바로 다음 질문으로 넘어가고, 결과 카드의 카메라가 상세 창 360° 사진 자리로 날아가 겹칩니다. 제품 페이지에서 뒤로 가기를 누르면 보던 결과로 돌아옵니다.
- **필름 프레임 (Film)**: 필름 종류 · 프레임 컬러(White · Black · Round 등) · Color / B&W 를 골라 사진이 담긴 모습을 미리 봅니다.
- **사이트 공통**: 배경 밝기에 따라 색이 바뀌는 헤더와 스크롤바, 손글씨로 써지는 Edwin Land 서명 푸터, 뒤로 가기 시 보던 위치로 돌아가기.

<br>
<br>

## 기술

| 분야 | 사용 |
|---|---|
| 프레임워크 | React 19, React Router 8, Vite 8 |
| 3D · 그래픽 | Three.js(0.170), GLSL 셰이더, 2D Canvas |
| 스타일 | CSS Modules, 디자인 토큰(`src/shared/styles/variables.css`) |
| 에셋 | Blender 렌더(하늘 파노라마 · 3D 장면), WebP 이미지, 360° 제품 회전 사진 |
| 배포 | GitHub → Vercel 자동 배포 |

<br>
<br>

## 팀과 담당

| 담당자 | 역할 | 개발 브랜치 | 담당 디렉터리 |
| --- | --- | --- | --- |
| 곽세희 (PM) | Landing Core — 스크롤 스토리텔링 · 3D 카메라 · 핵심 인터랙션 | `feat/landing-core` | `src/pages/Landing/`, `src/features/landing-camera/` |
| 임희지 | Landing Visuals — 필름 현상·노후화 · 도면 전환 · 2.5D 공간 | `feat/landing-visuals` | `src/features/landing-visuals/`, `public/assets/landing/` |
| 정준혁 | Cameras · Frontend Integration & QA | `feat/cameras` | `src/pages/Cameras/`, `src/assets/cameras/` |
| 손다은 | Compare · UX Validation | `feat/compare` | `src/pages/Compare/`, `src/assets/compare/` |
| 모진아 | History · Design System | `feat/history` | `src/pages/History/`, `src/assets/history/` |
| 이나라 | Film · Photo Editor | `feat/film` | `src/pages/Film/`, `src/assets/film/` |

역할과 추가 책임은 [프로젝트 구조와 담당 디렉터리](./docs/project-structure.md)에 정리되어 있습니다.

<br>
<br>

## 폴더 구조

```text
├─ index.html · package.json · vite.config.js · vercel.json
├─ docs/                     협업 문서 · readme/(README 이미지)
├─ public/
│  ├─ assets/                URL로 불러오는 큰 파일(영상 · 3D 모델 · 큰 이미지)
│  │  ├─ landing/ landing-camera/ history/ cameras/ compare/ film/ shared/
│  │  ├─ history/factory-history.html   History 연대기 (iframe)
│  │  └─ film/intro/index.html          Film 페이지 본문 (iframe)
│  └─ film-opening/          Film 오프닝 3D
└─ src/
   ├─ main.jsx · app/        진입점 · 라우팅(routes.js · router.jsx)
   ├─ pages/                 Landing · History · Cameras · Compare · Film · NotFound
   ├─ features/
   │  ├─ landing-camera/     3D 카메라
   │  └─ landing-visuals/    필름 효과 · 2.5D 전환
   ├─ shared/                RootLayout · SiteHeader · SiteFooter · SiteScrollbar · 스타일 토큰
   └─ assets/                코드에서 import 하는 이미지 · 아이콘 · 폰트
```

<br>
<br>

## 로컬에서 보기

Node.js **22.22.0 이상**이 필요합니다. (`node -v`로 확인)

```bash
git clone https://github.com/birdhui/Polaroid_Renewal.git
cd Polaroid_Renewal
npm install
npm run dev          # http://localhost:5173
```

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | 프로덕션 빌드 (PR 전 필수) |
| `npm run preview` | 빌드 결과 미리보기 |

<br>
<br>

## 협업 규칙

- `main` · `develop`에 직접 Push하지 않습니다. 개인 브랜치에서 `develop`으로 PR을 보내고, 검수 후 `develop`을 `main`에 반영합니다.
- 커밋 메시지: `type(scope): 변경 내용 요약` (`feat` `fix` `style` `perf` `refactor` `assets` `docs` `chore`)
- 내 담당 디렉터리만 수정합니다. 공통 파일은 관리자(라우팅 · 공통 컴포넌트: 정준혁, 스타일: 모진아) · PM과 먼저 공유합니다.
- 테스트(`npm run build`)를 완료하지 않았으면 완료했다고 보고하지 않습니다.

**문서**

- [프로젝트 구조와 담당 디렉터리](./docs/project-structure.md)
- [Git 컨벤션 (브랜치 · 커밋 · PR)](./docs/git-convention.md)
- [개발 가이드](./docs/development-guide.md)
- [스타일 가이드](./docs/styleguide.md)
- [Landing ↔ 3D 카메라 인터페이스](./src/features/landing-camera/README.md)
- [Landing 비주얼 모듈](./src/features/landing-visuals/README.md)
- [AI 협업 작업 지침](./AGENTS.md) (`CLAUDE.md`와 같은 내용)

<br>
<br>

## 배포

`main` 브랜치에 반영하면 Vercel이 자동으로 배포합니다. 배포 주소는 <https://polaroid-renewal.vercel.app> 입니다.
하위 주소(`/history` 등)를 새로고침해도 열리도록 `vercel.json`이 모든 경로를 `index.html`로 보냅니다.

<br>
<br>

## 안내

- 이 사이트는 **팀 포트폴리오용 비공식 리뉴얼 콘셉트**이며 Polaroid와 공식적인 관계가 없습니다.
- Polaroid 로고와 제품명, 제품 이미지 · 360° 제품 사진의 권리는 Polaroid에 있습니다.
- 구매 · SNS 링크는 Polaroid 공식 사이트와 공식 계정으로 연결됩니다.
