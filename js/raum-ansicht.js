/* Joum 4D Build – Raumansicht (Puppenhaus pro Raum, wie in den frühen Versionen):
   Kamera schräg von oben auf den gewählten Raum, Wände zwischen Kamera und Raum werden automatisch ausgeblendet,
   drehen/zoomen mit den Fingern. Im Rundgang: zwei Finger zusammenziehen → zurück in die Raumansicht. */
function s3RaumBox(r) { let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; r.poly.forEach(([x, z]) => { x1 = Math.min(x1, x); x2 = Math.max(x2, x); z1 = Math.min(z1, z); z2 = Math.max(z2, z); }); return { x1, x2, z1, z2, cx: (x1 + x2) / 2, cz: (z1 + z2) / 2, g: Math.max(x2 - x1, z2 - z1, 2.5) }; }
function s3RaumFokus(key, ms) {
  const v = S3.v; if (!v || !v.ctl) return; const G = v.G, r = G.raeume.find((x) => x.key === key) || G.raeume[0]; if (!r) return; S3.raum = r.key;
  const b = s3RaumBox(r), hoch = (v.box.clientHeight || 400) > (v.box.clientWidth || 360) * 1.1 ? 1.35 : 1, dist = (b.g * 1.15 + 2) * hoch, el = 0.95, az = v.fokusAz != null ? v.fokusAz : 0.55;
  const pos = [b.cx + Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist + 0.4, b.cz + Math.cos(az) * Math.cos(el) * dist];
  if (!ms || ms < 5) { v.cam.position.set(...pos); v.ctl.target.set(b.cx, 0.5, b.cz); v.cam.lookAt(b.cx, 0.5, b.cz); v.ctl.update(); } else s3Fliegen(pos, [b.cx, 0.5, b.cz], ms);
  try { s3Leiste(); } catch (e) {}
}
// Wände, deren Linie zwischen Kamera und Blickpunkt liegt, ausblenden (samt Türen/Fenstern und Kanten dieser Wand)
function s3Ausschnitt(v) {
  const c = v.cam.position, t = v.ctl.target, key = [c.x, c.z, t.x, t.z].map((n) => n.toFixed(2)).join('|'); if (v.ausKey === key) return; v.ausKey = key;
  if (!v.wandObj) { v.wandObj = {}; v.welt.traverse((o) => { const u = o.userData; if (u && u.art === 'wand' && u.i != null && (o.isMesh || o.isGroup)) (v.wandObj[u.i] = v.wandObj[u.i] || []).push(o); }); }
  const dx = t.x - c.x, dz = t.z - c.z;
  v.G.waende.forEach((w) => { const ex = w.bx - w.ax, ez = w.bz - w.az, den = dx * ez - dz * ex; let weg = false;
    if (Math.abs(den) > 1e-9) { const s = ((w.ax - c.x) * ez - (w.az - c.z) * ex) / den, u = ((w.ax - c.x) * dz - (w.az - c.z) * dx) / den; weg = s > 0 && s < 1.02 && u > -0.15 && u < 1.15; }
    (v.wandObj[w.i] || []).forEach((o) => { o.visible = !weg; }); const k = v.kantenWand && v.kantenWand[w.i]; if (k) k.visible = !weg; });
}
const S3_OBEN_ALT = s3Oben;
s3Oben = function () {
  S3_OBEN_ALT(); const v = S3.v, ctl = v.ctl, G = v.G, gr = Math.max(G.B, G.T, 3);
  ctl.maxPolarAngle = Math.PI * 0.46; ctl.minDistance = 1.2; ctl.maxDistance = gr * 3 + 6; ctl.zoomSpeed = 1.2; v.wandObj = null; v.ausKey = '';
  (v.decke || []).forEach((d) => { d.visible = false; });
  if (S3.wohnZuerst || !S3.raum || !G.raeume.find((r) => r.key === S3.raum)) S3.raum = (G.raeume.find((r) => /wohn/i.test(r.name || '')) || G.raeume.slice().sort((a, b) => b.flaeche - a.flaeche)[0] || {}).key;
  S3.wohnZuerst = false; s3RaumFokus(S3.raum, 1);
  v.tick = () => { if (v.flug) v.flug(); else ctl.update(); s3Ausschnitt(v); };
  const h = document.getElementById('s3-hinweis'); if (h) h.textContent = 'Wischen = drehen · zwei Finger = zoomen · unten Raum wählen · „Rundgang“ = hineingehen';
};
// Rundgang: Zwei-Finger-Zusammenziehen = herauszoomen → Raumansicht
const S3_LAUFEN_ALT = s3Laufen;
s3Laufen = function () {
  S3_LAUFEN_ALT(); const v = S3.v, el = v.r.domElement, f = new Map(); let start = 0;
  const ab = () => { const [a, b] = [...f.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  el.addEventListener('pointerdown', (e) => { f.set(e.pointerId, [e.clientX, e.clientY]); if (f.size === 2) start = ab(); });
  el.addEventListener('pointermove', (e) => { if (!f.has(e.pointerId)) return; f.set(e.pointerId, [e.clientX, e.clientY]); if (f.size === 2 && start > 40 && ab() < start * 0.65 && S3.modus === 'laufen') { f.clear(); start = 0; toast('Raumansicht'); AKT.s3Modus({ m: 'oben' }); } });
  ['pointerup', 'pointercancel'].forEach((ty) => el.addEventListener(ty, (e) => { f.delete(e.pointerId); }));
  const h = document.getElementById('s3-hinweis'); if (h && !/Finger/.test(h.textContent)) h.textContent = 'Wischen = umsehen · Boden antippen = hingehen · zwei Finger zusammen = Raumansicht';
};

/* ---------- Raum antippen → hineinzoomen + Auswahl, was man machen möchte ---------- */
function s3RaumAntippen(key) {
  if (!key) return; S3.raum = key;
  if (S3.modus !== 'oben') { S3.blattNach = { art: 'raumwahl', raum: key }; AKT.s3Modus({ m: 'oben' }); return; }
  s3RaumFokus(key, 800); S3.blatt = { art: 'raumwahl', raum: key }; setTimeout(s3BlattZeigen, 350);
}
const S3_OBEN_B = s3Oben;
s3Oben = function () { S3_OBEN_B(); if (S3.blattNach) { const b = S3.blattNach; S3.blattNach = null; setTimeout(() => { S3.blatt = b; s3BlattZeigen(); }, 700); } };
/* ---------- Wand antippen → erst fragen: beibehalten, Farbe ändern oder abreißen ---------- */
function umbTraegerText(p, d, G, w) {
  const inf = umbWandInfo(p, d, G, w), L = w.L, auf = 0.25, lang = L + 2 * auf, dick = inf.dicke ? inf.dicke + ' cm' : 'unbekannt';
  if (inf.art === 'aussen') return { titel: 'Außenwand – nicht abreißen', farbe: 'rot', text: `Außenwände tragen das Haus und halten Wetter ab. Möglich ist nur eine Öffnung (Tür, großes Fenster) mit Statiker und meist Bauantrag.`, traeger: true };
  if (inf.art === 'leicht') return { titel: 'Zwischenwand – kein Träger nötig', farbe: 'gruen', text: `Wanddicke ${dick}: typische nichttragende Zwischenwand (Trockenbau oder dünnes Mauerwerk). Sie kann ohne Träger entfernt werden. Vorher prüfen: Leitungen in der Wand (Strom, Wasser, Heizung), Boden und Decke an der Stelle schließen.`, traeger: false, kosten: inf.kosten };
  if (inf.art === 'tragend') return { titel: 'Tragende Wand – Träger nötig', farbe: 'orange', text: `Wanddicke ${dick}: diese Wand trägt vermutlich Decke oder Dach. Beim Abriss braucht es einen Stahlträger (Unterzug) über die ganze Öffnung: Spannweite ${zahl(Math.round(L * 100) / 100)} m, Trägerlänge mit Auflagern ca. ${zahl(Math.round(lang * 100) / 100)} m (je ca. 25 cm in die Nachbarwände). Das Profil (z. B. HEB) berechnet der Statiker; während des Umbaus wird die Decke abgestützt. Im 3D siehst du den Unterzug unter der Decke.`, traeger: true, kosten: inf.kosten };
  return { titel: 'Unklar – vom Statiker prüfen lassen', farbe: 'orange', text: `Die Wanddicke ist aus dem Plan nicht bekannt. Ob ein Träger nötig ist, kann nur ein Statiker vor Ort sagen. Faustregel: Zwischenwände sind meist 10–12 cm dick, tragende Innenwände 17,5–24 cm oder mehr.`, traeger: true, kosten: inf.kosten };
}
const s3BlattZeigenW = s3BlattZeigen;
s3BlattZeigen = function () {
  const B = S3.blatt, el = document.getElementById('s3-blatt');
  if (!B || !el || !['raumwahl', 'wandwahl', 'wandergebnis'].includes(B.art) && !(B.art === 'wand' && !B.detail && !B.alle)) return s3BlattZeigenW();
  const p = projekt(S3.pid), d = s3Daten(p), G = s3Geo(d); let h = '';
  if (B.art === 'raumwahl') { const r = G.raeume.find((x) => x.key === B.raum); if (!r) return s3BlattZeigenW();
    const li = s3LichtFlaeche(p, r); h = `<div class="s3-kopf"><b>${esc(r.name)} · ${zahl(Math.round(li * 10) / 10)} m²</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
      <p class="klein grau">Was möchtest du hier machen? Wände kannst du auch direkt im Bild antippen.</p>
      <div class="umb-ideen"><button class="umb-idee" data-akt="rwMoebel"><b>Möbel & Einrichtung</b><span>Ideen für diesen Raum, Möbel hinzufügen</span></button>
        <button class="umb-idee" data-akt="rwGestalten"><b>Boden & Wände gestalten</b><span>Boden, Wandfarbe, Paneele, Fliesen</span></button>
        <button class="umb-idee" data-akt="rwOeffnen"><b>Wand öffnen / abreißen</b><span>Mit Nachbarraum verbinden, Träger-Check</span></button>
        <button class="umb-idee" data-akt="s3Hinein"><b>Hineingehen</b><span>Rundgang auf Augenhöhe</span></button></div>`; }
  else if (B.art === 'wand') { const w = G.waende.find((x) => x.i === B.i); if (!w) return s3BlattZeigenW(); const inf = umbWandInfo(p, d, G, w), offen = umbIstOffen(d, w.i);
    const nb = [w.raumA, w.raumB].map((k) => (G.raeume.find((r) => r.key === k) || {}).name).filter(Boolean).join(' ↔ ') || (w.aussen ? 'Außenwand' : '');
    h = `<div class="s3-kopf"><b>Wand · ${zahl(Math.round(w.L * 100) / 100)} m${inf.dicke ? ' · ' + inf.dicke + ' cm dick' : ''}</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
      <p class="klein grau">${esc(nb)} · ${inf.art === 'aussen' ? 'Außenwand' : inf.art === 'tragend' ? 'vermutlich tragend' : inf.art === 'leicht' ? 'vermutlich Zwischenwand' : 'Tragfähigkeit unklar'}</p>
      <div class="umb-ideen"><button class="umb-idee" data-akt="s3Zu"><b>Beibehalten</b><span>Nichts ändern</span></button>
        <button class="umb-idee" data-akt="wwFarbe"><b>Farbe & Material</b><span>Farbe, Paneele, Tapete, Fliesen</span></button>
        ${offen ? '<button class="umb-idee" data-akt="wwZu"><b>Wieder schließen</b><span>Abriss rückgängig</span></button>' : `<button class="umb-idee" data-akt="wwAbriss" ${inf.art === 'aussen' ? 'disabled' : ''}><b>Abreißen</b><span>${inf.art === 'aussen' ? 'Außenwand – nicht möglich' : 'mit Träger-Check und Kosten'}</span></button>`}</div>`; }
  else if (B.art === 'wandergebnis') { const w = G.waende.find((x) => x.i === B.i); if (!w) return s3BlattZeigenW(); const e = umbTraegerText(p, d, G, w);
    h = `<div class="s3-kopf"><b>Wand abgerissen</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
      <div class="ww-ergebnis ${e.farbe}"><b>${esc(e.titel)}</b><p>${esc(e.text)}</p>${e.kosten ? `<p><b>Grobe Kosten:</b> ${pcEuro(e.kosten[0])} – ${pcEuro(e.kosten[1])}${e.traeger ? ' (inkl. Träger, Abstützung, Statik)' : ' (Abriss, Entsorgung, Wand-/Bodenanschluss)'}</p>` : ''}</div>
      <p class="klein grau">Richtwerte – ersetzen keine Statik. Tragende Wände nur mit Statiker und ggf. Bauantrag entfernen.</p>
      <div class="zeile wrap"><button class="btn hell" data-akt="wwZu">Rückgängig</button>${e.traeger ? '<button class="btn hell" data-akt="umbStatiker">Statiker fragen</button>' : ''}<button class="btn" data-akt="s3Zu">Fertig</button></div>`; }
  el.innerHTML = '<div class="s3-griff"></div>' + h; el.classList.add('an');
};
AKT.rwMoebel = () => { const k = S3.blatt && S3.blatt.raum; S3.blatt = null; const el = document.getElementById('s3-blatt'); if (el) el.classList.remove('an'); S3.raum = k; if (!S3.ideen) AKT.s3Ideen(); };
AKT.rwGestalten = () => { const k = S3.blatt && S3.blatt.raum; S3.kat = null; S3.blatt = { art: 'boden', raum: k }; s3BlattZeigen(); };
AKT.rwOeffnen = () => { const k = S3.blatt && S3.blatt.raum; S3.umbWahl = k ? [k] : []; S3.blatt = { art: 'umbau' }; s3BlattZeigen(); toast('Nachbarraum antippen, der dazugehören soll – oder im Bild eine Wand antippen'); };
AKT.wwFarbe = () => { if (!S3.blatt) return; S3.blatt.detail = true; s3BlattZeigen(); };
AKT.wwAbriss = () => { const p = projekt(S3.pid), d = s3Daten(p), G = s3Geo(d), w = G.waende.find((x) => x.i === S3.blatt.i); if (!w) return; if (!umbOeffnen(p, d, G, w)) return; speichern('Wand abgerissen'); s3Neu('Wand abgerissen'); S3.blatt = { art: 'wandergebnis', i: w.i }; setTimeout(s3BlattZeigen, 50); };
AKT.wwZu = () => { const d = s3Daten(projekt(S3.pid)), i = S3.blatt && S3.blatt.i; if (i == null) return; umbSchliessen(d, i); speichern('Wand wieder geschlossen'); s3Neu('Wand geschlossen'); S3.blatt = null; const el = document.getElementById('s3-blatt'); if (el) el.classList.remove('an'); toast('Wand wieder geschlossen'); };

/* Lichte Fläche (wie im Bauplan: innen zwischen den Wänden), 3D rechnet bis Wandmitte */
function s3LichtFlaeche(p, r) { const v = Object.values((p && p.skizzeDicke) || {}).filter((x) => x > 0).sort((a, b) => a - b); if (!v.length || !r.poly) return r.flaeche; const h = v[Math.floor(v.length / 2)] / 200; let u = 0; r.poly.forEach((a, i) => { const b = r.poly[(i + 1) % r.poly.length]; u += Math.hypot(b[0] - a[0], b[1] - a[1]); }); return Math.max(r.flaeche * 0.5, r.flaeche - u * h); }
