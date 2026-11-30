/* Joum 4D Build – Umbau: offen wohnen (Grundriss hochladen → Wände rausnehmen → im 3D ansehen)
   Wände werden NICHT aus dem Plan gelöscht, sondern als „abgerissen“ markiert (Öffnung über die ganze Wand):
   Räume, Namen, Böden und Möbel bleiben stabil, alles ist umkehrbar. Pro Wand: Einschätzung tragend/nicht tragend
   (Außenwand, Wanddicke aus dem Plan), Unterzug bei vermutlich tragenden Wänden, Kosten-Richtwerte, Statiker-Hinweis. */
const UMB_TYP = [
  ['kueche', /küche|kueche|kochen|kitchen/i], ['essen', /ess|dining/i], ['wohnen', /wohn|living/i], ['flur', /flur|diele|gang|eingang|hall/i],
  ['nass', /bad|wc|dusch|toilet|bath/i], ['schlaf', /schlaf|eltern|bedroom|kind|gäste|gast|zimmer\s*\d|^zimmer$/i], ['neben', /abstell|hwr|hauswirt|technik|geräte|speis|keller|ankleide|garage/i],
  ['arbeit', /arbeit|büro|buero|office/i], ['winter', /wintergarten/i]];
function umbRaumTyp(name) { const t = UMB_TYP.find(([, re]) => re.test(name || '')); return t ? t[0] : 'unbekannt'; }
function umbDicke(p, d, i) { const l = d.linien[i]; return p && p.skizzeDicke && l ? p.skizzeDicke[skWandSchluessel(l)] || 0 : 0; }
function umbWandInfo(p, d, G, w) {
  const dicke = umbDicke(p, d, w.i), H = (d.H || 250) / 100, m2 = w.L * H;
  if (w.aussen) return { art: 'aussen', dicke, txt: 'Außenwand – trägt das Haus. Nur Öffnung mit Statiker und Bauamt, nicht komplett entfernen.', kosten: [4000, 9000] };
  if (dicke >= 17) return { art: 'tragend', dicke, txt: `Wanddicke ca. ${dicke} cm – vermutlich tragend. Nur mit Statiker: Stahlträger/Unterzug, Abstützung während des Umbaus.`, kosten: [Math.round(2000 + w.L * 500), Math.round(4500 + w.L * 1100)], traeger: true }; // Richtwert: Stahlträger + Abstützung + Statik, je Öffnung
  if (dicke > 0) return { art: 'leicht', dicke, txt: `Wanddicke ca. ${dicke} cm – vermutlich nichttragend (Trockenbau/dünnes Mauerwerk). Trotzdem vorher prüfen lassen (Leitungen, Decke).`, kosten: [Math.round(m2 * 60 + 400), Math.round(m2 * 130 + 900)] };
  return { art: 'unklar', dicke: 0, txt: 'Wanddicke unbekannt – vor dem Abriss vom Statiker prüfen lassen, ob die Wand trägt.', kosten: [Math.round(m2 * 60 + 400), Math.round(4500 + w.L * 1100)], traeger: true };
}
function umbIstOffen(d, i) { return (d.oeff[i] || []).some((o) => o.typ === 'abriss'); }
function umbOeffnen(p, d, G, w) { const inf = umbWandInfo(p, d, G, w); if (inf.art === 'aussen') return false; d.oeff[w.i] = (d.oeff[w.i] || []).filter((o) => o.typ !== 'abriss' && !(S3OEFF[o.typ] || {}).geh); d.oeff[w.i].push({ typ: 'abriss', t: 0.5, b: 9999, traeger: !!inf.traeger }); return true; }
function umbSchliessen(d, i) { d.oeff[i] = (d.oeff[i] || []).filter((o) => o.typ !== 'abriss'); }
// Vorschläge: welche Raumpaare werden verbunden
const UMB_IDEEN = [
  { id: 'kueche', n: 'Küche öffnen', txt: 'Küche zum Essbereich bzw. Wohnzimmer hin offen – Kochen und Reden zugleich.', paare: [['kueche', 'essen'], ['kueche', 'wohnen']] },
  { id: 'wek', n: 'Wohnen, Essen, Küche offen', txt: 'Ein großer, heller Wohnraum – der Klassiker beim Renovieren.', paare: [['kueche', 'essen'], ['kueche', 'wohnen'], ['essen', 'wohnen']] },
  { id: 'flur', n: 'Offen inkl. Flur', txt: 'Auch der Flur wird Teil des Wohnraums – wirkt viel größer (Tür zum Bad/Schlafen bleibt).', paare: [['kueche', 'essen'], ['kueche', 'wohnen'], ['essen', 'wohnen'], ['flur', 'wohnen'], ['flur', 'essen'], ['flur', 'kueche']] },
  { id: 'loft', n: 'Loft – alles offen', txt: 'Alles offen außer Bad, WC, Schlafzimmern und Nebenräumen.', loft: true }];
