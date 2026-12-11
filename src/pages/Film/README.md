# Film

`FilmPage`(`/film`)는 Film 전체 경험을 한 흐름으로 보여 준다.

인트로(Polaroid Instant Film · 사진 구름 · 카메라 이동) → 3D 카메라 플래시 → FILM 01–04(Develop · Mark · Compare · Inspect)
→ 온도가 만드는 사진의 색(눈금 클릭·드래그) → 영상(Embrace the beauty of the unexpected) → Find your Film(필터)
→ Which one's yours?(규격 미리보기) → FAQ.

- 페이지 본체: `public/assets/film/intro/index.html` (같은 폴더의 이미지·폰트·3D 모델·스크립트를 상대 경로로 씀)
- 연결: `components/FilmIntroFrame.jsx` + `hooks/useFilmIntroFrame.js`
  - 화면 크기 iframe 을 전체 스크롤 길이만큼의 섹션 안에 sticky 로 둠. 앱 스크롤 위치가 iframe 안 스크롤 위치를 정함
  - iframe 위 휠·키보드는 앱 스크롤로 넘기고, 터치로 안쪽이 스크롤되면 앱도 따라감
  - 안쪽이 스크롤을 잠근 동안(인트로 재생 · 영상 전체 화면 · 필터 창)은 앱도 멈춤
  - 헤더 글자색: 안쪽 `__filmHeaderLight()` → 헤더 `data-history-theme`
  - 영상 전체 화면 · 필터 창이 열리면(`__filmOverlay()`) 공통 헤더 · 스크롤바를 가림
- iframe 안에서는 페이지 자체 푸터를 숨김(`html.embed`). 공통 `SiteHeader`·`SiteFooter` 는 RootLayout 이 그림
- 3D(three.js 0.160)는 CDN 에서 불러옴. WebGL 을 못 쓰는 기기는 `cam-frames.js` 의 미리 그린 장면으로 같은 연출
- 이전 섹션 컴포넌트(FilmOpening 등)는 `components/` 에 그대로 남아 있음 (지금 화면에서는 안 씀)

확인: `npm run build` 후 `/film` 을 데스크톱·모바일 Chrome 에서 — 인트로, 플래시, FILM 01–04, 온도 눈금(클릭·드래그·손가락 끌기),
영상 재생·전체 화면, 필터, 규격 미리보기, FAQ, 공통 푸터로 이어짐, 헤더 글자색, 휠·터치 스크롤.
