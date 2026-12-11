/* Fluid scale (UI-2, user 11 Dec). Linked in every page's <head>, before the page draws, so nothing jumps.
   The page is laid out for 1470 px — a 13" MacBook Air at its default — and between 1470 and 1920 — a 1920 screen at
   100 % — the root font size grows from 16 px by width ÷ 1470, so every rem size grows with it and every window in that
   range has the same proportions (1512 Mac ×1.03, 1536 ×1.04, 1920 ×1.31). Above 1920 it stays ×1.31 and the extra
   width is room; 1470 and narrower keep 16 px. A root font size, not CSS zoom, so element positions stay true (the
   browser's selection and inspect boxes line up). Browser zoom still works on top: zooming in narrows the window in
   CSS px, so this factor falls — never scaled twice. Rule notes: css/base.css. */
(function () {
  var MIN = 1470;   // smallest Mac: 13" MacBook Air, default "looks like" width
  var MAX = 1920;   // largest Windows: a 1920 screen at 100 % scaling
  function fit() {
    var w = Math.min(Math.max(window.innerWidth, MIN), MAX);
    var z = w / MIN;
    document.documentElement.style.fontSize = z > 1 ? (100 * z).toFixed(3) + '%' : '';
  }
  fit();
  window.addEventListener('resize', fit);
})();