function umbPassendeWaende(p, d, G, idee) {
  const typ = {}; G.raeume.forEach((r) => { typ[r.key] = umbRaumTyp(r.name); });
  const zu = ['nass', 'schlaf', 'neben'];
  return G.waende.filter((w) => { if (w.aussen || !w.raumA || !w.raumB) return false; const a = typ[w.raumA], b = typ[w.raumB];
    if (idee.loft) return !zu.includes(a) && !zu.includes(b) && a !== 'unbekannt' && b !== 'unbekannt';
    return idee.paare.some(([x, y]) => (a === x && b === y) || (a === y && b === x)); });
}
AKT.s3Umbau = () => { S3.blatt = { art: 'umbau' }; s3BlattZeigen(); };
const s3BlattZeigenU = s3BlattZeigen;
s3BlattZeigen = function () { const B = S3.blatt, el = document.getElementById('s3-blatt'); if (!B || !el || B.art !== 'umbau') return s3BlattZeigenU();
  const p = projekt(S3.pid), d = s3Daten(p), G = s3Geo(d), typ = G.raeume.map((r) => umbRaumTyp(r.name)), unbenannt = typ.filter((t) => t === 'unbekannt').length;
  const offen = G.waende.filter((w) => umbIstOffen(d, w.i)), inf = offen.map((w) => umbWandInfo(p, d, G, w)), kmin = inf.reduce((a, x) => a + x.kosten[0], 0), kmax = inf.reduce((a, x) => a + x.kosten[1], 0), tragend = inf.filter((x) => x.art !== 'leicht').length;
  el.innerHTML = `<div class="s3-griff"></div><div class="s3-kopf"><b>Umbau: offen wohnen</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
    ${unbenannt ? `<p class="klein">${unbenannt} Raum/Räume ohne Namen – damit die Vorschläge passen, Räume benennen (Küche, Essen, Wohnen, Flur …).</p><button class="btn hell" data-akt="s3Umbenennen">Raum benennen</button>` : ''}
    <div class="umb-ideen">${UMB_IDEEN.map((i) => { const n = umbPassendeWaende(p, d, G, i).length; return `<button class="umb-idee" data-akt="umbIdee" data-i="${i.id}" ${n ? '' : 'disabled'}><b>${i.n}</b><span>${i.txt}</span><em>${n ? n + (n === 1 ? ' Wand' : ' Wände') : 'passt hier nicht'}</em></button>`; }).join('')}</div>
    <p class="klein s3-lbl"><b>Eigene Idee:</b> Räume antippen, die ein Raum werden sollen</p>
    <div class="s3-kats">${G.raeume.map((r) => `<button class="chip ${(S3.umbWahl || []).includes(r.key) ? 'an' : ''}" data-akt="umbWahl" data-k="${esc(r.key)}">${r.nr} · ${esc(r.name)}</button>`).join('')}</div>
    ${(S3.umbWahl || []).length >= 2 ? `<button class="btn voll" data-akt="umbVerbinden">${S3.umbWahl.length} Räume verbinden</button>` : ''}
    <p class="klein grau">Oder einzeln: im 3D eine Wand antippen → „Wand entfernen“.</p>
    ${offen.length ? `<div class="karte klein"><b>${offen.length} ${offen.length === 1 ? 'Wand' : 'Wände'} geöffnet</b> · grob ${pcEuro(kmin)} – ${pcEuro(kmax)}
      ${tragend ? `<p style="color:#f2b36b">${tragend} davon vermutlich tragend oder unklar: im 3D mit Unterzug dargestellt. Vor dem Abriss Statiker beauftragen (Kosten Statik ca. 500–1.500 €), ggf. Bauantrag.</p>` : '<p>Nach Wanddicke vermutlich alle nichttragend – trotzdem vorher prüfen lassen (Leitungen in der Wand, Deckenlast).</p>'}
      <p class="grau">Dazu: Boden im Übergang angleichen, Heizkörper/Steckdosen versetzen, Lüftung der offenen Küche (Umluft/Abluft) einplanen.</p>
      <div class="zeile wrap"><button class="btn hell" data-akt="umbAlleZu">Alle Wände wieder schließen</button><button class="btn hell" data-akt="umbStatiker">Statiker fragen</button></div></div>` : ''}`;
  el.classList.add('an'); };
