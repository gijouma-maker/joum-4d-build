/* Joum 4D Build – Symbole (vom Nutzer ausgewählt, 28.11.): Linien-Stil wie Mikrofon/Lautsprecher, jedes Symbol nur einmal */
const p_ = (...d) => ic(d.map((x) => `<path d="${x}"/>`).join(''));
Object.assign(ICON, {
  hausStift: p_('M9 21v-6a2 2 0 0 1 2-2h2c.645 0 1.218.305 1.584.78', 'M20 11l-8-8-9 9h2v7a2 2 0 0 0 2 2h4', 'M18.42 15.61a2.1 2.1 0 0 1 2.97 2.97L18 22h-3v-3z'),
  hammer: p_('M11.414 10l-7.383 7.418a2.091 2.091 0 0 0 0 2.967 2.11 2.11 0 0 0 2.976 0l7.407-7.385', 'M18.121 15.293l2.586-2.586a1 1 0 0 0 0-1.414l-7.586-7.586a1 1 0 0 0-1.414 0L9.121 6.293a1 1 0 0 0 0 1.414l7.586 7.586a1 1 0 0 0 1.414 0z'),
  urkunde: p_('M12 15a3 3 0 1 0 6 0 3 3 0 1 0-6 0', 'M13 17.5V22l2-1.5 2 1.5v-4.5', 'M10 19H5a2 2 0 0 1-2-2V7c0-1.1.9-2 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-1 1.73', 'M6 9h12', 'M6 12h3', 'M6 15h2'),
  grundriss: p_('M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1', 'M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1', 'M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1', 'M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1'),
  haus: p_('M5 12H3l9-9 9 9h-2', 'M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7', 'M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6'),
  treppe: p_('M22 5h-5v5h-5v5H7v5H2'),
  wuerfel3d: p_('M6 17.6l-2-1.1V14', 'M4 10V7.5l2-1.1', 'M10 4.1L12 3l2 1.1', 'M18 6.4l2 1.1V10', 'M20 14v2.5l-2 1.12', 'M14 19.9L12 21l-2-1.1', 'M12 12l2-1.1', 'M18 8.6l2-1.1', 'M12 12v2.5', 'M12 18.5V21', 'M12 12l-2-1.12', 'M6 8.6L4 7.5'),
  paragraf: ic('<text x="12" y="18" text-anchor="middle" font-size="19" fill="currentColor" stroke="none" font-family="Georgia, Times, serif">§</text>'),
  euro: p_('M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0', 'M14.4 8c-.67-.63-1.5-1-2.4-1-2.21 0-4 2.24-4 5s1.79 5 4 5c.9 0 1.73-.37 2.4-1', 'M7 10.5h4', 'M7 13.5h4'),
  funkeln: p_('M16 18a2 2 0 0 1 2 2 2 2 0 0 1 2-2 2 2 0 0 1-2-2 2 2 0 0 1-2 2zm0-12a2 2 0 0 1 2 2 2 2 0 0 1 2-2 2 2 0 0 1-2-2 2 2 0 0 1-2 2zM9 18a6 6 0 0 1 6-6 6 6 0 0 1-6-6 6 6 0 0 1-6 6 6 6 0 0 1 6 6z')
});
/* Zweite Auswahl (28.11.): auch zwei Symbole je Knopf – nebeneinander mit feinem Strich */
const doppel = (a, b) => `<span class="doppel">${a}<i class="doppel-strich" aria-hidden="true"></i>${b}</span>`;
Object.assign(ICON, {
  sofa: p_('M4 11a2 2 0 0 1 2 2v1h12v-1a2 2 0 1 1 4 0v5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2z', 'M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3', 'M12 5v9'),
  werkzeuge: p_('M3 21h4L20 8a1.5 1.5 0 0 0-4-4L3 17v4', 'M14.5 5.5l4 4', 'M12 8L7 3 3 7l5 5', 'M7 8L5.5 9.5', 'M16 12l5 5-4 4-5-5', 'M16 17l-1.5 1.5'),
  smartHome: p_('M19 8.71l-5.333-4.148a2.666 2.666 0 0 0-3.274 0L5.059 8.71A2.665 2.665 0 0 0 4.03 10.815v7.2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.2c0-.823-.38-1.6-1.03-2.105', 'M16 15c-2.21 1.333-5.792 1.333-8 0'),
  menue: p_('M4 6h16', 'M4 12h16', 'M4 18h16'),
  baeume: p_('M16 5l3 3-2 1 4 4-3 1 4 4h-9', 'M15 21v-3', 'M8 13l-2-2', 'M8 12l2-2', 'M8 21V8', 'M5.824 16a3 3 0 0 1-2.743-3.69 3 3 0 0 1 .304-4.833A3 3 0 0 1 8 3.765a3 3 0 0 1 4.615 3.707 3 3 0 0 1 .5 4.528A3 3 0 0 1 10 16z'),
  wagen: p_('M4 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 'M15 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 'M17 17H6V3H4', 'M6 5l14 1-1 7H6'),
  kamera: p_('M15 10l4.553-2.276A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14v-4z', 'M3 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'),
  stecker: p_('M9.785 6L18 14.215l-2.054 2.054a5.81 5.81 0 1 1-8.215-8.215z', 'M4 20l3.5-3.5', 'M15 4l-3.5 3.5', 'M20 9l-3.5 3.5'),
  behoerde: p_('M3 21h18', 'M3 10h18', 'M5 6l7-3 7 3', 'M4 10v11', 'M20 10v11', 'M8 14v3', 'M12 14v3', 'M16 14v3')
});
/* überall gleich: Start, Mehr, Garten, Einkauf */
ICON.start = ICON.smartHome; ICON.mehr = ICON.menue; ICON.baum = ICON.baeume; ICON.korb = ICON.wagen;

