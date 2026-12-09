/* Joum 4D Build – neuer, einfacher Aufbau (wie Immobilien-Websites):
   Start = „Meine Projekte“ + „Neues Projekt“ + Beispiel-Galerie. Jedes Projekt öffnet direkt im Vollbild-3D.
   Nach der Skizze führt die App Raum für Raum: Raumtyp, Stil, Designer-Ideen (Wisch-Karten) – Möbel stehen sofort im 3D.
   Alles andere (Bauamt, Finanzen, Treppe, Bauteile …) liegt unter „Mehr“. */

/* ---------- Raumtyp aus dem Namen ---------- */
const NU_TYPEN = [[/Wohnen|Wohnzimmer|Living/, 'wohnzimmer'], [/Ess/, 'esszimmer'], [/Küche|Kitchen/, 'kueche'], [/Gäste-WC|WC/, 'gaestewc'], [/Bad|Dusche/, 'bad'], [/Kinder/, 'kinderzimmer'], [/Gästezimmer/, 'gaestezimmer'], [/Schlaf|Bedroom/, 'schlafzimmer'], [/Arbeit|Büro/, 'buero'], [/Ankleide/, 'ankleide'], [/Flur|Diele/, 'flur'], [/Fitness/, 'fitness'], [/Hauswirtschaft|Wasch/, 'waschraum'], [/Abstell/, 'abstellraum'], [/Garage/, 'garage'], [/Wintergarten/, 'wintergarten']];
function nuTyp(name) { const t = NU_TYPEN.find(([re]) => re.test(name || '')); return t ? t[1] : 'wohnzimmer'; }
const NU_TYP_NAMEN = [['wohnzimmer', 'Wohnzimmer'], ['esszimmer', 'Esszimmer'], ['kueche', 'Küche'], ['schlafzimmer', 'Schlafzimmer'], ['kinderzimmer', 'Kinderzimmer'], ['gaestezimmer', 'Gästezimmer'], ['buero', 'Arbeitszimmer'], ['bad', 'Bad'], ['gaestewc', 'Gäste-WC'], ['ankleide', 'Ankleide'], ['flur', 'Flur'], ['waschraum', 'Hauswirtschaft'], ['fitness', 'Fitnessraum'], ['abstellraum', 'Abstellraum'], ['garage', 'Garage'], ['wintergarten', 'Wintergarten']];

