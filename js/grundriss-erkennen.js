/* Joum 4D Build – Grundriss hochladen & automatisch erkennen (kostenlos, alles im Handy, kein Server):
   1) PDF (pdf.js, Apache-2.0): Seite wird gezeichnet, Texte (Raumnamen, „24,5 m²“) direkt aus der PDF gelesen
   2) Foto/Bild/Scan: Wände = dicke dunkle Linien (eigene Bildauswertung: Schwelle → Distanz → Wandmaske → Wandachsen),
      Türen/Fenster = Lücken in den Wänden, Texte per Texterkennung (Tesseract.js, Apache-2.0, nur wenn nötig)
   3) Maßstab aus Flächenangaben („24,5 m²“ im Raum) oder einer eingetippten Wandlänge
   Danach: Vorschau über dem Original → „Passt“ ins 3D oder „Korrigieren“ in der Skizze (Plan liegt darunter, Nachzeichnen möglich).
   Später optional: KI-Server (KONFIG.kiServer) für schwierige Pläne/Handskizzen – siehe Server-Checkliste (Kosten: nur Gerät/eigener Server). */
const GR = { schritt: '', fehler: '', bild: null, w: 0, h: 0, texte: [], linien: [], oeff: [], dicke: 0, cmPx: 0, massQuelle: '', namen: [] };

/* ---------- Datei laden ---------- */
let GR_PDF = null;
function grPdfLaden() { if (!GR_PDF) GR_PDF = import(new URL('js/vendor/pdf/pdf.min.mjs', location.href).href).then((m) => { m.GlobalWorkerOptions.workerSrc = new URL('js/vendor/pdf/pdf.worker.min.mjs', location.href).href; return m; }); return GR_PDF; }
async function grDateiLesen(datei) {
  const MAX = 1600, istPdf = /pdf/i.test(datei.type) || /\.pdf$/i.test(datei.name || '');
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let texte = [];
  if (istPdf) {
    const pdfjs = await grPdfLaden(), doc = await pdfjs.getDocument({ data: new Uint8Array(await datei.arrayBuffer()), isEvalSupported: false }).promise, page = await doc.getPage(1);
    const v0 = page.getViewport({ scale: 1 }), sk = MAX / Math.max(v0.width, v0.height), vp = page.getViewport({ scale: sk });
    c.width = Math.round(vp.width); c.height = Math.round(vp.height); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: x, viewport: vp }).promise;
    const tc = await page.getTextContent();
    texte = tc.items.filter((it) => it.str && it.str.trim()).map((it) => { const m = pdfjs.Util.transform(vp.transform, it.transform); const hh = Math.abs(m[3]), ww = (it.width || 0) * sk; return { s: it.str.trim(), x: m[4] + ww / 2, y: m[5] - hh / 2, h: hh, box: [m[4], m[5] - hh, m[4] + ww, m[5]] }; });
    // Zeilen wie „Wohnen“ + „24,5 m²“ getrennt? Nachbarn zusammenfassen
  } else {
    const bmp = await createImageBitmap(datei), sk = Math.min(1, 2600 / Math.max(bmp.width, bmp.height));
    c.width = Math.round(bmp.width * sk); c.height = Math.round(bmp.height * sk); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    const w = grSchraeglage(c); if (Math.abs(w) >= 0.4) { const r = document.createElement('canvas'); r.width = c.width; r.height = c.height; const rx = r.getContext('2d', { willReadFrequently: true }); rx.fillStyle = '#fff'; rx.fillRect(0, 0, r.width, r.height); rx.translate(r.width / 2, r.height / 2); rx.rotate(-w * Math.PI / 180); rx.drawImage(c, -c.width / 2, -c.height / 2); return { canvas: r, texte, pdf: false, gedreht: w }; }
  }
  return { canvas: c, texte, pdf: istPdf };
}

