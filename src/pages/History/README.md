# History

`HistoryPage` displays the supplied **Polaroid factory hero_30_noloading.html** experience at `/history`.
The artwork lives in `public/assets/history/factory-history.html`; its embedded model, paint masks,
archive images, timeline and rotating journey are preserved. Its standalone header, footer and their
scripts/styles were removed. `RootLayout` supplies `SiteHeader` and `SiteFooter` once.

`useHistoryFrame` keeps a viewport-sized iframe inside a section matching the artwork's full height.
The app's scroll position drives the artwork, including wheel, keyboard, native touch scrolling and
scrollbar dragging. The artwork reports native scrolling back to the app. Its existing
`__pfHeaderTone` hook sets the common header's `data-history-theme`; listeners and observers are
removed when the route unmounts. The shared cursor already supports same-origin iframes.

The supplied HTML's Three.js 0.160.0/Draco and web fonts still load from their original CDN URLs.
No new package or shared component changes are required. When replacing the artwork, keep its
viewport behavior and tone hook, and continue excluding standalone navigation/footer markup.

Validation: `npm run build`, then `/history` in desktop and mobile Chrome: factory rendering,
seven timeline entries, rotating journey, shared footer, header tone, wheel/touch scrolling,
mobile menu scroll lock, and Cameras → History navigation.
