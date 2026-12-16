<!--
  타이틀 이미지: docs/readme/cover.jpg
  - 랜딩 첫 화면에서 헤더와 모든 텍스트를 숨기고 polaroid 로고만 남긴 캡처입니다.
  - 바꾸려면 같은 이름으로 덮어쓰면 됩니다.
-->
<p align="center">
  <img src="docs/readme/cover.jpg" alt="잔디 위의 Polaroid Now 와 polaroid 로고" width="100%">
</p>

<h1 align="center">Polaroid Renewal</h1>

<p align="center">
  <strong>From Moment to Memory</strong><br>
  셔터를 누른 순간부터 사진 한 장이 손에 남기까지, 그 시간을 스크롤로 경험하는 브랜드 웹 리뉴얼
</p>

<p align="center">
  <a href="https://polaroid-renewal.vercel.app"><strong>Live Site →</strong></a>
</p>

<br>

| | |
|---|---|
| **Project** | Polaroid 브랜드 웹사이트 리뉴얼 (비공식 콘셉트, 팀 포트폴리오) |
| **Team** | 6명 · 기획 / UX·UI 디자인 / 인터랙션 / 프런트엔드 개발을 페이지별로 나눠 맡음 |
| **PM** | 곽세희 — Landing Core (스크롤 스토리텔링 · 3D 카메라 · 공통 컴포넌트) |
| **Scope** | Landing · History · Cameras (+ 상세 6종) · Compare · Film |
| **Device** | Desktop 1920 기준 · Tablet · Mobile 반응형 |

<br>

## 01. Overview

폴라로이드는 **"찍는 순간, 한 장만 남는다"** 는 경험 자체가 브랜드입니다.
그런데 기존 웹사이트는 제품 목록과 장바구니 중심이라, 사진이 천천히 떠오르는 그 기다림의 감각이 전해지지 않았습니다.

이 프로젝트는 **쇼핑몰이 아니라 경험으로 브랜드를 소개하는 웹사이트**를 목표로 했습니다.
랜딩에서 셔터를 누르면 필름이 나오고 현상되며, 그 흐름이 역사 · 카메라 · 추천 · 필름 페이지로 이어집니다.

<br>

## 02. Problem & Direction

| 문제 | 방향 |
|---|---|
| 제품을 나열하는 구조라 브랜드 이야기가 보이지 않음 | 스크롤 한 번이 이야기 한 장면이 되는 **스토리텔링형 랜딩** |
| 모델이 많아 처음 사는 사람이 무엇을 골라야 할지 모름 | 5개 질문으로 좁혀 주는 **Compare (카메라 찾기)** |
| 필름 종류 · 프레임 · 컬러 차이를 글로만 설명 | 직접 골라 보고 미리보는 **Film 인터랙션** |
| 80년 넘는 브랜드 역사가 연표로만 존재 | 기술 → 탄생 → 멈춤 → 재탄생으로 읽히는 **History 연대기** |

<br>

## 03. Concept

> **From Moment to Memory** — 지나가는 순간을, 손에 남는 기록으로.

- **Develop** — 사진이 하얗게 나왔다가 천천히 드러나는 현상 과정을 화면 전환의 문법으로 사용
- **Only One** — 한 장뿐인 즉석사진처럼, 각 장면은 한 화면에 하나의 메시지만 둠
- **Tangible** — 3D 카메라를 돌리고, 필름을 고르고, 프레임을 바꿔 보는 '만지는' 경험

<br>

## 04. Information Architecture

```text
Landing  /
├─ History            /history
├─ Cameras            /cameras
│   └─ Detail         /cameras/:slug   Now · Now+ · Flip · Mod · I-2 · Go
├─ Film               /film
└─ Compare            /compare         질문 5개 → Best matches → 카메라 상세 창
```

헤더 메뉴는 **History → Cameras → Film → Compare** 순서입니다.
브랜드를 알고(History) → 제품을 보고(Cameras · Film) → 나에게 맞는 것을 고르는(Compare) 흐름을 따릅니다.

<br>

## 05. User Flow — Compare

