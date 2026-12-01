/* Joum 4D Build – Skizze → 3D-Modell: durchlaufen, Wände (beide Seiten), Boden, Decke, Türen/Fenster und Möbel selbst gestalten.
   Konturen wie in SketchUp: Endpunkte rasten ein, geschlossene Linienzüge werden zur Raumfläche (Boden + Decke).
   Material-Bibliothek nach aktuellen Trends (Akustik-Lamellen, Filz-Hexagon, Kalk-/Lehmputz, Mikrozement, Riemchen,
   Kannelur, Zellige, Terrazzo, Kork, Zementfliesen …). Alles prozedural gezeichnet – keine Downloads, läuft offline. */

/* ---------- Konturen: geschlossene Linienzüge finden (auch für die Skizze) ---------- */
function skHuelle(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), u = [], o = [];
  P.forEach((p) => { while (u.length >= 2 && kr(u[u.length - 2], u[u.length - 1], p) <= 0) u.pop(); u.push(p); });
  P.slice().reverse().forEach((p) => { while (o.length >= 2 && kr(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); });
  return u.slice(0, -1).concat(o.slice(0, -1));
}
/* Räume = Flächen des Linien-Netzes (auch mit Zwischenwänden, T-Stößen, Kreuzungen); offene Enden werden ignoriert */
function skSchleifen(L) {
  const T = 3, segs = L.map((l) => [[l[0], l[1]], [l[2], l[3]]]).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 2);
  const pts = []; segs.forEach(([a, b]) => { pts.push(a, b); });
  /* echte Kreuzungen */
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) { const [[x1, y1], [x2, y2]] = segs[i], [[x3, y3], [x4, y4]] = segs[j], d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3); if (Math.abs(d) < 1e-9) continue; const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d, u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d; if (t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999) pts.push([x1 + t * (x2 - x1), y1 + t * (y2 - y1)]); }
  const key = (p) => Math.round(p[0]) + ',' + Math.round(p[1]), K = {}, nb = {};
  const knoten = (p) => { for (const k in K) if (Math.hypot(K[k][0] - p[0], K[k][1] - p[1]) <= T) return k; const k = key(p); K[k] = p; nb[k] = new Set(); return k; };
  segs.forEach(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; const auf = pts.map((p) => { const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, qx = a[0] + t * dx, qy = a[1] + t * dy; return Math.hypot(qx - p[0], qy - p[1]) <= T && t >= -0.001 && t <= 1.001 ? [t, p] : null; }).filter(Boolean).sort((x, y) => x[0] - y[0]);
    let prev = null; auf.forEach(([, p]) => { const k = knoten(p); if (prev && prev !== k) { nb[prev].add(k); nb[k].add(prev); } prev = k; }); });
  let ch = true; while (ch) { ch = false; for (const k in nb) if (nb[k].size === 1) { nb[k].forEach((o) => nb[o].delete(k)); nb[k].clear(); ch = true; } }
  const ord = {}; for (const k in nb) ord[k] = [...nb[k]].sort((a, b) => Math.atan2(K[a][1] - K[k][1], K[a][0] - K[k][0]) - Math.atan2(K[b][1] - K[k][1], K[b][0] - K[k][0]));
  const besucht = new Set(), out = [];
  for (const u in ord) for (const v of ord[u]) { if (besucht.has(u + '>' + v)) continue; const f = []; let a = u, b = v, n = 0; while (!besucht.has(a + '>' + b) && n++ < 500) { besucht.add(a + '>' + b); f.push(K[a]); const o = ord[b], i = o.indexOf(a); const c = o[(i - 1 + o.length) % o.length]; a = b; b = c; }
    let s = 0; f.forEach((p, i) => { const q = f[(i + 1) % f.length]; s += p[0] * q[1] - q[0] * p[1]; }); if (f.length >= 3 && s > 0 && Math.abs(s) / 2 > 400) out.push(f); }
  return out;
}
function skFlaeche(poly) { let a = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(a / 2); }
function skMitte(poly) { return poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]); }
/* cm pro Pixel: aus gemessenen Wänden (Laser/eingetippt), sonst Kästchen-Maßstab (1 Kästchen = 50 px) */
function skMassstab(linien, kaestchen) {
  const r = linien.filter((l) => l[4] > 0).map((l) => l[4] / Math.hypot(l[2] - l[0], l[3] - l[1])).sort((a, b) => a - b);
  return r.length ? r[Math.floor(r.length / 2)] : (kaestchen || 50) / 50;
}