/* ---------- Vorbereiten: nur den Plan ausschneiden (Screenshot-Ränder, Dark Mode, Statusleiste weg) und auf Arbeitsgröße bringen ---------- */
function grZuschnitt(canvas, bereich) {
  if (bereich) { const [sx, sy, sw, sh] = bereich, sk = Math.min(4, 1600 / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.round(sw * sk); c.height = Math.round(sh * sk); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, sx, sy, sw, sh, 0, 0, c.width, c.height); return { canvas: c, sx, sy, sk }; }
  const W = canvas.width, H = canvas.height, px = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const hell = (x, y) => { const i = (y * W + x) * 4; return px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11 > 190; };
  const lauf = (werte, min) => { let best = [0, werte.length - 1, 0], s = -1, luecke = 0; for (let i = 0; i <= werte.length; i++) { const ok = i < werte.length && werte[i] >= min; if (ok) { if (s < 0) s = i; luecke = 0; } else if (s >= 0) { luecke++; if (luecke > werte.length * 0.03 || i === werte.length) { const e = i - luecke; if (e - s > best[2]) best = [s, e, e - s]; s = -1; luecke = 0; } } } return best; };
  const zeilen = []; for (let y = 0; y < H; y++) { let n = 0; for (let x = 0; x < W; x += 2) if (hell(x, y)) n++; zeilen.push(n / Math.ceil(W / 2)); }
  const [y0, y1] = lauf(zeilen, 0.45);
  const spalten = []; for (let x = 0; x < W; x++) { let n = 0, m = 0; for (let y = y0; y <= y1; y += 2) { m++; if (hell(x, y)) n++; } spalten.push(n / Math.max(1, m)); }
  const [x0, x1] = lauf(spalten, 0.45);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, ganz = cw * ch > W * H * 0.9 || cw < W * 0.2 || ch < H * 0.1;
  const sx = ganz ? 0 : x0, sy = ganz ? 0 : y0, sw = ganz ? W : cw, sh = ganz ? H : ch;
  const sk = Math.min(2.5, 1600 / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.round(sw * sk); c.height = Math.round(sh * sk);
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return { canvas: c, sx, sy, sk };
}

/* ---------- Wände finden ---------- */
function grWaende(canvas, schliessen, kernFaktor, nurGelbWeg) {
  const W = canvas.width, H = canvas.height, px = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, N = W * H;
  const g = new Uint8Array(N), hist = new Uint32Array(256);
  const bunt = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const r = px[i * 4], gg = px[i * 4 + 1], b = px[i * 4 + 2], v = (r * 0.3 + gg * 0.59 + b * 0.11) | 0; g[i] = v; hist[v]++; if (nurGelbWeg ? (r > 150 && gg > 140 && b < 120) : Math.max(r, gg, b) - Math.min(r, gg, b) > 70) bunt[i] = 1; } // Gelb = Abbruch (keine Wand), Rot = neue Wand
  // Otsu-Schwelle, aber nie heller als 170 (Papier/Schatten auf Fotos)
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i]; let sB = 0, wB = 0, best = 0, thr = 110;
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = N - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; thr = t; } }
  thr = Math.min(thr, 170);
  let dunkel = new Uint8Array(N); for (let i = 0; i < N; i++) dunkel[i] = g[i] <= thr && !bunt[i] ? 1 : 0; // Farbiges (App-Knöpfe, Markierungen, Möbelfarben) ist keine Wand
  // Schachbrett-Distanz zum hellen Hintergrund (= halbe Strichstärke)
  const dist = (maske) => { const d = new Uint16Array(N), INF = 9999; for (let i = 0; i < N; i++) d[i] = maske[i] ? INF : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; let m = d[i]; if (x > 0) m = Math.min(m, d[i - 1] + 1); if (y > 0) { m = Math.min(m, d[i - W] + 1); if (x > 0) m = Math.min(m, d[i - W - 1] + 1); if (x < W - 1) m = Math.min(m, d[i - W + 1] + 1); } if (x === 0 || y === 0 || x === W - 1 || y === H - 1) m = Math.min(m, 1); d[i] = m; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; let m = d[i]; if (x < W - 1) m = Math.min(m, d[i + 1] + 1); if (y < H - 1) { m = Math.min(m, d[i + W] + 1); if (x < W - 1) m = Math.min(m, d[i + W + 1] + 1); if (x > 0) m = Math.min(m, d[i + W - 1] + 1); } d[i] = m; }
    return d; };
  // Umriss-Wände (zwei dünne Linien, innen weiß/schraffiert) zu vollen Wänden schließen
  if (schliessen > 0) { const inv0 = new Uint8Array(N); for (let i = 0; i < N; i++) inv0[i] = dunkel[i] ? 0 : 1; const d0 = dist(inv0), dil = new Uint8Array(N); for (let i = 0; i < N; i++) dil[i] = d0[i] <= schliessen ? 1 : 0; const d1 = dist(dil), zu = new Uint8Array(N); for (let i = 0; i < N; i++) zu[i] = d1[i] > schliessen ? 1 : 0; dunkel = zu; }
  const dt = dist(dunkel);
  // Wandstärke: typische Distanz der „dicken“ Pixel (Text und Möbel-Linien sind dünn)
  const hd = new Uint32Array(64); for (let i = 0; i < N; i++) if (dt[i] >= 2 && dt[i] < 64) hd[dt[i]]++;
  let ges = 0; for (let v = 2; v < 64; v++) ges += hd[v]; if (ges < 50) return { linien: [], dicke: 0, oeff: [] };
  // Kernwert: höchster Wert, den noch ≥ 8 % der dicken Pixel erreichen
  let kern = 2, acc = 0; for (let v = 63; v >= 2; v--) { acc += hd[v]; if (acc >= ges * 0.08) { kern = v; break; } }
  const r = Math.max(2, Math.round(kern * (kernFaktor || 0.38))), halb = kern; // Innenwände sind oft nur halb so dick wie Außenwände // Wand = Pixel nahe an einem „Kern“ der Stärke r
  const kernM = new Uint8Array(N); for (let i = 0; i < N; i++) kernM[i] = dt[i] >= r ? 1 : 0;
  // Dilatation der Kerne um r (über Distanz von den Kernpixeln)
  const inv = new Uint8Array(N); for (let i = 0; i < N; i++) inv[i] = kernM[i] ? 0 : 1; const dk = dist(inv);
  const wand = new Uint8Array(N); for (let i = 0; i < N; i++) wand[i] = dunkel[i] && dk[i] <= r + 1 ? 1 : 0;
  const dicke = Math.max(3, 2 * halb);
  // Waagerechte und senkrechte Wandbänder (Läufe zeilenweise verbinden)
  const baender = (quer) => { const A = quer ? H : W, Bm = quer ? W : H, at = (a, b) => (quer ? wand[a * W + b] : wand[b * W + a]), min = dicke * 2.2, aktiv = [], fertig = [];
    for (let a = 0; a < A; a++) { const laeufe = []; let s = -1; for (let b = 0; b <= Bm; b++) { const v = b < Bm && at(a, b); if (v && s < 0) s = b; if (!v && s >= 0) { if (b - s >= min) laeufe.push([s, b - 1]); s = -1; } }
      const neuAktiv = [];
      laeufe.forEach(([s0, s1]) => { const t = aktiv.find((x) => !x.ben && Math.min(x.b1, s1) - Math.max(x.b0, s0) > Math.min(x.b1 - x.b0, s1 - s0) * 0.6); if (t) { t.ben = true; t.a1 = a; t.b0 = Math.min(t.b0, s0); t.b1 = Math.max(t.b1, s1); t.sum += (s0 + s1) / 2; t.n++; neuAktiv.push(t); } else neuAktiv.push({ a0: a, a1: a, b0: s0, b1: s1, ben: true, sum: 0, n: 0 }); });
      aktiv.forEach((x) => { if (!x.ben) fertig.push(x); }); aktiv.length = 0; neuAktiv.forEach((x) => { x.ben = false; aktiv.push(x); }); }
    fertig.push(...aktiv);
    return fertig.filter((x) => x.a1 - x.a0 + 1 >= Math.max(2, dicke * 0.22) && x.a1 - x.a0 + 1 <= dicke * 2.6 && x.b1 - x.b0 >= dicke * 2.5).map((x) => quer ? { o: 'h', c: (x.a0 + x.a1) / 2, s: x.b0, e: x.b1, t: x.a1 - x.a0 + 1 } : { o: 'v', c: (x.a0 + x.a1) / 2, s: x.b0, e: x.b1, t: x.a1 - x.a0 + 1 }); };
  let seg = baender(true).concat(baender(false));
  // Gleiche Achse zusammenführen, Lücken (Türen/Fenster) überbrücken und merken
  const tol = dicke * 0.8, brueckeMax = dicke * 14, oeff = [];
  ['h', 'v'].forEach((o) => { const L = seg.filter((s) => s.o === o).sort((a, b) => a.c - b.c || a.s - b.s); const gruppen = [];
    L.forEach((s) => { const gr = gruppen.find((gg) => Math.abs(gg.c - s.c) <= tol); if (gr) { gr.liste.push(s); gr.c = (gr.c * (gr.liste.length - 1) + s.c) / gr.liste.length; } else gruppen.push({ c: s.c, liste: [s] }); });
    gruppen.forEach((gg) => { const l = gg.liste.sort((a, b) => a.s - b.s), neu = []; l.forEach((s) => { const v = neu[neu.length - 1]; if (v && s.s - v.e <= brueckeMax) { if (s.s - v.e > dicke * 1.5) oeff.push({ o, c: gg.c, s: v.e, e: s.s }); v.e = Math.max(v.e, s.e); v.t = Math.max(v.t || 0, s.t || 0); } else neu.push({ o, c: gg.c, s: s.s, e: s.e, t: s.t }); }); gg.neu = neu; });
    seg = seg.filter((s) => s.o !== o).concat(...gruppen.map((gg) => gg.neu)); });
  // Enden an querlaufende Wände anschließen (L- und T-Stöße exakt auf der Achse)
  const fang = dicke * 1.6;
  seg.forEach((s) => { const quer = seg.filter((q) => q.o !== s.o);
    ['s', 'e'].forEach((ende) => { const p = s[ende]; let best = null; quer.forEach((q) => { if (s.c < q.s - fang || s.c > q.e + fang) return; const d = Math.abs(q.c - p); if (d <= fang + dicke * 0.6 && (!best || d < best.d)) best = { d, c: q.c }; }); if (best) s[ende] = best.c; }); });
  // Querwand-Enden ggf. auf diese Achse verlängern (damit T-Stöße wirklich berühren)
  seg.forEach((s) => { const quer = seg.filter((q) => q.o !== s.o); quer.forEach((q) => { if (q.c >= s.s - 0.5 && q.c <= s.e + 0.5) { ['s', 'e'].forEach((ende) => { if (Math.abs(q[ende] - s.c) <= fang) q[ende] = s.c; }); } }); });
  seg = seg.filter((s) => s.e - s.s >= dicke * 2);
  // Einzelne Striche ohne Anschluss an andere Wände (Türbögen, Möbel, Maßlinien) weglassen
  const an = (s, p) => seg.some((q) => q !== s && (q.o !== s.o ? Math.abs(q.c - p) <= fang && s.c >= q.s - fang && s.c <= q.e + fang : Math.abs(q.c - s.c) <= fang && (Math.abs(q.s - p) <= fang * 2 || Math.abs(q.e - p) <= fang * 2)));
  const gross = Math.max(W, H);
  seg = seg.filter((s) => { const a = an(s, s.s), b = an(s, s.e), L = s.e - s.s; return (a && b) || ((a || b) && L >= dicke * 4) || L >= gross * 0.15; });
  const linien = seg.map((s) => (s.o === 'h' ? [s.s, s.c, s.e, s.c] : [s.c, s.s, s.c, s.e]));
  return { linien, dicken: seg.map((s) => s.t || dicke), dicke, oeff: oeff.map((o) => ({ x: o.o === 'h' ? (o.s + o.e) / 2 : o.c, y: o.o === 'h' ? o.c : (o.s + o.e) / 2, b: o.e - o.s, o: o.o })) };
}

/* ---------- Texterkennung (nur für Bilder ohne PDF-Text) ---------- */
let GR_OCR = null;
function grOcrLaden() { if (!GR_OCR) GR_OCR = new Promise((ok, f) => { if (window.Tesseract) return ok(window.Tesseract); const s = document.createElement('script'); s.src = 'js/vendor/ocr/tesseract.min.js'; s.onload = () => ok(window.Tesseract); s.onerror = f; document.head.appendChild(s); }); return GR_OCR; }
async function grTexteErkennen(quelle, fort) {
  // Vorbereitung (getestet am echten Architektenplan): schwarz-weiß, farbige Markierungen weg, 1,5-fach größer → Raumnamen werden viel besser gelesen
  const f = Math.min(1.5, 2400 / Math.max(quelle.width, quelle.height)), canvas = document.createElement('canvas'); canvas.width = Math.round(quelle.width * f); canvas.height = Math.round(quelle.height * f);
  { const x = canvas.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(quelle, 0, 0, canvas.width, canvas.height); const id = x.getImageData(0, 0, canvas.width, canvas.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, sat = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); d[i] = d[i + 1] = d[i + 2] = v < 150 && sat < 70 ? 0 : 255; } x.putImageData(id, 0, 0); }
  const T = await grOcrLaden(); const basis = new URL('js/vendor/ocr/', location.href).href;
  const w = await T.createWorker('deu', 1, { workerPath: basis + 'worker.min.js', corePath: basis, langPath: basis, gzip: true, workerBlobURL: false, logger: (m) => { if (fort && m.progress != null) fort(m.status, m.progress); } });
  try { try { await w.setParameters({ tessedit_pageseg_mode: '11' }); } catch (e) {} // verstreuter Text (Pläne), nicht Fließtext
    // Nie hängen bleiben: nach 30 s oder per „Überspringen“ ohne Texte weiter
    const stopp = new Promise((ok) => { GR.ueberspringen = () => ok(null); setTimeout(() => ok(null), 30000); });
    const r = await Promise.race([w.recognize(canvas, {}, { blocks: true }), stopp]); GR.ueberspringen = null; if (!r) return []; const worte = []; (r.data.blocks || []).forEach((b) => (b.paragraphs || []).forEach((p) => (p.lines || []).forEach((l) => { const t = (l.text || '').trim(); if (t && l.confidence > 45) worte.push({ s: t, x: (l.bbox.x0 + l.bbox.x1) / 2 / f, y: (l.bbox.y0 + l.bbox.y1) / 2 / f, h: (l.bbox.y1 - l.bbox.y0) / f, zeile: true });
      (l.words || []).forEach((w) => { const wt = (w.text || '').trim(); if (wt && w.confidence > 55 && /[\p{L}\d]{2}/u.test(wt)) worte.push({ s: wt, x: (w.bbox.x0 + w.bbox.x1) / 2 / f, y: (w.bbox.y0 + w.bbox.y1) / 2 / f, h: (w.bbox.y1 - w.bbox.y0) / f, box: [w.bbox.x0 / f, w.bbox.y0 / f, w.bbox.x1 / f, w.bbox.y1 / f], wort: true }); }); })));
    return worte; } finally { try { await w.terminate(); } catch (e) {} }
}