AKT.umbIdee = (dd) => { const p = projekt(S3.pid), d = s3Daten(p), G = s3Geo(d), idee = UMB_IDEEN.find((x) => x.id === dd.i); if (!idee) return;
  const ws = umbPassendeWaende(p, d, G, idee); let n = 0; ws.forEach((w) => { if (umbOeffnen(p, d, G, w)) n++; });
  // Boden in den verbundenen Räumen angleichen
  const keys = new Set(); ws.forEach((w) => { keys.add(w.raumA); keys.add(w.raumB); }); if (d.bodenR) keys.forEach((k) => { delete d.bodenR[k]; });
  speichern(idee.n); s3Neu(idee.n); S3.blatt = { art: 'umbau' }; s3BlattZeigen(); toast(n + (n === 1 ? ' Wand' : ' Wände') + ' geöffnet – ' + idee.n); };
AKT.umbAlleZu = () => { const d = s3Daten(projekt(S3.pid)); Object.keys(d.oeff).forEach((i) => umbSchliessen(d, i)); speichern('Wände geschlossen'); s3Neu('Wände geschlossen'); S3.blatt = { art: 'umbau' }; s3BlattZeigen(); };
AKT.umbStatiker = () => { if (ROUTEN['frage-neu']) geh('#/frage-neu?fach=statik&p=' + S3.pid); else info('Ein Statiker (Tragwerksplaner) prüft vor Ort, ob die Wand trägt, und plant den Stahlträger. Frag bei der Ingenieurkammer deines Bundeslandes nach Statikern in der Nähe.'); };
// Einzelne Wand: statt löschen (verschiebt Räume) jetzt „abreißen“ mit Einschätzung – umkehrbar
AKT.s3WandWeg = () => { const p = projekt(S3.pid), d = s3Daten(p), G = s3Geo(d), w = G.waende.find((x) => x.i === S3.blatt.i); if (!w) return;
  if (umbIstOffen(d, w.i)) { umbSchliessen(d, w.i); speichern('Wand wieder geschlossen'); s3Neu('Wand geschlossen'); return; }
  const inf = umbWandInfo(p, d, G, w);
  if (inf.art === 'aussen') return info(inf.txt + ' Tipp: Tür oder großes Fenster einbauen statt Abriss.');
  frage(inf.txt + ` Grobe Kosten: ${pcEuro(inf.kosten[0])} – ${pcEuro(inf.kosten[1])}. Wand im 3D entfernen?`, () => { umbOeffnen(p, d, G, w); speichern('Wand entfernt'); s3Neu('Wand entfernt'); S3.blatt = { art: 'umbau' }; s3BlattZeigen(); });
};

AKT.umbWahl = (dd) => { const w = S3.umbWahl = S3.umbWahl || [], i = w.indexOf(dd.k); if (i >= 0) w.splice(i, 1); else w.push(dd.k); s3BlattZeigen(); };
AKT.umbVerbinden = () => { const p = projekt(S3.pid), d = s3Daten(p), G = s3Geo(d), wahl = S3.umbWahl || [];
  const ws = G.waende.filter((w) => !w.aussen && wahl.includes(w.raumA) && wahl.includes(w.raumB));
  if (!ws.length) return info('Diese Räume grenzen nicht direkt aneinander. Wähle Räume, die eine gemeinsame Wand haben (z. B. auch den Flur dazwischen).');
  ws.forEach((w) => umbOeffnen(p, d, G, w)); if (d.bodenR) wahl.forEach((k) => { delete d.bodenR[k]; });
  S3.umbWahl = []; speichern('Räume verbunden'); s3Neu('Räume verbunden'); S3.blatt = { art: 'umbau' }; s3BlattZeigen(); toast(ws.length + (ws.length === 1 ? ' Wand' : ' Wände') + ' geöffnet'); };