```text
Compare 진입 ─ 질문 5개 (촬영 대상 · 휴대성 · 촬영 방식 · 촬영 보조 · 구매 예산)
   │  답을 고르면 진척도(n / 5)를 잠깐 보여 준 뒤 바로 다음 질문
   ▼
Best matches ─ 추천 3대 + 매치율
   │  카메라 클릭 → 카드 속 카메라가 상세 창의 360° 사진 자리로 날아가 겹침
   ▼
카메라 상세 창 ─ 360° 회전 · 색상 · 사양
   │  제품 보러가기 → 카메라 상세 페이지
   ▼
뒤로 가기 ─ 보던 Best matches 결과로 그대로 돌아옴
```

<br>

## 06. Design System

### Color

| Token | Value | Usage |
|---|---|---|
| `--ink` | `#151515` | 본문 텍스트, 아이콘, 버튼 |
| `--surface` | `#f4f4f4` | 카드 · 섹션 배경 |
| — | `#ffffff` | 기본 배경 |
| `--surface-hover` | `rgb(21 21 21 / .6)` | 호버 상태 |

브랜드 레인보우 컬러는 카메라와 로고에만 남기고, UI는 무채색으로 정리해 **제품과 사진이 주인공**이 되게 했습니다.

### Typography

| Style | Size (1920 기준) | Font |
|---|---|---|
| Display | 100 | Outfit |
| Chapter | 72 | Outfit |
| H1 / H2 / H3 | 40 / 36 / 24 | Outfit |
| Title S | 20 | Pretendard |
| Body | 16 | Pretendard |
| Caption | 14 | Pretendard |

제목은 기하학적인 Outfit, 본문은 한글 가독성이 좋은 Pretendard를 썼습니다.
크기는 1920 화면을 기준으로 `100vw / 1920` 단위에 맞춰 비례해 줄어듭니다.

### Layout & Spacing

- 본문 최대 폭 **1360px** (1920 기준, 좌우 여백 280px)
- 간격은 **4 · 8 배수** (4 · 8 · 16 · 24 · 32 · 40 · 48 · 64 · 80 · 120 · 160 · 200 · 320)

### Components

- **Header** — 아래 배경의 밝기를 읽어 로고와 메뉴 색을 자동으로 바꿈
- **Scrollbar** — 페이지 톤에 맞춘 커스텀 스크롤바
- **Footer** — Edwin Land 서명이 손글씨처럼 써지는 모션, SNS(Instagram · TikTok · YouTube) 링크

토큰은 [`src/shared/styles/variables.css`](./src/shared/styles/variables.css), 규칙은 [스타일 가이드](./docs/styleguide.md)에 있습니다.

<br>

## 07. Key Screens

### Landing — 스크롤로 쓰는 이야기
뷰파인더 로딩 후 잔디 위의 Polaroid Now가 등장합니다. 셔터를 누르면 필름이 나와 현상되고, 1943년의 질문으로 되감겨 즉석사진의 탄생 · 진화 · 2008년의 멈춤 · 재탄생을 지나 다시 지금으로 돌아옵니다.
컬러 변경 · 자동초점 · 이중노출 · 셀프타이머를 3D 카메라로 직접 다뤄 봅니다.

### Cameras — 렌즈 속 하늘
<img src="docs/readme/screen-cameras.jpg" alt="Cameras 히어로 — 밤하늘 구름" width="100%">

Blender로 렌더한 360° 밤 · 낮 구름 하늘이 끝없이 흐르고, 렌즈 안팎으로 두 하늘이 바뀝니다.
마지막 *Which one's yours?* 에서 모델과 색상을 골라 크기 · 가격을 비교하고 Polaroid 공식 사이트로 이어집니다.

### Compare — 나에게 맞는 카메라 찾기
<img src="docs/readme/screen-compare-q.jpg" alt="Compare 질문 화면" width="100%">
<img src="docs/readme/screen-compare-result.jpg" alt="Compare Best matches 결과" width="100%">

- 카메라 격자 위에 질문 카드 하나만 띄워 **한 번에 한 가지만 결정**하게 했습니다.
- 답을 고르면 버튼을 한 번 더 누를 필요 없이 다음 질문으로 넘어갑니다.
- 범위가 있는 질문은 선택지 개수만큼 칸이 나뉜 슬라이더로 답합니다.
- 결과에서 상세로 갈 때 카메라가 그대로 날아가 겹쳐, 같은 제품이라는 연결을 끊지 않습니다.

### Film — 고르고 미리보기
<img src="docs/readme/screen-film.jpg" alt="Film 페이지" width="100%">