/* ---------- Texte auswerten: Raumnamen und Flächen ---------- */
const GR_NAMEN = [[/wohn|living|séjour|sejour/i, 'Wohnzimmer'], [/ess(en|zimmer)?\b|dining/i, 'Esszimmer'], [/küche|kueche|kochen|kitchen|cuisine/i, 'Küche'], [/schlaf|eltern|bedroom|chambre/i, 'Schlafzimmer'], [/kind|kinder/i, 'Kinderzimmer'], [/gäste|gast/i, 'Gästezimmer'], [/arbeit|büro|buero|office/i, 'Arbeitszimmer'],
  [/^wc$|gäste-?wc|toilette/i, 'Gäste-WC'], [/bad|dusche|bath|salle de bain/i, 'Bad'], [/flur|diele|gang|eingang|entrée|circulation/i, 'Flur'], [/abstell|ab\.|speis|cellier/i, 'Abstellraum'], [/hwr|hauswirt|wasch|technik/i, 'Hauswirtschaft'], [/ankleide|garderobe/i, 'Ankleide'], [/geräte|geraete/i, 'Geräteraum'], [/wintergarten/i, 'Wintergarten'], [/^zimmer$/i, 'Zimmer'], [/^abst/i, 'Abstellraum'], [/garage/i, 'Garage'], [/terrasse|balkon|loggia/i, 'Terrasse']];
function grTexteAuswerten(texte) {
  const flaechen = [], namen = [];
  texte.forEach((t) => { if (t.wort) { const n0 = GR_NAMEN.find(([re]) => re.test(t.s)); if (n0) namen.push({ x: t.x, y: t.y, n: n0[1], roh: t.s }); return; } const m = t.s.replace(/\s+/g, ' ').match(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(m\s?[²2?³]|qm)/i); if (m) flaechen.push({ x: t.x, y: t.y, m2: parseFloat(m[1].replace(',', '.')) });
    const n = !t.zeile && GR_NAMEN.find(([re]) => re.test(t.s)); if (n && t.s.length < 30) namen.push({ x: t.x, y: t.y, n: n[1], roh: t.s }); });
  return { flaechen, namen };
}

