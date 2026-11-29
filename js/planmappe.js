/* Joum 4D Build – Planmappe wie beim Architekten (in Code gezeichnet, ohne KI, kostenlos):
   1) möblierter Grundriss (Wandstärken, Türaufschläge, Fenster, Möbel-Symbole, Raumnamen + m², Garten, Maßstab, Nordpfeil)
   2) Explosions-Axonometrie (Bodenplatte, Wände, Möbel als Blöcke)
   3) Raumliste mit Flächen, Materialien und Kosten.  Drucken → „Als PDF speichern“ oder als Bild teilen. */
const PM = { k: 55 }; // Pixel je Meter im Blatt
function pmDaten(p) { const d = s3Daten(p), G = s3Geo(d); return { d, G }; }
function pmGrenzen(G, rand) { let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; G.waende.forEach((w) => { x1 = Math.min(x1, w.ax, w.bx); x2 = Math.max(x2, w.ax, w.bx); z1 = Math.min(z1, w.az, w.bz); z2 = Math.max(z2, w.az, w.bz); }); return { x1: x1 - rand, x2: x2 + rand, z1: z1 - rand, z2: z2 + rand }; }
/* Wände mit Öffnungen in Teilstücke zerlegen (wie im 3D) */
function pmWandTeile(d, w, H) {
  const oe = (d.oeff[w.i] || []).map((o) => { const O = S3OEFF[o.typ] || S3OEFF.tuer, b = Math.min(o.b / 100, w.L - 0.1), c = Math.max(b / 2 + 0.05, Math.min(w.L - b / 2 - 0.05, o.t * w.L)); return Object.assign({}, o, { O, s0: c - b / 2, s1: c + b / 2 }); }).sort((a, b) => a.s0 - b.s0);
  const voll = []; let pos = 0; oe.forEach((o) => { if (o.s0 > pos) voll.push([pos, o.s0]); pos = Math.max(pos, o.s1); }); if (pos < w.L) voll.push([pos, w.L]);
  return { voll, oe };
}
/* Möbel-Symbole von oben (lokal: Breite w × Tiefe d in Metern, Mitte 0/0, Vorderseite +z) */
function pmSymbol(m) {
  const w = m.w / 100 * PM.k, t = m.d / 100 * PM.k, x0 = -w / 2, y0 = -t / 2, n = m.n, L = 'stroke="#222" stroke-width="1" fill="#fff"', F = 'stroke="#222" stroke-width=".7" fill="none"';
  const r = (x, y, a, b, extra) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, a).toFixed(1)}" height="${Math.max(1, b).toFixed(1)}" ${extra || L}/>`;
  if (/Sofa|Couch/.test(n)) { const arm = Math.min(w * 0.12, 14), leh = t * 0.25; return r(x0, y0, w, t) + r(x0, y0, w, leh, F) + r(x0, y0, arm, t, F) + r(-x0 - arm, y0, arm, t, F) + [1, 2].map((i) => `<line x1="${(x0 + arm + (w - 2 * arm) * i / 3).toFixed(1)}" y1="${(y0 + leh).toFixed(1)}" x2="${(x0 + arm + (w - 2 * arm) * i / 3).toFixed(1)}" y2="${(-y0).toFixed(1)}" ${F}/>`).join(''); }
  if (/Sessel/.test(n)) { const arm = w * 0.18; return r(x0, y0, w, t) + r(x0, y0, w, t * 0.25, F) + r(x0, y0, arm, t, F) + r(-x0 - arm, y0, arm, t, F); }
  if (/Bett|Hochbett|Etagenbett/.test(n)) { const kissen = Math.min(t * 0.18, 14), k2 = w > 1.2 * PM.k ? 2 : 1; let s = r(x0, y0, w, t); for (let i = 0; i < k2; i++) s += r(x0 + 4 + i * (w - 8) / k2, y0 + 4, (w - 8) / k2 - 4, kissen, F); s += `<path d="M${x0.toFixed(1)},${(y0 + t * 0.35).toFixed(1)} H${(-x0).toFixed(1)} M${(-x0 - w * 0.35).toFixed(1)},${(y0 + t * 0.35).toFixed(1)} L${(-x0).toFixed(1)},${(y0 + t * 0.55).toFixed(1)}" ${F}/>`; return s; }
  if (/Esstisch|Tisch|Schreibtisch/.test(n) && !/Nachttisch|Couchtisch|Beistell/.test(n)) { let s = r(x0, y0, w, t); if (/Esstisch/.test(n)) { const nS = Math.max(1, Math.round(w / (0.6 * PM.k))); for (let i = 0; i < nS; i++) { const cx = x0 + (i + 0.5) * w / nS; s += r(cx - 9, y0 - 16, 18, 13, F) + r(cx - 9, -y0 + 3, 18, 13, F); } } else if (/Schreibtisch/.test(n)) s += `<circle cx="0" cy="${(-y0 + 12).toFixed(1)}" r="9" ${F}/>`; return s; }
  if (/[Ss]chrank|Ankleide|Garderobe/.test(n)) { const z = Math.max(2, Math.round(w / 12)); let p = `M${x0},${y0 + 3}`; for (let i = 1; i <= z; i++) p += ` L${(x0 + i * w / z).toFixed(1)},${(i % 2 ? -y0 - 3 : y0 + 3).toFixed(1)}`; return r(x0, y0, w, t) + `<path d="${p}" ${F}/>`; }
  if (/Kleiderstange|Hängeregal|Regal/.test(n)) return r(x0, y0, w, t) + `<line x1="${x0}" y1="0" x2="${-x0}" y2="0" ${F}/>`;
  if (/WC|Toilette/.test(n)) return r(x0 + w * 0.15, y0, w * 0.7, t * 0.3) + `<ellipse cx="0" cy="${(y0 + t * 0.62).toFixed(1)}" rx="${(w * 0.34).toFixed(1)}" ry="${(t * 0.33).toFixed(1)}" ${L}/>`;
  if (/Badewanne/.test(n)) return r(x0, y0, w, t) + `<rect x="${(x0 + 5).toFixed(1)}" y="${(y0 + 5).toFixed(1)}" width="${(w - 10).toFixed(1)}" height="${(t - 10).toFixed(1)}" rx="${(t / 3).toFixed(1)}" ${F}/>`;
  if (/Dusche/.test(n)) return r(x0, y0, w, t) + `<path d="M${x0},${y0} L${-x0},${-y0} M${-x0},${y0} L${x0},${-y0}" ${F}/>`;
  if (/Waschtisch|Waschbecken|Spüle/.test(n)) return r(x0, y0, w, t) + `<ellipse cx="0" cy="0" rx="${(Math.min(w, t) * 0.32).toFixed(1)}" ry="${(t * 0.28).toFixed(1)}" ${F}/>`;
  if (/Herd|Kochfeld|Kochinsel/.test(n)) return r(x0, y0, w, t) + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${(a * w * 0.2).toFixed(1)}" cy="${(b * t * 0.2).toFixed(1)}" r="${(Math.min(w, t) * 0.13).toFixed(1)}" ${F}/>`).join('');
  if (/Küche|Küchenzeile|Arbeitsplatte|Insel/.test(n)) return r(x0, y0, w, t) + `<line x1="${x0}" y1="${(y0 + t * 0.15).toFixed(1)}" x2="${-x0}" y2="${(y0 + t * 0.15).toFixed(1)}" ${F}/>`;
  if (/Pflanze|Baum/.test(n)) { const rr = Math.max(6, Math.min(w, t) / 2); return `<circle r="${rr.toFixed(1)}" fill="#eef2ea" stroke="#556" stroke-width=".7"/>` + [0, 1, 2, 3, 4].map((i) => `<path d="M0,0 L${(Math.cos(i * 1.26) * rr).toFixed(1)},${(Math.sin(i * 1.26) * rr).toFixed(1)}" ${F}/>`).join(''); }
  if (/Teppich/.test(n)) return r(x0, y0, w, t, 'stroke="#999" stroke-width=".6" fill="#f1ede6"');
  if (/Fernseher|TV/.test(n)) return r(x0, y0, w, Math.max(3, t), 'fill="#333"');
  return r(x0, y0, w, t);
}
/* Baum mit Wolken-Umriss (wie Architektenpläne) */
function pmBaum(x, y, rr, z) { const pts = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, q = rr * (0.85 + ((Math.sin(i * 7.3 + z) + 1) / 2) * 0.2); pts.push((x + Math.cos(a) * q).toFixed(1) + ',' + (y + Math.sin(a) * q).toFixed(1)); } return `<polygon points="${pts.join(' ')}" fill="#e7ebe3" stroke="#b6bfb0" stroke-width="1"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5" fill="#556"/>`; }
function pmGrundriss(p) {
  const { d, G } = pmDaten(p), H = d.H / 100, B = pmGrenzen(G, 2.4), k = PM.k, W = (B.x2 - B.x1) * k, Hh = (B.z2 - B.z1) * k, X = (x) => (x - B.x1) * k, Y = (z) => (z - B.z1) * k, t = 0.14 * k;
  let s = `<rect width="${W.toFixed(0)}" height="${Hh.toFixed(0)}" fill="#f7f5f0"/>`;
  // Garten: Bäume außerhalb des Hauses
  const H0 = pmGrenzen(G, 0); const baeume = [[H0.x1 - 1.4, H0.z1 - 1.2], [(H0.x1 + H0.x2) / 2, H0.z1 - 1.5], [H0.x2 + 1.3, H0.z1 - 1.1], [H0.x1 - 1.5, H0.z2 + 1.3], [H0.x2 + 1.4, H0.z2 + 1.2]];
  baeume.forEach(([x, z], i) => { s += pmBaum(X(x), Y(z), 0.95 * k, i * 2.1); });
  // Räume leicht getönt + Namen
  G.raeume.forEach((r) => { s += `<polygon points="${r.poly.map(([x, z]) => X(x).toFixed(1) + ',' + Y(z).toFixed(1)).join(' ')}" fill="${r.nass ? '#f1f4f6' : '#fbfaf7'}"/>`; });
  // Möbel
  (d.moebel || []).forEach((m) => { s += `<g transform="translate(${X(m.x).toFixed(1)},${Y(m.z).toFixed(1)}) rotate(${(m.rot || 0).toFixed(0)})">${pmSymbol(m)}</g>`; });
  // Wände, Fenster, Türen
  G.waende.forEach((w) => { const { voll, oe } = pmWandTeile(d, w, H), ang = Math.atan2(w.uz, w.ux) * 180 / Math.PI;
    const g = (inhalt) => `<g transform="translate(${X(w.ax).toFixed(1)},${Y(w.az).toFixed(1)}) rotate(${ang.toFixed(2)})">${inhalt}</g>`;
    let z = ''; voll.forEach(([a, b], i) => { const ex0 = i === 0 && a === 0 ? t / 2 : 0, ex1 = b >= w.L - 0.001 ? t / 2 : 0; z += `<rect x="${(a * k - ex0).toFixed(1)}" y="${(-t / 2).toFixed(1)}" width="${((b - a) * k + ex0 + ex1).toFixed(1)}" height="${t.toFixed(1)}" fill="#151515"/>`; });
    oe.forEach((o) => { const a = o.s0 * k, b = o.s1 * k, bw = b - a;
      if (o.O.glas) z += `<rect x="${a.toFixed(1)}" y="${(-t / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${t.toFixed(1)}" fill="#fff" stroke="#151515" stroke-width="1"/><line x1="${a.toFixed(1)}" y1="0" x2="${b.toFixed(1)}" y2="0" stroke="#151515" stroke-width=".8"/>` + (o.O.geh ? `<path d="M${a.toFixed(1)},${(t / 2).toFixed(1)} L${(a + bw / 2).toFixed(1)},${(t / 2 + 4).toFixed(1)}" stroke="#151515" stroke-width=".8"/>` : '');
      else if (o.typ === 'tuer') { const sg = o.auf === 'b' ? -1 : 1, yy = sg * t / 2; z += `<line x1="${a.toFixed(1)}" y1="${yy.toFixed(1)}" x2="${a.toFixed(1)}" y2="${(yy + sg * bw).toFixed(1)}" stroke="#151515" stroke-width="1.4"/><path d="M${a.toFixed(1)},${(yy + sg * bw).toFixed(1)} A${bw.toFixed(1)},${bw.toFixed(1)} 0 0 ${sg > 0 ? 0 : 1} ${b.toFixed(1)},${yy.toFixed(1)}" fill="none" stroke="#151515" stroke-width=".7"/>`; }
      else if (o.typ === 'schiebe') z += `<line x1="${(a - bw * 0.5).toFixed(1)}" y1="${(t / 2 + 2).toFixed(1)}" x2="${(b - bw * 0.5).toFixed(1)}" y2="${(t / 2 + 2).toFixed(1)}" stroke="#151515" stroke-width="2"/>`;
    });
    s += g(z); });
  // Raumbeschriftung
  G.raeume.forEach((r) => { const [mx, mz] = r.mitte; s += `<text x="${X(mx).toFixed(1)}" y="${Y(mz).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" letter-spacing=".6" fill="#222">${esc(r.name.toUpperCase())}</text><text x="${X(mx).toFixed(1)}" y="${(Y(mz) + 12).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8.5" fill="#666">${zahl(Math.round(r.flaeche * 100) / 100)} m²</text>`; });
  // Außenmaße
  const mL = (x1, y1, x2, y2, txt, vert) => `<g stroke="#555" stroke-width=".7"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line x1="${x1 - (vert ? 4 : 0)}" y1="${y1 - (vert ? 0 : 4)}" x2="${x1 + (vert ? 4 : 0)}" y2="${y1 + (vert ? 0 : 4)}"/><line x1="${x2 - (vert ? 4 : 0)}" y1="${y2 - (vert ? 0 : 4)}" x2="${x2 + (vert ? 4 : 0)}" y2="${y2 + (vert ? 0 : 4)}"/></g><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - (vert ? 0 : 4)}" font-family="system-ui,sans-serif" font-size="9" fill="#444" text-anchor="middle" ${vert ? `transform="rotate(-90 ${(x1 + x2) / 2 - 4} ${(y1 + y2) / 2})"` : ''}>${txt}</text>`;
  s += mL(X(H0.x1), Y(H0.z1) - 0.45 * k, X(H0.x2), Y(H0.z1) - 0.45 * k, zahl(Math.round((H0.x2 - H0.x1) * 100) / 100) + ' m');
  s += mL(X(H0.x1) - 0.45 * k, Y(H0.z1), X(H0.x1) - 0.45 * k, Y(H0.z2), zahl(Math.round((H0.z2 - H0.z1) * 100) / 100) + ' m', true);
  // Maßstab + Nordpfeil + Titel
  const sx = 16, sy = Hh - 18; s += `<g font-family="system-ui,sans-serif" font-size="8" fill="#333"><rect x="${sx}" y="${sy}" width="${k}" height="4" fill="#111"/><rect x="${sx + k}" y="${sy}" width="${k}" height="4" fill="#fff" stroke="#111" stroke-width=".6"/><rect x="${sx + 2 * k}" y="${sy}" width="${3 * k}" height="4" fill="#111"/><text x="${sx}" y="${sy - 3}">0</text><text x="${sx + k}" y="${sy - 3}">1</text><text x="${sx + 2 * k}" y="${sy - 3}">2</text><text x="${sx + 5 * k - 4}" y="${sy - 3}">5 m</text></g>`;
  s += `<g transform="translate(${W - 28},${Hh - 26})"><circle r="13" fill="none" stroke="#111" stroke-width=".8"/><path d="M0,-11 L5,6 L0,2 L-5,6 Z" fill="#111"/><text y="-15" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8" font-weight="700">N</text></g>`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(0)} ${Hh.toFixed(0)}" class="pm-svg">${s}</svg>`, W, H: Hh };
}
/* Explosions-Axonometrie: Bodenplatte unten, darüber Wände + Möbel-Blöcke (isometrisch) */
function pmAxo(p) {
  const { d, G } = pmDaten(p), H = d.H / 100, k = 34, c = Math.cos(Math.PI / 6), sn = Math.sin(Math.PI / 6);
  const P = (x, y, z) => [(x - z) * c * k, ((x + z) * sn - y) * k];
  let pts = []; G.waende.forEach((w) => pts.push(P(w.ax, 0, w.az), P(w.bx, 0, w.bz), P(w.ax, H, w.az), P(w.ax, -3.6, w.az)));
  const minX = Math.min(...pts.map((q) => q[0])) - 30, maxX = Math.max(...pts.map((q) => q[0])) + 30, minY = Math.min(...pts.map((q) => q[1])) - 40, maxY = Math.max(...pts.map((q) => q[1])) + 30;
  const poly = (arr, f, st) => `<polygon points="${arr.map((q) => (q[0] - minX).toFixed(1) + ',' + (q[1] - minY).toFixed(1)).join(' ')}" fill="${f}" stroke="${st || '#333'}" stroke-width=".7" stroke-linejoin="round"/>`;
  let s = '';
  // Bodenplatte (abgesenkt) + Räume
  const dy = -3.6; G.raeume.forEach((r) => { s += poly(r.poly.map(([x, z]) => P(x, dy, z)), r.nass ? '#dfe7ea' : '#e9dfcf'); });
  G.raeume.forEach((r) => { const [mx, mz] = r.mitte, q = P(mx, dy, mz); s += `<text x="${(q[0] - minX).toFixed(1)}" y="${(q[1] - minY + 3).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="7.5" fill="#555">${esc(r.name)}</text>`; });
  // Führungslinien von den Ecken
  G.waende.forEach((w) => { const a = P(w.ax, dy, w.az), b = P(w.ax, 0, w.az); s += `<line x1="${(a[0] - minX).toFixed(1)}" y1="${(a[1] - minY).toFixed(1)}" x2="${(b[0] - minX).toFixed(1)}" y2="${(b[1] - minY).toFixed(1)}" stroke="#999" stroke-width=".5" stroke-dasharray="3 3"/>`; });
  // Wände + Möbel als Quader, nach Tiefe sortiert
  const quader = [];
  G.waende.forEach((w) => { const t = 0.07; quader.push({ tiefe: (w.ax + w.bx) / 2 + (w.az + w.bz) / 2, ecken: [[w.ax + w.nx * t, w.az + w.nz * t], [w.bx + w.nx * t, w.bz + w.nz * t], [w.bx - w.nx * t, w.bz - w.nz * t], [w.ax - w.nx * t, w.az - w.nz * t]], h: H, farbe: '#f4f2ee' }); });
  (d.moebel || []).forEach((m) => { const a = (m.rot || 0) * Math.PI / 180, hw = m.w / 200, hd = m.d / 200, ca = Math.cos(a), sa = Math.sin(a); const e = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, z]) => [m.x + x * ca - z * sa, m.z + x * sa + z * ca]); quader.push({ tiefe: m.x + m.z, ecken: e, h: Math.min(H, m.h / 100), farbe: '#c9b79c' }); });
  quader.sort((a, b) => a.tiefe - b.tiefe).forEach((q) => { const e = q.ecken; for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4]; const nrm = (b[0] - a[0]) * 1 - (b[1] - a[1]) * -1; if ((a[1] - b[1]) + (b[0] - a[0]) < 0) continue; s += poly([P(a[0], 0, a[1]), P(b[0], 0, b[1]), P(b[0], q.h, b[1]), P(a[0], q.h, a[1])], i % 2 ? farbVar(q.farbe, -0.08) : farbVar(q.farbe, -0.16)); } s += poly(e.map(([x, z]) => P(x, q.h, z)), q.farbe === '#f4f2ee' ? '#2b2b2b' : q.farbe); });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" class="pm-svg"><rect width="100%" height="100%" fill="#fff"/>${s}</svg>`;
}
function pmRaumliste(p) {
  const { d, G } = pmDaten(p); const sum = G.raeume.reduce((a, r) => a + r.flaeche, 0);
  return `<table class="pm-tab"><tr><th>Nr.</th><th>Raum</th><th>Fläche</th><th>Boden</th><th>Wände</th></tr>${G.raeume.map((r) => { const b = S3M[((d.bodenR && d.bodenR[r.key]) || d.boden).m], w = G.waende.find((x) => x.raumA === r.key || x.raumB === r.key), wm = w ? S3M[s3Seite(d, w.i, w.raumA === r.key ? 'a' : 'b').m] : null; return `<tr><td>${String(r.nr).padStart(2, '0')}</td><td>${esc(r.name)}</td><td>${zahl(Math.round(r.flaeche * 100) / 100)} m²</td><td>${esc(b ? b.n : '')}</td><td>${esc(wm ? wm.n : '')}</td></tr>`; }).join('')}<tr><td></td><td><b>Gesamt</b></td><td><b>${zahl(Math.round(sum * 100) / 100)} m²</b></td><td colspan="2">Raumhöhe ${zahl(d.H / 100)} m</td></tr></table>`;
}
route('planmappe', (id) => {
  const p = projekt(id); if (!p) return kopf('Kein Projekt', '', '#/projekte');
  const gr = pmGrundriss(p), heute = new Date().toLocaleDateString('de-DE');
  const blatt = (nr, titel, inhalt) => `<section class="pm-blatt"><div class="pm-inhalt">${inhalt}</div><div class="pm-fuss"><b>${titel}</b><span>${esc(p.name || 'Projekt')} · ${heute}</span><span>Blatt ${nr}/4 · Joum 4D Build</span></div></section>`;
  return kopf('Planmappe', p.name, '#/skizze3d/' + id) + `<div class="inhalt pm">
    <div class="zeile wrap pm-knoepfe"><button class="btn" data-akt="pmDrucken">Drucken / als PDF</button><button class="btn hell" data-akt="pmBild" data-id="${id}">Grundriss als Bild teilen</button><a class="btn hell" href="#/skizze3d/${id}">Zurück ins 3D</a></div>
    <p class="klein grau pm-knoepfe">In Code gezeichnet – ohne KI, kostenlos. Möbel und Materialien kommen aus deinem 3D-Modell.</p>
    ${blatt(1, 'Grundriss · möbliert', gr.svg)}
    ${blatt(2, 'Explosions-Axonometrie', pmAxo(p))}
    ${blatt(3, 'Raumliste & Materialien', pmRaumliste(p))}
    ${typeof heizlastHtml === 'function' ? blatt(4, 'Heizlast-Überschlag', heizlastHtml(p, true)) : ''}
  </div>`;
});
AKT.pmDrucken = () => window.print();
AKT.pmBild = (dd) => { const p = projekt(dd.id); if (!p) return; const gr = pmGrundriss(p), img = new Image(), sk = 2;
  img.onload = () => { const c = document.createElement('canvas'); c.width = gr.W * sk; c.height = gr.H * sk; const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(async (blob) => { const datei = new File([blob], 'grundriss.png', { type: 'image/png' }); try { if (navigator.canShare && navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei], title: 'Grundriss – ' + (p.name || '') }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'grundriss.png'; a.click(); }, 'image/png'); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(gr.svg); };
AKT.s3Plaene = () => { geh('#/planmappe/' + S3.pid); };