필름이 현상되는 4단계(Develop · Mark · Compare · Inspect)와 온도가 만드는 색의 차이를 보여 주고,
*Which one's yours?* 에서 필름 종류 · 프레임 컬러(White · Black · Round 등) · Color / B&W를 골라 사진이 담긴 모습을 미리 봅니다.

### History — 연대기
편광 기술에서 시작해 즉석사진의 탄생, 일상으로 이어진 혁신, 멈춰 선 시간과 다시 쓰는 역사까지 스크롤로 따라갑니다.

<br>

## 08. Interaction & Motion

| 인터랙션 | 의도 |
|---|---|
| 필름 현상 (흰 화면 → 사진) | 브랜드의 '기다림'을 화면 전환으로 체험 |
| 스크롤 연동 3D 카메라 | 설명 대신 직접 돌려 보며 기능 이해 |
| 카드 → 상세 창으로 날아가는 카메라 | 화면이 바뀌어도 같은 대상을 보고 있다는 연속성 |
| 진척도 오버레이 (n / 5) | 지금 몇 번째 질문인지 알려 줌 |
| 뒤로 가기 시 보던 위치 복원 | History · Cameras · Film, Compare 결과로 돌아왔을 때 다시 찾지 않게 |
| 손글씨 서명 푸터 | 창업자 Edwin Land의 이야기로 마무리 |

움직임 줄이기(`prefers-reduced-motion`)를 켠 사용자에게는 모션을 줄여 보여 줍니다.

<br>

## 09. Responsive

1920 데스크톱을 기준으로 디자인하고, 화면 폭에 비례해 줄어드는 단위를 썼습니다.
주요 분기점은 **1100 · 1024 · 768 · 760px** 와 세로로 긴 화면(`aspect-ratio ≤ 4/5`)입니다.
큰 모니터(2560)에서도 노트북과 같은 휠 횟수로 랜딩 끝까지 가도록 스크롤 1단위의 길이를 제한했습니다.

<br>

## 10. Team

| 이름 | 역할 | 담당 |
|---|---|---|
| 곽세희 | PM · Landing Core | 스크롤 스토리텔링, 3D 카메라, 공통 컴포넌트 |
| 임희지 | Landing Visuals | 필름 현상 · 노후화, 도면 전환, 2.5D 공간 |
| 정준혁 | Cameras · Integration & QA | Cameras 페이지, 라우팅, 통합 검수 |
| 손다은 | Compare · UX | UX 리서치 · IA · User Flow · 사용성 테스트, Compare 페이지 |
| 모진아 | History · Design System | History 페이지, 디자인 토큰 · 스타일 가이드 |
| 이나라 | Film · Photo Editor | Film 페이지, 필름 프레임 미리보기 |

자세한 담당 디렉터리는 [프로젝트 구조](./docs/project-structure.md)에 있습니다.

<br>

## 11. Tech Stack

| 분야 | 사용 |
|---|---|
| Framework | React 19, React Router 8, Vite 8 |
| 3D · Graphic | Three.js 0.170, GLSL, Canvas 2D |
| Style | CSS Modules, 디자인 토큰 |
| Asset | Blender 렌더(하늘 파노라마 · 3D 장면), WebP, 360° 제품 사진 |
| Deploy | GitHub → Vercel |

<br>

## 12. Run Locally

Node.js **22.22.0 이상**이 필요합니다.

```bash
git clone https://github.com/birdhui/Polaroid_Renewal.git
cd Polaroid_Renewal
npm install
npm run dev          # http://localhost:5173
```

`npm run build` 로 프로덕션 빌드, `npm run preview` 로 빌드 결과를 확인합니다.
`main` 브랜치에 반영되면 Vercel이 자동 배포합니다.

**협업 문서** — [프로젝트 구조](./docs/project-structure.md) · [Git 컨벤션](./docs/git-convention.md) · [개발 가이드](./docs/development-guide.md) · [스타일 가이드](./docs/styleguide.md) · [AI 협업 지침](./AGENTS.md)

<br>

---

<sub>이 사이트는 팀 포트폴리오용 비공식 리뉴얼 콘셉트이며 Polaroid와 공식적인 관계가 없습니다. Polaroid 로고 · 제품명 · 제품 이미지의 권리는 Polaroid에 있습니다.</sub>