/* ---------- Gesamt-Ablauf ---------- */
async function grErkennen(datei, fort) {
  fort = fort || (() => {}); GR.zusammengelegt = 0;
  fort('Datei wird gelesen …', 0.05); const { canvas: roh, texte, pdf } = await grDateiLesen(datei);
  fort('Plan wird ausgeschnitten …', 0.2); await new Promise((r) => setTimeout(r, 30));
  let zs = grZuschnitt(roh);
  // 1. Durchgang: Gebäude finden (Maßketten, Ränder, Plankopf weg) → 2. Durchgang nur das Gebäude in hoher Auflösung
  { const w0 = grWandVersuche(zs.canvas, [0, 2, 4]); const r0 = w0 ? skSchleifen(w0.linien).filter((p) => grEchterRaum(p, Math.max(zs.canvas.width, zs.canvas.height))) : [];
    if (r0.length) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; r0.forEach((p) => p.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
      const pad = Math.max(x1 - x0, y1 - y0) * 0.08 + w0.dicke * 2; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(zs.canvas.width, x1 + pad); y1 = Math.min(zs.canvas.height, y1 + pad);
      if ((x1 - x0) * (y1 - y0) < zs.canvas.width * zs.canvas.height * 0.7) zs = grZuschnitt(roh, [zs.sx + x0 / zs.sk, zs.sy + y0 / zs.sk, (x1 - x0) / zs.sk, (y1 - y0) / zs.sk]); } }
  const canvas = zs.canvas;
  // PDF-Texte in die neuen Koordinaten umrechnen
  texte.forEach((t) => { t.x = (t.x - zs.sx) * zs.sk; t.y = (t.y - zs.sy) * zs.sk; t.h *= zs.sk; if (t.box) t.box = [(t.box[0] - zs.sx) * zs.sk, (t.box[1] - zs.sy) * zs.sk, (t.box[2] - zs.sx) * zs.sk, (t.box[3] - zs.sy) * zs.sk]; });
  let tx = texte;
  if (!tx.length) {
    fort('Texte werden gelesen …', 0.25); try { tx = await grTexteErkennen(canvas, (st, p) => fort('Texte werden gelesen …', 0.25 + p * 0.35)); } catch (e) { console.warn(e); tx = []; } }
  // Beschriftungen für die Wandsuche ausradieren (sonst werden Wörter zu kurzen Wänden). Schraffur wird oft als „ZZ“ oder „/“ gelesen – das nicht ausradieren
  const ohneText = document.createElement('canvas'); ohneText.width = canvas.width; ohneText.height = canvas.height; const ox = ohneText.getContext('2d', { willReadFrequently: true }); ox.drawImage(canvas, 0, 0); ox.fillStyle = '#fff';
  tx.forEach((t) => { if (t.box && !t.zeile && (/\d[.,]?\d/.test(t.s) || /[a-zäöüß]{2}/.test(t.s))) { const b = t.box, pad = Math.max(2, (b[3] - b[1]) * 0.15); ox.fillRect(b[0] - pad, b[1] - pad, b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad); } });
  // Mehrere Versuche: volle Wände, Umriss-Wände (schließen), dünne Linien – der Versuch mit den meisten Räumen gewinnt
  fort('Wände werden gesucht …', 0.7); await new Promise((ok) => setTimeout(ok, 20));
  const wa = grWandVersuche(ohneText, [0, 2, 4, 7, 11, 15], grTexteAuswerten(tx).flaechen, true) || { linien: [], oeff: [], dicke: 0 };
  // Handskizzen: Striche treffen sich an den Ecken nicht genau → Lücken großzügig schließen, wenn sonst kaum Räume entstehen
  { const gr = Math.max(canvas.width, canvas.height), zaehl = (L) => skSchleifen(L).filter((p) => grEchterRaum(p, gr)).length, vorher = zaehl(wa.linien);
    if (wa.linien.length >= 3 && vorher <= 1) { let best = null, bn = vorher; for (const f of [0.025, 0.045, 0.07, 0.1]) { const L2 = grVerbinden(wa.linien, gr * f), n2 = zaehl(L2); if (n2 > bn) { bn = n2; best = L2; } } if (best) { wa.linien = best; wa.dicken = best.map(() => wa.dicke); wa.handskizze = true; } } }
  fort('Räume werden erkannt …', 0.9);
  const { flaechen, namen } = grTexteAuswerten(tx); let raeume = skSchleifen(wa.linien).filter((p) => grEchterRaum(p, Math.max(canvas.width, canvas.height)));
  // Maßstab aus Flächenangaben
  // Maßstab: nur Räume mit GENAU einer m²-Angabe (zusammengelegte Räume verfälschen sonst), Ausreißer (±20 %) verwerfen
  const dk = (wa.dicken || []).filter((d) => d > 0).sort((a, b) => a - b), halb = (dk.length ? dk[Math.floor(dk.length / 2)] : wa.dicke || 0) / 2;
  const pruef = []; let ks = []; raeume.forEach((poly, i) => { const fs = flaechen.filter((q) => grInnen(poly, q.x, q.y)); if (fs.length === 1 && fs[0].m2 > 1 && fs[0].m2 < 120) { ks.push(Math.sqrt(fs[0].m2 * 10000 / grLichteFlaeche(poly, halb))); pruef.push({ i, m2: fs[0].m2 }); } }); ks.sort((a, b) => a - b);
  let cmPx = ks.length ? ks[Math.floor(ks.length / 2)] : 0; if (ks.length >= 3) { const gut = ks.filter((k) => Math.abs(k / cmPx - 1) < 0.2); if (gut.length) { gut.sort((a, b) => a - b); cmPx = gut[Math.floor(gut.length / 2)]; } }
  let massQ = ks.length ? ks.length + ' Flächenangabe' + (ks.length > 1 ? 'n' : '') : '';
  let kettenOk = false;
  // Maßketten (Zahlen außen an den Seiten) haben Vorrang – das sind die echten Maße
  let kette = null;
  if (wa.linien.length >= 4 && !wa.handskizze) { try { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; wa.linien.forEach((l) => { x0 = Math.min(x0, l[0], l[2]); x1 = Math.max(x1, l[0], l[2]); y0 = Math.min(y0, l[1], l[3]); y1 = Math.max(y1, l[1], l[3]); });
      const box = [x0, y0, x1, y1], rand = (wa.dicke || 8) * 0.6, seiteVon = (x, y) => y < y0 - rand ? 'oben' : y > y1 + rand ? 'unten' : x < x0 - rand ? 'links' : x > x1 + rand ? 'rechts' : null;
      const zahlen = []; tx.forEach((t) => { const v = grMassZahl(t.s), sd = v && seiteVon(t.x, t.y); if (sd) zahlen.push({ v, x: t.x, y: t.y, seite: sd, quelle: 'text' }); });
      if (!pdf) { fort('Maßketten werden gelesen …', 0.88); const M = Math.max(x1 - x0, y1 - y0) * 0.3, rw = roh.width, rh = roh.height, streifen = [];
        const mach = (seite, X0, Y0, X1, Y1, dreh) => { // Bereich in Plan-Koordinaten → aus dem Original mit hoher Auflösung, Seiten gedreht
          const rx0 = Math.max(0, zs.sx + X0 / zs.sk), ry0 = Math.max(0, zs.sy + Y0 / zs.sk), rx1 = Math.min(rw, zs.sx + X1 / zs.sk), ry1 = Math.min(rh, zs.sy + Y1 / zs.sk); if (rx1 - rx0 < 8 || ry1 - ry0 < 8) return;
          const f = Math.min(4, 2600 / Math.max(rx1 - rx0, ry1 - ry0), Math.max(1.5, zs.sk * 1.6)), W = Math.round((rx1 - rx0) * f), Hh = Math.round((ry1 - ry0) * f), c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
          if (dreh) { c.width = Hh; c.height = W; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, Hh, W); ctx.translate(dreh > 0 ? Hh : 0, dreh > 0 ? 0 : W); ctx.rotate(dreh * Math.PI / 2); } else { c.width = W; c.height = Hh; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, Hh); }
          ctx.drawImage(roh, rx0, ry0, rx1 - rx0, ry1 - ry0, 0, 0, W, Hh); ctx.setTransform(1, 0, 0, 1, 0, 0);
          { const id = ctx.getImageData(0, 0, c.width, c.height), d = id.data; for (let i = 0; i < d.length; i += 4) { const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i] = d[i + 1] = d[i + 2] = v < 160 ? 0 : 255; } ctx.putImageData(id, 0, 0); }
          const zurueck = (u, v) => { let sx, sy; if (dreh > 0) { sx = v; sy = Hh - u; } else if (dreh < 0) { sx = W - v; sy = u; } else { sx = u; sy = v; } return [((rx0 + sx / f) - zs.sx) * zs.sk, ((ry0 + sy / f) - zs.sy) * zs.sk]; };
          streifen.push({ c, seite, zurueck }); };
        mach('oben', x0 - M, y0 - M, x1 + M, y0 - rand); mach('unten', x0 - M, y1 + rand, x1 + M, y1 + M);
        mach('links', x0 - M, y0 - M, x0 - rand, y1 + M, 1); mach('rechts', x1 + rand, y0 - M, x1 + M, y1 + M, 1);
        try { const z2 = await grZahlenStreifen(streifen, (p) => fort('Maßketten werden gelesen …', 0.88 + p * 0.1)); z2.forEach((q) => { if (seiteVon(q.x, q.y) === q.seite) zahlen.push(q); });
          // Seitenketten auch andersherum gedreht probieren, falls kaum etwas gelesen wurde
          const seitlich = zahlen.filter((q) => q.seite === 'links' || q.seite === 'rechts').length; if (seitlich < 2) { streifen.length = 0; mach('links', x0 - M, y0 - M, x0 - rand, y1 + M, -1); mach('rechts', x1 + rand, y0 - M, x1 + M, y1 + M, -1); const z3 = await grZahlenStreifen(streifen); z3.forEach((q) => { if (seiteVon(q.x, q.y) === q.seite) zahlen.push(q); }); } } catch (e) { console.warn(e); } }
      kette = grKettenMassstab(zahlen, box, wa.dicke || 0); GR.kettenZahlen = zahlen;
      if (kette) { const alt = cmPx; if (!alt || Math.abs(kette.k / alt - 1) < 0.35 || kette.paare >= 2) { cmPx = kette.k; kettenOk = true; massQ = 'Maßketten am Plan (' + kette.seiten.join(', ') + (kette.gesamt ? ', Gesamtmaß ' + zahl(kette.gesamt) + ' m' : '') + ')'; } } } catch (e) { console.warn('Maßketten', e); } }
  // Gegenprobe über die Außenwand: in Bauplänen 24–60 cm dick. Passt das nicht (oder fehlen m²-Angaben), Maßstab aus der Wanddicke (36,5 cm)
  if (wa.dicke >= 6 && !wa.handskizze && !kettenOk) { const wcm = wa.dicke * cmPx; if (!cmPx || wcm < 14 || wcm > 80) { cmPx = 36.5 / wa.dicke; massQ = 'Außenwand-Dicke (≈ 36,5 cm angenommen)'; } }
  // Plan-Zahlen als Prüfung: Raum mit m²-Angabe ist viel kleiner erkannt, unbeschrifteter Nachbar ergänzt ihn genau → falsche Trennwand entfernen
  if (cmPx && wa.linien.length) { const fl = (poly) => grLichteFlaeche(poly, halb) * cmPx * cmPx / 10000, gr = Math.max(canvas.width, canvas.height); let runde = 0, geaendert = true;
    while (geaendert && runde++ < 4) { geaendert = false;
      for (const A of raeume) { const fa = flaechen.filter((q) => grInnen(A, q.x, q.y)); if (fa.length !== 1) continue; const ist = fl(A), soll = fa[0].m2; if (ist > soll * 0.85) continue;
        for (const Bp of raeume) { if (Bp === A || flaechen.some((q) => grInnen(Bp, q.x, q.y))) continue; if (Math.abs((ist + fl(Bp)) / soll - 1) > 0.1) continue;
          const neuL = [], neuD = []; let weg = 0; wa.linien.forEach((l, i) => { const L = Math.hypot(l[2] - l[0], l[3] - l[1]), d0 = wa.dicken ? wa.dicken[i] : wa.dicke; if (L < 2) { neuL.push(l); neuD.push(d0); return; } const nx = -(l[3] - l[1]) / L, ny = (l[2] - l[0]) / L, o = halb + 3;
            const ts = []; for (let k = 1; k < 40; k++) { const t = k / 40, mx = l[0] + (l[2] - l[0]) * t, my = l[1] + (l[3] - l[1]) * t, p1 = [mx + nx * o, my + ny * o], p2 = [mx - nx * o, my - ny * o]; if ((grInnen(A, p1[0], p1[1]) && grInnen(Bp, p2[0], p2[1])) || (grInnen(A, p2[0], p2[1]) && grInnen(Bp, p1[0], p1[1]))) ts.push(t); }
            if (ts.length < 3) { neuL.push(l); neuD.push(d0); return; } const t0 = ts[0], t1 = ts[ts.length - 1];
            // Schnittpunkte mit anderen Wänden → genau an der Kreuzung schneiden
            const kreuz = []; wa.linien.forEach((m, j) => { if (j === i) return; const dx = l[2] - l[0], dy = l[3] - l[1], ex = m[2] - m[0], ey = m[3] - m[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-6) return; const t = ((m[0] - l[0]) * ey - (m[1] - l[1]) * ex) / den, u = ((m[0] - l[0]) * dy - (m[1] - l[1]) * dx) / den; const tol = (halb + 4) / Math.hypot(ex, ey); if (t > -0.01 && t < 1.01 && u > -tol && u < 1 + tol) kreuz.push(t); });
            const vor = kreuz.filter((t) => t <= t0).sort((a, b) => b - a)[0], nach = kreuz.filter((t) => t >= t1).sort((a, b) => a - b)[0], ca = vor != null ? vor : 0, cb = nach != null ? nach : 1; weg++;
            const P = (t) => [l[0] + (l[2] - l[0]) * t, l[1] + (l[3] - l[1]) * t]; if (ca * L > 3) { const q = P(ca); neuL.push([l[0], l[1], q[0], q[1]]); neuD.push(d0); } if ((1 - cb) * L > 3) { const q = P(cb); neuL.push([q[0], q[1], l[2], l[3]]); neuD.push(d0); } });
          if (weg) { wa.linien = neuL; if (wa.dicken) wa.dicken = neuD; geaendert = true; GR.zusammengelegt = (GR.zusammengelegt || 0) + 1; break; } }
        if (geaendert) break; }
      if (geaendert) { raeume = skSchleifen(wa.linien).filter((p) => grEchterRaum(p, gr)); pruef.length = 0; raeume.forEach((poly, i) => { const fs = flaechen.filter((q) => grInnen(poly, q.x, q.y)); if (fs.length === 1 && fs[0].m2 > 1 && fs[0].m2 < 120) pruef.push({ i, m2: fs[0].m2 }); }); } } }
  const raumNamen = raeume.map((poly) => { const n = namen.find((q) => grInnen(poly, q.x, q.y)); return n ? n.n : null; });
  Object.assign(GR, { bild: canvas, w: canvas.width, h: canvas.height, texte: tx, linien: wa.linien, dicken: wa.dicken || [], oeff: wa.oeff, dicke: wa.dicke, cmPx, massQuelle: massQ, pruef, kette, halbWand: halb, raeume, raumNamen, pdf });
  fort('Fertig', 1); return GR;
}
// Mehrere Versuche: volle Wände, Umriss-/Schraffur-Wände (schließen) – der Versuch mit den meisten echten Räumen gewinnt
function grWandVersuche(cv, radien, marken, nurGelbWeg) { let wa = null, best = -Infinity; const gr = Math.max(cv.width, cv.height); marken = marken || [];
  radien.forEach((r) => [0.38, 0.2].forEach((kf) => { const v = grWaende(cv, r, kf, nurGelbWeg); if (!v.linien.length) return; const rs = skSchleifen(v.linien).filter((p) => grEchterRaum(p, gr));
    // Bewertung: jede m²-Angabe in einem eigenen Raum = richtig getrennt; zwei Angaben in einem Raum = Wand fehlt
    let eins = 0, mehr = 0; rs.forEach((p) => { const k = marken.filter((q) => grInnen(p, q.x, q.y)).length; if (k === 1) eins++; else if (k > 1) mehr += k - 1; });
    const wert = eins * 200 - mehr * 150 + rs.length * 30 - v.linien.length * 0.5; if (wert > best) { best = wert; wa = v; } }));
  return wa; }