/* Einheitliche Linien-Symbole statt Emojis: sym('name') → kleines SVG in Textfarbe (passt zu ICON) */
const SYM_PFADE = {
  blitz: 'M13 2 4 14h7l-1 8 9-12h-7z', tropfen: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z', wind: 'M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7',
  tv: 'M3 6h18v11H3zM8 21h8M12 17v4', stecker: 'M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5', birne: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.6 1 2.5h6c0-.9.2-1.7 1-2.5A6 6 0 0 0 12 3z',
  mond: 'M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z', dokument: 'M6 2h8l4 4v16H6zM14 2v4h4M9 12h6M9 16h6', winkel: 'M4 20V4l16 16zM8 16v-4l4 4z',
  kran: 'M4 22V4h12M4 4l4 4M16 4v6M14 10h4v3h-4zM2 22h8', dusche: 'M4 20V8a4 4 0 0 1 8 0M10 8h4M12 11v1M15 12v1M9 12v1M12 15v1M15 16v1M9 16v1',
  ziegel: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v5M15 10v5M9 15v4', fliesen: 'M4 4h16v16H4zM12 4v16M4 12h16', haus: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6',
  blatt: 'M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19l7-7', frage: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 18h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  radierer: 'M16 3 21 8 10 19H5l-2-2a2 2 0 0 1 0-3zM13 6l5 5M10 19h11', funkeln: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  lupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', wagen: 'M3 4h2l2.5 11h11L21 7H6.5M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  dach: 'M2 14 12 5l10 9M5 12v7h14v-7', euro: 'M17 6.5A7 7 0 1 0 17 17.5M4 10h9M4 14h9', sprechblase: 'M4 5h16v11H9l-5 4z',
  lineal: 'M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2', kamera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  schere: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.5 7.5 20 19M8.5 16.5 20 5', stift: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
  saege: 'M3 17 17 3l4 4L7 21zM7 13l1.5 1.5M10 10l1.5 1.5M13 7l1.5 1.5', auge: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', daumenHoch: 'M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7',
  daumenRunter: 'M7 13V4H4v9zM7 13l4 8a2 2 0 0 0 2-2v-4h6a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.8 4H7', warn: 'M12 3 2 20h20zM12 10v5M12 18h.01',
  pause: 'M8 5v14M16 5v14', person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', lautsprecher: 'M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6', welle: 'M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4', senden: 'M5 12h13M13 6l6 6-6 6', mikrofon: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M9 21h6',
  verschieben: 'M12 3v18M3 12h18M12 3 9 6M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3'
};
function sym(n, k) { const p = SYM_PFADE[n]; if (!p) return ''; return `<svg class="sym${k ? ' ' + k : ''}" viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`; }
