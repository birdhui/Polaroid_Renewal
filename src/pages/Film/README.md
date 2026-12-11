# Film

`FilmPage`(`/film`)는 Film 전체 경험을 한 흐름으로 보여 준다.

인트로(Polaroid Instant Film · 사진 구름 · 카메라 이동) → 3D 카메라 플래시 → FILM 01–04(Develop · Mark · Compare · Inspect)
→ 온도가 만드는 사진의 색(눈금 클릭·드래그) → 영상(Embrace the beauty of the unexpected) → Find your Film(필터)
→ Which one's yours?(규격 미리보기) → FAQ.

- 페이지 본체: `public/assets/film/intro/index.html` (같은 폴더의 이미지·폰트·3D 모델·스크립트를 상대 경로로 씀)
- 연결: `components/FilmIntroFrame.jsx` + `hooks/useFilmIntroFrame.js`
  - iframe 은 화면 크기. 스크롤은 iframe 안의 브라우저 기본 스크롤이 맡고, 끝에 닿으면 바깥(공통 푸터)으로 이어짐
  - 안쪽이 스크롤을 잠근 동안(인트로 재생 · 영상 전체 화면 · 필터 창)은 바깥으로 새지 않게 막음
  - 푸터 쪽에서 위로 스크롤하면 바깥부터 되돌림
  - 헤더 글자색: 안쪽 `__filmHeaderLight()` → 헤더 `data-history-theme`
  - 영상 전체 화면 · 필터 창이 열리면(`__filmOverlay()`) 공통 헤더를 가림. 공통 스크롤바는 이 페이지에서 숨김
- iframe 안에서는 페이지 자체 푸터를 숨김(`html.embed`). 공통 `SiteHeader`·`SiteFooter` 는 RootLayout 이 그림
- 3D(three.js 0.160)는 CDN 에서 불러옴. WebGL 을 못 쓰는 기기는 `cam-frames.js` 의 미리 그린 장면으로 같은 연출

확인: `npm run build` 후 `/film` 을 데스크톱·모바일 Chrome 에서 — 인트로, 플래시, FILM 01–04, 온도 눈금(클릭·드래그·손가락 끌기),
영상 재생·전체 화면, 필터, 규격 미리보기, FAQ, 공통 푸터로 이어짐, 헤더 글자색, 휠·터치 스크롤.