// echter Raum? (nicht das schmale Innere einer Umriss-Wand): Fläche/Umfang ≈ halbe kleinere Seite
function grEchterRaum(p, groesse) { let u = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; u += Math.hypot(b[0] - a[0], b[1] - a[1]); } return u > 0 && 2 * skFlaeche(p) / u >= groesse * 0.02; }
function skWandSchluessel(l) { const a = [Math.round(l[0] / 4), Math.round(l[1] / 4)], b = [Math.round(l[2] / 4), Math.round(l[3] / 4)]; return (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? a.concat(b) : b.concat(a)).join(','); }
// Achsparallele Striche verbinden: gleiche Achse zusammenführen, Enden an Querstriche anschließen (für Handskizzen)
function grVerbinden(linien, tol) {
  let seg = linien.map((l) => { const h = Math.abs(l[2] - l[0]) >= Math.abs(l[3] - l[1]); return h ? { o: 'h', c: (l[1] + l[3]) / 2, s: Math.min(l[0], l[2]), e: Math.max(l[0], l[2]) } : { o: 'v', c: (l[0] + l[2]) / 2, s: Math.min(l[1], l[3]), e: Math.max(l[1], l[3]) }; });
  ['h', 'v'].forEach((o) => { const L = seg.filter((q) => q.o === o).sort((a, b) => a.c - b.c || a.s - b.s), raus = new Set();
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (raus.has(a) || raus.has(b)) continue; if (Math.abs(a.c - b.c) < tol * 0.5 && b.s - a.e < tol && a.s - b.e < tol) { const la = a.e - a.s, lb = b.e - b.s; a.c = (a.c * la + b.c * lb) / (la + lb); a.s = Math.min(a.s, b.s); a.e = Math.max(a.e, b.e); raus.add(b); } }
    seg = seg.filter((q) => !raus.has(q)); });
  seg.forEach((q) => { seg.filter((r) => r.o !== q.o).forEach((r) => { if (q.c < r.s - tol || q.c > r.e + tol) return; ['s', 'e'].forEach((k) => { if (Math.abs(q[k] - r.c) < tol) { q[k] = r.c; r.s = Math.min(r.s, q.c); r.e = Math.max(r.e, q.c); } }); }); });
  return seg.filter((q) => q.e - q.s > tol * 0.5).map((q) => (q.o === 'h' ? [q.s, q.c, q.e, q.c] : [q.c, q.s, q.c, q.e]));
}
// Schräg fotografiert? Winkel (−6…6°) suchen, bei dem dunkle Pixel in möglichst wenigen Zeilen/Spalten liegen
function grSchraeglage(c) {
  const S = 360, f = S / Math.max(c.width, c.height), w = Math.round(c.width * f), h = Math.round(c.height * f), t = document.createElement('canvas'); t.width = w; t.height = h; const tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(c, 0, 0, w, h);
  const d = tx.getImageData(0, 0, w, h).data, pk = []; let sum = 0; for (let i = 0; i < w * h; i++) sum += d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; const mitte = sum / (w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < mitte - 45) pk.push([x - w / 2, y - h / 2]); }
  if (pk.length < 50) return 0; let best = 0, bw = -1;
  for (let a = -6; a <= 6.001; a += 0.25) { const r = a * Math.PI / 180, co = Math.cos(r), si = Math.sin(r), zl = new Float32Array(h * 2 + 4), sp = new Float32Array(w * 2 + 4);
    pk.forEach(([x, y]) => { const ry = Math.round(-x * si + y * co + h), rx = Math.round(x * co + y * si + w); if (ry >= 0 && ry < zl.length) zl[ry]++; if (rx >= 0 && rx < sp.length) sp[rx]++; });
    let q = 0; for (const v of zl) q += v * v; for (const v of sp) q += v * v; if (q > bw) { bw = q; best = a; } }
  return best;
}
function grInnen(poly, x, y) { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r; } return r; }

/* ---------- Übernahme in Projekt (Skizzen-Koordinaten 900 × 900) ---------- */
function grUebernehmen(p, mitLinien) {
  const s = 820 / Math.max(GR.w, GR.h), ox = (900 - GR.w * s) / 2, oy = (900 - GR.h * s) / 2, T = (x, y) => [Math.round((ox + x * s) * 10) / 10, Math.round((oy + y * s) * 10) / 10];
  const cmJeSkizzePx = GR.cmPx ? GR.cmPx / s : 0;
  const linien = mitLinien ? GR.linien.map((l) => { const a = T(l[0], l[1]), b = T(l[2], l[3]); return [a[0], a[1], b[0], b[1], 0]; }) : [];
  if (cmJeSkizzePx && linien.length) { const lang = linien.reduce((m, l, i) => (Math.hypot(l[2] - l[0], l[3] - l[1]) > Math.hypot(linien[m][2] - linien[m][0], linien[m][3] - linien[m][1]) ? i : m), 0); const l = linien[lang]; l[4] = Math.round(Math.hypot(l[2] - l[0], l[3] - l[1]) * cmJeSkizzePx); }
  // Hintergrund (verkleinert) für Nachzeichnen
  const hc = document.createElement('canvas'), hs = Math.min(1, 1000 / Math.max(GR.w, GR.h)); hc.width = Math.round(GR.w * hs); hc.height = Math.round(GR.h * hs); hc.getContext('2d').drawImage(GR.bild, 0, 0, hc.width, hc.height);
  p.skizzeHinter = { url: hc.toDataURL('image/jpeg', 0.6), x: ox, y: oy, w: GR.w * s, h: GR.h * s };
  // Wände an jeder Einmündung teilen: jedes Stück liegt dann genau zwischen zwei Räumen (wichtig für „Räume verbinden“)
  const dickeVon = linien.map((l, i) => (GR.dicken || [])[i] || 0), geteilt = [], geteiltD = [];
  linien.forEach((l, i) => { const dx = l[2] - l[0], dy = l[3] - l[1], L = Math.hypot(dx, dy); if (!L) return; const ts = [];
    linien.forEach((q, j) => { if (j === i) return; [[q[0], q[1]], [q[2], q[3]]].forEach(([px, py]) => { const t = ((px - l[0]) * dx + (py - l[1]) * dy) / (L * L), ab = Math.abs((px - l[0]) * dy - (py - l[1]) * dx) / L; if (ab < 3 && t * L > 6 && (1 - t) * L > 6) ts.push(t); }); });
    // auch dort teilen, wo eine andere Wand diese Wand kreuzt
    linien.forEach((q, j) => { if (j === i) return; const ex = q[2] - q[0], ey = q[3] - q[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) return; const t = ((q[0] - l[0]) * ey - (q[1] - l[1]) * ex) / den, u = ((q[0] - l[0]) * dy - (q[1] - l[1]) * dx) / den, Lq = Math.hypot(ex, ey) || 1; if (u >= -3 / Lq && u <= 1 + 3 / Lq && t * L > 6 && (1 - t) * L > 6) ts.push(t); });
    const alle = [0, ...[...new Set(ts.map((t) => Math.round(t * 1000) / 1000))].sort((a, b) => a - b), 1];
    for (let k = 0; k < alle.length - 1; k++) { const t0 = alle[k], t1 = alle[k + 1]; if ((t1 - t0) * L < 4) continue; geteilt.push([Math.round((l[0] + dx * t0) * 10) / 10, Math.round((l[1] + dy * t0) * 10) / 10, Math.round((l[0] + dx * t1) * 10) / 10, Math.round((l[1] + dy * t1) * 10) / 10, l[4] ? Math.round(l[4] * (t1 - t0)) : 0]); geteiltD.push(dickeVon[i]); } });
  linien.length = 0; geteilt.forEach((l) => linien.push(l)); GR.dicken = geteiltD;
  p.skizzeLinien = linien;
  // Wanddicke je Wand (cm) über die Lage merken – dicke Wände sind oft tragend
  p.skizzeDicke = {}; if (mitLinien && GR.cmPx) linien.forEach((l, i) => { const px = (GR.dicken || [])[i]; if (px) p.skizzeDicke[skWandSchluessel(l)] = Math.round(px * GR.cmPx); });
  p.skizzeOeff = mitLinien ? GR.oeff.map((o) => { const a = T(o.x, o.y); return { x: a[0], y: a[1], b: o.b * s, o: o.o }; }) : [];
  p.skizzeNamen = mitLinien ? GR.raeume.map((poly, i) => ({ mitte: T(...skMitte(poly)), n: GR.raumNamen[i] })).filter((x) => x.n) : [];
  delete p.sk3d; SK.pid = null;
}