/* ---------- Raum automatisch einrichten (Designer-Ideen aus dem Studio → Möbel im 3D) ---------- */
function nuRaumRahmen(d, G, r) {
  let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; r.poly.forEach(([x, z]) => { x1 = Math.min(x1, x); x2 = Math.max(x2, x); z1 = Math.min(z1, z); z2 = Math.max(z2, z); });
  const t = 0.07; x1 += t; z1 += t; x2 -= t; z2 -= t;
  // Tür dieses Raums finden → Seite (0 links, 1 oben, 2 rechts, 3 unten im Studio-Sinn: Tür links = 0)
  let seite = 0, best = 1e9;
  G.waende.forEach((w) => { if (w.raumA !== r.key && w.raumB !== r.key) return; (d.oeff[w.i] || []).forEach((o) => { if (!(S3OEFF[o.typ] || {}).geh) return; const px = w.ax + w.ux * o.t * w.L, pz = w.az + w.uz * o.t * w.L; const ds = [[Math.abs(px - x1), 0], [Math.abs(pz - z1), 1], [Math.abs(px - x2), 2], [Math.abs(pz - z2), 3]].sort((a, b) => a[0] - b[0])[0]; if (ds[0] < best) { best = ds[0]; seite = ds[1]; } }); });
  return { x1, z1, B: (x2 - x1) * 100, T: (z2 - z1) * 100, seite };
}
function nuStudioObj(typ, B, T, stil) {
  const basis = JSON.parse(JSON.stringify(entwurf(typ)));
  return Object.assign(basis, { id: 'nu_' + typ, breite: Math.round(B), tiefe: Math.round(T), stil: stil || 'hell', plan: [], los: {}, entwurf: true, fenster: false, fensterPos: undefined });
}
/* Studio-Koordinaten (Tür links) → Raum drehen je nach Türseite */
function nuDrehen(e, R) {
  const f = fussabdruck(e), cx = f.x + f.w / 2, cy = f.y + f.h / 2, Bs = R.seite % 2 ? R.T : R.B, Ts = R.seite % 2 ? R.B : R.T;
  const p = [[cx, cy], [Ts - cy, cx], [Bs - cx, Ts - cy], [cy, Bs - cx]][R.seite];
  return { x: R.x1 + p[0] / 100, z: R.z1 + p[1] / 100, rot: (((e.rot || 0) + R.seite * 90) % 360 + 360) % 360 };
}
function nuVarianten(p, key, typ, stil) {
  const d = s3Daten(p), G = s3Geo(d), r = G.raeume.find((x) => x.key === key); if (!r) return { vs: [], R: null };
  const R = nuRaumRahmen(d, G, r), sw = R.seite % 2; const o = nuStudioObj(typ, sw ? R.T : R.B, sw ? R.B : R.T, stil);
  let erg = { vs: [] }; try { erg = studioVarianten(o); } catch (e) { console.warn(e); }
  return { vs: erg.vs || [], R, nicht: erg.nicht || [] };
}
// Ersatz, wenn keine Designer-Variante in den Raum passt (kleine/verwinkelte Räume): schlichte Grundausstattung statt leerem Raum.
// Studio-Koordinaten in cm: Tür links (x = 0), Rückwand bei y = T; rot 0 = Front zeigt nach +y
function nuGrundausstattung(typ, B, T) {
  const L = [], add = (n, g, w, d, h, x, y, rot) => { if (x < 0 || y < 0 || x + (rot % 180 ? d : w) > B + 1 || y + (rot % 180 ? w : d) > T + 1) return; L.push({ n, g, w, d, h, x: Math.round(x), y: Math.round(y), rot: rot || 0 }); };
  if (/wohn/.test(typ)) { const sw = B >= 280 ? 210 : B >= 220 ? 180 : 150, x0 = Math.max(60, (B - sw) / 2 + 20);
    add('Teppich', 'Deko', Math.min(200, B - 80), 140, 1, (B - Math.min(200, B - 80)) / 2 + 20, T - 240, 0);
    add(sw >= 180 ? 'Sofa 3-Sitzer' : 'Sofa 2-Sitzer', 'Möbel', sw, 90, 85, x0, T - 95, 180);
    if (T >= 300) add('Couchtisch', 'Möbel', 100, 60, 40, (B - 100) / 2 + 20, T - 200, 0);
    add('TV-Lowboard', 'Möbel', Math.min(160, B - 120), 40, 50, (B - Math.min(160, B - 120)) / 2 + 20, 5, 0);
    add('Pflanze groß', 'Deko', 50, 50, 150, B - 55, 5, 0); add('Stehleuchte', 'Deko', 40, 40, 160, B - 45, T - 50, 0); }
  else if (/winter|garten/.test(typ)) { add('Sessel', 'Möbel', 80, 80, 80, B / 2 - 90, T / 2 - 40, 0); add('Sessel', 'Möbel', 80, 80, 80, B / 2 + 10, T / 2 - 40, 0); add('Beistelltisch', 'Möbel', 50, 50, 50, B / 2 - 25, T / 2 + 50, 0); add('Pflanze groß', 'Deko', 50, 50, 150, B - 55, 5, 0); add('Pflanze groß', 'Deko', 50, 50, 150, B - 55, T - 55, 0); }
  else if (/ess/.test(typ)) { add('Esstisch', 'Möbel', 160, 90, 75, (B - 160) / 2 + 20, (T - 90) / 2, 0); add('Pflanze groß', 'Deko', 50, 50, 150, B - 55, 5, 0); }
  else { add('Teppich', 'Deko', Math.min(160, B - 80), 120, 1, (B - Math.min(160, B - 80)) / 2 + 20, (T - 120) / 2, 0); add('Pflanze groß', 'Deko', 50, 50, 150, B - 55, 5, 0); }
  return L;
}
function nuEinrichten(p, key, idx, typ, stil) {
  const d = s3Daten(p); d.einr = d.einr || {}; typ = typ || (d.einr[key] && d.einr[key].typ) || nuTyp((s3Geo(d).raeume.find((x) => x.key === key) || {}).name); stil = stil || d.stil || 'hell';
  let { vs, R } = nuVarianten(p, key, typ, stil); if (!vs.length && R) { const B = R.seite % 2 ? R.T : R.B, T = R.seite % 2 ? R.B : R.T, plan = nuGrundausstattung(typ, B, T); if (plan.length) vs = [{ titel: 'Grundausstattung', plan }]; } if (!vs.length) return false; const v = vs[Math.min(idx || 0, vs.length - 1)];
  d.moebel = (d.moebel || []).filter((m) => m.raum !== key);
  v.plan.forEach((e) => { if (ebene(e.n) === 'decke' || /Rauchmelder|Deckenleuchte|Indirektes Licht|LED-Profil|Lüfter|Spots/.test(e.n)) return; const q = nuDrehen(e, R); d.moebel.push({ id: uid(), n: e.n, g: e.g, w: e.w, d: e.d, h: e.h, x: Math.round(q.x * 100) / 100, z: Math.round(q.z * 100) / 100, rot: q.rot, raum: key }); });
  d.einr[key] = { typ, idx: Math.min(idx || 0, vs.length - 1), titel: v.titel };
  return true;
}
function nuAllesEinrichten(p) { const d = s3Daten(p), G = s3Geo(d); G.raeume.forEach((r) => { if (!(d.einr && d.einr[r.key])) nuEinrichten(p, r.key, 0); }); }