/* ---------- Material-Bibliothek ---------- */
const S3PAL = {
  wand: (typeof FARBEN_WAND !== 'undefined' ? FARBEN_WAND : [['Weiß', '#f4f2ee']]).concat([['Off-White', '#efe9df'], ['Mokka', '#7b5e4b'], ['Petrol', '#2f5d62'], ['Bordeaux', '#6e2f3a'], ['Lavendel', '#b9b3cf'], ['Butter', '#f0dfa4']]),
  holz: typeof FARBEN_HOLZ !== 'undefined' ? FARBEN_HOLZ.concat([['Schwarz', '#2a2623']]) : [['Eiche', '#b8916a']],
  fliese: typeof FARBEN_FLIESE !== 'undefined' ? FARBEN_FLIESE.concat([['Grün glasiert', '#3f6b57'], ['Rosa', '#d9a9a0']]) : [['Weiß', '#f1efea']],
  filz: [['Anthrazit', '#3a3d40'], ['Grau', '#8d8f91'], ['Salbei', '#8fa58b'], ['Senf', '#c99a2e'], ['Petrol', '#2f5d62'], ['Terrakotta', '#b5643f'], ['Creme', '#e4dccb'], ['Blau', '#4f6f95']],
  stein: [['Beige', '#d9cbb0'], ['Sand', '#c8b593'], ['Grau', '#9a9893'], ['Hellgrau', '#c7c5c0'], ['Weiß', '#ece9e3'], ['Anthrazit', '#4a4a4a']],
  ziegel: [['Rot', '#9c4a32'], ['Rotbunt', '#a8603f'], ['Weiß', '#e8e2d6'], ['Grau', '#8a8580'], ['Kohle', '#3a3532'], ['Gelb', '#c9a66b']],
  gruen: [['Moos', '#4f6b32'], ['Hellgrün', '#7a9a45'], ['Dunkel', '#34482a']]
};
const S3KAT = { w: ['Farbe & Putz', 'Holz & Akustik', '3D & Paneele', 'Stein & Fliese', 'Tapete & Klassik'], b: ['Holz', 'Stein & Fliese', 'Fugenlos', 'Natur & Textil'], d: ['Decke'] };
/* m(x, W, H, P, f, f2, R): zeichnet eine kachelbare Fläche mx × my Meter (P = Pixel je Meter) */
const s3Flecken = (x, W, H, n, r1, r2, farben, a, R) => { for (let i = 0; i < n; i++) { const cx = R() * W, cy = R() * H, rr = (r1 + R() * (r2 - r1)), col = farben[i % farben.length]; for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rr); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(cx + ox - rr, cy + oy - rr, rr * 2, rr * 2); } } x.globalAlpha = 1; };
const s3Rausch = (x, W, H, st, R) => { const d = x.getImageData(0, 0, W, H), a = d.data; for (let i = 0; i < a.length; i += 4) { const v = (R() - 0.5) * st; a[i] += v; a[i + 1] += v; a[i + 2] += v; } x.putImageData(d, 0, 0); };
const s3Rgba = (hex, al) => { const c = hexRgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${al})`; };
const S3M = {
  /* ---- Wand: Farbe & Putz ---- */
  farbe: { n: 'Wandfarbe matt', kat: 'Farbe & Putz', wo: 'wd', pal: 'wand', f: '#f4f2ee', preis: [4, 18], nass: true, rau: 0.92, info: 'Dispersions- oder Silikatfarbe. Matt wirkt ruhiger, im Bad scheuerbeständige Farbe (Klasse 1–2).' },
  zweifarbig: { n: 'Zweifarbig (Color Blocking)', kat: 'Farbe & Putz', wo: 'w', pal: 'wand', f: '#a9b9a2', f2: '#f4f2ee', ganz: true, preis: [6, 22], nass: true, rau: 0.9, info: 'Unten dunkler bis ca. 1,2 m, oben hell – Architekten-Trick: Raum wirkt höher und ruhiger. Mit Malerkrepp sauber trennen.' },
  kalk: { n: 'Kalkputz / Limewash', kat: 'Farbe & Putz', wo: 'wd', pal: 'wand', f: '#d9cfc0', mx: 2, my: 2, P: 200, preis: [25, 60], nass: true, rau: 0.95, info: 'Wolkige, lebendige Oberfläche. Diffusionsoffen, wirkt schimmelhemmend, nimmt Gerüche auf. Mit Bürste aufgetragen.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); s3Flecken(x, W, H, 70, P * 0.08, P * 0.35, [farbVar(f, 0.05), farbVar(f, -0.05), farbVar(f, 0.02)], 0.3, R); s3Rausch(x, W, H, 5, R); } },
  lehm: { n: 'Lehmputz', kat: 'Farbe & Putz', wo: 'wd', pal: 'stein', f: '#c8a888', mx: 2, my: 2, P: 200, preis: [30, 70], nass: false, rau: 0.98, info: 'Natürlich, reguliert die Luftfeuchte spürbar, warmer Farbton. Nicht für Spritzwasserbereiche (Dusche).',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); s3Flecken(x, W, H, 50, P * 0.08, P * 0.3, [farbVar(f, 0.05), farbVar(f, -0.05)], 0.3, R); x.strokeStyle = s3Rgba('#f2e2c4', 0.35); x.lineWidth = 1; for (let i = 0; i < 260; i++) { const a = R() * 6.3, l = 3 + R() * 7, cx = R() * W, cy = R() * H; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); x.stroke(); } s3Rausch(x, W, H, 14, R); } },
  stucco: { n: 'Venezianischer Spachtel', kat: 'Farbe & Putz', wo: 'wd', pal: 'wand', f: '#c9b9a6', mx: 2, my: 2, P: 200, preis: [60, 140], nass: true, rau: 0.3, info: 'Stucco veneziano / Tadelakt-Optik: seidig glänzend, edel. Mehrere dünne Schichten, geglättet – meist Fachbetrieb.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { x.save(); x.translate(R() * W, R() * H); x.rotate(-0.6 + R() * 0.4); x.globalAlpha = 0.12; x.fillStyle = i % 2 ? farbVar(f, 0.12) : farbVar(f, -0.1); x.beginPath(); x.ellipse(0, 0, P * (0.2 + R() * 0.4), P * (0.03 + R() * 0.06), 0, 0, 7); x.fill(); x.restore(); } x.globalAlpha = 1; s3Rausch(x, W, H, 4, R); } },
  mikro: { n: 'Mikrozement', kat: 'Farbe & Putz', wo: 'wbd', pal: 'stein', f: '#b9b4ab', mx: 2, my: 2, P: 200, preis: [80, 160], nass: true, rau: 0.55, info: 'Fugenlos, 2–3 mm dünn – auch über alte Fliesen. Im Bad und an der Dusche mit Versiegelung. Verarbeitung durch Fachbetrieb.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); for (let i = 0; i < 160; i++) { x.strokeStyle = s3Rgba(i % 2 ? '#ffffff' : '#000000', 0.05); x.lineWidth = 4 + R() * 14; x.beginPath(); const cx = R() * W, cy = R() * H, r = P * (0.1 + R() * 0.3), a = R() * 6; x.arc(cx, cy, r, a, a + 0.6 + R()); x.stroke(); } s3Rausch(x, W, H, 6, R); } },
  beton: { n: 'Sichtbeton', kat: 'Farbe & Putz', wo: 'wd', pal: 'stein', f: '#9a9893', mx: 2.5, my: 1.25, P: 160, preis: [40, 120], nass: true, rau: 0.85, bs: 0.02, info: 'Industrial-Look mit Schalungsstößen und Ankerlöchern. Echt oder als Beton-Spachtel / Paneel (leichter, günstiger).',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); s3Flecken(x, W, H, 22, P * 0.1, P * 0.5, [farbVar(f, 0.06), farbVar(f, -0.08)], 0.5, R); s3Rausch(x, W, H, 16, R); x.fillStyle = s3Rgba('#000', 0.12); x.fillRect(0, H - 2, W, 2); x.fillRect(W - 2, 0, 2, H); [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].forEach(([a, b]) => { x.fillStyle = farbVar(f, -0.3); x.beginPath(); x.arc(a * W, b * H, P * 0.014, 0, 7); x.fill(); x.strokeStyle = farbVar(f, -0.12); x.lineWidth = 2; x.beginPath(); x.arc(a * W, b * H, P * 0.025, 0, 7); x.stroke(); }); } },
  /* ---- Holz & Akustik ---- */
  lamellen: { n: 'Akustik-Lamellen', kat: 'Holz & Akustik', wo: 'wd', pal: 'holz', f: '#b8916a', mx: 0.45, my: 0.6, P: 512, preis: [60, 120], nass: false, rau: 0.55, bs: 0.06, info: 'Holzlamellen auf schwarzem Akustikfilz – schluckt Hall, wirkt warm. Klassiker hinter Sofa, Bett oder TV. Geklebt oder geschraubt.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = '#1b1b1b'; x.fillRect(0, 0, W, H); s3Rausch(x, W, H, 10, R); const pitch = 0.045 * P, sw = 0.027 * P; for (let i = 0; i < 10; i++) { const x0 = i * pitch + (pitch - sw) / 2, g = x.createLinearGradient(x0, 0, x0 + sw, 0); g.addColorStop(0, farbVar(f, -0.18)); g.addColorStop(0.45, farbVar(f, 0.08)); g.addColorStop(1, farbVar(f, -0.25)); x.fillStyle = g; x.fillRect(x0, 0, sw, H); x.strokeStyle = s3Rgba('#000', 0.08); for (let k = 0; k < 4; k++) { x.beginPath(); const xx = x0 + 2 + R() * (sw - 4); x.moveTo(xx, 0); x.lineTo(xx + (R() - 0.5) * 3, H); x.stroke(); } } } },
  hexfilz: { n: 'Hexagon-Filzpaneele', kat: 'Holz & Akustik', wo: 'w', pal: 'filz', f: '#8fa58b', mx: 0.1732 * 2, my: 0.6, P: 512, preis: [80, 160], nass: false, rau: 1, bs: 0.05, info: 'Sechseckige PET-Filzpaneele (aus Recycling-Flaschen): Akustik und Akzent. Einzeln geklebt, Farben mischbar.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = '#2a2a2a'; x.fillRect(0, 0, W, H); const s = 0.1 * P, w = Math.sqrt(3) * s, g = 0.006 * P; for (let row = -1; row <= 4; row++) for (let i = -1; i <= 2; i++) { const cx = i * w + (row % 2 ? w / 2 : 0), cy = row * 1.5 * s; x.fillStyle = [f, farbVar(f, 0.07), farbVar(f, -0.07)][Math.abs(row * 3 + i) % 3]; x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, rr = s - g; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); } s3Rausch(x, W, H, 12, R); } },
  filzquadrat: { n: 'Akustik-Filz Rillen', kat: 'Holz & Akustik', wo: 'wd', pal: 'filz', f: '#8d8f91', mx: 1.2, my: 1.2, P: 256, preis: [50, 130], nass: false, rau: 1, bs: 0.05, info: 'Filzplatten 60 × 60 mit gefrästen Rillen, abwechselnd quer und längs verlegt – ruhiges Muster, sehr gute Akustik fürs Homeoffice.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); const q = W / 2; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { x.fillStyle = s3Rgba('#000', 0.28); for (let k = 1; k < 8; k++) { if ((a + b) % 2) x.fillRect(a * q + k * q / 8 - 1.5, b * q + 3, 3, q - 6); else x.fillRect(a * q + 3, b * q + k * q / 8 - 1.5, q - 6, 3); } x.fillStyle = s3Rgba('#000', 0.45); x.fillRect(a * q, b * q, q, 2); x.fillRect(a * q, b * q, 2, q); } s3Rausch(x, W, H, 14, R); } },
  spaltholz: { n: 'Spaltholz / Altholz', kat: 'Holz & Akustik', wo: 'w', pal: 'holz', f: '#8a6a4e', mx: 1.2, my: 0.6, P: 320, preis: [70, 160], nass: false, rau: 0.9, bs: 0.08, info: 'Unregelmäßige Holzleisten in verschiedenen Stärken – rustikal, gemütlich, gerade sehr gefragt. Auf Trägerplatten fertig zu kaufen.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = '#1e1712'; x.fillRect(0, 0, W, H); let y = 0; while (y < H) { const h = (0.02 + R() * 0.04) * P; let xx = -R() * 0.6 * P; while (xx < W) { const l = (0.3 + R() * 0.9) * P; x.fillStyle = farbVar(f, (R() - 0.5) * 0.45); const draw = (ox) => x.fillRect(xx + ox + 1, y + 1, l - 2, h - 2); draw(0); if (xx < 0) draw(W); if (xx + l > W) draw(-W); xx += l; } y += h; } s3Rausch(x, W, H, 18, R); } },
  nutfeder: { n: 'Holzpaneele Nut & Feder', kat: 'Holz & Akustik', wo: 'wd', pal: 'holz', f: '#d8bb8f', mx: 0.4, my: 1, P: 320, preis: [40, 90], nass: false, rau: 0.7, bs: 0.04, info: 'Senkrechte Profilbretter (10 cm) – skandinavisch, Landhaus oder als Decke. Geölt, lasiert oder weiß gestrichen.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { x.fillStyle = farbVar(f, (R() - 0.5) * 0.14); x.fillRect(i * W / 4 + 2, 0, W / 4 - 4, H); x.strokeStyle = s3Rgba('#000', 0.07); for (let k = 0; k < 6; k++) { x.beginPath(); const xx = i * W / 4 + 4 + R() * (W / 4 - 8); x.moveTo(xx, 0); x.bezierCurveTo(xx + 6, H / 3, xx - 6, H * 2 / 3, xx, H); x.stroke(); } x.fillStyle = s3Rgba('#000', 0.35); x.fillRect(i * W / 4, 0, 2, H); } } },
  fluted: { n: 'Kannelur (Fluted)', kat: 'Holz & Akustik', wo: 'w', pal: 'holz', f: '#5b3a26', mx: 0.3, my: 0.6, P: 512, preis: [80, 180], nass: false, rau: 0.6, bs: 0.07, info: 'Halbrund gefräste Stäbe – der Architekten-Trend für TV-Wand, Kopfteil oder Kücheninsel. Holz, MDF lackiert oder Gips.',
    m(x, W, H, P, f, f2, R) { const n = 10, b = W / n; for (let i = 0; i < n; i++) { const g = x.createLinearGradient(i * b, 0, (i + 1) * b, 0); g.addColorStop(0, farbVar(f, -0.35)); g.addColorStop(0.35, farbVar(f, 0.12)); g.addColorStop(0.7, f); g.addColorStop(1, farbVar(f, -0.4)); x.fillStyle = g; x.fillRect(i * b, 0, b, H); } s3Rausch(x, W, H, 8, R); } },
  /* ---- 3D & Paneele ---- */
  welle: { n: '3D-Wellenpaneele', kat: '3D & Paneele', wo: 'w', pal: 'wand', f: '#efebe4', mx: 0.5, my: 0.5, P: 512, preis: [25, 70], nass: false, rau: 0.8, info: 'Gips- oder PU-Paneele mit Wellen-Relief. Wirken mit seitlichem Licht (LED von oben) besonders stark.',
    m(x, W, H, P, f, f2, R) { const d = x.createImageData(W, H), c = hexRgb(f); for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) { const v = 0.82 + 0.18 * Math.sin(2 * Math.PI * (y / H * 2.5 + 0.25 * Math.sin(2 * Math.PI * k / W))), i = (y * W + k) * 4; d.data[i] = c[0] * v; d.data[i + 1] = c[1] * v; d.data[i + 2] = c[2] * v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); } },
  diamant: { n: '3D-Pyramiden', kat: '3D & Paneele', wo: 'w', pal: 'wand', f: '#e6e2da', mx: 0.5, my: 0.5, P: 256, preis: [30, 80], nass: false, rau: 0.8, info: 'Geometrisches Relief aus Pyramiden – Akzentwand im Flur, Büro oder hinter dem Bett.',
    m(x, W, H, P, f, f2, R) { const q = W / 2; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const X = a * q, Y = b * q, cx = X + q / 2, cy = Y + q / 2; [[[X, Y], [X + q, Y], 0.1], [[X + q, Y], [X + q, Y + q], -0.08], [[X + q, Y + q], [X, Y + q], -0.2], [[X, Y + q], [X, Y], 0.03]].forEach(([p1, p2, h]) => { x.fillStyle = farbVar(f, h); x.beginPath(); x.moveTo(p1[0], p1[1]); x.lineTo(p2[0], p2[1]); x.lineTo(cx, cy); x.closePath(); x.fill(); }); } } },
  kassette: { n: 'Englische Kassetten', kat: 'Tapete & Klassik', wo: 'w', pal: 'wand', f: '#5f7466', f2: '#f1ece2', ganz: true, preis: [80, 200], nass: false, rau: 0.75, info: 'Wandvertäfelung bis ca. 90 cm mit Rahmen, Abschlussleiste und hohem Sockel – englisches Landhaus. Oben die zweite Farbe.' },
  boiserie: { n: 'Boiserie / Stuckrahmen', kat: 'Tapete & Klassik', wo: 'w', pal: 'wand', f: '#ece6dc', ganz: true, preis: [60, 150], nass: false, rau: 0.85, info: 'Französisch-barocke Wandrahmen über die ganze Höhe – Ton in Ton gestrichen wirkt edel (Pariser Altbau).' },
  /* ---- Stein & Fliese ---- */
  ziegel: { n: 'Riemchen / Klinker', kat: 'Stein & Fliese', wo: 'w', pal: 'ziegel', f: '#9c4a32', f2: '#cfc9bf', mx: 0.5, my: 0.162, P: 512, preis: [30, 80], nass: true, rau: 0.95, bs: 0.06, info: 'Echte Klinker-Riemchen (ca. 1–2 cm) im Läuferverband – Loft und Industrial. Fugenfarbe = zweite Farbe.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f2 || '#cfc9bf'; x.fillRect(0, 0, W, H); const bw = 0.24 * P, bh = 0.071 * P, j = 0.01 * P; for (let r = 0; r < 2; r++) for (let i = -1; i < 3; i++) { const X = i * (bw + j) + (r ? (bw + j) / 2 : 0) + j / 2, Y = r * (bh + j) + j / 2; x.fillStyle = farbVar(f, (R() - 0.5) * 0.3); x.fillRect(X, Y, bw, bh); } s3Rausch(x, W, H, 22, R); } },
  naturstein: { n: 'Naturstein-Verblender', kat: 'Stein & Fliese', wo: 'w', pal: 'stein', f: '#b7ab97', mx: 1, my: 1, P: 256, preis: [40, 120], nass: true, rau: 0.95, bs: 0.08, info: 'Bruchstein-Optik aus Schiefer, Quarzit oder Kunststein – Kamin, Eingang, Wohnzimmer-Akzent.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = '#3d3a35'; x.fillRect(0, 0, W, H); let y = 0; while (y < H - 4) { const h = (0.08 + R() * 0.1) * P; let xx = 0; while (xx < W - 4) { const l = Math.min(W - xx, (0.15 + R() * 0.3) * P); x.fillStyle = farbVar(f, (R() - 0.5) * 0.35); x.beginPath(); if (x.roundRect) x.roundRect(xx + 2, y + 2, l - 4, Math.min(h, H - y) - 4, 5); else x.rect(xx + 2, y + 2, l - 4, Math.min(h, H - y) - 4); x.fill(); xx += l; } y += h; } s3Rausch(x, W, H, 20, R); } },
  metro: { n: 'Metrofliesen', kat: 'Stein & Fliese', wo: 'w', pal: 'fliese', f: '#f1efea', f2: '#d8d4cc', mx: 0.304, my: 0.154, P: 1024, preis: [30, 70], nass: true, rau: 0.2, bs: 0.03, info: 'Facettierte 7,5 × 15 cm Fliesen im Versatz – Küche, Bad, Bistro. Dunkle Fuge betont das Muster.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f2 || '#d8d4cc'; x.fillRect(0, 0, W, H); const bw = 0.15 * P, bh = 0.075 * P, j = 0.002 * P; for (let r = 0; r < 2; r++) for (let i = -1; i < 3; i++) { const X = i * (bw + j) + (r ? (bw + j) / 2 : 0), Y = r * (bh + j); const g = x.createLinearGradient(X, Y, X, Y + bh); g.addColorStop(0, farbVar(f, 0.06)); g.addColorStop(0.15, f); g.addColorStop(0.85, f); g.addColorStop(1, farbVar(f, -0.14)); x.fillStyle = g; x.fillRect(X, Y, bw, bh); } } },
  zellige: { n: 'Zellige (handgemacht)', kat: 'Stein & Fliese', wo: 'w', pal: 'fliese', f: '#3f6b57', mx: 0.4, my: 0.4, P: 512, preis: [80, 180], nass: true, rau: 0.12, bs: 0.03, info: 'Marokkanische Glasurfliesen 10 × 10 mit lebendigen Farbschwankungen – Küchenrückwand, Duschnische.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = '#e8e2d6'; x.fillRect(0, 0, W, H); const q = W / 4; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const g = x.createRadialGradient(a * q + q * 0.35, b * q + q * 0.35, 1, a * q + q / 2, b * q + q / 2, q * 0.7); const c = farbVar(f, (R() - 0.5) * 0.35); g.addColorStop(0, farbVar(c, 0.18)); g.addColorStop(1, c); x.fillStyle = g; x.fillRect(a * q + 2 + R() * 1.5, b * q + 2 + R() * 1.5, q - 4, q - 4); } } },
  wandfliese: { n: 'Wandfliese 30 × 60', kat: 'Stein & Fliese', wo: 'w', pal: 'fliese', f: '#e6dccb', muster: 'f3060', preis: [25, 60], nass: true, rau: 0.3, bs: 0.02, info: 'Großformat an der Wand: wenig Fugen, ruhig, pflegeleicht.' },
  marmor: { n: 'Marmor', kat: 'Stein & Fliese', wo: 'wb', pal: 'stein', f: '#ece9e3', muster: 'marmor', preis: [60, 200], nass: true, rau: 0.25, info: 'Echtstein oder Feinsteinzeug in Marmoroptik (günstiger, unempfindlicher).' },
  glasbaustein: { n: 'Glasbausteine', kat: 'Stein & Fliese', wo: 'w', pal: 'fliese', f: '#cfe3ea', mx: 0.4, my: 0.4, P: 256, preis: [90, 200], nass: true, rau: 0.08, bs: 0.04, info: 'Lässt Licht in fensterlose Bäder und Flure – wieder im Trend. Als Trennwand mit Statik/Fachbetrieb.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = '#d9d5cf'; x.fillRect(0, 0, W, H); const q = W / 2; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const g = x.createRadialGradient(a * q + q / 2, b * q + q / 2, 2, a * q + q / 2, b * q + q / 2, q * 0.6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, f); g.addColorStop(1, farbVar(f, -0.2)); x.fillStyle = g; x.fillRect(a * q + 3, b * q + 3, q - 6, q - 6); } } },
  moos: { n: 'Mooswand', kat: '3D & Paneele', wo: 'w', pal: 'gruen', f: '#4f6b32', mx: 0.6, my: 0.6, P: 256, preis: [150, 400], nass: false, rau: 1, bs: 0.1, info: 'Konserviertes Islandmoos – kein Gießen, kein Licht nötig, verbessert die Akustik. Nicht in direkte Sonne oder Nässe.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = farbVar(f, -0.35); x.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { x.fillStyle = farbVar(f, (R() - 0.4) * 0.6); x.beginPath(); x.arc(R() * W, R() * H, 2 + R() * 6, 0, 7); x.fill(); } } },
  /* ---- Tapeten ---- */
  t_streifen: { n: 'Tapete Streifen', kat: 'Tapete & Klassik', wo: 'w', pal: 'wand', f: '#d9c8b0', tapete: 'streifen', preis: [10, 40], nass: false, rau: 0.9, info: 'Vliestapete. Senkrechte Streifen lassen niedrige Räume höher wirken.' },
  t_damast: { n: 'Tapete Damast (Barock)', kat: 'Tapete & Klassik', wo: 'w', pal: 'wand', f: '#2f4a3a', tapete: 'damast', preis: [15, 60], nass: false, rau: 0.8, info: 'Klassisches Ornament – am besten nur an einer Wand.' },
  t_botanisch: { n: 'Tapete Botanisch', kat: 'Tapete & Klassik', wo: 'w', pal: 'wand', f: '#a9b9a2', tapete: 'botanisch', preis: [15, 60], nass: false, rau: 0.9, info: 'Blätter-Muster – bringt Natur in Schlafzimmer und Flur.' },
  t_artdeco: { n: 'Tapete Art déco', kat: 'Tapete & Klassik', wo: 'w', pal: 'wand', f: '#253850', tapete: 'geometrisch', preis: [15, 60], nass: false, rau: 0.85, info: 'Fächer-Bögen der 20er Jahre – passt zu Messing und Samt.' },
  /* ---- Boden ---- */
  dielen: { n: 'Dielen (Parkett, Vinyl, Laminat)', kat: 'Holz', wo: 'bd', pal: 'holz', f: '#b8916a', muster: 'dielen', preis: [25, 90], nass: false, rau: 0.65, bs: 0.01, info: 'Schiffsboden. Vinyl/Designboden ist feuchteunempfindlicher und fußwarm, Echtholz lässt sich abschleifen.' },
  landhaus: { n: 'Landhausdiele', kat: 'Holz', wo: 'b', pal: 'holz', f: '#c9a77d', muster: 'landhaus', preis: [45, 110], nass: false, rau: 0.65, bs: 0.01, info: 'Breite, lange Dielen – ruhig, großzügig. In Lichtrichtung verlegen.' },
  fischgraet: { n: 'Fischgrät', kat: 'Holz', wo: 'b', pal: 'holz', f: '#b8916a', muster: 'fischgraet', preis: [60, 140], nass: false, rau: 0.6, bs: 0.01, info: 'Stäbe im rechten Winkel – Altbau-Klassiker, auch als Vinyl erhältlich.' },
  chevron: { n: 'Chevron', kat: 'Holz', wo: 'b', pal: 'holz', f: '#c9a77d', muster: 'chevron', preis: [70, 160], nass: false, rau: 0.6, bs: 0.01, info: 'Schräg geschnittene Stäbe ergeben eine durchgehende Spitze – moderner als Fischgrät.' },
  tafel: { n: 'Tafelparkett (Versailles)', kat: 'Holz', wo: 'b', pal: 'holz', f: '#a27b55', muster: 'tafel', preis: [90, 220], nass: false, rau: 0.6, bs: 0.01, info: 'Quadratische Tafeln – Schloss- und Altbau-Flair.' },
  f6060: { n: 'Fliese 60 × 60', kat: 'Stein & Fliese', wo: 'b', pal: 'fliese', f: '#c9c8c4', muster: 'f6060', preis: [30, 70], nass: true, rau: 0.35, bs: 0.01, info: 'Feinsteinzeug, pflegeleicht. Im Bad rutschhemmend R10 wählen.' },
  f12060: { n: 'Großformat 120 × 60', kat: 'Stein & Fliese', wo: 'bw', pal: 'fliese', f: '#d6d3cd', muster: 'f12060', preis: [40, 95], nass: true, rau: 0.3, bs: 0.01, info: 'Wenige Fugen, wirkt großzügig – Untergrund muss sehr eben sein.' },
  sechseck: { n: 'Sechseck-Fliese', kat: 'Stein & Fliese', wo: 'bw', pal: 'fliese', f: '#f1efea', muster: 'sechseck', preis: [40, 95], nass: true, rau: 0.35, bs: 0.02, info: 'Hexagon – verspielt, schön im Bad und Eingang.' },
  mosaik: { n: 'Mosaik', kat: 'Stein & Fliese', wo: 'bw', pal: 'fliese', f: '#f1efea', muster: 'mosaik', preis: [50, 120], nass: true, rau: 0.3, bs: 0.02, info: 'Viele Fugen = rutschfester in der Dusche.' },
  schach: { n: 'Schachbrett', kat: 'Stein & Fliese', wo: 'b', pal: 'fliese', f: '#222222', f2: '#f1efea', mx: 0.6, my: 0.6, P: 400, preis: [35, 90], nass: true, rau: 0.3, bs: 0.01, info: 'Großer Comeback-Trend: schwarz/weiß klassisch, oder Terrakotta/Creme und Salbei/Weiß für weicher.',
    m(x, W, H, P, f, f2, R) { const q = W / 2; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { x.fillStyle = (a + b) % 2 ? (f2 || '#f1efea') : f; x.fillRect(a * q, b * q, q, q); } x.fillStyle = s3Rgba('#888', 0.5); x.fillRect(0, 0, W, 1.5); x.fillRect(0, q, W, 1.5); x.fillRect(0, 0, 1.5, H); x.fillRect(q, 0, 1.5, H); s3Rausch(x, W, H, 5, R); } },
  zement: { n: 'Zementfliesen', kat: 'Stein & Fliese', wo: 'bw', pal: 'fliese', f: '#5b7fa6', f2: '#efe9df', mx: 0.4, my: 0.4, P: 640, preis: [60, 140], nass: true, rau: 0.7, bs: 0.01, info: 'Gemusterte 20 × 20 Fliesen (Encaustic) – Flur, Küche, Bad. Echte Zementfliesen imprägnieren, Feinsteinzeug-Optik ist pflegeleichter.',
    m(x, W, H, P, f, f2, R) { const q = W / 2; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const X = a * q, Y = b * q; x.fillStyle = f2 || '#efe9df'; x.fillRect(X, Y, q, q); x.fillStyle = f; [[X, Y], [X + q, Y], [X, Y + q], [X + q, Y + q]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, q * 0.32, 0, 7); x.fill(); }); x.fillStyle = f2 || '#efe9df'; [[X, Y], [X + q, Y], [X, Y + q], [X + q, Y + q]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, q * 0.2, 0, 7); x.fill(); }); x.fillStyle = f; x.beginPath(); x.moveTo(X + q / 2, Y + q * 0.22); x.lineTo(X + q * 0.78, Y + q / 2); x.lineTo(X + q / 2, Y + q * 0.78); x.lineTo(X + q * 0.22, Y + q / 2); x.closePath(); x.fill(); x.fillStyle = s3Rgba('#000', 0.15); x.fillRect(X, Y, q, 1.5); x.fillRect(X, Y, 1.5, q); } s3Rausch(x, W, H, 8, R); } },
  travertin: { n: 'Travertin (römischer Verband)', kat: 'Stein & Fliese', wo: 'bw', pal: 'stein', f: '#d9cbb0', mx: 0.8, my: 0.8, P: 320, preis: [50, 130], nass: true, rau: 0.6, bs: 0.02, info: 'Warmer Naturstein in vier Formaten gemischt – mediterran. Offenporig: verspachtelt und imprägniert kaufen.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = '#bfb39c'; x.fillRect(0, 0, W, H); const u = W / 4; [[0, 0, 2, 2], [2, 0, 2, 1], [2, 1, 1, 1], [3, 1, 1, 1], [0, 2, 1, 2], [1, 2, 2, 1], [1, 3, 1, 1], [2, 3, 1, 1], [3, 2, 1, 2]].forEach(([a, b, w, h]) => { x.fillStyle = farbVar(f, (R() - 0.5) * 0.12); x.fillRect(a * u + 1.5, b * u + 1.5, w * u - 3, h * u - 3); x.strokeStyle = s3Rgba('#8a7a60', 0.25); for (let k = 0; k < 3; k++) { x.beginPath(); const yy = b * u + 4 + R() * (h * u - 8); x.moveTo(a * u + 2, yy); x.lineTo(a * u + w * u - 2, yy + (R() - 0.5) * 6); x.stroke(); } }); s3Rausch(x, W, H, 10, R); } },
  cotto: { n: 'Cotto / Terrakotta', kat: 'Stein & Fliese', wo: 'b', pal: 'ziegel', f: '#b5643f', f2: '#cbbca4', mx: 0.6, my: 0.6, P: 320, preis: [40, 100], nass: true, rau: 0.85, bs: 0.02, info: 'Gebrannter Ton, warm und lebendig – Toskana-Flair. Imprägnieren nicht vergessen.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f2 || '#cbbca4'; x.fillRect(0, 0, W, H); const q = W / 2; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { x.fillStyle = farbVar(f, (R() - 0.5) * 0.3); x.fillRect(a * q + 3, b * q + 3, q - 6, q - 6); } s3Flecken(x, W, H, 14, P * 0.03, P * 0.12, [farbVar(f, -0.15), farbVar(f, 0.12)], 0.4, R); s3Rausch(x, W, H, 14, R); } },
  terrazzo: { n: 'Terrazzo', kat: 'Fugenlos', wo: 'bw', pal: 'stein', f: '#e8e4dc', mx: 1, my: 1, P: 400, preis: [90, 250], nass: true, rau: 0.25, info: 'Fugenlos gegossen oder als Fliese – bunte Körnung in hellem Bindemittel. Auch aus Recycling-Material.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); const cols = ['#b5643f', '#7f8c8d', '#2f2f2f', '#d9b48f', '#9aab93', '#ffffff']; for (let i = 0; i < 520; i++) { const cx = R() * W, cy = R() * H, s = (0.004 + R() * R() * 0.03) * P; x.fillStyle = cols[i % cols.length]; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.25 + R() * 0.6; x.lineTo(cx + Math.cos(a) * s * (0.6 + R() * 0.5), cy + Math.sin(a) * s * (0.6 + R() * 0.5)); } x.fill(); } } },
  mikroboden: { n: 'Mikrozement / Beton', kat: 'Fugenlos', wo: 'b', pal: 'stein', f: '#a9a49b', muster: 'beton', preis: [80, 160], nass: true, rau: 0.5, info: 'Fugenloser, minimalistischer Boden – passt zu Fußbodenheizung. Versiegeln.' },
  epoxid: { n: 'Gießboden (Epoxid/PU)', kat: 'Fugenlos', wo: 'b', pal: 'stein', f: '#d5d2cc', mx: 2, my: 2, P: 160, preis: [60, 140], nass: true, rau: 0.12, info: 'Glänzend, fugenlos, robust – Loft, Garage, Hobbyraum. Gut lüften bei der Verarbeitung.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); s3Flecken(x, W, H, 16, P * 0.2, P * 0.7, [farbVar(f, 0.05), farbVar(f, -0.04)], 0.6, R); } },
  kork: { n: 'Kork', kat: 'Natur & Textil', wo: 'bw', pal: 'holz', f: '#b07a4a', mx: 0.5, my: 0.5, P: 512, preis: [35, 80], nass: false, rau: 0.85, bs: 0.02, info: 'Fußwarm, leise, elastisch, nachhaltig (nur Rinde wird geschält). Als Klick-Kork mit Designoberfläche.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { x.fillStyle = farbVar(f, (R() - 0.5) * 0.5); x.beginPath(); x.arc(R() * W, R() * H, 1 + R() * 3.5, 0, 7); x.fill(); } } },
  linoleum: { n: 'Linoleum', kat: 'Natur & Textil', wo: 'b', pal: 'wand', f: '#a9b9a2', mx: 1, my: 1, P: 256, preis: [30, 70], nass: false, rau: 0.6, info: 'Aus Leinöl, Holzmehl und Jute – natürlich, antistatisch, langlebig, in vielen Farben.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { x.strokeStyle = s3Rgba(i % 2 ? '#ffffff' : '#000000', 0.06); x.lineWidth = 1 + R() * 3; x.beginPath(); let px = R() * W, py = R() * H; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (R() - 0.5) * 60; py += (R() - 0.5) * 20; x.lineTo(px, py); } x.stroke(); } } },
  teppich: { n: 'Teppichboden / Sisal', kat: 'Natur & Textil', wo: 'b', pal: 'stein', f: '#c8b593', mx: 0.3, my: 0.3, P: 512, preis: [20, 80], nass: false, rau: 1, bs: 0.04, info: 'Weich und leise – Schlaf- und Kinderzimmer. Sisal/Wolle natürlich, im Bad und in der Küche ungeeignet.',
    m(x, W, H, P, f, f2, R) { x.fillStyle = f; x.fillRect(0, 0, W, H); const n = 24, q = W / n; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { x.fillStyle = farbVar(f, ((a + b) % 2 ? 0.08 : -0.08) + (R() - 0.5) * 0.06); x.fillRect(a * q, b * q, q, q * 0.8); } s3Rausch(x, W, H, 16, R); } },
  /* ---- Decke ---- */
  holzdecke: { n: 'Holzdecke (Paneele)', kat: 'Decke', wo: 'd', pal: 'holz', f: '#d8bb8f', muster: 'dielen', preis: [40, 100], nass: false, rau: 0.7, info: 'Profilholz oder Akustik-Holz an der Decke – warm, senkt die Raumhöhe optisch etwas.' },
  balken: { n: 'Holzbalken sichtbar', kat: 'Decke', wo: 'd', pal: 'holz', f: '#7a5638', preis: [60, 180], nass: false, rau: 0.8, info: 'Sichtbare Balken (echt oder Leichtbau-Attrappen) – Landhaus, Mediterran. Decke selbst hell.' },
  stuck: { n: 'Stuckleiste', kat: 'Decke', wo: 'd', pal: 'wand', f: '#f7f7f5', preis: [15, 40], nass: true, rau: 0.9, info: 'Hohlkehle/Stuckprofil am Deckenrand (Preis je m Wand) – Altbau-Charme, kaschiert Risse in der Ecke.' }
};
S3M.lamellen.wo = 'wd'; S3M.beton.wo = 'wd';

/* ---------- Stil-Ideen (wie Architekten/Apps: ein Tipp gestaltet alles) ---------- */
const S3STILE = [
  { id: 'japandi', n: 'Japandi', info: 'Kalkputz greige, helle Eiche, Akustik-Lamellen als Akzent – ruhig und warm.', wand: { m: 'kalk', f: '#d9cfc0' }, akzent: { m: 'lamellen', f: '#d8bb8f' }, boden: { m: 'landhaus', f: '#d8bb8f' }, decke: { m: 'farbe', f: '#f4f1ea', lampe: 'pendel' } },
  { id: 'loft', n: 'Industrial Loft', info: 'Riemchen an einer Wand, Sichtbeton, Mikrozement-Boden, Spots.', wand: { m: 'beton', f: '#a3a19c' }, akzent: { m: 'ziegel', f: '#9c4a32', f2: '#cfc9bf' }, boden: { m: 'mikroboden', f: '#9a958d' }, decke: { m: 'beton', f: '#9a9893', lampe: 'spots' } },
  { id: 'english', n: 'Englisches Landhaus', info: 'Salbeigrüne Kassetten bis 90 cm, Fischgrät, Stuckleiste.', wand: { m: 'farbe', f: '#f1ece2' }, akzent: { m: 'kassette', f: '#5f7466', f2: '#f1ece2' }, alleAkzent: true, boden: { m: 'fischgraet', f: '#b8916a' }, decke: { m: 'stuck', f: '#f7f7f5', lampe: 'pendel' } },
  { id: 'paris', n: 'Pariser Altbau', info: 'Boiserie Ton in Ton, Versailles-Parkett, Stuck.', wand: { m: 'boiserie', f: '#ece6dc' }, akzent: { m: 'boiserie', f: '#ece6dc' }, boden: { m: 'tafel', f: '#a27b55' }, decke: { m: 'stuck', f: '#f7f7f5', lampe: 'pendel' } },
  { id: 'medi', n: 'Mediterran', info: 'Warmer Kalkputz, Cotto, dunkle Holzbalken.', wand: { m: 'kalk', f: '#e3c9a8' }, akzent: { m: 'kalk', f: '#c0714f' }, boden: { m: 'cotto', f: '#b5643f', f2: '#cbbca4' }, decke: { m: 'balken', f: '#5b3a26', lampe: 'pendel' } },
  { id: 'skandi', n: 'Skandinavisch', info: 'Weiß, helle Dielen, Akzentwand Salbei.', wand: { m: 'farbe', f: '#f4f2ee' }, akzent: { m: 'farbe', f: '#a9b9a2' }, boden: { m: 'dielen', f: '#e9e0d2' }, decke: { m: 'farbe', f: '#ffffff', lampe: 'pendel' } },
  { id: 'dunkel', n: 'Modern dunkel', info: 'Kannelur Nussbaum, anthrazit, Großformat-Fliese, LED indirekt.', wand: { m: 'farbe', f: '#3b3d40' }, akzent: { m: 'fluted', f: '#5b3a26' }, boden: { m: 'f12060', f: '#4a4a4a' }, decke: { m: 'farbe', f: '#2e2f31', lampe: 'led' } },
  { id: 'natur', n: 'Natur & Bio', info: 'Lehmputz, Kork, Holzdecke, Mooswand.', wand: { m: 'lehm', f: '#c8a888' }, akzent: { m: 'moos', f: '#4f6b32' }, boden: { m: 'kork', f: '#b07a4a' }, decke: { m: 'holzdecke', f: '#d8bb8f', lampe: 'pendel' } },
  { id: 'retro', n: '70er Retro', info: 'Senf und Mokka, Terrazzo, Wellen-Paneele.', wand: { m: 'farbe', f: '#efe0bf' }, akzent: { m: 'welle', f: '#c99a2e' }, boden: { m: 'terrazzo', f: '#e8e4dc' }, decke: { m: 'farbe', f: '#f4f1ea', lampe: 'spots' } },
  { id: 'minimal', n: 'Minimal Space', info: 'Hellgrau und Warmweiß, große helle Fliese, Lichtvoute mit warmem LED-Band – ruhig, aufgeräumt, wie im Reel.', wand: { m: 'farbe', f: '#e9e6e1' }, akzent: { m: 'mikro', f: '#cfcac2' }, boden: { m: 'f12060', f: '#e4e0d9' }, decke: { m: 'farbe', f: '#f6f4f0', lampe: 'led' } },
  { id: 'bad', n: 'Spa-Bad', info: 'Mikrozement, Zellige-Akzent, Großformat – für Nassräume.', wand: { m: 'mikro', f: '#c9c3b8' }, akzent: { m: 'zellige', f: '#3f6b57' }, boden: { m: 'f12060', f: '#c9c8c4' }, decke: { m: 'farbe', f: '#f7f7f5', lampe: 'spots' } }
];

/* ---------- Türen & Fenster ---------- */
const S3OEFF = {
  tuer: { n: 'Tür', b: 90, oben: 2.1, unten: 0, geh: true },
  schiebe: { n: 'Schiebetür', b: 90, oben: 2.1, unten: 0, geh: true },
  durchgang: { n: 'Durchgang', b: 100, oben: 2.2, unten: 0, geh: true },
  abriss: { n: 'Wand abgerissen (offen)', b: 9999, oben: 9, unten: 0, geh: true, abriss: true, versteckt: true },
  glastuer: { n: 'Terrassentür (Glas)', b: 140, oben: 2.2, unten: 0, geh: true, glas: true },
  fenster: { n: 'Fenster', b: 120, oben: 2.2, unten: 0.9, glas: true },
  bodentief: { n: 'Bodentiefes Fenster', b: 160, oben: 2.3, unten: 0.05, glas: true }
};

/* ---------- Daten am Projekt ---------- */
const S3 = { modus: 'laufen', raum: null, liste: false, ft: false, sel: null, platz: null, blatt: null, abend: false, kat: null, mkat: null, suche: '', pos: null };
function s3Daten(p) {
  const d = p.sk3d = p.sk3d || {};
  const neu = (p.skizzeLinien || []).map((l) => l.slice());
  if (neu.length && (!d.linien || d.quelle !== JSON.stringify(neu))) { d.linien = neu; d.quelle = JSON.stringify(neu); }
  if (!d.linien || !d.linien.length) { const B = p.breite || 400, T = p.tiefe || 300; d.linien = [[100, 100, 100 + B, 100], [100 + B, 100, 100 + B, 100 + T], [100 + B, 100 + T, 100, 100 + T], [100, 100 + T, 100, 100]]; d.rechteck = true; }
  d.cmPx = d.rechteck ? 1 : skMassstab(d.linien, d.kaestchen);
  d.H = d.H || 250; d.waende = d.waende || {}; d.oeff = d.oeff || {};
  const nass = ['bad', 'gaestewc', 'waschraum', 'kueche', 'keller'].includes(p.raum);
  if (d.nass == null) d.nass = nass;
  d.boden = d.boden || (nass ? { m: 'f6060', f: '#c9c8c4' } : { m: 'dielen', f: '#b8916a' });
  d.decke = d.decke || { m: 'farbe', f: '#f7f7f5', lampe: 'pendel' };
  d.moebel = d.moebel || [];
  /* Erstes Öffnen: eine Tür an die längste Wand, ein Fenster gegenüber – lässt sich sofort ändern */
  if (!d.start && p.skizzeOeff && p.skizzeOeff.length) { d.start = 1; const G0 = s3Geo(d); p.skizzeOeff.forEach((o) => { let best = null; d.linien.forEach((l, i) => { const dx = l[2] - l[0], dy = l[3] - l[1], L2 = dx * dx + dy * dy; if (!L2) return; const t = ((o.x - l[0]) * dx + (o.y - l[1]) * dy) / L2; if (t < 0 || t > 1) return; const ab = Math.hypot(l[0] + t * dx - o.x, l[1] + t * dy - o.y); if (ab < 8 && (!best || ab < best.ab)) best = { i, t, ab }; }); if (!best) return; const w = G0.waende.find((x) => x.i === best.i), cm = Math.round(o.b * d.cmPx), aussen = w && w.aussen; (d.oeff[best.i] = d.oeff[best.i] || []).push({ typ: aussen ? (cm > 115 ? (cm > 220 ? 'bodentief' : 'fenster') : 'tuer') : (cm > 125 ? 'durchgang' : 'tuer'), t: best.t, b: Math.max(60, Math.min(400, cm)) }); }); }
  if (!d.namenAus && p.skizzeNamen && p.skizzeNamen.length) { d.namenAus = 1; const roh = skSchleifen(d.linien); d.raumNamen = d.raumNamen || {}; p.skizzeNamen.forEach((n) => { const j = roh.findIndex((poly) => grInnen(poly, n.mitte[0], n.mitte[1])); if (j < 0) return; const m = skMitte(roh[j]); const k = Math.round(m[0] / 20) + '_' + Math.round(m[1] / 20); if (!d.raumNamen[k]) d.raumNamen[k] = n.n; }); }
  if (!d.start) { d.start = 1; const G = s3Geo(d); if (G.waende.length >= 3) { const s = G.waende.slice().sort((a, b) => b.L - a.L); if (s[0].L > 1.2) d.oeff[s[0].i] = [{ typ: 'fenster', t: 0.5, b: Math.min(160, Math.round(s[0].L * 40)) }]; const t = s.find((w) => w !== s[0] && w.L > 1.1); if (t) d.oeff[t.i] = [{ typ: 'tuer', t: 0.3, b: 90 }]; } }
  return d;
}
function s3Seite(d, i, s) { const W = d.waende[i] = d.waende[i] || {}; return W[s] = W[s] || { m: 'farbe', f: '#e8e2d8' }; }
/* Geometrie in Metern, Mitte = 0 */
function s3Geo(d) {
  const k = d.cmPx / 100, L = d.linien;
  let x1 = 1e9, z1 = 1e9, x2 = -1e9, z2 = -1e9; L.forEach((l) => { x1 = Math.min(x1, l[0], l[2]); x2 = Math.max(x2, l[0], l[2]); z1 = Math.min(z1, l[1], l[3]); z2 = Math.max(z2, l[1], l[3]); });
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, P = (x, z) => [(x - cx) * k, (z - cz) * k];
  const roh = skSchleifen(L), schl = roh.map((poly) => poly.map(([x, z]) => P(x, z)));
  const mitteAlle = schl.length ? skMitte([].concat(...schl)) : [0, 0];
  const B = (x2 - x1) * k, T = (z2 - z1) * k;
  const flaechen = schl.length ? schl : [[[-B / 2, -T / 2], [B / 2, -T / 2], [B / 2, T / 2], [-B / 2, T / 2]]];
  const raeume = flaechen.map((poly, j) => { const m = skMitte(roh[j] || [[cx, cz]]), key = roh[j] ? Math.round(m[0] / 20) + '_' + Math.round(m[1] / 20) : 'r0'; return { key, poly, flaeche: skFlaeche(poly), mitte: skMitte(poly) }; });
  s3NamenRaten(raeume, d);
  const imRaum = (x, z) => { const r = raeume.find((r) => s3Innen(r.poly, x, z)); return r ? r.key : null; };
  const waende = L.map((l, i) => { const [ax, az] = P(l[0], l[1]), [bx, bz] = P(l[2], l[3]), Lm = Math.hypot(bx - ax, bz - az); if (Lm < 0.05) return null; const ux = (bx - ax) / Lm, uz = (bz - az) / Lm, nx = -uz, nz = ux;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, raumA = imRaum(mx + nx * 0.2, mz + nz * 0.2), raumB = imRaum(mx - nx * 0.2, mz - nz * 0.2);
    const aussen = schl.length ? !raumA !== !raumB : false, innen = raumA ? 'a' : raumB ? 'b' : ((mitteAlle[0] - mx) * nx + (mitteAlle[1] - mz) * nz >= 0 ? 'a' : 'b');
    return { i, ax, az, bx, bz, L: Lm, ux, uz, nx, nz, innen, aussen, raumA, raumB }; }).filter(Boolean);
  return { waende, flaechen, raeume, B, T, mitte: mitteAlle, offen: !schl.length };
}

/* Raumnamen: gespeicherte oder geraten nach Größe und Form */
const S3NAMEN = ['Wohnzimmer', 'Wohnen & Essen', 'Küche', 'Esszimmer', 'Schlafzimmer', 'Kinderzimmer', 'Arbeitszimmer', 'Gästezimmer', 'Bad', 'Gäste-WC', 'Flur', 'Diele', 'Ankleide', 'Hauswirtschaft', 'Abstellraum', 'Fitnessraum', 'Wintergarten', 'Garage'];
const S3NASS = /Bad|WC|Küche|Dusche|Hauswirtschaft|Wasch/;
function s3NamenRaten(raeume, d) {
  const N = d.raumNamen = d.raumNamen || {}, sort = raeume.slice().sort((a, b) => b.flaeche - a.flaeche); let schlaf = 0;
  sort.forEach((r, j) => { if (N[r.key]) { r.name = N[r.key]; return; } if (raeume.length === 1) { r.name = 'Raum'; return; } if (d.namenAus) { r.name = ''; return; } // hochgeladener Plan: nicht raten, lieber „Raum n“ – geratene Namen führen zu falschen Umbau-Vorschlägen
    let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; r.poly.forEach(([x, z]) => { x1 = Math.min(x1, x); x2 = Math.max(x2, x); z1 = Math.min(z1, z); z2 = Math.max(z2, z); }); const kurz = Math.min(x2 - x1, z2 - z1), lang = Math.max(x2 - x1, z2 - z1), a = r.flaeche;
    r.name = a < 2.5 ? 'Abstellraum' : (lang / kurz > 2.2 && kurz < 1.8) ? 'Flur' : a < 7 ? 'Bad' : j === 0 ? 'Wohnen & Essen' : (schlaf++ === 0 ? 'Schlafzimmer' : 'Zimmer ' + (schlaf)); });
  raeume.forEach((r, j) => { r.nr = j + 1; if (!r.name) r.name = 'Raum ' + r.nr; r.nass = S3NASS.test(r.name); });
}
/* ---------- Texturen ---------- */
const S3K = {};
function s3Kachel(id, f, f2) {
  const key = id + '|' + f + '|' + (f2 || ''); if (S3K[key]) return S3K[key];
  const M = S3M[id] || S3M.farbe; let r = null;
  try {
    if (M.muster && typeof musterBild === 'function') { const mb = musterBild({ muster: M.muster, farbe: f }, null, 512); r = { c: mb.c, mx: mb.mx, my: mb.my }; }
    else if (M.tapete && typeof tapeteBild === 'function') { const tb = tapeteBild({ muster: M.tapete, farbe: f }, 256); r = { c: tb.c, mx: tb.mx, my: tb.my }; }
    else if (M.m) { const mx = M.mx || 1, my = M.my || 1, P = M.P || 256, c = document.createElement('canvas'); c.width = Math.min(1024, Math.round(mx * P)); c.height = Math.min(1024, Math.round(my * P)); M.m(c.getContext('2d'), c.width, c.height, c.width / mx, f, f2 || M.f2, zufall(7 + hexRgb(f)[0] + hexRgb(f)[2])); r = { c, mx, my }; }
  } catch (e) { r = null; }
  return (S3K[key] = r);
}
/* Wand-füllende Gestaltung (Kassetten, Boiserie, zweifarbig) – Canvas deckt L × H Meter */
function s3Ganz(spec, L, H) {
  const M = S3M[spec.m], f = spec.f || M.f, f2 = spec.f2 || M.f2 || '#f4f2ee', P = Math.min(128, 1024 / L), W = Math.max(8, Math.round(L * P)), Hp = Math.round(H * P);
  const key = [spec.m, f, f2, W, Hp].join('|'); if (S3K[key]) return S3K[key];
  const c = document.createElement('canvas'); c.width = W; c.height = Hp; const x = c.getContext('2d'), y = (m) => Hp - m * P;
  const rahmen = (X, Y, w, h, col) => { x.lineWidth = Math.max(2, P * 0.02); x.strokeStyle = farbVar(col, 0.12); x.beginPath(); x.moveTo(X, Y + h); x.lineTo(X, Y); x.lineTo(X + w, Y); x.stroke(); x.strokeStyle = farbVar(col, -0.22); x.beginPath(); x.moveTo(X + w, Y); x.lineTo(X + w, Y + h); x.lineTo(X, Y + h); x.stroke(); };
  if (spec.m === 'zweifarbig') { x.fillStyle = f2; x.fillRect(0, 0, W, Hp); x.fillStyle = f; x.fillRect(0, y(1.2), W, Hp); }
  else if (spec.m === 'kassette') {
    x.fillStyle = f2; x.fillRect(0, 0, W, Hp); x.fillStyle = f; x.fillRect(0, y(0.92), W, Hp);
    x.fillStyle = farbVar(f, 0.1); x.fillRect(0, y(0.92), W, P * 0.025); x.fillStyle = farbVar(f, -0.2); x.fillRect(0, y(0.86), W, P * 0.012);
    x.fillStyle = farbVar(f, -0.06); x.fillRect(0, y(0.2), W, P * 0.2); x.fillStyle = farbVar(f, 0.1); x.fillRect(0, y(0.2), W, P * 0.012);
    const n = Math.max(1, Math.round(L / 0.75)), fw = W / n; for (let i = 0; i < n; i++) rahmen(i * fw + P * 0.08, y(0.8), fw - P * 0.16, P * 0.52, f);
  } else { /* boiserie */
    x.fillStyle = f; x.fillRect(0, 0, W, Hp);
    x.fillStyle = farbVar(f, -0.05); x.fillRect(0, y(0.14), W, P * 0.14); x.fillStyle = farbVar(f, 0.08); x.fillRect(0, y(0.92), W, P * 0.03); x.fillStyle = farbVar(f, -0.08); x.fillRect(0, 0, W, P * 0.08);
    const n = Math.max(1, Math.round(L / 0.9)), fw = W / n; for (let i = 0; i < n; i++) { rahmen(i * fw + P * 0.1, y(0.82), fw - P * 0.2, P * 0.58, f); rahmen(i * fw + P * 0.1, P * 0.18, fw - P * 0.2, y(1.02) - P * 0.18, f); }
  }
  return (S3K[key] = { c, mx: L, my: H, ganz: true });
}
function s3Vorschau(id, f, f2) {
  const key = 'v|' + id + '|' + f + '|' + (f2 || ''); if (S3K[key]) return S3K[key];
  const M = S3M[id]; let url = '';
  try { const c = document.createElement('canvas'); c.width = c.height = 72; const x = c.getContext('2d'); x.fillStyle = f; x.fillRect(0, 0, 72, 72);
    if (M.ganz) { const g = s3Ganz({ m: id, f, f2 }, 1.6, 2.5); x.drawImage(g.c, 0, 0, g.c.width, g.c.height, 0, 0, 72, 72); }
    else if (['balken', 'stuck'].includes(id)) { x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 72, 72); x.fillStyle = f; if (id === 'balken') [8, 32, 56].forEach((a) => x.fillRect(a, 0, 10, 72)); else { x.fillRect(0, 0, 72, 12); x.fillStyle = farbVar(f, -0.15); x.fillRect(0, 12, 72, 3); } }
    else { const k = s3Kachel(id, f, f2); if (k) { const sk = 72 / (Math.max(k.mx, k.my) > 1.2 ? 1.2 : 0.6); const pat = x.createPattern(k.c, 'repeat'), m = new DOMMatrix().scale(sk * k.mx / k.c.width, sk * k.my / k.c.height); if (pat.setTransform) pat.setTransform(m); x.fillStyle = pat; x.fillRect(0, 0, 72, 72); } }
    url = c.toDataURL('image/jpeg', 0.8); } catch (e) {}
  return (S3K[key] = url);
}

/* ---------- Seite ---------- */
route('skizze3d', (id) => {
  const p = projekt(id); if (!p) return kopf('Kein Projekt', '', '#/projekte');
  const d = s3Daten(p), G = s3Geo(d);
  S3.pid = id; if (!S3.raum || !G.raeume.find((r) => r.key === S3.raum)) S3.raum = (G.raeume.slice().sort((a, b) => b.flaeche - a.flaeche)[0] || {}).key;
  nachRender(() => { document.body.classList.add('s3-vollbild'); lade3D().then(() => s3Start(p)).catch(() => info('3D konnte nicht geladen werden.')); s3Info(p); s3Leiste(); });
  const zurueck = p.skizzeLinien ? '#/skizze/' + id : '#/loslegen/' + id;
  return `<div class="s3-voll">
    <div id="s3-buehne" class="s3-buehne ${S3.modus === 'laufen' ? 'laufen' : ''} ${S3.modus === 'praes' ? 'praes' : ''}"><p class="klein" style="padding:16px;color:#ccc">3D wird gebaut …</p></div>
    <div class="s3-oben-l"><button class="s3-rund" data-akt="s3Raus" data-z="${zurueck}" aria-label="Zurück">‹</button><span class="s3-projekt">${esc(p.name || 'Projekt')}</span></div>
    <div class="s3-mini" id="s3-mini" aria-label="Grundriss"></div>
    <div class="s3-hinweis" id="s3-hinweis">${S3.modus === 'laufen' ? 'Wischen = umsehen · Boden antippen = hingehen · Wand/Möbel antippen = ändern' : 'Raum antippen = ansehen · Wand/Boden antippen = ändern'}</div>
    <div class="s3-unten">
      <div class="s3-titel" id="s3-titel"></div>
      <div class="s3-zeile1" id="s3-raeume"></div>
      <div class="s3-zeile2">
        <button class="s3-pill2 ${S3.modus === 'laufen' ? 'an' : ''}" data-akt="s3Modus" data-m="laufen">Rundgang</button>
        <button class="s3-pill2 ${S3.modus === 'oben' ? 'an' : ''}" data-akt="s3Modus" data-m="oben">Raum</button>
        <button class="s3-pill2 ${S3.modus === 'praes' ? 'an' : ''}" data-akt="s3Modus" data-m="praes">Übersicht</button>
        <button class="s3-pill2" data-akt="s3Tour">▶ Tour</button>
        <button class="s3-pill2" data-akt="s3Aufnahme">● Video</button>
        <button class="s3-pill2" data-akt="s3Gestalten">Gestalten</button>
        <button class="s3-pill2" data-akt="s3MoebelNeu">＋ Möbel</button>
        <button class="s3-pill2" data-akt="s3Stile">Stil-Ideen</button>
        <button class="s3-pill2" data-akt="s3Foto">Foto</button>
        <button class="s3-pill2 ${S3.abend ? 'an' : ''}" data-akt="s3Abend">${S3.abend ? 'Abend' : 'Tag'}</button>
        <button class="s3-pill2" data-akt="s3Plaene">Pläne</button>
        <button class="s3-pill2" data-akt="s3Umbau">Umbau: offen wohnen</button>
        <button class="s3-pill2" data-akt="s3Heizlast">Heizlast</button>
        <button class="s3-pill2" data-akt="s3Kosten">Kosten</button>
        <button class="s3-pill2" data-akt="s3Raum" data-id="${id}">Raum & Maße</button>
        <button class="s3-pill2 ${S3.klar !== false ? 'an' : ''}" data-akt="s3Klar">${S3.klar !== false ? 'Konturen an' : 'Konturen aus'}</button>
        <button class="s3-pill2 ${S3.hq ? 'an' : ''}" data-akt="s3Qualitaet">${S3.hq ? 'Realistisch' : 'Schnell'}</button>
      </div>
      ${typeof pcLeisteHtml === 'function' ? pcLeisteHtml('Sag oder schreib, was du ändern willst …') : ''}
    </div>
    <div id="s3-info" hidden></div>
    <div id="s3-blatt" class="s3-blatt"></div>
  </div>`;
});
/* Vollbild verlassen: Navigation wieder zeigen */
const s3RenderAlt = render;
render = function () { const r = s3RenderAlt.apply(this, arguments); if (!document.querySelector('.s3-voll')) document.body.classList.remove('s3-vollbild'); return r; };
window.addEventListener('hashchange', () => { if (!/^#\/skizze3d\//.test(location.hash)) document.body.classList.remove('s3-vollbild'); });
AKT.s3Raus = (dd) => { document.body.classList.remove('s3-vollbild'); S3.tour = null; if (S3.aufnahme) try { S3.aufnahme.stop(); } catch (e) {} geh(dd.z || '#/projekte'); };
/* Raumleiste, Titel, Mini-Grundriss */
function s3Leiste() {
  const p = projekt(S3.pid); if (!p) return; const d = s3Daten(p), G = (S3.v && S3.v.G) || s3Geo(d), r = G.raeume.find((x) => x.key === S3.raum) || G.raeume[0];
  const zr = document.getElementById('s3-raeume');
  if (zr) zr.innerHTML = G.raeume.map((x) => `<button class="s3-raumchip ${r && x.key === r.key ? 'an' : ''}" data-akt="s3RaumChip" data-k="${x.key}">${esc(x.name)}</button>`).join('');
  const zt = document.getElementById('s3-titel');
  if (zt && r) { const boden = S3M[((d.bodenR && d.bodenR[r.key]) || d.boden).m], w = G.waende.find((x) => x.raumA === r.key || x.raumB === r.key), wand = w ? S3M[s3Seite(d, w.i, w.raumA === r.key ? 'a' : 'b').m] : null, licht = { pendel: 'Pendelleuchte', spots: 'Spots', led: 'LED indirekt', keine: 'Tageslicht' }[d.decke.lampe] || '';
    zt.innerHTML = `<span class="s3-titel-klein">Erdgeschoss · Raum ${String(r.nr).padStart(2, '0')} · ${s3Einheit(r.flaeche)}</span><button class="s3-titel-gross" data-akt="s3Umbenennen">${esc(r.name)}</button><span class="s3-titel-sub">${[boden && boden.n, wand && wand.n, licht].filter(Boolean).map(esc).join(' · ')}</span>`; }
  s3Mini();
}
function s3Mini() {
  const el = document.getElementById('s3-mini'), p = projekt(S3.pid); if (!el || !p) return; const G = (S3.v && S3.v.G) || s3Geo(s3Daten(p));
  let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; G.raeume.forEach((r) => r.poly.forEach(([x, z]) => { x1 = Math.min(x1, x); x2 = Math.max(x2, x); z1 = Math.min(z1, z); z2 = Math.max(z2, z); }));
  if (!isFinite(x1)) { el.innerHTML = ''; return; } const W = 120, H = 84, k = Math.min((W - 10) / (x2 - x1 || 1), (H - 10) / (z2 - z1 || 1)), X = (x) => 5 + (x - x1) * k + ((W - 10) - (x2 - x1) * k) / 2, Z = (z) => 5 + (z - z1) * k + ((H - 10) - (z2 - z1) * k) / 2;
  const pos = S3.modus === 'laufen' && S3.v && S3.v.blick ? S3.v.blick() : null;
  el.innerHTML = `<span>Grundriss</span><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${G.raeume.map((r) => `<polygon data-akt="s3RaumChip" data-k="${r.key}" points="${r.poly.map(([x, z]) => X(x).toFixed(1) + ',' + Z(z).toFixed(1)).join(' ')}" class="${r.key === S3.raum ? 'an' : ''}"/>`).join('')}${pos ? `<g transform="translate(${X(pos.px).toFixed(1)},${Z(pos.pz).toFixed(1)}) rotate(${(-pos.yaw * 180 / Math.PI).toFixed(0)})"><path d="M0,0 L-7,-12 A14,14 0 0 1 7,-12 Z" fill="rgba(242,140,40,.45)"/><circle r="3" fill="#f28c28" stroke="#fff" stroke-width="1"/></g>` : ''}</svg>`;
}
AKT.s3RaumChip = (dd) => { const v = S3.v; S3.raum = dd.k; S3.tour = null; s3Leiste(); if (!v) return; const r = v.G.raeume.find((x) => x.key === dd.k); if (!r) return;
  if (S3.modus === 'laufen' && v.fahre) { const [px, pz, yaw] = s3Startpunkt(v.d, r.poly); v.fahre(px, pz, yaw, 1100); } else if (S3.modus === 'oben' && typeof s3RaumAntippen === 'function') s3RaumAntippen(dd.k); else AKT.s3Pin({ k: dd.k }); };
AKT.s3Gestalten = () => { S3.kat = null; S3.blatt = { art: 'gestalten' }; s3BlattZeigen(); };
AKT.s3Kosten = () => { S3.blatt = { art: 'kosten' }; s3BlattZeigen(); };
HILFE.s3Stile = 'Fertige Kombinationen wie von Innenarchitekten: ein Tipp gestaltet Boden, Wände, Akzentwand und Decke.';

/* ---------- 3D bauen ---------- */
function s3Start(p) {
  const box = document.getElementById('s3-buehne'); if (!box || !window.THREE) return;
  const T = window.THREE, W = box.clientWidth || 360, H = box.clientHeight || 420;
  const r = new T.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setSize(W, H);
  r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.82;
  box.innerHTML = ''; box.appendChild(r.domElement);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(S3.modus === 'laufen' ? 70 : 48, W / H, 0.05, 300);
  const v = S3.v = { p, box, r, sc, cam, T, pick: [], mauern: [], welt: null };
  try { if (T.RoomEnvironment) { const pm = new T.PMREMGenerator(r); v.env = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; } } catch (e) {}
  s3Welt();
  if (S3.modus === 'laufen') s3Laufen(); else if (S3.modus === 'praes') s3Praes(); else s3Oben();
  s3HdrStart(v);
  if (S3.tourNachStart) { S3.tourNachStart = false; setTimeout(() => AKT.s3Tour({}), 600); }
  if (S3.aufnahmeNachStart) { S3.aufnahmeNachStart = false; setTimeout(() => AKT.s3Aufnahme({}), 900); }
  if (S3.hq) s3LadeRealistisch().then(() => { if (S3.v === v) s3Composer(v); }).catch(() => {});
  /* Antippen */
  let down = null; const ray = new T.Raycaster();
  r.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: Date.now() }; });
  r.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || Date.now() - down.t > 600) { down = null; return; } down = null;
    const rc = r.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - rc.left) / rc.width * 2 - 1, y: -(e.clientY - rc.top) / rc.height * 2 + 1 }, cam);
    const hit = ray.intersectObjects(v.pick.filter((o) => o.visible), true)[0]; if (hit) s3Tippen(hit);
  });
  const ro = () => { const w = box.clientWidth, h = box.clientHeight; if (w && h) { r.setSize(w, h); if (v.composer) v.composer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  window.addEventListener('resize', ro);
  const loop = () => { if (!r.domElement.isConnected) { r.dispose(); window.removeEventListener('resize', ro); if (S3.v === v) S3.v = null; return; } if (v.pt) { s3PtSchritt(v); requestAnimationFrame(loop); return; } if (v.tick) v.tick(); s3Blickversatz(v); if (v.composer) v.composer.render(); else r.render(sc, cam); if (v.nachBild) v.nachBild(); requestAnimationFrame(loop); };
  loop();
}
function s3Mat(spec, L, H, wo) {
  const T = window.THREE, M = S3M[spec.m] || S3M.farbe, f = spec.f || M.f;
  const opt = { color: 0xffffff, roughness: M.rau != null ? M.rau : 0.9, metalness: 0, envMapIntensity: S3.abend ? 0.05 : 0.35 };
  if (spec.m === 'farbe' || spec.m === 'balken' || spec.m === 'stuck') return { mat: new T.MeshStandardMaterial(Object.assign(opt, { color: new T.Color(spec.m === 'balken' ? '#f4f2ee' : f) })), mx: 1, my: 1 };
  const k = M.ganz ? s3Ganz(spec, L, H) : s3Kachel(spec.m, f, spec.f2);
  if (!k) return { mat: new T.MeshStandardMaterial(Object.assign(opt, { color: new T.Color(f) })), mx: 1, my: 1 };
  const t = new T.CanvasTexture(k.c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  const mat = new T.MeshStandardMaterial(Object.assign(opt, { map: t }));
  if (M.bs) { const b = new T.CanvasTexture(k.c); b.wrapS = b.wrapT = T.RepeatWrapping; mat.bumpMap = b; mat.bumpScale = M.bs; }
  return { mat, mx: k.mx, my: k.my };
}
/* UVs einer Box-Seite (4 = Seite a, 5 = Seite b) auf Wandkoordinaten setzen */
function s3UV(geo, face, u0, u1, v0, v1) { const uv = geo.attributes.uv; for (let k = face * 4; k < face * 4 + 4; k++) { const u = uv.getX(k), vv = uv.getY(k); uv.setXY(k, u0 + u * (u1 - u0), v0 + vv * (v1 - v0)); } uv.needsUpdate = true; }
function s3Welt() {
  const v = S3.v; if (!v) return; const praes = S3.modus === 'praes', abendAlt = S3.abend; if (praes) S3.abend = true;
  try { s3WeltBauen(v, praes); } finally { S3.abend = abendAlt; }
}
function s3WeltBauen(v, praes) {
  const { T, sc, p } = v, d = s3Daten(p), G = s3Geo(d), H = d.H / 100;
  if (v.welt) { sc.remove(v.welt); v.welt.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  const welt = v.welt = new T.Group(); sc.add(welt); v.pick = []; v.mauern = []; v.G = G; v.d = d;
  const gr = Math.max(G.B, G.T, 3);
  sc.background = new T.Color(praes ? '#07090d' : S3.abend ? '#0e1626' : (S3.modus === 'laufen' ? '#cfe1ef' : '#1a1d22'));
  sc.environment = S3.abend ? null : v.env || null;
  const hemi = new T.HemisphereLight(0xfff4e6, 0xb9a58f, S3.abend ? 0.1 : (S3.hq ? 0.38 : 0.55)); welt.add(hemi); welt.add(new T.AmbientLight(0xffffff, S3.abend ? 0.03 : (S3.hq ? 0.07 : 0.18)));
  const so = new T.DirectionalLight(0xffeccc, S3.abend ? 0.03 : (S3.klar !== false ? (S3.modus === 'laufen' ? 0.1 : (S3.hq ? 0.5 : 0.4)) : (S3.hq ? 0.95 : 0.7))); so.position.set(gr * 0.6, gr * 1.4 + 4, gr * 0.9); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); Object.assign(so.shadow.camera, { left: -gr, right: gr, top: gr, bottom: -gr, near: 0.5, far: gr * 4 + 10 }); so.shadow.bias = -0.0005; welt.add(so);
  const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(c), roughness: 0.85, envMapIntensity: S3.abend ? 0.05 : 0.3 }, o || {}));
  const box = (w, h, dd, m, x, y, z, ud) => { const me = new T.Mesh(new T.BoxGeometry(w, h, dd), m.isMaterial || Array.isArray(m) ? m : M(m)); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; if (ud) { me.userData = ud; v.pick.push(me); } welt.add(me); return me; };
  /* Gelände */
  const gras = new T.Mesh(new T.PlaneGeometry(gr * 8 + 40, gr * 8 + 40), M(praes ? '#121711' : S3.abend ? '#1f2a1b' : '#5f7d45', { roughness: 1, envMapIntensity: 0 })); gras.rotation.x = -Math.PI / 2; gras.position.y = -0.03; gras.receiveShadow = true; gras.userData = { art: 'aussen' }; welt.add(gras); v.pick.push(gras);
  /* Boden + Decke in der gezeichneten Form */
  const shape = (poly, s) => { const sh = new T.Shape(); poly.forEach(([x, z], i) => (i ? sh.lineTo(x, s * z) : sh.moveTo(x, s * z))); sh.closePath(); return sh; };
    const dm = s3Mat(d.decke, 1, 1, 'd'); if (dm.mat.map) { dm.mat.map.repeat.set(1 / dm.mx, 1 / dm.my); if (dm.mat.bumpMap) dm.mat.bumpMap.repeat.copy(dm.mat.map.repeat); }
  dm.mat.side = T.FrontSide; if (!S3.abend) { dm.mat.emissive = new T.Color(dm.mat.map ? '#ffffff' : (d.decke.f || '#f7f7f5')); dm.mat.emissiveIntensity = (dm.mat.map ? 0.12 : 0.28) * (S3.hq ? 0.55 : 1); if (dm.mat.map) dm.mat.emissiveMap = dm.mat.map; }
  const bCache = {};
  G.raeume.forEach((rm) => { const poly = rm.poly, spec = (d.bodenR && d.bodenR[rm.key]) || d.boden, ck = JSON.stringify(spec);
    if (!bCache[ck]) { const x = s3Mat(spec, 1, 1, 'b'); if (x.mat.map) { x.mat.map.repeat.set(1 / x.mx, 1 / x.my); if (x.mat.bumpMap) x.mat.bumpMap.repeat.copy(x.mat.map.repeat); } bCache[ck] = x; }
    const b = new T.Mesh(new T.ShapeGeometry(shape(poly, -1)), bCache[ck].mat); b.rotation.x = -Math.PI / 2; b.position.y = 0.002; b.receiveShadow = true; b.userData = { art: 'boden', raum: rm.key }; welt.add(b); v.pick.push(b);
    const de = new T.Mesh(new T.ShapeGeometry(shape(poly, 1)), dm.mat); de.rotation.x = Math.PI / 2; de.position.y = H; de.userData = { art: 'decke' }; de.visible = S3.modus === 'laufen'; de.castShadow = true; dm.mat.shadowSide = T.DoubleSide; welt.add(de); v.pick.push(de); v.decke = (v.decke || []).concat(de);
  });
  v.decke = welt.children.filter((c) => c.userData.art === 'decke');
  /* Wände – jede Seite eigenes Material, Türen/Fenster als Öffnungen */
  const t = 0.14, putz = M(praes ? '#8d8881' : '#dcd7cf', { roughness: 0.95 }), kappe = praes ? M('#1c1d20', { roughness: 0.7 }) : putz, klar = S3.klar !== false, glas = new T.MeshStandardMaterial({ color: klar ? '#6fa9d6' : '#bfe0f2', transparent: true, opacity: klar ? 0.42 : 0.28, roughness: 0.04, metalness: 0.1, envMapIntensity: 1 }), rahmenM = M(klar ? '#3b3e42' : '#f3f1ec', { roughness: 0.5 }), dunkelM = M('#3a3633', { roughness: 0.4 });
  G.waende.forEach((w) => {
    const sa = s3Seite(d, w.i, 'a'), sb = s3Seite(d, w.i, 'b'), A = s3Mat(sa, w.L, H, 'w'), Bm = s3Mat(sb, w.L, H, 'w');
    const ganzA = (S3M[sa.m] || {}).ganz, ganzB = (S3M[sb.m] || {}).ganz;
    const ud = (s) => ({ art: 'wand', i: w.i });
    const oe = (d.oeff[w.i] || []).map((o) => { const O = S3OEFF[o.typ] || S3OEFF.tuer; if (O.abriss) return Object.assign({}, o, { O, s0: -t / 2 + 0.001, s1: w.L + t / 2 - 0.001, oben: o.traeger ? H - 0.28 : H, unten: 0 }); const b = Math.min(o.b / 100, w.L - 0.1), c = Math.max(b / 2 + 0.05, Math.min(w.L - b / 2 - 0.05, o.t * w.L)); return Object.assign({}, o, { O, s0: c - b / 2, s1: c + b / 2, oben: Math.min(O.oben, H - 0.06), unten: O.unten }); }).sort((a, b) => a.s0 - b.s0);
    const rot = -Math.atan2(w.uz, w.ux);
    const teil = (s0, s1, y0, y1) => { if (s1 - s0 < 0.005 || y1 - y0 < 0.005) return;
      const geo = new T.BoxGeometry(s1 - s0, y1 - y0, t);
      const ma = ganzA ? [s0 / w.L, s1 / w.L, y0 / H, y1 / H] : [s0 / A.mx, s1 / A.mx, y0 / A.my, y1 / A.my];
      const mb2 = ganzB ? [(w.L - s1) / w.L, (w.L - s0) / w.L, y0 / H, y1 / H] : [(w.L - s1) / Bm.mx, (w.L - s0) / Bm.mx, y0 / Bm.my, y1 / Bm.my];
      s3UV(geo, 4, ...ma); s3UV(geo, 5, ...mb2);
      const me = new T.Mesh(geo, [putz, putz, kappe, putz, A.mat, Bm.mat]); const mid = (s0 + s1) / 2;
      me.position.set(w.ax + w.ux * mid, (y0 + y1) / 2, w.az + w.uz * mid); me.rotation.y = rot; me.castShadow = me.receiveShadow = true; me.userData = ud(); welt.add(me); v.pick.push(me); };
    let pos = -t / 2;
    oe.forEach((o) => { teil(pos, o.s0, 0, H); teil(o.s0, o.s1, o.oben, H); if (o.unten > 0.01) teil(o.s0, o.s1, 0, o.unten); pos = Math.max(pos, o.s1);
      const mid = (o.s0 + o.s1) / 2, bw = o.s1 - o.s0, hh = o.oben - o.unten, cx = w.ax + w.ux * mid, cz = w.az + w.uz * mid;
      const g = new T.Group(); g.position.set(cx, 0, cz); g.rotation.y = rot; welt.add(g);
      const k = (a, b, c, m, x, y, z, pick) => { const me = new T.Mesh(new T.BoxGeometry(a, b, c), m); me.position.set(x, y, z); me.castShadow = true; me.userData = { art: 'wand', i: w.i, oeff: true }; g.add(me); if (pick) v.pick.push(me); return me; };
      /* Zarge / Rahmen */
      if (o.typ !== 'durchgang' && !o.O.abriss) { k(0.05, hh, t + 0.02, rahmenM, -bw / 2 + 0.025, o.unten + hh / 2, 0); k(0.05, hh, t + 0.02, rahmenM, bw / 2 - 0.025, o.unten + hh / 2, 0); k(bw, 0.05, t + 0.02, rahmenM, 0, o.oben - 0.025, 0); }
      if (o.O.glas) { k(bw - 0.1, hh - 0.1, 0.02, glas, 0, o.unten + hh / 2, 0, true); k(0.04, hh - 0.1, 0.05, rahmenM, 0, o.unten + hh / 2, 0); if (o.unten > 0.3) k(bw + 0.06, 0.03, t + 0.08, M('#d9d5cf'), 0, o.unten - 0.015, 0); }
      if (o.typ === 'tuer') { const blatt = new T.Group(); blatt.position.set(-bw / 2 + 0.05, 0, (o.auf === 'b' ? -1 : 1) * t / 2); blatt.rotation.y = (o.auf === 'b' ? 1 : -1) * 1.1; g.add(blatt); const tb = new T.Mesh(new T.BoxGeometry(bw - 0.1, hh - 0.04, 0.04), M(S3.klar !== false ? '#b08458' : '#f0ece4', { roughness: 0.5 })); tb.position.set((bw - 0.1) / 2, (hh - 0.04) / 2, 0); tb.castShadow = true; tb.userData = { art: 'wand', i: w.i, oeff: true }; blatt.add(tb); v.pick.push(tb); const gr2 = new T.Mesh(new T.BoxGeometry(0.12, 0.02, 0.06), M('#999', { metalness: 0.8, roughness: 0.3 })); gr2.position.set(bw - 0.2, 1.05, 0); blatt.add(gr2); }
      if (o.typ === 'schiebe') k(bw - 0.06, hh - 0.04, 0.03, M('#e9e4da', { roughness: 0.5 }), -bw * 0.62, o.unten + hh / 2, t / 2 + 0.03, true);
      if (!o.O.geh) v.mauern.push([w.ax + w.ux * o.s0, w.az + w.uz * o.s0, w.ax + w.ux * o.s1, w.az + w.uz * o.s1]);
    });
    teil(pos, w.L + t / 2, 0, H);
    let last = 0; oe.filter((o) => o.O.geh).forEach((o) => { v.mauern.push([w.ax + w.ux * last, w.az + w.uz * last, w.ax + w.ux * o.s0, w.az + w.uz * o.s0]); last = o.s1; }); v.mauern.push([w.ax + w.ux * last, w.az + w.uz * last, w.bx, w.bz]);
    /* Sockelleiste innen (nicht bei Fliesen/Kassetten) */
    ['a', 'b'].forEach((s) => { const sp = s === 'a' ? sa : sb, Mm = S3M[sp.m] || {}; if (Mm.ganz || Mm.kat === 'Stein & Fliese' || (w.aussen && s !== w.innen)) return; const sg = s === 'a' ? 1 : -1; let a0 = 0; const stk = (s0, s1) => { if (s1 - s0 < 0.05) return; const mid = (s0 + s1) / 2, me = new T.Mesh(new T.BoxGeometry(s1 - s0, 0.07, 0.012), rahmenM); me.position.set(w.ax + w.ux * mid + w.nx * sg * (t / 2 + 0.006), 0.035, w.az + w.uz * mid + w.nz * sg * (t / 2 + 0.006)); me.rotation.y = rot; me.userData = { art: 'wand', i: w.i, sockel: true }; welt.add(me); }; oe.filter((o) => o.unten < 0.3).forEach((o) => { stk(a0, o.s0); a0 = o.s1; }); stk(a0, w.L); });
    /* Licht: LED-Rand */
    if (d.decke.lampe === 'led' && !(d.oeff[w.i] || []).some((o) => o.typ === 'abriss')) ['a', 'b'].forEach((s) => { if (w.aussen && s !== w.innen) return; const sg = s === 'a' ? 1 : -1, me = new T.Mesh(new T.BoxGeometry(w.L, 0.03, 0.02), s3Glueh(T, S3.abend ? '#ffd9a0' : '#fff3df')); me.position.set((w.ax + w.bx) / 2 + w.nx * sg * 0.12, H - 0.06, (w.az + w.bz) / 2 + w.nz * sg * 0.12); me.rotation.y = rot; welt.add(me); });
    if (d.decke.m === 'stuck') ['a', 'b'].forEach((s) => { if (w.aussen && s !== w.innen) return; const sg = s === 'a' ? 1 : -1, me = new T.Mesh(new T.BoxGeometry(w.L, 0.09, 0.09), M(d.decke.f, { roughness: 0.8 })); me.position.set((w.ax + w.bx) / 2 + w.nx * sg * (t / 2 + 0.03), H - 0.045, (w.az + w.bz) / 2 + w.nz * sg * (t / 2 + 0.03)); me.rotation.y = rot; me.visible = S3.modus === 'laufen'; welt.add(me); v.decke.push(me); });
  });
  /* Decke: Holzbalken */
  if (d.decke.m === 'balken') { const quer = G.B < G.T, n = Math.max(2, Math.floor((quer ? G.T : G.B) / 0.8)); for (let i = 1; i < n; i++) { const pos = -((quer ? G.T : G.B) / 2) + i * (quer ? G.T : G.B) / n; const me = box(quer ? G.B : 0.14, 0.2, quer ? 0.14 : G.T, M(d.decke.f, { roughness: 0.8 }), quer ? 0 : pos, H - 0.1, quer ? pos : 0); me.visible = S3.modus === 'laufen'; v.decke.push(me); } }
  /* Präsentation: Wegeleuchten ums Haus, Terrasse vor der größten Fensterfront */
  if (praes) { const leuchte = s3Glueh(T, '#ffe2b0'); let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; G.waende.forEach((w) => { x1 = Math.min(x1, w.ax, w.bx); x2 = Math.max(x2, w.ax, w.bx); z1 = Math.min(z1, w.az, w.bz); z2 = Math.max(z2, w.az, w.bz); }); const o = 1.1;
    const pfad = (ax, az, bx, bz) => { const L2 = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L2 / 1.4)); for (let i = 0; i <= n; i++) { const me = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.35, 10), leuchte); me.position.set(ax + (bx - ax) * i / n, 0.17, az + (bz - az) * i / n); welt.add(me); } };
    pfad(x1 - o, z2 + o, x2 + o, z2 + o); pfad(x1 - o, z1 - o, x1 - o, z2 + o);
    const weg = new T.Mesh(new T.PlaneGeometry(x2 - x1 + 2 * o + 0.6, 1.4), M('#2b2d31', { roughness: 0.9 })); weg.rotation.x = -Math.PI / 2; weg.position.set((x1 + x2) / 2, -0.015, z2 + o + 0.9); welt.add(weg);
    const terr = new T.Mesh(new T.BoxGeometry(0.9, 0.04, z2 - z1), M('#4a3b2f', { roughness: 0.8 })); terr.position.set(x2 + 0.55, 0.0, (z1 + z2) / 2); terr.receiveShadow = true; welt.add(terr); }
  /* Lampen */
  const warm = praes ? 1.1 : S3.abend ? 1.2 : (S3.klar !== false ? 0.1 : 0.35), lampen = praes && (d.decke.lampe || 'pendel') === 'keine' ? 'spots' : (d.decke.lampe || 'pendel');
  G.flaechen.slice(0, 8).forEach((poly) => { const [mx, mz] = skMitte(poly);
    if (lampen === 'pendel') { const cord = box(0.01, 0.7, 0.01, '#222', mx, H - 0.35, mz); const sch = new T.Mesh(new T.ConeGeometry(0.22, 0.24, 28, 1, true), M('#2b2b2b', { side: T.DoubleSide, roughness: 0.4 })); sch.position.set(mx, H - 0.8, mz); welt.add(sch); const bir = new T.Mesh(new T.SphereGeometry(0.05, 12, 8), s3Glueh(T, '#fff2d6')); bir.position.set(mx, H - 0.86, mz); welt.add(bir); const pl = new T.PointLight(0xffd9a8, warm, 9, 1.6); pl.position.set(mx, S3.abend || praes ? H - 0.9 : H - 0.45, mz); welt.add(pl); v.decke.push(cord, sch); }
    if (lampen === 'spots') { const pl = new T.PointLight(0xffe2b8, warm * 0.9, 9, 1.6); pl.position.set(mx, H - 0.3, mz); welt.add(pl); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const sp = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.01, 16), s3Glueh(T, '#fff4dc')); sp.position.set(mx + a * Math.sqrt(skFlaeche(poly)) / 4, H - 0.01, mz + b * Math.sqrt(skFlaeche(poly)) / 4); welt.add(sp); v.decke.push(sp); }); }
    if (lampen === 'led') { const pl = new T.PointLight(0xffd9a0, warm * 0.8, 10, 1.4); pl.position.set(mx, H - 0.2, mz); welt.add(pl); }
  });
  v.decke.forEach((o) => { o.visible = S3.modus === 'laufen'; });
  s3Umgebung(v);
  /* Möbel */
  d.moebel.forEach((m) => {
    let g; try { g = window.J4D_MODELL ? window.J4D_MODELL({ n: m.n, g: m.g, w: m.w, d: m.d, h: m.h, deko: S3.deko === false ? 0 : 2 }, m.f || (m.g === 'Möbel' ? '#9db8d9' : '#c9c3b8'), '#7a9ab8') : null; } catch (e) { g = null; }
    if (!g) { g = new T.Group(); const me = new T.Mesh(new T.BoxGeometry(m.w / 100, m.h / 100, m.d / 100), M(m.f || '#9db8d9')); me.position.y = m.h / 200; g.add(me); }
    g.position.set(m.x, m.y || 0, m.z); g.rotation.y = -(m.rot || 0) * Math.PI / 180;
    g.traverse((c) => { c.userData = { art: 'moebel', id: m.id, wirdEcht: !!(c.userData && c.userData.wirdEcht) }; if (c.isMesh) { c.castShadow = c.receiveShadow = true; } });
    welt.add(g); v.pick.push(g);
    if (m.id === S3.sel) { const bb = new T.Box3().setFromObject(g); welt.add(new T.Box3Helper(bb, 0xf28c28)); }
  });
}

/* ---------- Freier Platz im Raum (für neue Möbel und den Startpunkt beim Durchlaufen) ---------- */
function s3Innen(poly, x, z) { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; }
function s3FreierPlatz(d, radius, ausser) {
  const G = s3Geo(d); let best = null;
  const abst = (x, z) => { let m = 1e9; G.waende.forEach((w) => { const t = Math.max(0, Math.min(w.L, (x - w.ax) * w.ux + (z - w.az) * w.uz)); m = Math.min(m, Math.hypot(w.ax + w.ux * t - x, w.az + w.uz * t - z)); }); (d.moebel || []).forEach((o) => { if (o.id !== ausser) m = Math.min(m, Math.hypot(o.x - x, o.z - z) - Math.max(o.w, o.d) / 200); }); return m; };
  G.flaechen.forEach((poly) => { const [cx, cz] = skMitte(poly); let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; poly.forEach(([x, z]) => { x1 = Math.min(x1, x); x2 = Math.max(x2, x); z1 = Math.min(z1, z); z2 = Math.max(z2, z); });
    for (let x = x1 + 0.1; x < x2; x += 0.2) for (let z = z1 + 0.1; z < z2; z += 0.2) { if (!s3Innen(poly, x, z)) continue; const a = abst(x, z), sc = Math.min(a, radius + 0.15) * 10 - Math.hypot(x - cx, z - cz) * 0.5 + Math.min(a, 3) * 0.05; if (!best || sc > best.sc) best = { x, z, sc }; } });
  return best ? [Math.round(best.x * 100) / 100, Math.round(best.z * 100) / 100] : G.mitte;
}
/* Start beim Durchlaufen: am Rand des größten Raums, Blick in den Raum (wie beim Hereinkommen) */
/* Die untere Bildschirmhälfte ist von Raumleiste/Knöpfen/Eingabeleiste verdeckt. Ohne Ausgleich liegt die Bildmitte (Horizont, Raum)
   genau dort → man sieht nur Decke und obere Wände. Lösung: Bildmitte der Kamera in die Mitte des SICHTBAREN Bereichs verschieben. */
function s3Blickversatz(v) {
  const cam = v.cam, cv = v.r.domElement, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
  const unten = document.querySelector('.s3-voll .s3-unten'), r0 = cv.getBoundingClientRect(); let sicht = H;
  if (unten && !v.nachBild) { const t = unten.getBoundingClientRect().top - r0.top + 40; if (t > H * 0.35 && t < H * 0.98) sicht = t; } // +40: oberer Verlauf der Leiste ist durchsichtig
  const basis = cam.userData.fovBasis; if (basis == null) return;
  const key = [W, H, sicht, basis, !!v.nachBild].join('|'); if (v.versatzKey === key && Math.abs(cam.aspect - (v.versatzAsp || 0)) < 1e-6) return; v.versatzKey = key;
  const vfov = basis === 'lauf' ? s3LaufFov(W / sicht) : basis, f = (sicht / 2) / Math.tan(vfov * Math.PI / 360), cy = sicht / 2;
  if (sicht >= H - 1) { cam.clearViewOffset(); cam.aspect = W / H; cam.fov = 2 * Math.atan((H / 2) / f) * 180 / Math.PI; }
  else { const vollH = 2 * (H - cy); cam.aspect = W / vollH; cam.fov = 2 * Math.atan((vollH / 2) / f) * 180 / Math.PI; cam.setViewOffset(W, vollH, 0, vollH / 2 - cy, W, H); }
  cam.updateProjectionMatrix(); v.versatzAsp = cam.aspect;
}
function s3LaufFov(aspect) { if (aspect >= 1) return 70; const v = 2 * Math.atan(Math.tan(33 * Math.PI / 180) / aspect) * 180 / Math.PI; return Math.max(70, Math.min(100, v)); }
/* Startpunkt im Raum: mit Abstand zu den Wänden (≥ 0,9 m wenn möglich) und mit Blick in die Richtung, in der man am weitesten sieht */
function s3Startpunkt(d, nurPoly) {
  const G = s3Geo(d), wohn = !nurPoly && (G.raeume.find((r) => /wohn/i.test(r.name || '')) || G.raeume.find((r) => /ess/i.test(r.name || ''))), poly = nurPoly || (wohn && wohn.poly) || G.flaechen.slice().sort((a, b) => skFlaeche(b) - skFlaeche(a))[0], [cx, cz] = skMitte(poly); let best = null; // Start im Wohnzimmer, sonst im größten Raum
  const offen = (w) => (d.oeff[w.i] || []).some((o) => o.typ === 'abriss');
  const strahl = (x, z, dx, dz) => { let m = 30; G.waende.forEach((w) => { if (offen(w)) return; const ex = w.bx - w.ax, ez = w.bz - w.az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return; const t = ((w.ax - x) * ez - (w.az - z) * ex) / den, u = ((w.ax - x) * dz - (w.az - z) * dx) / den; if (t > 0.05 && u >= -0.01 && u <= 1.01) m = Math.min(m, t); }); return m; };
  let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; poly.forEach(([x, z]) => { x1 = Math.min(x1, x); x2 = Math.max(x2, x); z1 = Math.min(z1, z); z2 = Math.max(z2, z); });
  const schritt = Math.max(0.2, Math.max(x2 - x1, z2 - z1) / 30);
  // Wie ein Immobilienfoto: nahe einer Ecke stehen (≥ 0,6 m Abstand) und quer durch den Raum zur Mitte schauen → ganzer Raum im Bild
  for (const minAb of [0.6, 0.4, 0.25]) {
    for (let x = x1 + schritt / 2; x < x2; x += schritt) for (let z = z1 + schritt / 2; z < z2; z += schritt) {
      if (!s3Innen(poly, x, z)) continue; let a = 1e9; G.waende.forEach((w) => { if (offen(w)) return; const t = Math.max(0, Math.min(w.L, (x - w.ax) * w.ux + (z - w.az) * w.uz)); a = Math.min(a, Math.hypot(w.ax + w.ux * t - x, w.az + w.uz * t - z)); });
      (d.moebel || []).forEach((m) => { if ((m.h || 0) < 30 || /Teppich|Bild|Spiegel/.test(m.n || '')) return; a = Math.min(a, Math.hypot(m.x - x, m.z - z) - Math.max(m.w || 0, m.d || 0) / 200); }); if (a < minAb) continue; // nicht in/direkt vor Möbeln starten
      const dm = Math.hypot(cx - x, cz - z); if (dm < 0.5) continue; const dx = (cx - x) / dm, dz = (cz - z) / dm, frei = strahl(x, z, dx, dz); if (frei < dm * 0.95) continue; // Blick zur Mitte darf nicht verdeckt sein
      const sc = dm * 1.0 + Math.min(frei, 9) * 0.5 + Math.min(a, 1.2) * 0.6; if (!best || sc > best.sc) best = { x, z, yaw: Math.atan2(-dx, -dz), sc }; }
    if (best) break; }
  if (!best) return [cx, cz, 0];
  return [best.x, best.z, best.yaw];
}
/* ---------- Ansicht von oben (Puppenhaus) ---------- */
function s3Oben() {
  const v = S3.v, T = v.T, G = v.G, gr = Math.max(G.B, G.T, 3);
  v.r.domElement.style.touchAction = '';
  v.cam.fov = 48; v.cam.userData.fovBasis = 48; v.cam.updateProjectionMatrix();
  const hoch = (v.box.clientHeight || 400) > (v.box.clientWidth || 360) * 1.1 ? 1.45 : 1; v.cam.position.set(gr * 0.7 * hoch, (gr * 1.25 + 1.5) * hoch, gr * 1.15 * hoch);
  const ctl = v.ctl = new T.OrbitControls(v.cam, v.r.domElement); ctl.scrollDurch = true; ctl.target.set(0, 0.4, 0); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.49; ctl.minDistance = 1.5; ctl.maxDistance = gr * 4 + 6;
  v.tick = () => ctl.update();
}
/* ---------- Durchlaufen (Ich-Perspektive) ---------- */
function s3Kreuzt(ax, az, bx, bz) { const v = S3.v; return v.mauern.some(([x1, y1, x2, y2]) => { const d = (bx - ax) * (y2 - y1) - (bz - az) * (x2 - x1); if (Math.abs(d) < 1e-9) return false; const u = ((x1 - ax) * (y2 - y1) - (y1 - az) * (x2 - x1)) / d, w = ((x1 - ax) * (bz - az) - (y1 - az) * (bx - ax)) / d; return u >= 0 && u <= 1 && w >= -0.02 && w <= 1.02; }); }
function s3MoebelIm(x, z) { const v = S3.v; return v.d.moebel.find((m) => { if (m.h < 12) return false; const a = (m.rot || 0) * Math.PI / 180, dx = x - m.x, dz = z - m.z, lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(lx) < m.w / 200 + 0.15 && Math.abs(lz) < m.d / 200 + 0.15; }); }
function s3Laufen() {
  const v = S3.v, box = v.box, el = v.r.domElement, cam = v.cam;
  el.style.touchAction = 'none'; cam.fov = s3LaufFov(cam.aspect); cam.userData.fovBasis = 'lauf'; cam.updateProjectionMatrix(); // im Hochformat seitlich ~66° statt 45° (Tunnelblick)
  let [px, pz, yaw] = s3Startpunkt(v.d), pitch = -0.12;
  if (S3.pos && S3.pos.pid === v.p.id) ({ px, pz, yaw } = S3.pos);
  const merk = () => { S3.pos = { pid: v.p.id, px, pz, yaw }; };
  v.blick = () => ({ px, pz, yaw });
  const geh = (dist) => { const sx = -Math.sin(yaw), sz = -Math.cos(yaw), nx = px + sx * dist, nz = pz + sz * dist, ex = px + sx * (dist + Math.sign(dist) * 0.25), ez = pz + sz * (dist + Math.sign(dist) * 0.25);
    if (s3Kreuzt(px, pz, ex, ez)) { toast('Wand – geh durch eine Tür oder einen Durchgang'); try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} return; }
    const m = s3MoebelIm(nx, nz); if (m && !s3MoebelIm(px, pz)) { toast(m.n + ' steht im Weg'); return; }
    px = nx; pz = nz; merk(); };
  box.insertAdjacentHTML('beforeend', '<div class="lauf-pad"><button data-l="v" aria-label="vor">▲</button><div><button data-l="l" aria-label="links drehen">◀</button><button data-l="z" aria-label="zurück">▼</button><button data-l="r" aria-label="rechts drehen">▶</button></div></div>');
  const pad = box.querySelector('.lauf-pad'); let halt = null;
  const tu = (k) => { if (k === 'v') geh(0.3); if (k === 'z') geh(-0.3); if (k === 'l') yaw += 0.16; if (k === 'r') yaw -= 0.16; merk(); };
  pad.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); tu(b.dataset.l); clearInterval(halt); halt = setInterval(() => tu(b.dataset.l), 130); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => pad.addEventListener(t, () => clearInterval(halt)));
  let zieh = null;
  el.addEventListener('pointerdown', (e) => { zieh = { x: e.clientX, y: e.clientY, yaw, pitch }; try { el.setPointerCapture(e.pointerId); } catch (er) {} });
  el.addEventListener('pointermove', (e) => { if (!zieh) return; yaw = zieh.yaw + (e.clientX - zieh.x) * 0.006; pitch = Math.max(-0.9, Math.min(0.7, zieh.pitch + (e.clientY - zieh.y) * 0.004)); });
  el.addEventListener('pointerup', () => { zieh = null; merk(); });
  v.gehZu = (zx, zz) => { if (s3Kreuzt(px, pz, zx, zz)) { toast('Da ist eine Wand dazwischen – geh durch die Tür'); return; } const sx = px, sz = pz, t0 = performance.now(); const an = () => { const k = Math.min(1, (performance.now() - t0) / 600); px = sx + (zx - sx) * k; pz = sz + (zz - sz) * k; if (k < 1) requestAnimationFrame(an); else merk(); }; an(); };
  v.fahre = (zx, zz, zy, ms, fertig) => { const sx = px, sz = pz, sy = yaw, t0 = performance.now(); let dy = zy - sy; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); v.anim = () => { let k = Math.min(1, (performance.now() - t0) / ms); k = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; px = sx + (zx - sx) * k; pz = sz + (zz - sz) * k; yaw = sy + dy * k; pitch = pitch * 0.9 - 0.012; if (k >= 1) { v.anim = null; merk(); if (fertig) fertig(); } }; };
  v.drehe = (um, ms, fertig) => { const sy = yaw, t0 = performance.now(); v.anim = () => { const k = Math.min(1, (performance.now() - t0) / ms); yaw = sy + um * k; if (k >= 1) { v.anim = null; merk(); if (fertig) fertig(); } }; };
  let lt = 0;
  v.tick = () => { if (v.anim) v.anim(); cam.position.set(px, 1.6, pz); cam.rotation.order = 'YXZ'; cam.rotation.y = yaw; cam.rotation.x = pitch;
    const now = performance.now(); if (now - lt > 350) { lt = now; const r = v.G.raeume.find((x) => s3Innen(x.poly, px, pz)); if (r && r.key !== S3.raum) { S3.raum = r.key; s3Leiste(); } else s3Mini(); } };
}
/* Tour: fährt nacheinander durch alle Räume und schaut sich um – auch für die Video-Aufnahme */
AKT.s3Tour = (dd, el, fertig) => { const v = S3.v; if (!v) return;
  if (S3.modus !== 'laufen') { S3.modus = 'laufen'; S3.tourNachStart = true; render(); return; }
  const liste = v.G.raeume.slice(); let i = 0; S3.tour = { aktiv: true }; toast('Tour startet – antippen zum Anhalten');
  const naechster = () => { if (!S3.tour || !S3.v || S3.v !== v) return; if (i >= liste.length) { S3.tour = null; toast('Tour fertig'); if (fertig) fertig(); return; } const r = liste[i++]; S3.raum = r.key; s3Leiste();
    const [px, pz, yaw] = s3Startpunkt(v.d, r.poly); v.fahre(px, pz, yaw + 0.6, 1600, () => v.drehe(-1.2, 3200, naechster)); };
  naechster(); };


/* ---------- Antippen ---------- */
function s3Tippen(hit) {
  if (S3.tour && !S3.aufnahme) { S3.tour = null; if (S3.v) S3.v.anim = null; toast('Tour angehalten'); return; }
  let o = hit.object; while (o && !o.userData.art && o.parent) o = o.parent; const u = o.userData || {}, v = S3.v, d = v.d;
  if (S3.platz && (u.art === 'boden' || u.art === 'aussen')) { const m = d.moebel.find((x) => x.id === S3.platz); if (m) { m.x = Math.round(hit.point.x * 100) / 100; m.z = Math.round(hit.point.z * 100) / 100; S3.sel = m.id; } S3.platz = null; s3Fertig('Möbel verschoben'); S3.blatt = { art: 'moebel', id: m && m.id }; s3BlattZeigen(); return; }
  if (u.art === 'moebel') { S3.sel = u.id; S3.blatt = { art: 'moebel', id: u.id }; s3Welt(); s3BlattZeigen(); return; }
  if (u.art === 'wand') {
    const w = v.G.waende.find((x) => x.i === u.i); let seite = 'a';
    if (hit.face && hit.object.geometry && hit.object.geometry.type === 'BoxGeometry' && !u.oeff) seite = hit.face.materialIndex === 5 ? 'b' : 'a';
    else if (w) { const cp = v.cam.position; seite = (cp.x - w.ax) * w.nx + (cp.z - w.az) * w.nz >= 0 ? 'a' : 'b'; }
    const tt = w ? Math.max(0, Math.min(1, ((hit.point.x - w.ax) * w.ux + (hit.point.z - w.az) * w.uz) / w.L)) : 0.5;
    S3.blatt = { art: 'wand', i: u.i, seite, t: tt }; s3BlattZeigen(); return;
  }
  if (u.art === 'boden') { if (S3.modus === 'laufen' && v.gehZu) { v.gehZu(hit.point.x, hit.point.z); return; } if ((S3.modus === 'praes' || S3.modus === 'oben') && typeof s3RaumAntippen === 'function') { s3RaumAntippen(u.raum); return; } S3.kat = null; S3.blatt = { art: 'boden', raum: u.raum }; s3BlattZeigen(); return; }
  if (u.art === 'decke') { S3.blatt = { art: 'decke' }; s3BlattZeigen(); }
}
function s3Fertig(grund) { speichern(); s3Welt(); const p = S3.v && S3.v.p || projekt(S3.pid); if (p) s3Info(p); }

/* ---------- Gestalten-Blatt ---------- */
function s3BlattZeigen() {
  const el = document.getElementById('s3-blatt'); if (!el) return; const B = S3.blatt; if (!B) { el.classList.remove('an'); el.innerHTML = ''; return; }
  const p = projekt(S3.pid), d = s3Daten(p); let h = '';
  const matGrid = (wo, aktuell, akt, extra) => { const kats = S3KAT[wo]; const kat = S3.kat && kats.includes(S3.kat) ? S3.kat : ((S3M[aktuell.m] && kats.includes(S3M[aktuell.m].kat)) ? S3M[aktuell.m].kat : kats[0]);
    const liste = Object.entries(S3M).filter(([id, M]) => M.wo.includes(wo) && (wo === 'd' || M.kat === kat || (wo !== 'd' && id === 'farbe' && kat === 'Farbe & Putz')));
    const extraD = wo === 'd' ? Object.entries(S3M).filter(([id, M]) => ['farbe', 'kalk', 'nutfeder', 'lamellen', 'beton', 'filzquadrat', 'mikro'].includes(id) && !liste.find((x) => x[0] === id)) : [];
    return (kats.length > 1 ? `<div class="s3-kats">${kats.map((k) => `<button class="chip ${k === kat ? 'an' : ''}" data-akt="s3Kat" data-k="${k}">${k}</button>`).join('')}</div>` : '') +
      `<div class="s3-mats">${liste.concat(extraD).map(([id, M]) => `<button class="s3-mat ${aktuell.m === id ? 'an' : ''}" data-akt="${akt}" data-m="${id}" ${extra || ''}><img alt="" src="${s3Vorschau(id, aktuell.m === id ? (aktuell.f || M.f) : M.f, aktuell.m === id ? aktuell.f2 : M.f2)}"><span>${esc(M.n)}</span></button>`).join('')}</div>`; };
  const farben = (aktuell, akt, nr) => { const M = S3M[aktuell.m] || S3M.farbe, pal = S3PAL[M.pal] || S3PAL.wand, cur = nr === 2 ? (aktuell.f2 || M.f2) : (aktuell.f || M.f);
    return `<div class="s3-farben">${pal.map(([n, c]) => `<button class="s3-farbe ${cur === c ? 'an' : ''}" style="background:${c}" title="${esc(n)}" aria-label="${esc(n)}" data-akt="${akt}" data-f="${c}" data-nr="${nr || 1}"></button>`).join('')}<label class="s3-farbe s3-eigen" title="Eigene Farbe">＋<input type="color" value="${cur || '#cccccc'}" data-ein="${akt}F" data-nr="${nr || 1}" data-sofort="1"></label></div>`; };
  const matInfo = (spec) => { const M = S3M[spec.m] || S3M.farbe; return `<p class="klein"><b>${esc(M.n)}</b> · ca. ${M.preis[0]}–${M.preis[1]} €/m² · ${esc(M.info)}</p>${d.nass && M.nass === false ? '<p class="klein warn">' + sym('warn') + ' Für Nassräume nicht geeignet oder nur außerhalb des Spritzbereichs – im Bad lieber Fliese, Mikrozement oder Kalkputz.</p>' : ''}`; };
  if (B.art === 'wand') {
    const G = s3Geo(d), w = G.waende.find((x) => x.i === B.i), sp = s3Seite(d, B.i, B.seite), M = S3M[sp.m] || S3M.farbe, nr = G.waende.indexOf(w) + 1;
    const seiteName = w && w.aussen ? (B.seite === w.innen ? 'innen' : 'außen') : (B.seite === 'a' ? 'Seite A' : 'Seite B');
    const oe = d.oeff[B.i] || [];
    h = `<div class="s3-kopf"><b>Wand ${nr} · ${seiteName}</b><span class="klein grau">${w ? zahl(Math.round(w.L * 100) / 100) + ' m' : ''}</span><button class="chip" data-akt="s3Seitenwechsel">Andere Seite</button><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
      ${matGrid('w', sp, 's3WandMat')}
      <p class="klein grau s3-lbl">Farbe${M.f2 ? ' 1' : ''}</p>${farben(sp, 's3WandF', 1)}${M.f2 ? `<p class="klein grau s3-lbl">${sp.m === 'ziegel' || sp.m === 'metro' ? 'Fugenfarbe' : 'Farbe 2 (oben / zweiter Ton)'}</p>${farben(sp, 's3WandF', 2)}` : ''}
      ${matInfo(sp)}
      <div class="zeile wrap"><button class="btn hell" data-akt="s3WandAlle">Auf alle Innenwände</button><button class="btn hell" data-akt="s3WandBeide">Beide Seiten gleich</button></div>
      <p class="klein grau s3-lbl">Tür / Fenster einbauen – kommt an die Stelle, die du angetippt hast</p>
      <div class="s3-kats">${Object.entries(S3OEFF).filter(([k, O]) => !O.versteckt).map(([k, O]) => `<button class="chip" data-akt="s3OeffNeu" data-t="${k}">＋ ${O.n}</button>`).join('')}</div>
      ${oe.map((o, j) => `<div class="s3-oeff"><b>${esc((S3OEFF[o.typ] || {}).n || o.typ)}</b> ${o.b} cm<span class="zeile"><button class="chip" data-akt="s3OeffPos" data-j="${j}" data-r="-1" aria-label="nach links">◀</button><button class="chip" data-akt="s3OeffPos" data-j="${j}" data-r="1" aria-label="nach rechts">▶</button><button class="chip" data-akt="s3OeffB" data-j="${j}" data-r="-10">−</button><button class="chip" data-akt="s3OeffB" data-j="${j}" data-r="10">＋</button>${o.typ === 'tuer' ? `<button class="chip" data-akt="s3OeffAuf" data-j="${j}">Aufschlag</button>` : ''}<button class="chip" data-akt="s3OeffWeg" data-j="${j}">Entfernen</button></span></div>`).join('')}
      <button class="btn hell voll" data-akt="s3WandWeg" style="margin-top:8px">${umbIstOffen(d, B.i) ? 'Wand wieder schließen' : 'Wand entfernen (offen wohnen)'}</button>`;
  } else if (B.art === 'boden' || B.art === 'decke') {
    const sp = B.art === 'boden' ? s3BodenLesen() : d.decke, wo = B.art === 'boden' ? 'b' : 'd', M = S3M[sp.m] || S3M.farbe, RR = s3Geo(d).raeume, rn = B.raum && RR.find((r) => r.key === B.raum);
    h = `<div class="s3-kopf"><b>${B.art === 'boden' ? 'Boden' + (rn && !S3.bodenAlle ? ' · ' + esc(rn.name) : '') : 'Decke & Licht'}</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>${B.art === 'boden' && RR.length > 1 ? `<div class="s3-kats"><button class="chip ${!S3.bodenAlle ? 'an' : ''}" data-akt="s3BodenWo" data-w="raum">Nur ${esc(rn ? rn.name : 'diesen Raum')}</button><button class="chip ${S3.bodenAlle ? 'an' : ''}" data-akt="s3BodenWo" data-w="alle">Alle Räume</button></div>` : ''}${matGrid(wo, sp, 's3FlMat', `data-a="${B.art}"`)}
      <p class="klein grau s3-lbl">Farbe</p>${farben(sp, 's3FlF', 1).replace(/data-akt="s3FlF"/g, `data-akt="s3FlF" data-a="${B.art}"`).replace(/data-ein="s3FlFF"/g, `data-ein="s3FlFF" data-a="${B.art}"`)}${M.f2 ? `<p class="klein grau s3-lbl">Farbe 2 / Fuge</p>${farben(sp, 's3FlF', 2).replace(/data-akt="s3FlF"/g, `data-akt="s3FlF" data-a="${B.art}"`).replace(/data-ein="s3FlFF"/g, `data-ein="s3FlFF" data-a="${B.art}"`)}` : ''}
      ${matInfo(sp)}
      ${B.art === 'decke' ? `<p class="klein grau s3-lbl">Licht</p><div class="s3-kats">${[['pendel', 'Pendelleuchte'], ['spots', 'Spots'], ['led', 'LED indirekt'], ['keine', 'Keine']].map(([k, n]) => `<button class="chip ${d.decke.lampe === k ? 'an' : ''}" data-akt="s3Lampe" data-l="${k}">${n}</button>`).join('')}</div>` : ''}`;
  } else if (B.art === 'moebel') {
    const m = d.moebel.find((x) => x.id === B.id); if (!m) { S3.blatt = null; return s3BlattZeigen(); }
    h = `<div class="s3-kopf"><b>${esc(m.n)}</b><span class="klein grau">${m.w} × ${m.d} × ${m.h} cm</span><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
      <div class="s3-kats"><button class="chip" data-akt="s3MDreh" data-r="-15">⟲ 15°</button><button class="chip" data-akt="s3MDreh" data-r="15">⟳ 15°</button><button class="chip" data-akt="s3MDreh" data-r="90">90°</button><button class="chip ${S3.platz === m.id ? 'an' : ''}" data-akt="s3MPlatz">${sym('verschieben')}Verschieben: Boden antippen</button></div>
      <div class="s3-kats"><button class="chip" data-akt="s3MSchub" data-x="-1" data-z="0" aria-label="links">←</button><button class="chip" data-akt="s3MSchub" data-x="0" data-z="-1" aria-label="hinten">↑</button><button class="chip" data-akt="s3MSchub" data-x="0" data-z="1" aria-label="vorne">↓</button><button class="chip" data-akt="s3MSchub" data-x="1" data-z="0" aria-label="rechts">→</button><span class="klein grau">je 10 cm</span></div>
      <p class="klein grau s3-lbl">Farbe / Material</p>${farben({ m: 'farbe', f: m.f || '#9db8d9' }, 's3MF', 1).replace('<div class="s3-farben">', '<div class="s3-farben">' + S3PAL.holz.slice(0, 5).map(([n, c]) => `<button class="s3-farbe ${m.f === c ? 'an' : ''}" style="background:${c}" title="${esc(n)}" aria-label="${esc(n)}" data-akt="s3MF" data-f="${c}"></button>`).join(''))}
      <div class="zeile"><label class="feld" style="flex:1">Breite cm<input inputmode="numeric" value="${m.w}" data-ein="s3MMass" data-k="w"></label><label class="feld" style="flex:1">Tiefe cm<input inputmode="numeric" value="${m.d}" data-ein="s3MMass" data-k="d"></label><label class="feld" style="flex:1">Höhe cm<input inputmode="numeric" value="${m.h}" data-ein="s3MMass" data-k="h"></label></div>
      <div class="zeile wrap"><button class="btn hell" data-akt="s3MDoppel">Duplizieren</button><button class="btn hell" data-akt="s3MWeg">Löschen</button></div>`;
  } else if (B.art === 'neu') {
    const kats = typeof MK !== 'undefined' ? Object.keys(MK) : [], kat = S3.mkat || kats[0];
    let liste = typeof MK_ALLE !== 'undefined' ? MK_ALLE : [];
    liste = S3.suche ? liste.filter((x) => x.spec[0].toLowerCase().includes(S3.suche.toLowerCase())) : liste.filter((x) => x.kat === kat);
    h = `<div class="s3-kopf"><b>Möbel hinzufügen</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
      <label class="feld">Suchen<input value="${esc(S3.suche)}" placeholder="z. B. Sofa, Bett, Regal" data-ein="s3Suche" data-sofort="1"></label>
      ${S3.suche ? '' : `<div class="s3-kats">${kats.map((k) => `<button class="chip ${k === kat ? 'an' : ''}" data-akt="s3MKat" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>`}
      <div class="s3-liste">${liste.slice(0, 60).map((x) => `<button class="s3-zeile" data-akt="s3MDazu" data-n="${esc(x.spec[0])}"><b>${esc(x.spec[0])}</b><span class="klein grau">${x.spec[2]} × ${x.spec[3]} × ${x.spec[4]} cm · ${x.preis[0]}–${x.preis[1]} €</span></button>`).join('') || '<p class="klein grau">Nichts gefunden.</p>'}</div>`;
  } else if (B.art === 'stile') {
    h = `<div class="s3-kopf"><b>Stil-Ideen</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div><p class="klein grau">Ein Tipp gestaltet Boden, Wände, Akzentwand (längste Wand) und Decke. Danach jede Fläche einzeln ändern.</p>
      <div class="s3-liste">${S3STILE.map((s) => `<button class="s3-zeile s3-stil" data-akt="s3Stil" data-s="${s.id}"><span class="s3-proben">${[s.boden, s.wand, s.akzent].map((x) => `<img alt="" src="${s3Vorschau(x.m, x.f, x.f2)}">`).join('')}</span><span><b>${esc(s.n)}</b><span class="klein grau">${esc(s.info)}</span></span></button>`).join('')}</div>`;
  } else if (B.art === 'raum') {
    const G = s3Geo(d), gemessen = d.linien.some((l) => l[4] > 0);
    h = `<div class="s3-kopf"><b>Raum & Maßstab</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
      <p class="klein">Grundfläche ${zahl(G.B)} × ${zahl(G.T)} m. ${gemessen ? 'Maßstab kommt aus deinen gemessenen Wänden (Laser/eingetippt).' : d.rechteck ? 'Rechteck aus den Raummaßen – zeichne eine Skizze für eine eigene Form.' : 'Noch keine Wand gemessen – Maßstab über die Kästchen:'}</p>
      ${!gemessen && !d.rechteck ? `<div class="s3-kats">${[25, 50, 75, 100].map((k) => `<button class="chip ${(d.kaestchen || 50) === k ? 'an' : ''}" data-akt="s3Kaestchen" data-k="${k}">1 Kästchen = ${k} cm</button>`).join('')}</div>` : ''}
      <p class="klein grau s3-lbl">Raumhöhe</p><div class="s3-kats">${[230, 240, 250, 260, 280, 300, 350].map((k) => `<button class="chip ${d.H === k ? 'an' : ''}" data-akt="s3Hoehe" data-k="${k}">${zahl(k / 100)} m</button>`).join('')}</div>
      <label class="zeile klein" style="gap:8px;margin:10px 0"><input type="checkbox" ${d.nass ? 'checked' : ''} data-ein="s3Nass"> Nassraum (Bad, Küche, Waschraum) – App warnt bei ungeeigneten Materialien</label>
      <div class="zeile wrap"><a class="btn hell" href="#/skizze/${p.id}">Skizze bearbeiten</a><button class="btn hell" data-akt="s3Leeren">Gestaltung zurücksetzen</button></div>
      <label class="zeile klein" style="gap:8px;margin:10px 0"><input type="checkbox" ${typeof echtAn === 'function' && echtAn() ? 'checked' : ''} data-ein="s3Echt"> Echte 3D-Möbelmodelle (schöner, lädt etwas länger)</label>
      <a class="klein" href="#/lizenzen">Lizenzen & Quellen der freien Inhalte</a>`;
  }
  el.innerHTML = '<div class="s3-griff"></div>' + h; el.classList.add('an');
}
const s3P = () => projekt(S3.pid), s3D = () => s3Daten(s3P());
const s3Spec = () => { const B = S3.blatt, d = s3D(); if (!B) return null; if (B.art === 'wand') return s3Seite(d, B.i, B.seite); if (B.art === 'boden') return d.boden; if (B.art === 'decke') return d.decke; return null; };
const s3Neu = (grund) => { s3Fertig(grund); s3BlattZeigen(); };
AKT.s3Zu = () => { S3.blatt = null; S3.platz = null; if (S3.sel) { S3.sel = null; s3Welt(); } s3BlattZeigen(); };
AKT.s3Kat = (d) => { S3.kat = d.k; s3BlattZeigen(); };
AKT.s3Modus = (d) => { S3.modus = d.m; S3.blatt = null; S3.tour = null; render(); };
AKT.s3Abend = () => { S3.abend = !S3.abend; render(); };
AKT.s3Raum = () => { S3.blatt = { art: 'raum' }; s3BlattZeigen(); };
AKT.s3Stile = () => { S3.blatt = { art: 'stile' }; s3BlattZeigen(); };
AKT.s3Flaeche = (d) => { S3.kat = null; S3.blatt = { art: d.a, raum: d.a === 'boden' ? S3.raum : null }; s3BlattZeigen(); };
AKT.s3AlleWaende = () => { const d = s3D(), G = s3Geo(d), w = G.waende.slice().sort((a, b) => b.L - a.L)[0]; if (!w) return; S3.blatt = { art: 'wand', i: w.i, seite: w.innen, t: 0.5, alle: true }; s3BlattZeigen(); toast('Gestalte eine Wand – dann „Auf alle Innenwände“'); };
AKT.s3WandMat = (dd) => { const sp = s3Spec(), M = S3M[dd.m]; if (!sp) return; const alt = sp.m; sp.m = dd.m; if (alt !== dd.m) { sp.f = M.f; sp.f2 = M.f2; } s3Neu('Wand gestaltet'); };
AKT.s3WandF = (dd) => { const sp = s3Spec(); if (!sp) return; if (dd.nr === '2') sp.f2 = dd.f; else sp.f = dd.f; s3Neu(); };
EIN.s3WandFF = (val, dd) => { const sp = s3Spec(); if (!sp) return; if (dd.nr === '2') sp.f2 = val; else sp.f = val; s3Fertig(); };
AKT.s3WandAlle = () => { const d = s3D(), G = s3Geo(d), sp = s3Spec(); G.waende.forEach((w) => { (w.aussen ? [w.innen] : ['a', 'b']).forEach((s) => { const z = s3Seite(d, w.i, s); Object.assign(z, { m: sp.m, f: sp.f, f2: sp.f2 }); }); }); toast('Alle Innenwände gestaltet'); s3Neu('Alle Wände'); };
AKT.s3WandBeide = () => { const d = s3D(), B = S3.blatt, sp = s3Spec(); Object.assign(s3Seite(d, B.i, B.seite === 'a' ? 'b' : 'a'), { m: sp.m, f: sp.f, f2: sp.f2 }); toast('Beide Seiten gleich'); s3Neu(); };
AKT.s3Seitenwechsel = () => { const B = S3.blatt; B.seite = B.seite === 'a' ? 'b' : 'a'; s3BlattZeigen(); };
AKT.s3OeffNeu = (dd) => { const d = s3D(), B = S3.blatt, O = S3OEFF[dd.t]; (d.oeff[B.i] = d.oeff[B.i] || []).push({ typ: dd.t, t: B.t != null ? B.t : 0.5, b: O.b, auf: B.seite }); toast(O.n + ' eingebaut'); s3Neu('Öffnung'); };
AKT.s3OeffPos = (dd) => { const d = s3D(), B = S3.blatt, o = d.oeff[B.i][+dd.j], w = s3Geo(d).waende.find((x) => x.i === B.i); o.t = Math.max(0, Math.min(1, o.t + (+dd.r) * 0.1 / (w ? w.L : 3))); s3Neu(); };
AKT.s3OeffB = (dd) => { const d = s3D(), B = S3.blatt, o = d.oeff[B.i][+dd.j]; o.b = Math.max(40, Math.min(500, o.b + (+dd.r))); s3Neu(); };
AKT.s3OeffAuf = (dd) => { const d = s3D(), B = S3.blatt, o = d.oeff[B.i][+dd.j]; o.auf = o.auf === 'b' ? 'a' : 'b'; s3Neu(); };
AKT.s3OeffWeg = (dd) => { const d = s3D(), B = S3.blatt; d.oeff[B.i].splice(+dd.j, 1); s3Neu(); };
AKT.s3WandWeg = () => frage('Diese Wand entfernen? In echt: tragende Wände nur mit Statiker!', () => { const d = s3D(), B = S3.blatt, p = s3P(); const l = d.linien[B.i]; if (p.skizzeLinien) p.skizzeLinien = p.skizzeLinien.filter((x) => !(x[0] === l[0] && x[1] === l[1] && x[2] === l[2] && x[3] === l[3])); d.linien.splice(B.i, 1); d.quelle = JSON.stringify(p.skizzeLinien || []); const W2 = {}, O2 = {}; Object.keys(d.waende).forEach((k) => { k = +k; if (k !== B.i) W2[k > B.i ? k - 1 : k] = d.waende[k]; }); Object.keys(d.oeff).forEach((k) => { k = +k; if (k !== B.i) O2[k > B.i ? k - 1 : k] = d.oeff[k]; }); d.waende = W2; d.oeff = O2; S3.blatt = null; s3Neu('Wand entfernt'); });
AKT.s3FlMat = (dd) => { const d = s3D(), sp = dd.a === 'boden' ? s3BodenZiel() : d.decke, M = S3M[dd.m]; if (sp.m !== dd.m) { sp.f = M.f; sp.f2 = M.f2; } sp.m = dd.m; s3Neu(dd.a === 'boden' ? 'Boden' : 'Decke'); };
AKT.s3FlF = (dd) => { const d = s3D(), sp = dd.a === 'boden' ? s3BodenZiel() : d.decke; if (dd.nr === '2') sp.f2 = dd.f; else sp.f = dd.f; s3Neu(); };
EIN.s3FlFF = (val, dd) => { const d = s3D(), sp = dd.a === 'boden' ? s3BodenZiel() : d.decke; if (dd.nr === '2') sp.f2 = val; else sp.f = val; s3Fertig(); };
AKT.s3Lampe = (dd) => { s3D().decke.lampe = dd.l; s3Neu('Licht'); };
AKT.s3Hoehe = (dd) => { s3D().H = +dd.k; s3Neu('Raumhöhe'); };
AKT.s3Kaestchen = (dd) => { s3D().kaestchen = +dd.k; s3Neu('Maßstab'); render(); };
EIN.s3Nass = (v, dd, el) => { s3D().nass = !!el.checked; s3Fertig(); s3BlattZeigen(); };
AKT.s3Leeren = () => frage('Alle Wand-, Boden- und Deckengestaltung zurücksetzen? Möbel bleiben.', () => { const d = s3D(); d.waende = {}; delete d.boden; delete d.decke; s3Daten(s3P()); S3.blatt = null; s3Neu('Zurückgesetzt'); });
AKT.s3Stil = (dd) => { const s = S3STILE.find((x) => x.id === dd.s), d = s3D(), G = s3Geo(d); if (!s) return;
  const akz = G.waende.slice().sort((a, b) => b.L - a.L)[0];
  G.waende.forEach((w) => { (w.aussen ? [w.innen] : ['a', 'b']).forEach((sd) => { Object.assign(s3Seite(d, w.i, sd), { m: s.wand.m, f: s.wand.f, f2: s.wand.f2 }); }); if (w.aussen) Object.assign(s3Seite(d, w.i, w.innen === 'a' ? 'b' : 'a'), { m: 'farbe', f: '#ece6dc' }); });
  if (s.alleAkzent) G.waende.forEach((w) => (w.aussen ? [w.innen] : ['a', 'b']).forEach((sd) => Object.assign(s3Seite(d, w.i, sd), { m: s.akzent.m, f: s.akzent.f, f2: s.akzent.f2 })));
  else if (akz) Object.assign(s3Seite(d, akz.i, akz.innen), { m: s.akzent.m, f: s.akzent.f, f2: s.akzent.f2 });
  d.boden = Object.assign({}, s.boden); d.bodenR = {}; d.decke = Object.assign({}, s.decke); d.stilId = s.id;
  if (d.nass && [s.boden.m, s.akzent.m, s.wand.m].some((m) => S3M[m].nass === false)) toast('Hinweis: Nicht alles davon passt in einen Nassraum – siehe Hinweise unten');
  else toast(s.n + ' angewendet'); s3Neu('Stil ' + s.n); };