/* ---------- Seite „Grundriss hochladen“ ---------- */
GR.pid = null; GR.massM = '';
route('grundriss', () => {
  const vorschau = GR.bild && GR.linien;
  return kopf('Grundriss hochladen', 'PDF, Foto, Screenshot oder Scan', '#/neu') + `<div class="inhalt gr">
    ${!vorschau ? `<div class="gr-ablage">${sym('dokument', 'gr-gross-sym')}<b>Grundriss auswählen</b><span>PDF vom Architekten, Foto vom Plan, Screenshot oder Scan – die App erkennt Wände, Räume, Türen und Fenster.</span>
      ${dateiKnopf('Datei oder Foto wählen', 'grDatei', {}, { accept: 'image/*,application/pdf,.pdf', klasse: 'gr-knopf' })}
      <div id="gr-fort" class="gr-fort" hidden><i></i><span></span><button class="chip" data-akt="grSkip">Überspringen – ohne Raumnamen weiter</button></div></div>
      <div class="karte klein"><b>So klappt es am besten</b><p>• Architekten-PDF: am genauesten, Raumnamen und m² werden direkt gelesen.</p><p>• Foto: Plan flach hinlegen, von oben, gerade, ohne Schatten.</p><p>• Handskizze: dicke Striche für Wände. Wenn die Erkennung nicht passt, kannst du in der Skizze nachzeichnen – der Plan liegt darunter.</p></div>
      ${typeof KONFIG !== 'undefined' && KONFIG.kiServer ? '' : '<p class="klein grau">Die Erkennung läuft komplett auf deinem Handy – kostenlos, ohne Upload.</p>'}`
    : grVorschauHtml()}
  </div>`;
});
function grVorschauHtml() {
  const n = (GR.raeume || []).length, ohneMass = !GR.cmPx;
  return `<div class="gr-ergebnis"><canvas id="gr-bild" class="gr-bild"></canvas></div>
    <div class="karte"><b>${n ? n + (n === 1 ? ' Raum' : ' Räume') + ' erkannt' : 'Keine geschlossenen Räume erkannt'}</b> <span class="klein grau">· ${GR.linien.length} Wände · ${GR.oeff.length} Türen/Fenster${GR.pdf ? ' · aus PDF' : ''}</span>
      ${GR.raumNamen && GR.raumNamen.some(Boolean) ? `<p class="klein">${GR.raumNamen.filter(Boolean).map(esc).join(', ')}</p>` : ''}
      ${ohneMass ? `<p class="klein">Maßstab fehlt: Wie lang ist die <b style="color:#f28c28">orange markierte Wand</b>?</p><div class="zeile"><label class="feld" style="flex:1">Länge in Metern<input inputmode="decimal" placeholder="z. B. 4,20" value="${esc(GR.massM)}" data-ein="grMass" data-sofort="1"></label></div>` : `<p class="klein grau">Maßstab aus ${esc(GR.massQuelle)}.</p>${GR.kette ? (() => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; GR.linien.forEach((l) => { x0 = Math.min(x0, l[0], l[2]); x1 = Math.max(x1, l[0], l[2]); y0 = Math.min(y0, l[1], l[3]); y1 = Math.max(y1, l[1], l[3]); }); const m = (v) => zahl(Math.round((v + GR.dicke) * GR.cmPx) / 100); return `<p class="klein"><b>Echte Maße:</b> ${GR.kette.paare} Kettenmaße gelesen, Haus außen ${m(x1 - x0)} × ${m(y1 - y0)} m${GR.kette.gesamt ? ` (Plan: ${zahl(GR.kette.gesamt)} m)` : ""}.</p>`; })() : ""}${(GR.pruef || []).length ? `<div class="gr-pruef">${GR.pruef.map((q) => { const ist = grLichteFlaeche(GR.raeume[q.i], GR.halbWand || 0) * GR.cmPx * GR.cmPx / 10000, ab = Math.abs(ist / q.m2 - 1), mm = grRaumMasse(GR.raeume[q.i], GR.cmPx, GR.halbWand || 0); return `<span class="${ab < 0.12 ? 'ok' : ab < 0.3 ? 'mittel' : 'weit'}">${esc(GR.raumNamen[q.i] || 'Raum ' + (q.i + 1))}: ${zahl(Math.round(mm[0] * 100) / 100)} × ${zahl(Math.round(mm[1] * 100) / 100)} m = ${zahl(Math.round(ist * 10) / 10)} m² · Plan ${zahl(q.m2)} m²</span>`; }).join('')}</div><p class="klein grau">Grün = passt. Rot = Raum anders erkannt als im Plan (z. B. zwei Räume zusammengelegt) – im 3D per Chat korrigieren oder „Im Plan korrigieren“.</p>` : ''}`}
      ${n ? '' : '<p class="klein">Tipp: „Trotzdem weiter“ – oder „Im Plan korrigieren“ und fehlende Wände ziehen.</p>'}
    </div>
    <div class="gr-knoepfe"><button class="btn voll" data-akt="grFertig" data-w="3d">${n ? 'Erkannt – weiter' : 'Trotzdem weiter'}</button>
      <p class="klein grau" style="margin:0">${n ? 'Im 3D kannst du alles per Sprache oder Antippen ändern.' : 'Die App ergänzt die Außenwände, den Rest sagst oder zeichnest du im nächsten Schritt.'}${ohneMass ? ' Maßstab wird geschätzt, wenn du keine Länge eingibst.' : ''}</p>
      <button class="btn hell voll" data-akt="grFertig" data-w="korr">Im Plan korrigieren</button>
      <button class="btn hell voll" data-akt="grFertig" data-w="nach">Selbst nachzeichnen (Plan liegt darunter)</button>
      ${typeof KONFIG !== 'undefined' && KONFIG.kiServer ? '<button class="btn hell voll" data-akt="grServer">Mit KI-Server erkennen</button>' : ''}
      <button class="btn hell voll" data-akt="grNeu">Andere Datei</button></div>
    <div class="gr-leiste-platz"></div>${typeof pcLeisteHtml === 'function' ? `<div class="gr-leiste">${pcLeisteHtml('Sag, was mit dem Plan passieren soll …')}<p class="klein grau">z. B. „Küche und Wohnzimmer offen“ · „Raum 2 ist das Bad“ · „Alles einrichten“</p></div>` : ''}`;
}
function grLaengste() { return GR.linien.reduce((m, l, i) => (Math.hypot(l[2] - l[0], l[3] - l[1]) > Math.hypot(GR.linien[m][2] - GR.linien[m][0], GR.linien[m][3] - GR.linien[m][1]) ? i : m), 0); }
function grMalen() {
  const c = document.getElementById('gr-bild'); if (!c || !GR.bild) return; c.width = GR.w; c.height = GR.h; const x = c.getContext('2d');
  x.drawImage(GR.bild, 0, 0); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, 0, GR.w, GR.h);
  const fl = ['rgba(47,111,208,.16)', 'rgba(31,157,85,.16)', 'rgba(242,140,40,.16)', 'rgba(160,80,200,.16)', 'rgba(200,60,80,.16)'];
  (GR.raeume || []).forEach((poly, i) => { x.fillStyle = fl[i % fl.length]; x.beginPath(); poly.forEach(([a, b], k) => (k ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); const [mx, my] = skMitte(poly), nm = GR.raumNamen[i]; x.fillStyle = '#123'; x.font = `bold ${Math.max(12, GR.dicke * 2)}px system-ui,sans-serif`; x.textAlign = 'center'; x.fillText(nm || 'Raum ' + (i + 1), mx, my); if (GR.cmPx) { x.font = `${Math.max(10, GR.dicke * 1.6)}px system-ui,sans-serif`; x.fillText(zahl(Math.round(skFlaeche(poly) * GR.cmPx * GR.cmPx / 1000) / 10) + ' m²', mx, my + Math.max(14, GR.dicke * 2.2)); } });
  const lg = GR.cmPx ? -1 : grLaengste();
  GR.linien.forEach((l, i) => { x.strokeStyle = i === lg ? '#f28c28' : '#d23b2a'; x.lineWidth = Math.max(3, GR.dicke * (i === lg ? 0.9 : 0.55)); x.lineCap = 'round'; x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); });
  GR.oeff.forEach((o) => { x.strokeStyle = '#1f9d55'; x.lineWidth = Math.max(2, GR.dicke * 0.4); x.beginPath(); if (o.o === 'h') { x.moveTo(o.x - o.b / 2, o.y); x.lineTo(o.x + o.b / 2, o.y); } else { x.moveTo(o.x, o.y - o.b / 2); x.lineTo(o.x, o.y + o.b / 2); } x.stroke(); });
}
const GR_RENDER_ALT = render;
render = function () { const r = GR_RENDER_ALT.apply(this, arguments); if (document.getElementById('gr-bild')) grMalen(); document.body.classList.toggle('mit-leiste', !!document.querySelector('.gr-leiste, .s3-voll .pc-leiste')); return r; };
EIN.grDatei = async (v, dd, el) => {
  const f = el && el.files && el.files[0]; if (!f) return;
  const box = document.getElementById('gr-fort'), zeig = (t, p) => { if (!box) return; box.hidden = false; box.querySelector('span').textContent = t; box.querySelector('i').style.width = Math.round(p * 100) + '%'; };
  try { await grErkennen(f, zeig); GR.massM = ''; render(); }
  catch (e) { console.warn(e); zeig('Konnte die Datei nicht lesen', 0); info('Die Datei konnte nicht gelesen werden (' + (e && e.message ? e.message : 'unbekannt') + '). Bitte ein Bild (JPG/PNG) oder eine PDF wählen.'); }
};
EIN.grMass = (v) => { GR.massM = v; const m = parseZahl(v); if (m > 0.3 && GR.linien.length) { const l = GR.linien[grLaengste()]; GR.cmPx = m * 100 / Math.hypot(l[2] - l[0], l[3] - l[1]); GR.massQuelle = 'deiner Wandlänge (' + zahl(m) + ' m)'; } };
AKT.grNeu = () => { GR.bild = null; GR.linien = []; render(); };
AKT.grFertig = (dd) => {
  if (dd.w === '3d') grLueckenFuellen();
  const p = projektAnlegen('wohnzimmer', null, { name: 'Mein Grundriss' }); grUebernehmen(p, dd.w !== 'nach'); speichern('Grundriss übernommen');
  if (dd.w === '3d') { S3.modus = 'oben'; S3.raum = null; S3.wohnZuerst = true; S3.ideen = false; S3.chatStart = { raeume: GR.raeume.length, geschaetzt: !!GR.geschaetzt, ergaenzt: !!GR.ergaenzt }; try { if (typeof nuAllesEinrichten === 'function') nuAllesEinrichten(p); } catch (e) {} speichern(); geh('#/skizze3d/' + p.id); const info0 = S3.chatStart; S3.chat = []; setTimeout(() => { if (!/^#\/skizze3d\//.test(location.hash) || typeof pcBegruessung !== 'function') return; pcBegruessung(info0); S3.blatt = { art: 'chat' }; s3BlattZeigen(); const warte = S3.chatWarte || []; S3.chatWarte = []; warte.forEach((w, k) => setTimeout(() => pcSenden(w.text, w.stimme), 600 * (k + 1))); }, 2500); }
  else { toast(dd.w === 'nach' ? 'Plan liegt unter der Skizze – Wände nachziehen' : 'Prüfen: falsche Wand mit „Wand löschen“ antippen, fehlende ziehen'); geh('#/skizze/' + p.id); }
  GR.bild = null; GR.linien = [];
};
/* Weiter ohne perfekte Erkennung: fehlende Außenwände ergänzen, Maßstab schätzen – nie festhängen */
function grLueckenFuellen() {
  GR.geschaetzt = false; GR.ergaenzt = false;
  if (!GR.linien.length) { const w = GR.w || 1000, h = GR.h || 700, m = Math.min(w, h) * 0.08; GR.linien = [[m, m, w - m, m], [w - m, m, w - m, h - m], [w - m, h - m, m, h - m], [m, h - m, m, m]]; GR.dicken = [0, 0, 0, 0]; GR.oeff = []; GR.ergaenzt = true; }
  if ((GR.raeume || []).length) { /* Erkennung hat Räume – nichts verändern (Namen bleiben zugeordnet) */ }
  else { let raeume = skSchleifen(GR.linien);
  if (!raeume.length) { // Umriss aus den äußersten Wänden ergänzen
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; GR.linien.forEach((l) => { x1 = Math.min(x1, l[0], l[2]); x2 = Math.max(x2, l[0], l[2]); y1 = Math.min(y1, l[1], l[3]); y2 = Math.max(y2, l[1], l[3]); });
    [[x1, y1, x2, y1], [x2, y1, x2, y2], [x2, y2, x1, y2], [x1, y2, x1, y1]].forEach((l) => { GR.linien.push(l); (GR.dicken = GR.dicken || []).push(0); }); GR.ergaenzt = true; raeume = skSchleifen(GR.linien); }
  GR.raeume = raeume.filter((p) => skFlaeche(p) > 0); GR.raumNamen = GR.raeume.map(() => null); }
  if (!GR.cmPx) { // Schätzung: durchschnittlicher Raum ca. 14 m², ganzer Umriss höchstens ~14 m breit
    const fl = GR.raeume.map((p) => skFlaeche(p)).sort((a, b) => a - b), med = fl.length ? fl[Math.floor(fl.length / 2)] : 0;
    let x1 = 1e9, x2 = -1e9; GR.linien.forEach((l) => { x1 = Math.min(x1, l[0], l[2]); x2 = Math.max(x2, l[0], l[2]); });
    GR.cmPx = med ? Math.sqrt(14 * 10000 / med) : 1000 / Math.max(1, x2 - x1); if ((x2 - x1) * GR.cmPx > 1400) GR.cmPx = 1400 / (x2 - x1);
    GR.geschaetzt = true; GR.massQuelle = 'Schätzung'; }
}
/* Vorbereitet für später: eigener Server (Open-Source-Modell, keine Kosten pro Aufruf) */
AKT.grServer = async () => { if (!KONFIG.kiServer || !GR.bild) return; try { const blob = await new Promise((r) => GR.bild.toBlob(r, 'image/jpeg', 0.85)); const res = await fetch(KONFIG.kiServer.replace(/\/$/, '') + '/grundriss', { method: 'POST', body: blob, headers: { 'Content-Type': 'image/jpeg' } }); const j = await res.json(); if (j && Array.isArray(j.linien)) { GR.linien = j.linien; GR.oeff = j.oeff || []; GR.raeume = skSchleifen(GR.linien); GR.raumNamen = GR.raeume.map(() => null); if (j.cmPx) { GR.cmPx = j.cmPx; GR.massQuelle = 'dem KI-Server'; } render(); } } catch (e) { info('Der KI-Server ist gerade nicht erreichbar – die Erkennung im Handy bleibt.'); } };

/* ---------- Treppenplan einlesen (Hersteller-Zeichnung, PDF/Foto/Screenshot) → Treppen-Planer ----------
   Liest das Schriftfeld: Geschosshöhe, Deckenstärke, Steigungshöhe, Auftrittsbreite, Laufbreite, Neigung, Kopfhöhe, Stufenzahl. */
function grZeilenBauen(texte) {
  // Wörter mit gleicher Höhe zu Zeilen verbinden (Bezeichnung links, Wert rechts)
  const w = texte.filter((t) => !t.zeile).slice().sort((a, b) => a.y - b.y || a.x - b.x), zeilen = [];
  w.forEach((t) => { const z = zeilen.find((q) => Math.abs(q.y - t.y) < Math.max(6, (t.h || 10) * 0.6)); if (z) z.teile.push(t); else zeilen.push({ y: t.y, teile: [t] }); });
  return zeilen.map((z) => z.teile.sort((a, b) => a.x - b.x).map((t) => t.s).join(' ')).concat(texte.filter((t) => t.zeile).map((t) => t.s));
}
function grMassCm(txt) { const m = txt.match(/(\d{1,5}(?:[.,]\d{1,2})?)\s*(mm|cm|m)?\b/i); if (!m) return 0; let v = parseFloat(m[1].replace(',', '.')); const e = (m[2] || '').toLowerCase(); if (e === 'mm' || (!e && v > 400)) v /= 10; else if (e === 'm') v *= 100; return Math.round(v * 10) / 10; }
function grTreppeAuswerten(texte) {
  const zeilen = grZeilenBauen(texte), W = {};
  const such = (re) => { for (const z of zeilen) { const m = z.match(re); if (m) { const rest = z.slice(m.index + m[0].length).replace(/^[\s:=.]+/, ''); const cm = grMassCm(rest); if (cm) return { cm, roh: z }; } } return null; };
  const H = such(/gescho\S*\s*h[öo]he|geschossh|etagenh/i), d = such(/decken\s*st[äa]rke|deckendicke/i), s = such(/steigungs?\s*h[öo]he|steigung\b/i), a = such(/auftritt\S*\s*(breite|tiefe)?|auftritt/i), b = such(/laufbreite|treppenbreite/i), k = such(/kopfh[öo]he/i);
  const neig = zeilen.map((z) => z.match(/neigung\S*\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i)).find(Boolean);
  if (H) W.H = H.cm; if (d) W.d = d.cm; if (s && s.cm > 10 && s.cm < 30) W.s = s.cm; if (a && a.cm > 15 && a.cm < 45) W.a = a.cm; if (b && b.cm > 50 && b.cm < 200) W.b = b.cm; if (k) W.kopf = k.cm; if (neig) W.neigung = parseFloat(neig[1].replace(',', '.'));
  // Stufenzahl: aus Höhe/Steigung, sonst höchste Stufennummer in der Zeichnung
  if (W.H && W.s) W.n = Math.round(W.H / W.s);
  else { const nr = texte.map((t) => (/^\d{1,2}$/.test(t.s) ? +t.s : 0)).filter((x) => x > 2 && x < 25); if (nr.length > 3) W.n = Math.max(...nr); }
  if (zeilen.some((z) => /wendelung\s*:?\s*(viertel|halb|1\/4|1\/2|\d)/i.test(z) || /viertelgewendelt|halbgewendelt|wendeltreppe/i.test(z))) W.gewendelt = true;
  return W;
}
async function grTreppeLesen(datei, fort) {
  fort = fort || (() => {});
  fort('Datei wird gelesen …', 0.1); const { canvas: roh, texte, pdf } = await grDateiLesen(datei);
  let tx = texte;
  if (!tx.length) { const zs = grZuschnitt(roh); const c = zs.canvas;
    // für das kleine Schriftfeld höher auflösen
    const gr = document.createElement('canvas'), f = Math.min(2, 2400 / Math.max(c.width, c.height)); gr.width = Math.round(c.width * f); gr.height = Math.round(c.height * f); const g2 = gr.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(c, 0, 0, gr.width, gr.height);
    fort('Texte werden gelesen …', 0.3); tx = await grTexteErkennen(gr, (st, p) => fort('Texte werden gelesen …', 0.3 + p * 0.6)); }
  fort('Werte werden ausgewertet …', 0.95);
  return grTreppeAuswerten(tx);
}

AKT.grSkip = () => { if (GR.ueberspringen) GR.ueberspringen(); else toast('Gleich fertig …'); };

/* ---------- Maßketten lesen (wie im Architektenplan: Zahlen außen an den Seiten) ----------
   Vorgehen wie Fachliteratur/Planer: Maßzahlen am Rand per Texterkennung lesen, je Seite zu Ketten ordnen.
   Zwei benachbarte Kettenmaße a, b liegen mit ihren Mitten genau (a + b) / 2 auseinander → Maßstab.
   Gesamtmaß (z. B. 10,25) = Außenkante des Hauses → Gegenprobe. Funktioniert ohne Server, im Handy. */
function grMassZahl(s) { s = String(s).replace(/[oO]/g, '0').replace(/\s/g, '').replace(/^[^\d]+|[^\d]+$/g, '');
  let m = s.match(/^(\d{1,2})[,.](\d{2,3})$/); if (m) { const v = parseFloat(m[1] + '.' + m[2]); return v >= 0.3 && v <= 40 ? v : 0; }
  m = s.match(/^(\d{2,3})$/); if (m) { const v = parseInt(m[1], 10) / 100; return v >= 0.3 && v < 1 ? v : 0; } return 0; }
async function grZahlenStreifen(streifen, fort) {
  if (!streifen.length) return []; const T = await grOcrLaden(), basis = new URL('js/vendor/ocr/', location.href).href;
  const w = await T.createWorker('deu', 1, { workerPath: basis + 'worker.min.js', corePath: basis, langPath: basis, gzip: true, workerBlobURL: false });
  const erg = []; const ende = Date.now() + 40000;
  try { try { await w.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '0123456789,.' }); } catch (e) {}
    for (let k = 0; k < streifen.length; k++) { if (Date.now() > ende || GR.kettenStopp) break; const st = streifen[k]; if (fort) fort(k / streifen.length);
      const r = await Promise.race([w.recognize(st.c, {}, { blocks: true }), new Promise((ok) => setTimeout(() => ok(null), Math.max(1000, ende - Date.now())))]); if (!r) break;
      (r.data.blocks || []).forEach((b) => (b.paragraphs || []).forEach((p) => (p.lines || []).forEach((l) => (l.words || []).forEach((wd) => { const v = grMassZahl(wd.text); if (!v || wd.confidence < 50) return;
        const u = (wd.bbox.x0 + wd.bbox.x1) / 2, vv = (wd.bbox.y0 + wd.bbox.y1) / 2, P = st.zurueck(u, vv); erg.push({ v, x: P[0], y: P[1], seite: st.seite, quelle: 'ocr' }); })))); } }
  finally { try { await w.terminate(); } catch (e) {} } return erg;
}
function grKettenMassstab(zahlen, box, dicke) {
  // Zeilen je Seite bilden, Paare benachbarter Maße → Schätzungen in cm/px
  const sch = [], gesamt = []; const B = box[2] - box[0] + dicke, H = box[3] - box[1] + dicke;
  ['oben', 'unten', 'links', 'rechts'].forEach((seite) => { const horiz = seite === 'oben' || seite === 'unten', z = zahlen.filter((q) => q.seite === seite).map((q) => ({ v: q.v, a: horiz ? q.x : q.y, p: horiz ? q.y : q.x }));
    // doppelte (gleicher Ort) zusammenfassen
    const u = []; z.forEach((q) => { if (!u.some((o) => Math.abs(o.a - q.a) < 6 && Math.abs(o.p - q.p) < 6)) u.push(q); });
    u.sort((a, b) => a.p - b.p); const zeilen = []; u.forEach((q) => { const zl = zeilen.find((r) => Math.abs(r.p - q.p) < Math.max(10, dicke * 0.8)); if (zl) { zl.l.push(q); zl.p = (zl.p * (zl.l.length - 1) + q.p) / zl.l.length; } else zeilen.push({ p: q.p, l: [q] }); });
    zeilen.forEach((zl) => { zl.l.sort((a, b) => a.a - b.a); for (let i = 1; i < zl.l.length; i++) { const a = zl.l[i - 1], b = zl.l[i], d = b.a - a.a; if (d > 4) sch.push({ k: (a.v + b.v) / 2 * 100 / d, seite }); }
      zl.l.forEach((q) => { const L = horiz ? B : H; if (q.v >= 3 && L > 50) gesamt.push({ k: q.v * 100 / L, v: q.v, seite }); }); }); });
  const alle = sch.concat(gesamt); if (!alle.length) return null;
  // Konsens: Wert, dem die meisten anderen Schätzungen (±5 %) zustimmen
  let best = null; alle.forEach((e) => { const nah = alle.filter((o) => Math.abs(o.k / e.k - 1) < 0.05); const n = nah.length + nah.filter((o) => sch.includes(o)).length * 0.01; if (!best || n > best.n) best = { n, nah }; });
  const nah = best.nah, paare = nah.filter((o) => sch.includes(o)).length, ges = nah.filter((o) => gesamt.includes(o));
  if (nah.length < 2) return null; nah.sort((a, b) => a.k - b.k); let k = nah[Math.floor(nah.length / 2)].k;
  // Gesamtmaß ist die längste Strecke im Plan → am genauesten; nehmen, wenn es zum Konsens passt
  const gg = gesamt.filter((o) => Math.abs(o.k / k - 1) < 0.06).sort((a, b) => b.v - a.v)[0]; if (gg) k = gg.k;
  return { k, paare, gesamt: ges.length ? ges.sort((a, b) => b.v - a.v)[0].v : 0, seiten: [...new Set(nah.map((o) => o.seite))] };
}
function grRaumMasse(poly, cmPx, halb) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; poly.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  const b = Math.max(0, (x1 - x0 - 2 * halb) * cmPx / 100), t = Math.max(0, (y1 - y0 - 2 * halb) * cmPx / 100); return [Math.max(b, t), Math.min(b, t)]; }
function grLichteFlaeche(poly, halb) { let u = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; u += Math.hypot(b[0] - a[0], b[1] - a[1]); } return Math.max(skFlaeche(poly) * 0.3, skFlaeche(poly) - u * halb); }
