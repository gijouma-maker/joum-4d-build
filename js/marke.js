/* Joum 4D – Marke wie JoumLive/JoumHome: Logo J4D + Schriftzug JOUM 4D · PLANEN · BAUEN · WOHNEN */
(function () {
  var css = '@font-face{font-family:"J4Marcellus";src:url(fonts/brand-marcellus-400.woff2) format("woff2");font-display:swap}' +
    '@font-face{font-family:"J4Jost";src:url(fonts/brand-jost-300.woff2) format("woff2");font-weight:300;font-display:swap}' +
    '.j4-kopf{display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit}' +
    '.j4-logo{width:40px;height:40px;border-radius:10px;flex:none;background:#fff;display:block}' +
    '.j4-wm{height:42px;width:auto;max-width:72vw;color:currentColor;display:block}' +
    '.nu-kopf.j4{margin:4px 2px 16px}';
  var st = document.createElement('style'); st.id = 'j4Marke'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  var WM = '<svg class="j4-wm" viewBox="70 22 380 92" role="img" aria-label="Joum 4D – Planen, Bauen, Wohnen">' +
    '<text x="269" y="72" text-anchor="middle" font-family="J4Marcellus, serif" font-size="40" letter-spacing="18" fill="currentColor">JOUM 4D</text>' +
    '<text x="262.5" y="102" text-anchor="middle" font-family="J4Jost, sans-serif" font-weight="300" font-size="11" letter-spacing="5" fill="currentColor">PLANEN · BAUEN · WOHNEN</text></svg>';
  var LOGO = '<img class="j4-logo" src="icons/icon-192.png" alt="">';
  var HEAD = '<header class="kopf"><a class="j4-kopf" href="#/" aria-label="Joum 4D Build – Start">' + LOGO + WM + '</a></header>';
  window.J4_MARKE = { wm: WM, logo: LOGO, head: HEAD };
  if (typeof kopf === 'function') {
    var alt = kopf;
    kopf = function (titel, unter, zurueck) { if (titel === 'Joum 4D Build' && !zurueck) return HEAD; return alt.apply(this, arguments); };
  }
  function fix(root) {
    (root || document).querySelectorAll('.nu-kopf:not(.j4)').forEach(function (h) {
      h.classList.add('j4'); h.innerHTML = '<a class="j4-kopf" href="#/" aria-label="Joum 4D Build – Start">' + LOGO + WM + '</a>';
    });
  }
  function los() {
    fix(document);
    new MutationObserver(function () { fix(document); }).observe(document.body, { childList: true, subtree: true });
    try { if (typeof render === 'function' && document.querySelector('#main .kopf h1')) render(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
})();