/* ---------- Ideen-Karten im 3D (über der Raumleiste) ---------- */
AKT.s3Ideen = () => { S3.ideen = !S3.ideen; nuIdeenZeigen(); };
function nuIdeenZeigen() {
  const box = document.getElementById('s3-ideen'), p = projekt(S3.pid); if (!box || !p) return;
  const voll = document.querySelector('.s3-voll'); if (voll) voll.classList.toggle('ideen-an', !!S3.ideen); // Steuerkreuz rutscht über die Karten
  if (!S3.ideen) { box.innerHTML = ''; box.hidden = true; return; }
  const d = s3Daten(p), key = S3.raum, ei = (d.einr && d.einr[key]) || {}, r = s3Geo(d).raeume.find((x) => x.key === key); const typ = ei.typ || nuTyp(r && r.name), stil = d.stil || 'hell';
  const { vs, nicht } = nuVarianten(p, key, typ, stil);
  box.hidden = false;
  box.innerHTML = `<div class="nu-ideen-kopf"><select data-ein="nuTyp" aria-label="Raumtyp">${NU_TYP_NAMEN.map(([k, n]) => `<option value="${k}" ${k === typ ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-ein="nuStil" aria-label="Stil">${STILE.map((s) => `<option value="${s.id}" ${s.id === stil ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><button class="nu-x" data-akt="s3Ideen" aria-label="Schließen">×</button></div>
    <div class="nu-karten">${vs.map((v, i) => `<button class="nu-karte ${ei.idx === i && ei.typ === typ ? 'an' : ''}" data-akt="nuIdee" data-i="${i}"><b>${esc(v.titel)}</b><span>${esc(v.unter || '')}</span>${Array.isArray(v.kosten) ? `<em>ca. ${euro(v.kosten[0])}–${euro(v.kosten[1])}</em>` : ''}</button>`).join('') || '<p class="klein">Für diesen Raum gibt es noch keine Ideen.</p>'}
    <button class="nu-karte leer" data-akt="nuLeeren"><b>Leer räumen</b><span>Alle Möbel aus diesem Raum entfernen</span></button></div>`;
}
AKT.nuIdee = (dd) => { const p = projekt(S3.pid), d = s3Daten(p), key = S3.raum, r = s3Geo(d).raeume.find((x) => x.key === key), ei = (d.einr && d.einr[key]) || {};
  nuEinrichten(p, key, +dd.i, ei.typ || nuTyp(r && r.name)); speichern(); s3Welt(); s3Info(p); nuIdeenZeigen(); s3Leiste(); };
AKT.nuLeeren = () => { const p = projekt(S3.pid), d = s3Daten(p); d.moebel = d.moebel.filter((m) => m.raum !== S3.raum); if (d.einr) delete d.einr[S3.raum]; speichern(); s3Welt(); nuIdeenZeigen(); };
EIN.nuTyp = (val) => { const p = projekt(S3.pid), d = s3Daten(p), G = s3Geo(d), r = G.raeume.find((x) => x.key === S3.raum); const n = (NU_TYP_NAMEN.find((x) => x[0] === val) || [])[1];
  if (r && n) { (d.raumNamen = d.raumNamen || {})[r.key] = n; } nuEinrichten(p, S3.raum, 0, val); speichern(); if (S3.v) S3.v.G = s3Geo(d); s3Welt(); s3Leiste(); s3Pins && s3Pins(); nuIdeenZeigen(); };
EIN.nuStil = (val) => { const p = projekt(S3.pid), d = s3Daten(p); d.stil = val; const st = S3STILE.find((s) => s.id === ({ hell: 'skandi', skandi: 'skandi', industrial: 'loft', japandi: 'japandi', landhaus: 'english', minimal: 'minimal', luxus: 'paris', familie: 'natur', spar: 'skandi' })[val]); if (st) { S3.pid = p.id; AKT.s3Stil({ s: st.id }); } nuEinrichten(p, S3.raum, (d.einr && d.einr[S3.raum] && d.einr[S3.raum].idx) || 0, null, val); speichern(); s3Welt(); nuIdeenZeigen(); };
/* „Weiter → nächster Raum“ */
AKT.nuWeiter = () => { const v = S3.v, G = v ? v.G : s3Geo(s3D()), i = G.raeume.findIndex((r) => r.key === S3.raum), n = G.raeume[(i + 1) % G.raeume.length]; if (!n) return; S3.ideen = true; AKT.s3RaumChip({ k: n.key }); nuIdeenZeigen(); if (i + 1 >= G.raeume.length) toast('Alle Räume angesehen – jetzt „Tour“ oder „Video“ ausprobieren'); };
/* Ideen-Leiste und Weiter-Knopf in den Vollbild-Viewer einhängen */
const NU_LEISTE_ALT = s3Leiste;
s3Leiste = function () { NU_LEISTE_ALT(); const t = document.getElementById('s3-titel'); if (t && !t.querySelector('.nu-weiter')) t.insertAdjacentHTML('beforeend', '<button class="nu-weiter" data-akt="nuWeiter">Nächster Raum ›</button>'); if (!document.getElementById('s3-ideen')) { const u = document.querySelector('.s3-unten'); if (u) u.insertAdjacentHTML('afterbegin', '<div id="s3-ideen" class="nu-ideen" hidden></div>'); } if (S3.ideen) nuIdeenZeigen(); };
const NU_ROUTE_3D = ROUTEN.skizze3d;
route('skizze3d', (id, q) => { const p = projekt(id); if (p) { const d = s3Daten(p); if (!(d.moebel && d.moebel.length) && !d.leerGewollt) { if (p.plan && p.plan.length && !p.skizzeLinien) nuPlanUebernehmen(p); else nuAllesEinrichten(p); speichern(); } }
  let html = NU_ROUTE_3D(id, q); html = html.replace('<button class="s3-pill2" data-akt="s3Gestalten">Gestalten</button>', '<button class="s3-pill2 nu-ideen-knopf" data-akt="s3Ideen">' + sym('funkeln') + 'Ideen</button>\n        <button class="s3-pill2" data-akt="s3Gestalten">Gestalten</button>'); return html; });
/* Studio-Plan eines Ein-Raum-Projekts ins 3D übernehmen */
function nuPlanUebernehmen(p) { const d = s3Daten(p), G = s3Geo(d), r = G.raeume[0]; if (!r) return; const R = nuRaumRahmen(d, G, r); R.seite = 0; R.B = p.breite; R.T = p.tiefe; d.moebel = p.plan.filter((e) => ebene(e.n) !== 'decke').map((e) => { const q = nuDrehen(e, R); return { id: uid(), n: e.n, g: e.g, w: e.w, d: e.d, h: e.h, x: q.x, z: q.z, rot: q.rot, raum: r.key }; }); }

/* ---------- Beispiele ---------- */
const NU_HAUS_L = [[100, 100, 700, 100, 1200], [700, 100, 700, 500, 0], [700, 500, 100, 500, 0], [100, 500, 100, 100, 0], [400, 100, 400, 500, 0], [100, 300, 400, 300, 0], [400, 340, 700, 340, 0], [250, 300, 250, 500, 0]];
const NU_WOHNUNG_L = [[100, 100, 600, 100, 1000], [600, 100, 600, 450, 0], [600, 450, 100, 450, 0], [100, 450, 100, 100, 0], [360, 100, 360, 450, 0], [100, 290, 360, 290, 0], [360, 300, 600, 300, 0]];
const NU_BEISPIELE = [
  { id: 'wohnung', n: 'Wohnung 3 Zimmer', u: 'Wohnen, Schlafen, Bad, Küche', linien: NU_WOHNUNG_L, namen: ['Wohnen & Essen', 'Schlafzimmer', 'Küche', 'Bad'], stil: 'skandi', s3: 'skandi' },
  { id: 'haus', n: 'Haus Erdgeschoss', u: '5 Räume mit Garten', linien: NU_HAUS_L, namen: ['Wohnen & Essen', 'Schlafzimmer', 'Arbeitszimmer', 'Bad', 'Kinderzimmer'], stil: 'japandi', s3: 'japandi' },
  { id: 'kueche', n: 'Küche', raum: 'kueche', stil: 'hell', s3: 'skandi' },
  { id: 'bad', n: 'Badezimmer', raum: 'bad', stil: 'luxus', s3: 'bad' },
  { id: 'wc', n: 'Gäste-WC', raum: 'gaestewc', stil: 'hell', s3: 'bad' },
  { id: 'schlaf', n: 'Schlafzimmer', raum: 'schlafzimmer', stil: 'japandi', s3: 'japandi' },
  { id: 'kind', n: 'Kinderzimmer', raum: 'kinderzimmer', stil: 'familie', s3: 'natur' },
  { id: 'ankleide', n: 'Ankleide', raum: 'ankleide', stil: 'luxus', s3: 'paris' },
  { id: 'buero', n: 'Arbeitszimmer', raum: 'buero', stil: 'industrial', s3: 'loft' },
  { id: 'fitness', n: 'Fitnessraum', raum: 'fitness', stil: 'industrial', s3: 'loft' },
  { id: 'wasch', n: 'Hauswirtschaft', raum: 'waschraum', stil: 'hell', s3: 'skandi' },
  { id: 'garage', n: 'Garage', raum: 'garage', stil: 'industrial', s3: 'loft' },
  { id: 'wintergarten', n: 'Wintergarten', raum: 'wintergarten', stil: 'landhaus', s3: 'medi', glas: true },
  { id: 'garten', n: 'Garten', route: '#/garten' },
  { id: 'dach', n: 'Dach & Haus außen', route: '#/haus' }
];
AKT.nuBeispiel = (dd) => {
  const b = NU_BEISPIELE.find((x) => x.id === dd.b); if (!b) return; if (b.route) { geh(b.route); return; }
  const alt = S.projekte.find((x) => x.beispiel === b.id); if (alt) { geh('#/skizze3d/' + alt.id); return; }
  const r = raum(b.raum || 'wohnzimmer') || RAEUME[0];
  const p = projektAnlegen(r.id, null, { name: 'Beispiel: ' + b.n, beispiel: b.id, stil: b.stil });
  if (b.linien) p.skizzeLinien = b.linien.map((l) => l.slice());
  const d = s3Daten(p), G = s3Geo(d);
  if (b.namen) { d.raumNamen = {}; G.raeume.slice().sort((a, c) => c.flaeche - a.flaeche).forEach((rr, i) => { if (b.namen[i]) d.raumNamen[rr.key] = b.namen[i]; }); }
  // Türen zwischen den Räumen + Fenster nach außen
  if (b.linien) { const G2 = s3Geo(d); d.oeff = {}; G2.waende.forEach((w) => { if (w.aussen) { if (w.L > 2.2) d.oeff[w.i] = [{ typ: w.L > 4 ? 'bodentief' : 'fenster', t: 0.5, b: w.L > 4 ? 200 : 120 }]; } else if (w.L > 1.2) d.oeff[w.i] = [{ typ: 'tuer', t: 0.3, b: 90 }]; });
    const vorn = G2.waende.find((w) => w.aussen && Math.abs(w.uz) < 0.1 && w.az > 0); if (vorn) (d.oeff[vorn.i] = d.oeff[vorn.i] || []).push({ typ: 'tuer', t: 0.15, b: 100 }); }
  if (b.glas) { const G2 = s3Geo(d); d.oeff = {}; G2.waende.forEach((w, i) => { d.oeff[w.i] = [i === 0 ? { typ: 'glastuer', t: 0.5, b: 160 } : { typ: 'bodentief', t: 0.5, b: Math.round(w.L * 100 - 40) }]; }); }
  d.stil = b.stil; S.aktivId = p.id;
  S3.pid = p.id; const st = S3STILE.find((s) => s.id === b.s3); if (st) { try { AKT.s3Stil({ s: st.id }); } catch (e) {} }
  nuAllesEinrichten(p); speichern('Beispiel geöffnet'); S3.modus = 'oben'; S3.wohnZuerst = true; S3.ideen = false; geh('#/skizze3d/' + p.id);
};
AKT.nuUebernehmen = () => { const p = projekt(S3.pid); if (!p) return; aendern(() => { delete p.beispiel; p.name = p.name.replace(/^Beispiel: /, 'Mein ') ; }, 'Beispiel übernommen'); toast('Gehört jetzt zu deinen Projekten – alles änderbar'); };

/* ---------- Startseite ---------- */
function nuProjektKarte(p) {
  const d = p.sk3d, G = d ? (() => { try { return s3Geo(s3Daten(p)); } catch (e) { return null; } })() : null, n = G ? G.raeume.length : 1, fl = G ? G.raeume.reduce((s, r) => s + r.flaeche, 0) : (p.breite * p.tiefe / 10000);
  let svg = ''; if (G && G.raeume.length) { let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; G.raeume.forEach((r) => r.poly.forEach(([x, z]) => { x1 = Math.min(x1, x); x2 = Math.max(x2, x); z1 = Math.min(z1, z); z2 = Math.max(z2, z); })); const k = Math.min(140 / (x2 - x1 || 1), 80 / (z2 - z1 || 1)); svg = `<svg viewBox="-4 -4 ${(x2 - x1) * k + 8} ${(z2 - z1) * k + 8}">${G.raeume.map((r) => `<polygon points="${r.poly.map(([x, z]) => ((x - x1) * k).toFixed(1) + ',' + ((z - z1) * k).toFixed(1)).join(' ')}"/>`).join('')}</svg>`; }
  return `<button class="nu-pkarte" data-akt="nuOeffnen" data-id="${p.id}"><span class="nu-pbild">${svg || '<span>' + ((raum(p.raum) || {}).name || 'Raum') + '</span>'}</span><b>${esc(p.name)}</b><span class="klein">${n} ${n === 1 ? 'Raum' : 'Räume'} · ${zahl(Math.round(fl * 10) / 10)} m²</span></button>`;
}
AKT.nuOeffnen = (dd) => { S.aktivId = dd.id; speichern(); S3.modus = 'oben'; S3.wohnZuerst = true; S3.ideen = false; geh('#/skizze3d/' + dd.id); };
route('start', () => {
  const eigene = S.projekte.filter((p) => !p.beispiel);
  return `<div class="nu-start">
    <div class="nu-leiste">${typeof sprachWahl === 'function' ? sprachWahl() : ''}</div><header class="nu-kopf"><span class="nu-marke">Joum 4D Build</span><h1>Plan. Bau. Fertig.</h1></header>
    <div class="nu-zwei"><a class="nu-gross dunkel" href="#/neu"><b>＋ Neues Projekt</b><span>Skizze zeichnen, Grundriss fotografieren oder Raum wählen</span></a>
      <a class="nu-gross" href="#/projekte"><b>Meine Projekte</b><span>${eigene.length ? eigene.length + ' gespeichert' : 'Noch keins – starte links'}</span></a></div>
    ${eigene.length ? `<h3 class="nu-h">Weitermachen</h3><div class="nu-reihe">${eigene.slice(0, 6).map(nuProjektKarte).join('')}</div>` : ''}
    <h3 class="nu-h">Beispiele zum Durchlaufen</h3><p class="klein grau nu-h2">Antippen – sofort in 3D. Gefällt es dir, „Als mein Projekt übernehmen“.</p>
    ${(() => { const k = (b) => `<button class="nu-bsp" data-akt="nuBeispiel" data-b="${b.id}"><span class="nu-bsp-bild">${nuBspBild(b)}</span><b>${esc(b.n)}</b>${b.u ? `<span>${esc(b.u)}</span>` : ''}</button>`;
      return `<div class="nu-galerie">${NU_BEISPIELE.slice(0, 6).map(k).join('')}</div>${NU_BEISPIELE.length > 6 ? `<details class="nu-mehr"><summary class="nu-gross" style="cursor:pointer;list-style:none;text-align:center;padding:12px;margin-top:10px;min-height:0;display:block"><b>Alle ${NU_BEISPIELE.length} Beispiele zeigen ▾</b></summary><div class="nu-galerie" style="margin-top:10px">${NU_BEISPIELE.slice(6).map(k).join('')}</div></details>` : ''}`; })()}
    <h3 class="nu-h">Reparieren & Profi</h3>
    <div class="nu-zwei"><a class="nu-gross" href="#/arbeiten"><b>Anleitungen</b><span>Schritt für Schritt mit Material & Zeit</span></a><a class="nu-gross" href="#/markt"><b>Profi holen</b><span>Handwerker in der Nähe, Festpreis</span></a></div>
  </div>`;
});
/* ---------- Neues Projekt ---------- */
route('neu', () => kopf('Neues Projekt', 'Wie möchtest du starten?', '#/') + `<div class="inhalt nu-neu">
  <a class="nu-weg nu-weg-haupt" href="#/grundriss"><b>${sym('dokument')}Grundriss hochladen</b><span>PDF, Foto, Screenshot oder Scan – Räume, Türen und Fenster werden automatisch erkannt.</span></a>
  <button class="nu-weg" data-akt="nuNeu" data-w="skizze"><b>${sym('stift')}Grundriss skizzieren</b><span>Mit dem Finger Wände ziehen – Räume werden erkannt, dann 3D Raum für Raum.</span></button>
  <button class="nu-weg" data-akt="nuNeu" data-w="foto"><b>${sym('kamera')}Foto, Plan oder Vorbild</b><span>Raum fotografieren, Grundriss-Bild hochladen oder Inspiration zeigen.</span></button>
  <p class="klein grau">Oder einen einzelnen Raum mit Standardmaßen (später änderbar):</p>
  <div class="nu-galerie">${NU_TYP_NAMEN.map(([k, n]) => `<button class="nu-bsp klein" data-akt="nuNeu" data-w="raum" data-r="${k}"><b>${n}</b></button>`).join('')}</div>
</div>`);
AKT.nuNeu = (dd) => {
  if (dd.w === 'skizze') { const p = projektAnlegen('wohnzimmer', null, { name: 'Mein Grundriss' }); geh('#/skizze/' + p.id); return; }
  if (dd.w === 'foto') { const p = projektAnlegen('wohnzimmer', null, { name: 'Mein Raum' }); geh('#/loslegen/' + p.id); return; }
  const r = raum(dd.r) || RAEUME[0], p = projektAnlegen(r.id, null, { name: r.name }); const d = s3Daten(p), G = s3Geo(d); if (G.raeume[0]) (d.raumNamen = d.raumNamen || {})[G.raeume[0].key] = (NU_TYP_NAMEN.find((x) => x[0] === r.id) || [])[1] || r.name;
  nuAllesEinrichten(p); speichern(); S3.modus = 'oben'; S3.ideen = true; geh('#/skizze3d/' + p.id);
};
/* ---------- Meine Projekte ---------- */
route('projekte', (_, q) => { const eigene = S.projekte.filter((p) => !p.beispiel), bsp = S.projekte.filter((p) => p.beispiel);
  return kopf('Meine Projekte', eigene.length + ' Projekte', '#/') + `<div class="inhalt">
    <a class="nu-gross dunkel" href="#/neu" style="margin-bottom:12px"><b>＋ Neues Projekt</b><span>Skizze, Foto oder Raum</span></a>
    <div class="nu-raster">${eigene.map(nuProjektKarte).join('') || '<p class="klein grau">Noch keine Projekte.</p>'}</div>
    ${bsp.length ? `<h3>Angesehene Beispiele</h3><div class="nu-raster">${bsp.map(nuProjektKarte).join('')}</div>` : ''}
    <p class="klein"><a href="#/arbeiten">Alle Anleitungen (Reparieren & Renovieren)</a> · <a href="#/wohnung">Wohnung aus Einzelräumen</a></p>
  </div>`; });
/* Nach der Skizze: geführt ins 3D */
const NU_SK3D_ALT = AKT.sk3D;
AKT.sk3D = (d) => { S3.modus = 'oben'; S3.ideen = true; const p = projekt(d.id); if (p && p.sk3d) { p.sk3d.einr = {}; p.sk3d.moebel = []; } NU_SK3D_ALT(d); };
/* Beispiel-Hinweis im Viewer */
const NU_LEISTE_ALT2 = s3Leiste;
s3Leiste = function () { NU_LEISTE_ALT2(); const p = projekt(S3.pid), t = document.getElementById('s3-titel'); if (p && p.beispiel && t && !t.querySelector('.nu-ueber')) t.insertAdjacentHTML('afterbegin', '<button class="nu-ueber" data-akt="nuUebernehmen">Beispiel · Als mein Projekt übernehmen</button>'); };

/* ---------- Galerie-Bilder: in Code gezeichnete Mini-Grundrisse (keine Emojis) ---------- */
const NU_BILD = {};
function nuBspBild(b) {
  if (NU_BILD[b.id]) return NU_BILD[b.id];
  let svg = '';
  try {
    if (b.id === 'garten') svg = `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#eef2e8"/><path d="M0,70 C40,60 70,85 160,62 V100 H0Z" fill="#dfe8d4"/><path d="M70,100 C75,80 90,70 120,58" stroke="#c9bfae" stroke-width="7" fill="none" stroke-linecap="round"/>${typeof pmBaum === 'function' ? [[30, 30, 20, 1], [62, 22, 14, 2], [128, 28, 22, 3], [40, 72, 12, 4]].map(([x, y, r, z]) => pmBaum(x, y, r, z)).join('') : ''}<rect x="96" y="70" width="34" height="18" fill="#fff" stroke="#151515" stroke-width="1.5"/></svg>`;
    else if (b.id === 'dach') svg = `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#f7f5f0"/><line x1="10" y1="88" x2="150" y2="88" stroke="#999" stroke-width="1"/><path d="M34,88 V52 H126 V88" fill="#fff" stroke="#151515" stroke-width="2"/><path d="M26,54 L80,18 L134,54" fill="none" stroke="#151515" stroke-width="2.4" stroke-linejoin="round"/><path d="M40,48 L80,22 L120,48" fill="none" stroke="#151515" stroke-width=".7"/><rect x="72" y="66" width="16" height="22" fill="none" stroke="#151515" stroke-width="1.2"/><rect x="44" y="62" width="16" height="12" fill="none" stroke="#151515" stroke-width="1"/><rect x="100" y="62" width="16" height="12" fill="none" stroke="#151515" stroke-width="1"/><rect x="96" y="28" width="10" height="12" fill="#fff" stroke="#151515" stroke-width="1"/></svg>`;
    else if (b.linien) { const L = b.linien, poly = skSchleifen(L); let x1 = 1e9, x2 = -1e9, y1 = 1e9, y2 = -1e9; L.forEach((l) => { x1 = Math.min(x1, l[0], l[2]); x2 = Math.max(x2, l[0], l[2]); y1 = Math.min(y1, l[1], l[3]); y2 = Math.max(y2, l[1], l[3]); }); const k = Math.min(140 / (x2 - x1), 84 / (y2 - y1)), ox = (160 - (x2 - x1) * k) / 2, oy = (100 - (y2 - y1) * k) / 2, X = (x) => (ox + (x - x1) * k).toFixed(1), Y = (y) => (oy + (y - y1) * k).toFixed(1);
      svg = `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#f7f5f0"/>${poly.map((p, i) => `<polygon points="${p.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="${['#fbfaf7', '#f2eee6', '#eef1f2', '#f5f1ea', '#eef2ec'][i % 5]}"/>`).join('')}${L.map((l) => `<line x1="${X(l[0])}" y1="${Y(l[1])}" x2="${X(l[2])}" y2="${Y(l[3])}" stroke="#151515" stroke-width="3.2" stroke-linecap="square"/>`).join('')}</svg>`; }
    else { const o = JSON.parse(JSON.stringify(entwurf(b.raum))); o.stil = b.stil || o.stil; o.los = {}; const vs = (studioVarianten(o).vs || []); const v = vs[0]; const B = o.breite, T = o.tiefe, k = Math.min(140 / B, 84 / T), ox = (160 - B * k) / 2, oy = (100 - T * k) / 2;
      const altK = PM.k; PM.k = k * 100; let moebel = '';
      try { (v ? v.plan : []).filter((e) => ebene(e.n) === 'boden').forEach((e) => { const f = fussabdruck(e); moebel += `<g transform="translate(${(ox + (f.x + f.w / 2) * k).toFixed(1)},${(oy + (f.y + f.h / 2) * k).toFixed(1)}) rotate(${e.rot || 0})">${pmSymbol(e)}</g>`; }); } finally { PM.k = altK; }
      const tz = tuerZone(o), dt = tz.h * k, ty = oy + tz.y * k;
      svg = `<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="#f7f5f0"/><rect x="${ox}" y="${oy}" width="${B * k}" height="${T * k}" fill="#fbfaf7"/>${moebel.replace(/stroke-width="1"/g, 'stroke-width=".6"').replace(/stroke-width=".7"/g, 'stroke-width=".45"')}<rect x="${ox}" y="${oy}" width="${B * k}" height="${T * k}" fill="none" stroke="#151515" stroke-width="3"/><line x1="${ox}" y1="${ty}" x2="${ox}" y2="${ty + dt}" stroke="#f7f5f0" stroke-width="4"/><path d="M${ox},${ty} L${ox + dt},${ty} M${ox + dt},${ty} A${dt},${dt} 0 0 1 ${ox},${ty + dt}" fill="none" stroke="#151515" stroke-width=".6"/>${b.glas ? `<rect x="${ox}" y="${oy}" width="${B * k}" height="${T * k}" fill="none" stroke="#7fa6b8" stroke-width="1.2"/>` : ''}</svg>`; }
  } catch (e) { svg = ''; }
  return (NU_BILD[b.id] = svg || `<span class="nu-bsp-ersatz">${sym('haus')}</span>`);
}
