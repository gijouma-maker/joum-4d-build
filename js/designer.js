/* Joum 4D Build – Designer-Vorschläge: Möbel werden als zusammengehörige GRUPPEN geplant (wie ein Innenarchitekt),
   nicht einzeln an die nächste freie Wand geschoben.
   Wohnzimmer: Klassisch · Sofa frei im Raum mit Konsole · Gesprächsrunde · Medienwand + Leseecke · Zwei Zonen
   Schlafzimmer: Klassisch · Bett frei mit Kopfteil-Wand · Blick ins Grüne + Leseplatz
   Arbeitszimmer: Licht von der Seite · Chef-Schreibtisch frei · Fokus an der Wand
   Regeln: Couchtisch 40–45 cm vor dem Sofa, Fernseher gegenüber (2–3,5 m), Teppich unter der Sitzgruppe, Sessel zum Tisch gedreht,
   Stehleuchte am Sofa-Ende, Pflanze in die ruhigste Ecke, Laufwege ≥ 80 cm, Tür bleibt frei. */
const D_TUERWAND = 3; // Tür liegt bei Entwürfen auf der linken Wand (siehe tuerZone)
const dLen = (o, w) => (w % 2 ? o.tiefe : o.breite), dTiefe = (o, w) => (w % 2 ? o.breite : o.tiefe);
/* Möbel mit dem Rücken an Wand w (0 oben, 1 rechts, 2 unten, 3 links), Mitte bei u entlang der Wand, Abstand v von der Wand */
function dAnWand(o, k, w, u, v, extra) {
  const W = k[2], D = Math.max(k[3], 4), B = o.breite, T = o.tiefe;
  const pos = [[u - W / 2, v, 0], [B - v - D, u - W / 2, 90], [u - W / 2, T - v - D, 180], [v, u - W / 2, 270]][w];
  return elAus(k, pos[0], pos[1], pos[2], Object.assign({ konzept: true }, extra || {}));
}
/* Punkt im Wand-Koordinatensystem → Raum */
function dPunkt(o, w, u, v) { return [[u, v], [o.breite - v, u], [u, o.tiefe - v], [v, u]][w]; }
/* frei gedreht um die Mitte (cx, cy) */
function dFrei(k, cx, cy, rot, extra) { const W = k[2], D = Math.max(k[3], 4), a = rot * Math.PI / 180, bw = W * Math.abs(Math.cos(a)) + D * Math.abs(Math.sin(a)), bh = W * Math.abs(Math.sin(a)) + D * Math.abs(Math.cos(a)); return elAus(k, cx - bw / 2, cy - bh / 2, Math.round(rot), Object.assign({ konzept: true }, extra || {})); }
/* Blickrichtung von (cx,cy) zum Punkt → Drehwinkel (0 = Vorderseite zeigt nach unten/+y) */
function dBlick(cx, cy, px, py) { return ((Math.atan2(-(px - cx), py - cy) * 180 / Math.PI) + 360) % 360; }
function dMitteVon(e) { const f = fussabdruck(e); return [f.x + f.w / 2, f.y + f.h / 2]; }
/* Prüfen: im Raum, Tür frei, keine Überschneidung (Teppich darf unter Möbel) */
function dPruef(o, els) {
  const tz = o._keineTuer ? { x: -999, y: -999, w: 0, h: 0 } : tuerZone(o);
  for (const e of els) { const f = fussabdruck(e);
    if (f.x < -0.5 || f.y < -0.5 || f.x + f.w > o.breite + 0.5 || f.y + f.h > o.tiefe + 0.5) return e.n + ' passt nicht in den Raum';
    if (ebene(e.n) === 'boden' && !/Teppich|Spielecke/.test(e.n) && schneidet(f, tz)) return e.n + ' würde die Tür blockieren';
    if (typeof fensterKonflikt === 'function' && fensterKonflikt(o, f, e.n, e.h, ebene(e.n))) return e.n + ' würde vor dem Fenster stehen'; }
  const fest = els.filter((e) => !/Teppich|Spielecke/.test(e.n) && ebene(e.n) === 'boden');
  const darf = (x, y) => /stuhl/i.test(x.n) && /Schreibtisch|Esstisch/.test(y.n); // Stuhl wird an den Tisch geschoben
  for (let i = 0; i < fest.length; i++) for (let j = i + 1; j < fest.length; j++) { if (darf(fest[i], fest[j]) || darf(fest[j], fest[i])) continue; const a = fussabdruck(fest[i]), b = fussabdruck(fest[j]), schraeg = (fest[i].rot % 90) || (fest[j].rot % 90), r = schraeg ? 10 : 2; if (schneidet({ x: a.x + r, y: a.y + r, w: a.w - 2 * r, h: a.h - 2 * r }, b)) return fest[i].n + ' und ' + fest[j].n + ' überschneiden sich'; }
  return '';
}
const dNimm = (rest, re) => nimm(rest, re);
const dOder = (o, rest, re, name) => dNimm(rest, re) || (name ? specFuer(o, name) : null);
/* Wände nach Eignung sortieren: nicht Türwand, möglichst lang; optional Fensterwand meiden/bevorzugen */
function dWaende(o, opt) {
  opt = opt || {}; const F = o.fensterPos ? o.fensterPos.wand : -1;
  return [0, 1, 2, 3].filter((w) => w !== D_TUERWAND).sort((a, b) => {
    const sc = (w) => dLen(o, w) + (opt.fensterMeiden && w === F ? -400 : 0) + (opt.fensterGegen && (w + 2) % 4 === F ? -300 : 0) + (opt.fenster && w === F ? 400 : 0);
    return sc(b) - sc(a); });
}
/* Pflanze in die ruhigste Ecke (weit weg von der Tür, nicht im Weg) */
function dPflanze(o, k, belegt) {
  const ecken = [[35, 35], [o.breite - 35, 35], [o.breite - 35, o.tiefe - 35], [35, o.tiefe - 35]].sort((a, b) => b[0] - a[0]);
  for (const [cx, cy] of ecken) { const e = dFrei(k, cx, cy, 0); if (!dPruef(o, belegt.concat(e))) return e; }
  return null;
}
/* ---------- Wohnzimmer: Sitzgruppe ---------- */
function dSitzgruppe(o, liste, s, opt) {
  opt = opt || {}; const rest = liste.slice(), els = [];
  const sofa = dNimm(rest, /^Sofa|Ecksofa|Couch/) || specFuer(o, 'Sofa 3-Sitzer'); if (!sofa) return { fehler: 'kein Sofa' };
  const tisch = dOder(o, rest, /Couchtisch/, 'Couchtisch rechteckig'), tv = dNimm(rest, /TV-Board|Medienwand|TV-Wand/), tep = dNimm(rest, /^Teppich/);
  let sessel = dNimm(rest, /Sessel/); const leuchte = dNimm(rest, /Stehleuchte/), pflanze = dNimm(rest, /Pflanze groß/), beistell = dNimm(rest, /Beistelltisch/);
  const L = dLen(o, s), P = dTiefe(o, s), u = opt.u != null ? opt.u : L / 2;
  let vS = opt.vSofa || 0;
  if (opt.frei) { const tvD = tv ? tv[3] : 45; let sicht = Math.min(300, Math.max(200, sofa[2])); vS = P - tvD - sicht - sofa[3]; if (vS < 70) { sicht = 200; vS = P - tvD - sicht - sofa[3]; } if (vS < 70) return { fehler: 'Raum zu klein für ein frei stehendes Sofa (braucht ca. ' + zahl(Math.round((70 + sofa[3] + 200 + tvD) / 10) / 10) + ' m Tiefe)' }; vS = Math.min(vS, 140); }
  const sofaEl = dAnWand(o, sofa, s, u, vS); els.push(sofaEl);
  if (opt.frei) { const kons = specFuer(o, 'Konsolentisch') || ['Konsolentisch', 'Möbel', 120, 35, 80, '']; const kk = kons.slice(); kk[2] = Math.min(kk[2], sofa[2] - 20); kk[5] = 'Designer-Trick: Konsole hinter dem frei stehenden Sofa – Ablage für Leuchte und Bücher.'; els.push(dAnWand(o, kk, s, u, vS - kk[3] - 3)); }
  const vT = vS + sofa[3] + 42; let tischEl = null;
  if (tisch) { tischEl = dAnWand(o, tisch, s, u, vT); els.push(tischEl); }
  if (tep) { const tk = tep.slice(); tk[2] = Math.min(Math.max(tep[2], sofa[2] + 20), L - 40); tk[3] = Math.min(tep[3], P - vS - 60); els.unshift(dAnWand(o, tk, s, u, vS + sofa[3] - 25)); }
  if (tv && opt.ohneTv) rest.push(tv);
  if (tv && !opt.ohneTv) { const tvWand = opt.tvWand != null ? opt.tvWand : (s + 2) % 4; const ut = tvWand === (s + 2) % 4 ? (s % 2 === 0 ? u : L - u) : dLen(o, tvWand) / 2; els.push(dAnWand(o, tv, tvWand, tvWand === (s + 2) % 4 ? u : ut, 0)); }
  const seite = opt.seite || 1;
  // Sessel schräg zur Sitzgruppe gedreht (Gesprächsrunde: gegenüber)
  if (opt.gespraech) { const s2 = sessel || specFuer(o, 'Sessel'); if (s2) { const tm = tischEl ? dMitteVon(tischEl) : dPunkt(o, s, u, vT + 30); [-1, 1].forEach((sg) => { const [cx, cy] = dPunkt(o, s, u + sg * (s2[2] / 2 + 30), vT + (tisch ? tisch[3] : 60) + 30 + s2[3] / 2); els.push(dFrei(s2, cx, cy, dBlick(cx, cy, tm[0], tm[1]))); }); } sessel = null; }
  if (sessel) { const tm = tischEl ? dMitteVon(tischEl) : dPunkt(o, s, u, vT); const [cx, cy] = dPunkt(o, s, u + seite * (sofa[2] / 2 + sessel[2] / 2 + 15), vT + 10); els.push(dFrei(sessel, cx, cy, Math.round(dBlick(cx, cy, tm[0], tm[1]) / 15) * 15)); }
  if (leuchte) { const [cx, cy] = dPunkt(o, s, u - seite * (sofa[2] / 2 + 25), vS + 25); els.push(dFrei(leuchte, cx, cy, 0)); }
  if (beistell) { const [cx, cy] = dPunkt(o, s, u + seite * (sofa[2] / 2 + 28), vS + 30); els.push(dFrei(beistell, cx, cy, 0)); }
  const f = dPruef(o, els); if (f) return { fehler: f };
  if (pflanze) { const pe = dPflanze(o, pflanze, els); if (pe) els.push(pe); else rest.push(pflanze); }
  return { vor: els, rest };
}
function dWohn(o, k, liste) {
  const versuche = (opts, waende) => { let letzter = ''; for (const s of waende) for (const extra of [{ seite: 1 }, { seite: -1 }]) { const r = dSitzgruppe(o, liste, s, Object.assign({}, opts, extra)); if (!r.fehler) return r; letzter = r.fehler; } return { fehler: letzter || 'passt nicht' }; };
  if (k === 'd_klassik') return versuche({}, dWaende(o, { fensterGegen: true }));
  if (k === 'd_frei') return versuche({ frei: true }, [0, 1, 2].sort((a, b) => dTiefe(o, b) - dTiefe(o, a)));
  if (k === 'd_gespraech') { const r = versuche({ gespraech: true, ohneTv: true }, dWaende(o, {})); if (!r.fehler) { const tv = liste.find((x) => /TV-Board|Medienwand/.test(x[0])); if (tv && !r.rest.includes(tv)) r.rest.push(tv); } return r; }
  if (k === 'd_medien') { // TV-Medienwand mit Regalen links/rechts + Leseecke am Fenster
    const rest = liste.slice(); const r = versuche({}, dWaende(o, { fensterGegen: true })); if (r.fehler) return r;
    const tvEl = r.vor.find((e) => /TV-Board|Medienwand/.test(e.n));
    if (tvEl) { const reg = specFuer(o, 'Regalwand deckenhoch') || ['Regal', 'Möbel', 80, 35, 200, '']; const w = [0, 90, 180, 270].indexOf(tvEl.rot), [cx, cy] = dMitteVon(tvEl), u = w % 2 ? cy : cx; [-1, 1].forEach((sg) => { const rk = reg.slice(); rk[0] = 'Regal neben TV'; rk[2] = 60; rk[4] = 200; rk[5] = 'Medienwand: Regale links und rechts rahmen den Fernseher.'; const e = dAnWand(o, rk, w, u + sg * (tvEl.w / 2 + 34), 0); if (!dPruef(o, r.vor.concat(e))) r.vor.push(e); }); }
    const lese = specFuer(o, 'Sessel') || specFuer(o, 'Lounge-Sessel mit Hocker'), lampe = specFuer(o, 'Stehleuchte');
    if (lese) { const ecken = [[o.breite - 70, 70], [o.breite - 70, o.tiefe - 120], [70, o.tiefe - 120], [70, 70]]; for (const [cx, cy] of ecken) { const e = dFrei(lese, cx, cy, dBlick(cx, cy, o.breite / 2, o.tiefe / 2)); const l = lampe ? dFrei(lampe, cx + (cx > o.breite / 2 ? 20 : -20), cy + (cy > o.tiefe / 2 ? 45 : -45), 0) : null; const neu = r.vor.concat(e, l ? [l] : []); if (!dPruef(o, neu)) { e.hint = 'Leseecke: Sessel schräg in der Ecke, Licht von hinten über die Schulter.'; r.vor = neu; break; } } }
    return r;
  }
  if (k === 'd_zonen') { // Raumteiler teilt den Raum: eine Seite Sitzgruppe, andere Seite ruhige Lesezone
    const rt = specFuer(o, 'Raumteiler-Regal') || ['Raumteiler-Regal', 'Möbel', 150, 35, 160, ''], quer = o.breite >= o.tiefe, L = quer ? o.breite : o.tiefe;
    if (L < 430) return { fehler: 'Zwei Zonen brauchen ca. 4,3 m Raumlänge' };
    const pos = Math.round(L * 0.38), lang = Math.min(rt[2], (quer ? o.tiefe : o.breite) - 110), rk = rt.slice(); rk[2] = lang;
    const teiler = quer ? elAus(rk, pos, (o.tiefe - lang) / 2, 90, { konzept: true, hint: 'Offenes Regal teilt den Raum, ohne Licht zu nehmen.' }) : elAus(rk, Math.max(105, (o.breite - lang) / 2 + 40), pos, 0, { konzept: true, hint: 'Offenes Regal teilt den Raum, ohne Licht zu nehmen.' });
    const sub = Object.assign({}, o, quer ? { breite: o.breite - pos - rt[3] } : { tiefe: o.tiefe - pos - rt[3] }); delete sub.fensterPos; sub._keineTuer = true;
    let r = null; for (const s2 of [0, 1, 2]) { r = dSitzgruppe(sub, liste, s2, {}); if (!r.fehler) break; } if (!r || r.fehler) return r || { fehler: 'passt nicht' };
    r.vor.forEach((e) => { if (quer) e.x += pos + rt[3]; else e.y += pos + rt[3]; }); r.vor.unshift(teiler);
    const sitz = specFuer(o, 'Lounge-Sessel mit Hocker') || specFuer(o, 'Sessel'), lampe = specFuer(o, 'Stehleuchte');
    if (sitz) { const cx = quer ? pos / 2 + 10 : o.breite - 70, cy = quer ? 70 : pos / 2; const e = dFrei(sitz, cx, cy, Math.round(dBlick(cx, cy, quer ? pos / 2 : o.breite / 2, quer ? o.tiefe / 2 : pos / 2) / 15) * 15); e.hint = 'Ruhige Lesezone hinter dem Regal.'; const l = lampe ? dFrei(lampe, cx + 50, cy - 25 < 20 ? 25 : cy - 25, 0) : null; const neu = r.vor.concat(e, l ? [l] : []); if (!dPruef(o, neu)) r.vor = neu; else if (!dPruef(o, r.vor.concat(e))) r.vor.push(e); }
    const f = dPruef(o, r.vor); return f ? { fehler: f } : r;
  }
  return null;
}
/* ---------- Schlafzimmer ---------- */
function dSchlaf(o, k, liste) {
  const rest = liste.slice(), bett = dNimm(rest, /bett/i); if (!bett) return null;
  let nt = dNimm(rest, /Nachttisch/); const tep = dNimm(rest, /^Teppich/), pflanze = dNimm(rest, /Pflanze groß/); if (!nt) nt = specFuer(o, 'Nachttisch');
  const bau = (s, v, extra) => { const L = dLen(o, s), u = L / 2, els = []; const be = dAnWand(o, bett, s, u, v, extra); els.push(be);
    if (tep) { const tk = tep.slice(); tk[2] = Math.min(bett[2] + 100, L - 30); tk[3] = Math.min(tep[3], bett[3] * 0.7); els.unshift(dAnWand(o, tk, s, u, v + bett[3] * 0.35)); }
    if (nt) [-1, 1].forEach((sg) => els.push(dAnWand(o, nt, s, u + sg * (bett[2] / 2 + nt[2] / 2 + 3), v)));
    return els; };
  const waende = (opt) => dWaende(o, opt);
  let els = null, fehler = '';
  if (k === 's_klassik') { for (const s of waende({ fensterMeiden: true })) { const e = bau(s, 0); const f = dPruef(o, e); if (!f) { els = e; break; } fehler = f; } }
  if (k === 's_frei') { // Bett frei mit Kopfteil-Wand, dahinter Ankleide-Gang
    for (const s of waende({})) { const v = 90, kw = ['Kopfteil-Wand (halbhoch)', 'Wand & Bau', Math.min(bett[2] + 120, dLen(o, s) - 100), 12, 120, 'Designer-Idee: Bett steht frei vor einer halbhohen Wand, dahinter Platz für Schrank/Ankleide.'];
      if (dTiefe(o, s) - v - bett[3] < 70) { fehler = 'Raum zu kurz für ein frei stehendes Bett'; continue; }
      const e = bau(s, v + 12); e.push(dAnWand(o, kw, s, dLen(o, s) / 2, v)); const f = dPruef(o, e); if (!f) { els = e; break; } fehler = f; } }
  if (k === 's_fenster') { // Blick ins Grüne: Kopfende gegenüber dem Fenster + Leseplatz
    const F = o.fensterPos ? o.fensterPos.wand : 1, s = (F + 2) % 4 === D_TUERWAND ? (F + 1) % 4 : (F + 2) % 4; const e = bau(s, 0); const sess = specFuer(o, 'Sessel');
    if (sess) { const [cx, cy] = dPunkt(o, F === D_TUERWAND ? 1 : F, 70, 70); const se = dFrei(sess, cx, cy, dBlick(cx, cy, o.breite / 2, o.tiefe / 2)); se.hint = 'Leseplatz am Fenster.'; if (!dPruef(o, e.concat(se))) e.push(se); }
    const f = dPruef(o, e); if (!f) els = e; else fehler = f; }
  if (!els) return { fehler: fehler || 'Bett passt so nicht' };
  if (pflanze) { const pe = dPflanze(o, pflanze, els); if (pe) els.push(pe); else rest.push(pflanze); }
  return { vor: els, rest };
}
/* ---------- Arbeitszimmer ---------- */
function dBuero(o, k, liste) {
  const rest = liste.slice(), tisch = dNimm(rest, /Schreibtisch/); if (!tisch) return null;
  const stuhl = dNimm(rest, /Bürostuhl|Stuhl/) || specFuer(o, 'Bürostuhl'), pflanze = dNimm(rest, /Pflanze groß/);
  const F = o.fensterPos ? o.fensterPos.wand : 0; let els = null, fehler = '';
  const mitStuhl = (te, w) => { const [cx, cy] = dMitteVon(te), r = [0, 90, 180, 270][w]; const off = tisch[3] / 2 + 28, d = [[0, off], [-off, 0], [0, -off], [off, 0]][w]; return dFrei(stuhl, cx + d[0], cy + d[1], (r + 180) % 360); };
  if (k === 'b_seite') { // Licht von der Seite: Tisch an Wand neben dem Fenster (Rechtshänder: Fenster links)
    for (const w of [(F + 1) % 4, (F + 3) % 4].filter((x) => x !== D_TUERWAND)) { const L = dLen(o, w), nah = [0, 1, 2, 3].indexOf(F); const u = (w === 0 || w === 2) ? (F === 3 ? 20 + tisch[2] / 2 : L - 20 - tisch[2] / 2) : (F === 0 ? 20 + tisch[2] / 2 : L - 20 - tisch[2] / 2); const te = dAnWand(o, tisch, w, u, 0, { hint: 'Tageslicht kommt von der Seite – keine Spiegelung im Bildschirm, kein Gegenlicht.' }); const e = [te, mitStuhl(te, w)]; const f = dPruef(o, e); if (!f) { els = e; break; } fehler = f; } }
  if (k === 'b_chef') { // frei im Raum, Blick zur Tür
    const cx = o.breite * 0.62, cy = o.tiefe / 2, te = dFrei(tisch, cx, cy, 90); te.hint = 'Chef-Position: Rücken zur Wand, Blick zur Tür – gibt Ruhe und Überblick.'; const st = dFrei(stuhl, cx + tisch[3] / 2 + 28, cy, 90); const e = [te, st]; const gast = specFuer(o, 'Stuhl'); if (gast) e.push(dFrei(gast, cx - tisch[3] / 2 - 30, cy, 270)); const f = dPruef(o, e); if (!f) els = e; else fehler = f; }
  if (k === 'b_wand') { for (const w of dWaende(o, { fensterMeiden: true })) { const te = dAnWand(o, tisch, w, dLen(o, w) / 2, 0, { hint: 'Fokus-Platz: Blick zur Wand, wenig Ablenkung. Pinnwand/Regal darüber.' }); const e = [te, mitStuhl(te, w)]; const f = dPruef(o, e); if (!f) { els = e; break; } fehler = f; } }
  if (!els) return { fehler: fehler || 'Schreibtisch passt so nicht' };
  if (pflanze) { const pe = dPflanze(o, pflanze, els); if (pe) els.push(pe); else rest.push(pflanze); }
  return { vor: els, rest };
}
/* ---------- Einhängen ---------- */
const D_KONZEPTE = {
  wohn: ['d_klassik', 'd_frei', 'd_gespraech', 'd_medien', 'd_zonen'],
  schlaf: ['s_klassik', 's_frei', 's_fenster'],
  buero: ['b_seite', 'b_chef', 'b_wand']
};
Object.assign(KONZEPT_TEXT, {
  d_klassik: ['Klassisch: Sofa an der Wand', 'Sofa mit Rücken zur Wand, Couchtisch 40 cm davor, Fernseher genau gegenüber, Teppich verbindet die Gruppe.'],
  d_frei: ['Sofa frei im Raum', 'Wie im Designer-Katalog: Sofa steht frei mit Konsole dahinter, optimaler Abstand zum Fernseher, Laufweg hinter dem Sofa.'],
  d_gespraech: ['Gesprächsrunde', 'Sofa und zwei Sessel schauen sich an – Fokus auf Unterhaltung statt Fernseher.'],
  d_medien: ['Medienwand + Leseecke', 'Fernseher eingerahmt von Regalen, gegenüber das Sofa, in der Ecke ein Lesesessel mit Leuchte.'],
  d_zonen: ['Zwei Zonen mit Regal', 'Offenes Regal teilt den Raum: vorne Sitzgruppe, hinten ruhige Lesezone.'],
  s_klassik: ['Klassisch', 'Kopfende an der Wand, Nachttische links und rechts, Teppich unter dem unteren Bettteil.'],
  s_frei: ['Bett frei mit Kopfteil-Wand', 'Hotel-Look: Bett vor halbhoher Wand mitten im Raum, dahinter Platz für Schrank oder Ankleide.'],
  s_fenster: ['Blick ins Grüne', 'Kopfende gegenüber dem Fenster – morgens Tageslicht, dazu ein Leseplatz am Fenster.'],
  b_seite: ['Licht von der Seite', 'Schreibtisch neben dem Fenster – keine Spiegelung, kein Gegenlicht, Stuhl am Tisch.'],
  b_chef: ['Chef-Schreibtisch frei', 'Schreibtisch frei im Raum, Rücken zur Wand, Blick zur Tür – mit Besucherstuhl.'],
  b_wand: ['Fokus an der Wand', 'Konzentriert arbeiten mit Blick zur Wand, wenig Ablenkung.']
});
Object.values(D_KONZEPTE).flat().forEach((k) => { SONDER_KONZEPT[k] = (o, liste) => { const art = raumArt(o.raum), fn = art === 'wohn' ? dWohn : art === 'schlaf' ? dSchlaf : art === 'buero' ? dBuero : null; const r = fn ? fn(o, k, liste) : null; return r || { fehler: 'passt nicht zu diesem Raum' }; }; });
/* Reihenfolge der Ideen: siehe studioVarianten() in studio.js (D_KONZEPTE, Stil verschiebt den Start) */