/* Möbel */
AKT.s3MoebelNeu = () => { S3.blatt = { art: 'neu' }; s3BlattZeigen(); };
AKT.s3MKat = (dd) => { S3.mkat = dd.k; s3BlattZeigen(); };
EIN.s3Suche = (val) => { S3.suche = val; clearTimeout(S3.st); S3.st = setTimeout(() => { s3BlattZeigen(); const i = document.querySelector('[data-ein="s3Suche"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); };
AKT.s3MDazu = (dd) => { const x = (typeof MK_ALLE !== 'undefined' ? MK_ALLE : []).find((m) => m.spec[0] === dd.n); if (!x) return; const d = s3D(), v = S3.v; let px = 0, pz = 0, rot = 0;
  if (v && S3.modus === 'laufen' && v.blick) { const b = v.blick(); px = b.px - Math.sin(b.yaw) * 1.6; pz = b.pz - Math.cos(b.yaw) * 1.6; rot = -b.yaw * 180 / Math.PI + 180; } else if (v && v.G) { [px, pz] = s3FreierPlatz(d, Math.hypot(x.spec[2], x.spec[3]) / 200); }
  const m = { id: uid(), n: x.spec[0], g: x.spec[1], w: x.spec[2], d: x.spec[3], h: x.spec[4], x: Math.round(px * 100) / 100, z: Math.round(pz * 100) / 100, rot: Math.round(rot / 15) * 15 % 360 };
  d.moebel.push(m); S3.sel = m.id; S3.suche = ''; S3.blatt = { art: 'moebel', id: m.id }; toast(m.n + ' steht im Raum – „Verschieben“ und Boden antippen'); s3Neu('Möbel'); };
const s3M = () => { const d = s3D(); return d.moebel.find((x) => x.id === (S3.blatt && S3.blatt.id)); };
AKT.s3MDreh = (dd) => { const m = s3M(); if (!m) return; m.rot = (((m.rot || 0) + (+dd.r)) % 360 + 360) % 360; s3Neu(); };
AKT.s3MPlatz = () => { const m = s3M(); if (!m) return; S3.platz = S3.platz === m.id ? null : m.id; s3BlattZeigen(); if (S3.platz) toast('Jetzt auf den Boden tippen, wo es hin soll'); };
AKT.s3MSchub = (dd) => { const m = s3M(); if (!m) return; m.x = Math.round((m.x + (+dd.x) * 0.1) * 100) / 100; m.z = Math.round((m.z + (+dd.z) * 0.1) * 100) / 100; s3Neu(); };
AKT.s3MF = (dd) => { const m = s3M(); if (!m) return; m.f = dd.f; s3Neu(); };
EIN.s3MFF = (val) => { const m = s3M(); if (!m) return; m.f = val; s3Fertig(); };
EIN.s3MMass = (val, dd) => { const m = s3M(), z = parseZahl(val); if (!m || !(z > 0)) return; m[dd.k] = Math.round(Math.min(600, z)); s3Fertig(); };
AKT.s3MDoppel = () => { const m = s3M(); if (!m) return; const n = Object.assign({}, m, { id: uid(), x: m.x + 0.3, z: m.z + 0.3 }); s3D().moebel.push(n); S3.sel = n.id; S3.blatt = { art: 'moebel', id: n.id }; s3Neu('Möbel kopiert'); };
AKT.s3MWeg = () => { const d = s3D(), m = s3M(); if (!m) return; d.moebel = d.moebel.filter((x) => x !== m); S3.sel = null; S3.blatt = null; s3Neu('Möbel entfernt'); };

/* ---------- Kosten & Hinweise ---------- */
function s3Info(p) {
  const el = document.getElementById('s3-info'); if (!el) return;
  const d = s3Daten(p), G = s3Geo(d), H = d.H / 100, fl = G.flaechen.reduce((s, f) => s + skFlaeche(f), 0), pos = {};
  const add = (spec, m2, was) => { const M = S3M[spec.m] || S3M.farbe, k = M.n + (was ? ' (' + was + ')' : ''); pos[k] = pos[k] || { m2: 0, a: M.preis[0], b: M.preis[1] }; pos[k].m2 += m2; };
  G.raeume.forEach((r) => add((d.bodenR && d.bodenR[r.key]) || d.boden, r.flaeche, 'Boden')); add(d.decke, d.decke.m === 'stuck' ? G.waende.reduce((s, w) => s + w.L, 0) : fl, 'Decke');
  G.waende.forEach((w) => { const off = (d.oeff[w.i] || []).reduce((s, o) => { const O = S3OEFF[o.typ] || S3OEFF.tuer; return s + o.b / 100 * (Math.min(O.oben, H) - O.unten); }, 0); (w.aussen ? [w.innen] : ['a', 'b']).forEach((s) => add(s3Seite(d, w.i, s), Math.max(0, w.L * H - off), 'Wand')); });
  const zeilen = Object.entries(pos).filter(([, x]) => x.m2 > 0.1), sa = zeilen.reduce((s, [, x]) => s + x.m2 * x.a, 0), sb = zeilen.reduce((s, [, x]) => s + x.m2 * x.b, 0);
  const hin = [], alleO = [].concat(...Object.values(d.oeff));
  if (G.offen) hin.push('Die Linien bilden noch keinen geschlossenen Raum – in der Skizze die Endpunkte verbinden (sie rasten ein).');
  if (!alleO.some((o) => S3OEFF[o.typ] && S3OEFF[o.typ].glas)) hin.push('Kein Fenster: Aufenthaltsräume brauchen Tageslicht; Bad/WC ohne Fenster brauchen einen Lüfter.');
  if (!alleO.some((o) => S3OEFF[o.typ] && S3OEFF[o.typ].geh)) hin.push('Keine Tür eingezeichnet – Wand antippen und „＋ Tür“ wählen.');
  G.raeume.filter((r) => r.nass).forEach((r) => { const nicht = [(d.bodenR && d.bodenR[r.key]) || d.boden].concat(G.waende.filter((w) => w.raumA === r.key || w.raumB === r.key).map((w) => s3Seite(d, w.i, w.raumA === r.key ? 'a' : 'b'))).filter((x) => (S3M[x.m] || {}).nass === false).map((x) => S3M[x.m].n); if (nicht.length) hin.push(r.name + ': ' + [...new Set(nicht)].join(', ') + ' – im Nassbereich nicht geeignet.'); });
  if (d.nass && G.raeume.length === 1) { const nicht = [d.boden].concat(G.waende.map((w) => s3Seite(d, w.i, w.innen))).filter((s) => (S3M[s.m] || {}).nass === false).map((s) => S3M[s.m].n); if (nicht.length) hin.push('Nassraum: ' + [...new Set(nicht)].join(', ') + ' nur außerhalb des Spritzbereichs bzw. nicht geeignet.'); }
  if (d.H < 240) hin.push('Raumhöhe unter 2,40 m: für Aufenthaltsräume schreiben viele Landesbauordnungen mind. 2,40 m vor (Dachgeschoss/Altbau Ausnahmen).');
  const wandM = G.waende.map((w) => s3Seite(d, w.i, w.innen).m), akustik = wandM.filter((m) => ['lamellen', 'hexfilz', 'filzquadrat', 'moos'].includes(m)).length;
  if (fl > 25 && !akustik && !['teppich', 'kork'].includes(d.boden.m)) hin.push('Großer Raum mit harten Flächen hallt – eine Wand mit Akustik-Lamellen oder Filz macht es spürbar ruhiger.');
  (d.moebel || []).forEach((m) => { const a = (m.rot || 0) * Math.PI / 180, hw = (Math.abs(Math.cos(a)) * m.w + Math.abs(Math.sin(a)) * m.d) / 200, hd = (Math.abs(Math.sin(a)) * m.w + Math.abs(Math.cos(a)) * m.d) / 200; const ecken = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, z]) => [m.x + x, m.z + z]); if (ecken.some(([x, z]) => s3Kreuzt.call(null, m.x, m.z, x, z, true))) hin.push(m.n + ' ragt in eine Wand – verschieben oder drehen.'); });
  el.innerHTML = `<div class="karte s3-kosten"><b>Material grob</b><span class="klein grau"> · Richtwerte ohne Verlegung</span>
    ${zeilen.map(([n, x]) => `<div class="zeile klein"><span style="flex:1">${esc(n)} · ${zahl(Math.round(x.m2 * 10) / 10)} ${/Stuckleiste/.test(n) ? 'm' : 'm²'}</span><span>${euro(x.m2 * x.a)}–${euro(x.m2 * x.b)}</span></div>`).join('')}
    <div class="zeile"><b style="flex:1">Summe ca.</b><b>${euro(sa)}–${euro(sb)}</b></div></div>
    ${hin.length ? `<div class="karte s3-hinweise"><b>Hinweise</b>${hin.map((x) => `<p class="klein">• ${esc(x)}</p>`).join('')}</div>` : ''}`;
}
/* s3Kreuzt braucht die aktuelle 3D-Welt; ohne 3D (noch nicht geladen) keine Prüfung */
const s3KreuztOrig = s3Kreuzt;
s3Kreuzt = function (ax, az, bx, bz) { if (!S3.v || !S3.v.mauern || !S3.v.p || S3.v.p.id !== S3.pid) return false; return s3KreuztOrig(ax, az, bx, bz); };
HILFE.s3MoebelNeu = 'Möbel aus dem Katalog in den Raum stellen. Danach drehen, verschieben, Farbe und Maße ändern.';
HILFE.s3AlleWaende = 'Eine Wand gestalten und dann mit einem Tipp auf alle Innenwände übertragen.';

/* ---------- Präsentation (Nacht-Ansicht wie ein Immobilien-Exposé: Raum-Nummern, Raumkarte, Hineinlaufen) ---------- */
const s3Einheit = (m2) => S3.ft ? zahl(Math.round(m2 * 10.7639)) + ' sq ft' : zahl(Math.round(m2 * 10) / 10) + ' m²';
function s3BodenLesen() { const d = s3D(), B = S3.blatt; return (B && B.raum && !S3.bodenAlle && d.bodenR && d.bodenR[B.raum]) || d.boden; }
function s3BodenZiel() { const d = s3D(), B = S3.blatt; if (S3.bodenAlle) { d.bodenR = {}; return d.boden; } if (B && B.raum && s3Geo(d).raeume.length > 1) { d.bodenR = d.bodenR || {}; return (d.bodenR[B.raum] = d.bodenR[B.raum] || Object.assign({}, d.boden)); } return d.boden; }
AKT.s3BodenWo = (dd) => { S3.bodenAlle = dd.w === 'alle'; s3BlattZeigen(); };
function s3Praes() {
  const v = S3.v, T = v.T, G = v.G, gr = Math.max(G.B, G.T, 3);
  v.r.domElement.style.touchAction = ''; v.cam.fov = 40; v.cam.userData.fovBasis = 40; v.cam.updateProjectionMatrix();
  const hoch = (v.box.clientHeight || 400) > (v.box.clientWidth || 360) * 1.1 ? 1.5 : 1.05;
  v.cam.position.set(gr * 0.15, (gr * 1.55 + 3) * hoch, gr * 0.62 * hoch);
  const ctl = v.ctl = new T.OrbitControls(v.cam, v.r.domElement); ctl.scrollDurch = true; ctl.target.set(0, 0, 0); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.44; ctl.minDistance = 2; ctl.maxDistance = gr * 5 + 8;
  if (!S3.raum || !G.raeume.find((r) => r.key === S3.raum)) S3.raum = (G.raeume.slice().sort((a, b) => b.flaeche - a.flaeche)[0] || {}).key;
  v.box.insertAdjacentHTML('beforeend', `<div class="s3-pins"></div><div class="s3-blicke"><button class="s3-pill an" data-akt="s3Blick" data-b="oben">Oben</button><button class="s3-pill" data-akt="s3Blick" data-b="schraeg">Schräg</button><button class="s3-pill" data-akt="s3Blick" data-b="ankunft">Ankunft</button></div>`);
  s3Pins(); s3Karte();
  const vec = new T.Vector3();
  v.tick = () => { if (v.flug) v.flug(); else ctl.update(); const box = v.box, w = box.clientWidth, h = box.clientHeight;
    box.querySelectorAll('.s3-pin').forEach((el) => { const r = G.raeume.find((x) => x.key === el.dataset.k); if (!r) return; vec.set(r.mitte[0], 0.4, r.mitte[1]).project(v.cam); const sicht = vec.z < 1 && Math.abs(vec.x) < 1.05 && Math.abs(vec.y) < 1.05; el.style.display = sicht ? '' : 'none'; el.style.transform = `translate(${((vec.x + 1) / 2 * w).toFixed(1)}px,${((1 - vec.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`; }); };
}
function s3Pins() { const v = S3.v, el = v && v.box.querySelector('.s3-pins'); if (!el) return; el.innerHTML = v.G.raeume.map((r) => `<button class="s3-pin ${r.key === S3.raum ? 'an' : ''}" data-akt="s3Pin" data-k="${r.key}" aria-label="${esc(r.name)}">${r.nr}</button>`).join(''); }
function s3RaumOeff(G, d, key) { let f = 0, t = 0; G.waende.forEach((w) => { if (w.raumA !== key && w.raumB !== key) return; (d.oeff[w.i] || []).forEach((o) => { const O = S3OEFF[o.typ] || {}; if (O.glas) f++; else if (O.geh) t++; }); }); return { f, t }; }
function s3Karte() {
  const v = S3.v, el = v && v.box.querySelector('.s3-rkarte'); if (!el) return; const G = v.G, d = v.d, p = v.p, r = G.raeume.find((x) => x.key === S3.raum) || G.raeume[0]; if (!r) return;
  const sum = G.raeume.reduce((s, x) => s + x.flaeche, 0), oe = s3RaumOeff(G, d, r.key), nr = String(r.nr).padStart(2, '0');
  el.innerHTML = `<button class="s3-rk-liste" data-akt="s3RaumListe">${S3.liste ? '× Schließen' : '← Räume'}</button>
    <div class="s3-rk-meta">${esc(p.name)} · ${G.raeume.length} ${G.raeume.length === 1 ? 'Raum' : 'Räume'} · ${s3Einheit(sum)}</div>
    ${S3.liste ? `<div class="s3-rk-alle">${G.raeume.map((x) => `<button data-akt="s3Pin" data-k="${x.key}" class="${x.key === r.key ? 'an' : ''}"><span>${String(x.nr).padStart(2, '0')}</span><b>${esc(x.name)}</b><em>${s3Einheit(x.flaeche)}</em></button>`).join('')}</div>`
    : `<div class="s3-rk-zeile"><span class="s3-rk-nr">${nr}</span><div><button class="s3-rk-name" data-akt="s3Umbenennen">${esc(r.name)} <small>${sym('stift')}</small></button><span class="s3-rk-info">${s3Einheit(r.flaeche)} · ${oe.f} ${oe.f === 1 ? 'Fenster' : 'Fenster'} · ${oe.t} ${oe.t === 1 ? 'Tür' : 'Türen'}${r.nass ? ' · Nassraum' : ''}</span></div></div>`}
    <div class="s3-rk-knoepfe"><button class="s3-rk-btn hell" data-akt="s3Modus" data-m="oben">Raum ansehen</button><button class="s3-rk-btn hell" data-akt="s3Hinein">Hineinlaufen</button><button class="s3-rk-btn" data-akt="s3RaumGestalten">Gestalten</button></div>`;
}
const s3Fliegen = (zielPos, zielBlick, ms, fertig) => { const v = S3.v, T = v.T, a = v.cam.position.clone(), b = new T.Vector3(...zielPos), ta = v.ctl ? v.ctl.target.clone() : new T.Vector3(), tb = new T.Vector3(...zielBlick), t0 = performance.now();
  v.flug = () => { let k = Math.min(1, (performance.now() - t0) / ms); k = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; v.cam.position.lerpVectors(a, b, k); const t = ta.clone().lerp(tb, k); v.cam.lookAt(t); if (v.ctl) v.ctl.target.copy(t); if (k >= 1) { v.flug = null; if (fertig) fertig(); } }; };
AKT.s3Pin = (dd) => { const v = S3.v; if (!v || !dd.k) return; S3.raum = dd.k; S3.liste = false; s3Pins(); s3Karte(); s3Leiste(); const r = v.G.raeume.find((x) => x.key === dd.k); if (!r || !v.ctl) return; const g = Math.max(2.5, Math.sqrt(r.flaeche)); s3Fliegen([r.mitte[0] + g * 0.15, g * 2.1 + 2.5, r.mitte[1] + g * 1.0], [r.mitte[0], 0, r.mitte[1]], 800); };
AKT.s3RaumListe = () => { S3.liste = !S3.liste; s3Karte(); };
AKT.s3Einheit = () => { S3.ft = !S3.ft; const b = S3.v && S3.v.box.querySelector('[data-akt="s3Einheit"]'); if (b) b.textContent = S3.ft ? 'sq ft' : 'm²'; s3Karte(); };
AKT.s3Blick = (dd, el) => { const v = S3.v; if (!v) return; const G = v.G, gr = Math.max(G.B, G.T, 3); v.box.querySelectorAll('[data-akt="s3Blick"]').forEach((b) => b.classList.toggle('an', b === el));
  if (dd.b === 'oben') s3Fliegen([gr * 0.15, gr * 2.2 + 3, gr * 0.9], [0, 0, 0], 900);
  else if (dd.b === 'schraeg') s3Fliegen([gr * 1.1, gr * 0.9 + 1.5, gr * 1.3], [0, 0.5, 0], 900);
  else { /* Ankunft: vor der ersten Tür in einer Außenwand */ let ziel = null; G.waende.forEach((w) => { if (ziel || !w.aussen) return; const o = (v.d.oeff[w.i] || []).find((x) => (S3OEFF[x.typ] || {}).geh); if (!o) return; const s = o.t * w.L, sg = w.innen === 'a' ? -1 : 1; ziel = { x: w.ax + w.ux * s, z: w.az + w.uz * s, nx: w.nx * sg, nz: w.nz * sg }; });
    if (!ziel) { toast('Noch keine Haustür – in „Gestalten“ eine Außenwand antippen und „＋ Tür“ wählen'); const w = G.waende.find((x) => x.aussen) || G.waende[0]; if (!w) return; const sg = w.innen === 'a' ? -1 : 1; ziel = { x: (w.ax + w.bx) / 2, z: (w.az + w.bz) / 2, nx: w.nx * sg, nz: w.nz * sg }; }
    s3Fliegen([ziel.x + ziel.nx * 5.5, 1.8, ziel.z + ziel.nz * 5.5], [ziel.x, 1.1, ziel.z], 1100); } };
AKT.s3Hinein = () => { const v = S3.v; if (!v) return; const r = v.G.raeume.find((x) => x.key === S3.raum) || v.G.raeume[0]; if (!r) return; const [px, pz, yaw] = s3Startpunkt(v.d, r.poly);
  s3Fliegen([px, 1.6, pz], [px - Math.sin(yaw) * 2, 1.45, pz - Math.cos(yaw) * 2], 1300, () => { S3.pos = { pid: v.p.id, px, pz, yaw }; S3.modus = 'laufen'; render(); }); };
AKT.s3RaumGestalten = () => { S3.modus = 'oben'; S3.kat = null; S3.blatt = { art: 'boden', raum: S3.raum }; render(); setTimeout(s3BlattZeigen, 60); };
AKT.s3Umbenennen = () => { S3.blatt = { art: 'name' }; s3BlattZeigen(); };
AKT.s3Name = (dd) => { const d = s3D(); (d.raumNamen = d.raumNamen || {})[S3.raum] = dd.n; S3.blatt = null; s3BlattZeigen(); speichern(); if (S3.v) { S3.v.G = s3Geo(d); s3Pins(); s3Karte(); } s3Info(s3P()); };
EIN.s3NameFrei = (val) => { S3.nameFrei = val; };
AKT.s3NameOk = () => { if (S3.nameFrei && S3.nameFrei.trim()) AKT.s3Name({ n: S3.nameFrei.trim().slice(0, 40) }); };
/* Namens-Blatt in das Gestalten-Blatt einhängen */
const s3BlattZeigenAlt = s3BlattZeigen;
s3BlattZeigen = function () { const B = S3.blatt, el = document.getElementById('s3-blatt');
  if (!B || B.art !== 'name' || !el) return s3BlattZeigenAlt();
  const G = s3Geo(s3D()), r = G.raeume.find((x) => x.key === S3.raum); S3.nameFrei = r ? r.name : '';
  el.innerHTML = `<div class="s3-griff"></div><div class="s3-kopf"><b>Raum ${r ? r.nr : ''} benennen</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
    <div class="s3-kats" style="flex-wrap:wrap">${S3NAMEN.map((n) => `<button class="chip ${r && r.name === n ? 'an' : ''}" data-akt="s3Name" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    <div class="zeile"><label class="feld" style="flex:1">Eigener Name<input value="${esc(S3.nameFrei)}" maxlength="40" data-ein="s3NameFrei" data-sofort="1"></label><button class="btn" data-akt="s3NameOk">OK</button></div>
    <p class="klein grau">Bad, WC, Küche und Hauswirtschaft gelten als Nassraum – die App warnt dann bei ungeeigneten Materialien.</p>`;
  el.classList.add('an'); };

const s3Glueh = (T, c) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(S3.hq ? 3.2 : 1), toneMapped: false });
/* ---------- Realistische Darstellung: Umgebungsverdeckung (SSAO), Lichtschein (Bloom), Filmlook ---------- */
let S3_NB = null;
function s3LadeRealistisch() { if (window.THREE && window.THREE.GTAOPass) return Promise.resolve(); if (S3_NB) return S3_NB; S3_NB = new Promise((ok, f) => { const s = document.createElement('script'); s.src = 'js/vendor/nachbearbeitung.min.js'; s.onload = ok; s.onerror = () => { S3_NB = null; f(); }; document.head.appendChild(s); }); return S3_NB; }
try { S3.hq = localStorage.getItem('j4d-s3-hq') !== '0'; } catch (e) { S3.hq = true; }
function s3Composer(v) {
  const T = v.T; if (!S3.hq || !T.EffectComposer || !T.GTAOPass) return;
  const w = v.box.clientWidth || 360, h = v.box.clientHeight || 420;
  try {
    v.cam.far = 90; v.cam.updateProjectionMatrix();
    const c = new T.EffectComposer(v.r); c.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); c.setSize(w, h);
    c.addPass(new T.RenderPass(v.sc, v.cam));
    const ao = new T.GTAOPass(v.sc, v.cam, w, h); ao.updateGtaoMaterial({ radius: S3.modus === 'laufen' ? 0.35 : 0.6, distanceExponent: 1.5, thickness: 1, scale: 1.2 }); ao.blendIntensity = 0.85; c.addPass(ao);
    const nacht = S3.modus === 'praes' || S3.abend;
    if (nacht && S3.modus !== 'praes') c.addPass(new T.UnrealBloomPass(new T.Vector2(w, h), 0.4, 0.35, 4.5)); // tagsüber kein Lichtschein – sonst wirkt der Raum milchig
    c.addPass(new T.OutputPass());
    v.composer = c;
  } catch (e) { console.warn('Nachbearbeitung aus', e); v.composer = null; }
}
AKT.s3Qualitaet = () => { S3.hq = !S3.hq; try { localStorage.setItem('j4d-s3-hq', S3.hq ? '1' : '0'); } catch (e) {} toast(S3.hq ? 'Realistisch: weiche Schatten in Ecken, Lichtschein, Filmlook' : 'Schnell: für ältere Handys'); render(); };

/* ---------- Realistisches KI-Foto (wie im Reel mit Higgsfield): heute teilen/kopieren, später automatisch über den Joum-Server ---------- */
const S3EN = { farbe: 'matte painted', zweifarbig: 'two-tone color-blocked paint', kalk: 'limewash plaster', lehm: 'clay plaster', stucco: 'Venetian polished plaster', mikro: 'microcement', beton: 'exposed concrete with tie holes', lamellen: 'wooden acoustic slat panels on black felt', hexfilz: 'hexagon felt acoustic tiles', filzquadrat: 'grooved acoustic felt panels', spaltholz: 'reclaimed split-wood cladding', nutfeder: 'vertical tongue-and-groove wood boards', fluted: 'fluted wood panels', welle: '3D wave plaster panels', diamant: '3D pyramid wall panels', kassette: 'English wainscoting with panel moulding up to 90 cm', boiserie: 'French boiserie wall moulding', ziegel: 'brick slips', naturstein: 'natural stone cladding', metro: 'beveled subway tiles', zellige: 'handmade zellige tiles', wandfliese: 'large 30x60 wall tiles', marmor: 'marble', glasbaustein: 'glass blocks', moos: 'preserved moss wall', t_streifen: 'striped wallpaper', t_damast: 'damask wallpaper', t_botanisch: 'botanical wallpaper', t_artdeco: 'art deco fan wallpaper', dielen: 'wide plank wood flooring', landhaus: 'long wide oak planks', fischgraet: 'herringbone parquet', chevron: 'chevron parquet', tafel: 'Versailles panel parquet', f6060: '60x60 porcelain tiles', f12060: 'large-format 120x60 porcelain tiles', sechseck: 'hexagon tiles', mosaik: 'mosaic tiles', schach: 'checkerboard tiles', zement: 'patterned encaustic cement tiles', travertin: 'travertine in Roman pattern', cotto: 'terracotta cotto tiles', terrazzo: 'terrazzo', mikroboden: 'seamless microcement', epoxid: 'seamless poured resin floor', kork: 'cork flooring', linoleum: 'linoleum', teppich: 'sisal carpet', holzdecke: 'wood panel ceiling', balken: 'exposed timber beams', stuck: 'crown moulding' };
const S3VORLAGEN = [
  ['katalog', 'Katalogfoto innen', 'Shot like a high-end interior design magazine photo, soft natural daylight from the windows, styled and tidy.'],
  ['abend', 'Abendstimmung', 'Evening mood: warm lamps switched on, dark blue dusk outside the windows, cozy atmosphere, subtle reflections.'],
  ['rohbau', 'Rohbau / im Bau', 'Show the same building as a realistic construction site in progress: bare concrete and brick walls, scaffolding, no furniture, workers equipment, overcast daylight.'],
  ['garten', 'Fertig mit Garten', 'Exterior view of the finished house with landscaped garden, lawn, paved driveway, plants and trees, blue sky with soft clouds.'],
  ['drohne', 'Drohnenfoto', 'Aerial drone photograph from 30 m height at a 45° angle, showing the house, roof, garden and neighbourhood, golden hour light.'],
  ['nacht', 'Nachtansicht außen', 'Exterior night photograph with warm interior lights glowing through the windows, garden path lights, starry dark sky.']
];
function s3Prompt(d, G) {
  const en = (sp) => (S3EN[sp.m] || 'painted') + ' (' + (sp.f || '') + ')';
  const r = G.raeume.find((x) => x.key === S3.raum) || G.raeume[0];
  const wand = r ? G.waende.filter((w) => w.raumA === r.key || w.raumB === r.key).map((w) => en(s3Seite(d, w.i, w.raumA === r.key ? 'a' : 'b'))) : G.waende.map((w) => en(s3Seite(d, w.i, w.innen)));
  const moebel = (d.moebel || []).map((m) => m.n).slice(0, 12).join(', ');
  const blick = S3.modus === 'praes' ? `Aerial cutaway view from above of a ${G.raeume.length}-room home, roof removed, at night, warm interior lighting, dark landscaped garden with path lights, cinematic real-estate presentation` : S3.modus === 'laufen' ? `Eye-level interior photograph (1.6 m camera height) of the ${r ? r.name : 'room'}` : 'Architectural interior photograph from above at an angle';
  const vl = S3VORLAGEN.find((x) => x[0] === S3.vorlage);
  return `Photorealistic architectural visualization. ${blick}. ${vl ? vl[2] : ''} Floor: ${en((r && d.bodenR && d.bodenR[r.key]) || d.boden)}. Walls: ${[...new Set(wand)].join('; ')}. Ceiling: ${en(d.decke)}, lighting: ${({ pendel: 'pendant lamp', spots: 'recessed spotlights', led: 'indirect LED cove light', keine: 'daylight only' })[d.decke.lampe] || 'pendant lamp'}. ${moebel ? 'Furniture: ' + moebel + '.' : ''} Keep the exact layout, proportions, camera angle, wall positions, doors and windows from the reference image. Realistic materials with fine texture, soft global illumination, natural shadows, high detail, 35 mm lens, no people, no text, no watermark.`;
}
AKT.s3KiFoto = () => { const v = S3.v; if (!v) return info('3D lädt noch.'); let bild = '';
  try { if (v.composer) v.composer.render(); else v.r.render(v.sc, v.cam); bild = v.r.domElement.toDataURL('image/jpeg', 0.9); } catch (e) {}
  S3.ki = { bild, text: s3Prompt(v.d, v.G) }; S3.blatt = { art: 'ki' }; s3BlattZeigen(); };
const s3BlattZeigenKi = s3BlattZeigen;
s3BlattZeigen = function () { const B = S3.blatt, el = document.getElementById('s3-blatt'); if (!B || B.art !== 'ki' || !el || !S3.ki) return s3BlattZeigenKi();
  el.innerHTML = `<div class="s3-griff"></div><div class="s3-kopf"><b>Realistisches KI-Foto</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
    ${S3.ki.bild ? `<img class="s3-ki-bild" alt="Aktuelle Ansicht" src="${S3.ki.bild}">` : ''}
    <p class="klein grau s3-lbl">Motiv wählen</p><div class="s3-kats" style="flex-wrap:wrap">${S3VORLAGEN.map(([k, n]) => `<button class="chip ${S3.vorlage === k ? 'an' : ''}" data-akt="s3Vorlage" data-k="${k}">${n}</button>`).join('')}</div>
    <p class="klein">So entsteht der Look aus dem Reel: Diese Ansicht ist die <b>Vorlage</b> (Grundriss, Blickwinkel, Maße), eine Bild-KI macht daraus ein fotoreales Bild – mit Video-KI auch eine Kamerafahrt.</p>
    <div class="zeile wrap"><button class="btn" data-akt="s3KiTeilen">Bild + Beschreibung teilen</button><button class="btn hell" data-akt="s3KiKopieren">Beschreibung kopieren</button><a class="btn hell" download="joum-ansicht.jpg" href="${S3.ki.bild}">Bild speichern</a></div>
    <details class="klein" style="margin-top:8px"><summary>Beschreibung für die KI (Englisch)</summary><p class="grau">${esc(S3.ki.text)}</p></details>
    <p class="klein grau">Heute: in eine KI-App deiner Wahl teilen (z. B. Higgsfield, Bild als Referenz + Text einfügen). Mit dem Joum-Server macht die App das später automatisch im Abo – ohne fremdes Konto.</p>`;
  el.classList.add('an'); };
AKT.s3KiKopieren = () => { try { navigator.clipboard.writeText(S3.ki.text).then(() => toast('Beschreibung kopiert')); } catch (e) { info(S3.ki.text); } };
AKT.s3KiTeilen = async () => { const k = S3.ki; if (!k) return; try { const blob = await (await fetch(k.bild)).blob(), datei = new File([blob], 'joum-ansicht.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei], text: k.text, title: 'Joum 4D – Vorlage für KI-Foto' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  AKT.s3KiKopieren(); toast('Teilen geht hier nicht – Beschreibung kopiert, Bild über „Bild speichern“'); };
HILFE.s3KiFoto = 'Macht aus der aktuellen 3D-Ansicht eine Vorlage für ein fotorealistisches KI-Bild – wie im Reel (Claude + Higgsfield).';
HILFE.s3Qualitaet = 'Realistisch: weiche Schatten in Ecken und unter Möbeln, Leuchten mit Lichtschein, Kino-Farblook. Auf älteren Handys „Schnell“ wählen.';

/* ---------- Video-Rundgang aufnehmen (kostenlos, im Gerät) ---------- */
AKT.s3Aufnahme = () => { const v = S3.v; if (!v) return;
  if (S3.aufnahme) { try { S3.aufnahme.stop(); } catch (e) {} return; }
  if (!window.MediaRecorder || !v.r.domElement.captureStream) return info('Video-Aufnahme geht in diesem Browser nicht – bitte Chrome verwenden.');
  if (S3.modus !== 'laufen') { S3.modus = 'laufen'; S3.aufnahmeNachStart = true; render(); return; }
  const typ = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '';
  let rec; try { rec = new MediaRecorder(v.r.domElement.captureStream(30), typ ? { mimeType: typ, videoBitsPerSecond: 6000000 } : {}); } catch (e) { return info('Video-Aufnahme konnte nicht starten.'); }
  const teile = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) teile.push(e.data); };
  rec.onstop = () => { S3.aufnahme = null; S3.tour = null; const b = document.querySelector('[data-akt="s3Aufnahme"]'); if (b) { b.classList.remove('rec'); b.textContent = '● Video'; }
    const blob = new Blob(teile, { type: (typ || 'video/webm').split(';')[0] }); if (!blob.size) return toast('Kein Video aufgenommen');
    if (S3.video && S3.video.url) URL.revokeObjectURL(S3.video.url); S3.video = { url: URL.createObjectURL(blob), blob, endung: /mp4/.test(typ) ? 'mp4' : 'webm' }; S3.blatt = { art: 'video' }; s3BlattZeigen(); };
  S3.aufnahme = rec; rec.start(500); const b = document.querySelector('[data-akt="s3Aufnahme"]'); if (b) { b.classList.add('rec'); b.textContent = '■ Stopp'; }
  toast('Aufnahme läuft – die Tour fährt durch alle Räume');
  AKT.s3Tour({}, null, () => setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, 500)); };
AKT.s3VideoTeilen = async () => { const x = S3.video; if (!x) return; const datei = new File([x.blob], 'rundgang.' + x.endung, { type: x.blob.type });
  try { if (navigator.canShare && navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei], title: 'Rundgang – Joum 4D Build' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  toast('Teilen geht hier nicht – „Speichern“ nutzen'); };

/* ---------- Blätter: Gestalten-Menü, Kosten, Video ---------- */
const s3BlattZeigenV = s3BlattZeigen;
s3BlattZeigen = function () { const B = S3.blatt, el = document.getElementById('s3-blatt'); if (!B || !el || !['gestalten', 'kosten', 'video'].includes(B.art)) return s3BlattZeigenV();
  const kopfX = (t) => `<div class="s3-griff"></div><div class="s3-kopf"><b>${t}</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>`;
  if (B.art === 'gestalten') { const G = s3Geo(s3D()), r = G.raeume.find((x) => x.key === S3.raum);
    el.innerHTML = kopfX('Gestalten' + (r ? ' · ' + esc(r.name) : '')) + `<div class="s3-gmenue">
      <button data-akt="s3GBoden"><b>Boden</b><span>Parkett, Fliesen, Terrazzo …</span></button>
      <button data-akt="s3GWand"><b>Wände</b><span>Farbe, Putz, Paneele, Tapete</span></button>
      <button data-akt="s3Flaeche" data-a="decke"><b>Decke & Licht</b><span>Holz, Balken, Spots, LED</span></button>
      <button data-akt="s3Stile"><b>Stil-Ideen</b><span>Ein Tipp – ganzer Raum</span></button>
      <button data-akt="s3MoebelNeu"><b>Möbel</b><span>Über 100 aus dem Katalog</span></button>
      <button data-akt="s3GWand" data-tuer="1"><b>Tür / Fenster</b><span>Wand antippen, dann einbauen</span></button></div>
      <p class="klein grau">Tipp: Du kannst auch direkt im 3D auf eine Wand, den Boden oder ein Möbel tippen.</p>`; }
  else if (B.art === 'kosten') { const i = document.getElementById('s3-info'); el.innerHTML = kopfX('Kosten & Hinweise') + (i ? i.innerHTML : ''); }
  else if (B.art === 'video' && S3.video) { el.innerHTML = kopfX('Dein Rundgang-Video') + `<video class="s3-video" src="${S3.video.url}" controls playsinline loop></video><div class="zeile wrap"><button class="btn" data-akt="s3VideoTeilen">Teilen</button><a class="btn hell" download="rundgang.${S3.video.endung}" href="${S3.video.url}">Speichern</a></div><p class="klein grau">Kostenlos im Handy aufgenommen – ohne KI-Video-Abo. Für Instagram/TikTok am besten im Hochformat aufnehmen.</p>`; }
  el.classList.add('an'); };
AKT.s3GBoden = () => { S3.kat = null; S3.blatt = { art: 'boden', raum: S3.raum }; s3BlattZeigen(); };
AKT.s3GWand = (dd) => { const d = s3D(), G = s3Geo(d), w = G.waende.filter((x) => x.raumA === S3.raum || x.raumB === S3.raum).sort((a, b) => b.L - a.L)[0] || G.waende[0]; if (!w) return; S3.kat = null; S3.blatt = { art: 'wand', i: w.i, seite: w.raumA === S3.raum ? 'a' : (w.raumB === S3.raum ? 'b' : w.innen), t: 0.5 }; s3BlattZeigen(); if (dd && dd.tuer) toast('Unten „＋ Tür“ oder „＋ Fenster“ – oder im 3D direkt auf die gewünschte Wandstelle tippen'); };

/* ---------- Echtes Umgebungslicht: HDRI-Panoramen (Poly Haven, CC0) – Spiegelungen, Licht, Himmel vor den Fenstern ---------- */
const S3HDR = {};
function s3HdrLaden(name) { if (!S3HDR[name]) S3HDR[name] = new Promise((ok, f) => { try { new THREE.EXRLoader().load('js/vendor/hdri/' + name + '.exr', (t) => { t.mapping = THREE.EquirectangularReflectionMapping; ok(t); }, undefined, f); } catch (e) { f(e); } }); return S3HDR[name]; }
/* auch für andere 3D-Ansichten: J4D_HDRI(renderer, 'apartment') → Umgebungs-Textur */
window.J4D_HDRI = (renderer, name) => s3HdrLaden(name || 'apartment').then((t) => { const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(t).texture; pm.dispose(); return env; });
function s3HdrStart(v) {
  if (!window.THREE || !THREE.EXRLoader) return;
  Promise.all(['apartment', 'park', 'night'].map(s3HdrLaden)).then(([ap, pa, ni]) => { if (S3.v !== v) return; const pm = new v.T.PMREMGenerator(v.r);
    v.hdr = { innen: pm.fromEquirectangular(ap).texture, himmel: pa, nacht: pm.fromEquirectangular(ni).texture, rohInnen: ap, rohNacht: ni }; pm.dispose(); s3Umgebung(v); }).catch(() => {});
}
function s3Umgebung(v) {
  const h = v && v.hdr; if (!h) return; const sc = v.sc, nacht = S3.modus === 'praes' || S3.abend;
  sc.environment = nacht ? h.nacht : h.innen; sc.environmentIntensity = nacht ? 0.3 : (S3.klar !== false ? 0.26 : 0.35); v.r.toneMappingExposure = nacht ? 0.82 : (S3.klar !== false ? 0.5 : 0.6);
  if (!nacht && S3.modus === 'laufen') { sc.background = h.himmel; sc.backgroundIntensity = 1; sc.backgroundBlurriness = 0.02; }
}

/* ---------- „Foto berechnen“: Pathtracer im Handy (kostenlos, kein Server) ---------- */
let S3_PT = null;
function s3PtLaden() { if (window.THREE && THREE.WebGLPathTracer) return Promise.resolve(); if (S3_PT) return S3_PT; S3_PT = new Promise((ok, f) => { const s = document.createElement('script'); s.src = 'js/vendor/pathtracer.min.js'; s.onload = ok; s.onerror = () => { S3_PT = null; f(); }; document.head.appendChild(s); }); return S3_PT; }
const S3_PT_ZIEL = 160;
AKT.s3Foto = () => { S3.blatt = { art: 'foto' }; s3BlattZeigen(); };
AKT.s3FotoRechnen = () => { const v = S3.v; if (!v) return; S3.blatt = null; s3BlattZeigen();
  const box = v.box; box.insertAdjacentHTML('beforeend', '<div class="s3-pt" id="s3-pt"><b>Foto wird berechnet …</b><span id="s3-pt-n">Lädt</span><div class="s3-pt-balken"><i id="s3-pt-b"></i></div><div class="zeile"><button class="s3-pill2 an" data-akt="s3FotoFertig">Jetzt fertig</button><button class="s3-pill2" data-akt="s3FotoAbbruch">Abbrechen</button></div><small>Licht wird wie bei einer echten Kamera berechnet. Je länger, desto weniger Körnung. Handy ruhig halten.</small></div>');
  s3PtLaden().then(() => { if (S3.v !== v) return; const T = v.T;
    const pt = new T.WebGLPathTracer(v.r); pt.tiles.set(2, 2); pt.minSamples = 1; pt.renderDelay = 0; pt.fadeDuration = 0; pt.bounces = 5; pt.filterGlossyFactor = 0.5; pt.renderScale = Math.min(1, 1.3 / (window.devicePixelRatio || 1)) || 0.75;
    v.cam.updateMatrixWorld(); v.ptEnv = v.sc.environment; const nacht = S3.modus === 'praes' || S3.abend; v.sc.environment = v.hdr ? (nacht ? v.hdr.rohNacht : v.hdr.rohInnen) : null; pt.setScene(v.sc, v.cam); v.pt = pt; const n = document.getElementById('s3-pt-n'); if (n) n.textContent = 'Durchgang 0 / ' + S3_PT_ZIEL;
  }).catch((e) => { console.warn(e); s3FotoEnde(); info('Die Foto-Berechnung konnte nicht starten. Tipp: „Realistisch“ eingeschaltet lassen und nochmal versuchen.'); });
};
function s3PtSchritt(v) { const pt = v.pt; pt.renderSample(); const s = Math.floor(pt.samples), n = document.getElementById('s3-pt-n'), b = document.getElementById('s3-pt-b');
  if (n) n.textContent = 'Durchgang ' + s + ' / ' + S3_PT_ZIEL; if (b) b.style.width = Math.min(100, s / S3_PT_ZIEL * 100) + '%';
  if (s >= S3_PT_ZIEL || v.ptFertig) { let url = ''; try { url = v.r.domElement.toDataURL('image/jpeg', 0.92); } catch (e) {} s3FotoEnde(); if (url) { S3.foto = url; S3.blatt = { art: 'fotoFertig' }; s3BlattZeigen(); } } }
function s3FotoEnde() { const v = S3.v; if (v && v.pt) { try { v.pt.dispose(); } catch (e) {} v.pt = null; v.ptFertig = false; } if (v && v.ptEnv !== undefined) { v.sc.environment = v.ptEnv; v.ptEnv = undefined; } const el = document.getElementById('s3-pt'); if (el) el.remove(); }
AKT.s3FotoFertig = () => { if (S3.v && S3.v.pt) S3.v.ptFertig = true; };
AKT.s3FotoAbbruch = () => s3FotoEnde();
AKT.s3FotoTeilen = async () => { if (!S3.foto) return; try { const blob = await (await fetch(S3.foto)).blob(), datei = new File([blob], 'joum-foto.jpg', { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei], title: 'Joum 4D – Raumfoto' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } toast('Teilen geht hier nicht – „Speichern“ nutzen'); };
const s3BlattZeigenF = s3BlattZeigen;
s3BlattZeigen = function () { const B = S3.blatt, el = document.getElementById('s3-blatt'); if (!B || !el || !['foto', 'fotoFertig'].includes(B.art)) return s3BlattZeigenF();
  const kopfX = (t) => `<div class="s3-griff"></div><div class="s3-kopf"><b>${t}</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>`;
  if (B.art === 'foto') el.innerHTML = kopfX('Foto von dieser Ansicht') + `<div class="s3-gmenue">
    <button data-akt="s3FotoRechnen"><b>Foto berechnen</b><span>Kostenlos im Handy, ca. 20–90 Sek. – echtes Licht, weiche Schatten</span></button>
    <button data-akt="s3KiFoto"><b>KI-Foto-Vorlage</b><span>Bild + Anweisung für Gratis-KI-Apps (Rohbau, Abend, Drohne …)</span></button></div>
    <p class="klein grau">Tipp: Erst den Blickwinkel einstellen (Rundgang oder Schnitt), dann berechnen.</p>`;
  else el.innerHTML = kopfX('Dein berechnetes Foto') + `<img class="s3-ki-bild" alt="Berechnetes Raumfoto" src="${S3.foto}"><div class="zeile wrap"><button class="btn" data-akt="s3FotoTeilen">Teilen</button><a class="btn hell" download="joum-foto.jpg" href="${S3.foto}">Speichern</a><button class="btn hell" data-akt="s3KiFoto">Als KI-Vorlage nutzen</button></div>`;
  el.classList.add('an'); };

AKT.s3Vorlage = (dd) => { S3.vorlage = S3.vorlage === dd.k ? null : dd.k; if (S3.ki && S3.v) S3.ki.text = s3Prompt(S3.v.d, S3.v.G); s3BlattZeigen(); };
EIN.s3Echt = (v, dd, el) => { try { localStorage.setItem('j4d-echt', el.checked ? '1' : '0'); } catch (e) {} if (typeof ECHT_CACHE !== 'undefined') s3Welt(); };
