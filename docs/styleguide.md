# Style Guide

> **관리: 모진아** (작업 브랜치: `style/design-system`)
> 공통 폰트·컬러·스타일 기준과 로고·파비콘을 정리하는 문서입니다. 아래 항목은 **디자인 확정 전 빈 틀**입니다.
> 값이 확정되면 이 문서와 `src/shared/styles/variables.css`를 같은 PR에서 함께 고칩니다.

## 1. 컬러

| 토큰 | 용도 | 값 |
| --- | --- | --- |
| — | 확정 전 | — |

## 2. 타이포그래피 (서브페이지 공통, 2026-12-02 PM 확정)

1920 화면 기준 크기이며 화면 폭에 비례해 커지고 작아집니다. 괄호 안은 모바일에서 더 작아지지 않는 최소값입니다.

| 토큰 | 용도 | 크기 | 굵기 · 자간 · 행간 | 폰트 |
| --- | --- | --- | --- | --- |
| `--fs-display` | 페이지 첫 제목 (예: Instant Camera, Instant Film) | 100 (34px) | `--fw-display` 500 · `--ls-title` -0.04em · `--lh-display` 1 | Outfit |
| `--fs-h1` | 섹션 제목 (예: Find Your Polaroid.) | 52 (32px) | `--fw-title` 600 · `--ls-title` -0.04em · `--lh-title` 1.3 | Outfit |
| `--fs-h2` | 소제목 (카드 · 기능 제목) | 36 (20px) | `--fw-title` 600 · `--ls-sub` -0.02em · `--lh-title` 1.3 | Outfit / Pretendard |
| `--fs-body` | 본문 | 18 (14px) | `--lh-body` 1.55 | Pretendard |
| `--fs-caption` | 캡션 · 라벨 · 버튼 | 14 (12px) | — | Pretendard / Outfit |

- 영문 제목은 `--font-title`(Outfit), 한글 본문은 `--font-body`(Pretendard)를 씁니다. Outfit 은 각 페이지에서 불러옵니다.
- 숫자·연도처럼 그림처럼 쓰는 큰 글자(History 연도, Now 기능 번호 등)는 이 표에서 제외합니다.

## 3. 간격 · 레이아웃 (서브페이지 공통, 기준: Cameras 메인 Find)

| 토큰 | 값 | 뜻 |
| --- | --- | --- |
| `--page-max` | `max(1000px, 1360 / 1920 × 화면폭)` | 본문 최대 폭. 1920 에서 1360px |
| `--page-pad` | `max(5vw, 20px)` | 화면 가장자리 최소 여백 |
| `--page-x` | `max(--page-pad, (화면폭 − --page-max) / 2)` | 가장자리에 붙는 요소의 좌우 여백. 1920 에서 280px |

- 글·카드 같은 본문은 `max-width: var(--page-max); margin-inline: auto;` 안에 둡니다.
- 화면 끝까지 차는 사진·영상(히어로 등)은 여백 없이 꽉 채웁니다.
- 헤더(로고 · 메뉴)는 공통 컴포넌트의 `--page-gutter`(50px, 모바일 18px)를 그대로 씁니다.

4px 단위 임시 간격(`--space-1` ~ `--space-8`)은 그대로 둡니다.

## 4. 로고 · 파비콘 · 브랜드 공통 에셋

| 에셋 | 위치 | 비고 |
| --- | --- | --- |
| 파비콘 | `public/favicon.svg` | 현재 임시 파일 |
| 로고 | `src/assets/shared/` 또는 `public/assets/shared/` | 확정 전 (헤더 로고는 현재 텍스트) |
| 공통 폰트 · 아이콘 | `src/assets/shared/fonts/`, `src/assets/shared/icons/` | 확정 전 |

페이지별 이미지·영상은 각 페이지 담당자가 관리합니다.

## 5. 사용 규칙

- 컴포넌트에서 색·간격·폰트를 하드코딩하지 않고 `variables.css`의 CSS 변수를 사용합니다.
- 새 토큰이 필요하면 모진아에게 요청합니다. 모진아가 `style/design-system`에서 추가하고 PM이 검토합니다.
