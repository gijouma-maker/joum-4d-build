/* Joum 4D Build – Heizlast-Überschlag Raum für Raum (Idee wie autarc, aber kostenlos aus der eigenen Skizze).
   Vereinfachtes Verfahren angelehnt an DIN EN 12831: Transmission (Außenwände, Fenster/Türen, Boden, Dach, Innenwände zu kälteren Räumen)
   + Lüftung (0,34 · n · V · Δθ). Typische U-Werte je Baualter (Gebäudetypologie). Ersetzt KEINE normgerechte Berechnung durch den Fachbetrieb. */
const HL_ALTER = [
  ['bis1948', 'bis 1948', { wand: 1.4, fenster: 2.8, dach: 1.2, boden: 1.2 }],
  ['1949', '1949–1978', { wand: 1.2, fenster: 2.8, dach: 0.9, boden: 1.0 }],
  ['1979', '1979–1994', { wand: 0.8, fenster: 2.6, dach: 0.5, boden: 0.7 }],
  ['1995', '1995–2009', { wand: 0.45, fenster: 1.6, dach: 0.3, boden: 0.45 }],
  ['2010', 'ab 2010 / Neubau', { wand: 0.24, fenster: 1.1, dach: 0.2, boden: 0.3 }],
  ['saniert', 'Altbau gedämmt + neue Fenster', { wand: 0.3, fenster: 1.1, dach: 0.2, boden: 0.5 }]
];
const HL_WP = [4, 6, 8, 10, 12, 14, 16, 20];
function hlSoll(name) { return /Bad|Dusche/.test(name) ? 24 : /Flur|Diele|Abstell|Hauswirtschaft|Technik|Garage|Keller|Ankleide/.test(name) ? 15 : /Schlaf/.test(name) ? 18 : 20; }
function hlEinst(d) { return (d.heiz = Object.assign({ alter: '1979', ta: -12, oben: 'dach', personen: 4, n: 0.5 }, d.heiz || {})); }
function heizlast(p) {
  const d = s3Daten(p), G = s3Geo(d), E = hlEinst(d), U = (HL_ALTER.find((x) => x[0] === E.alter) || HL_ALTER[2])[2], H = d.H / 100, ta = E.ta;
  const soll = {}; G.raeume.forEach((r) => { soll[r.key] = hlSoll(r.name); });
  const zeilen = G.raeume.map((r) => {
    const ti = soll[r.key], dT = ti - ta; let qT = 0, fA = 0, wA = 0;
    G.waende.forEach((w) => {
      const seite = w.raumA === r.key ? 'A' : w.raumB === r.key ? 'B' : null; if (!seite) return;
      const nach = seite === 'A' ? w.raumB : w.raumA;
      const oeff = (d.oeff[w.i] || []).map((o) => { const O = S3OEFF[o.typ] || S3OEFF.tuer; return { glas: !!O.glas, a: o.b / 100 * (Math.min(O.oben, H) - O.unten) }; });
      const glas = oeff.filter((o) => o.glas).reduce((s, o) => s + o.a, 0), tuer = oeff.filter((o) => !o.glas).reduce((s, o) => s + o.a, 0), brutto = w.L * H;
      if (!nach) { // Außenwand
        fA += glas; wA += Math.max(0, brutto - glas - tuer);
        qT += U.wand * Math.max(0, brutto - glas - tuer) * dT + U.fenster * glas * dT + 1.8 * tuer * dT;
      } else if (soll[nach] < ti) qT += 1.5 * Math.max(0, brutto - tuer) * (ti - soll[nach]) + 2.0 * tuer * (ti - soll[nach]);
    });
    qT += U.boden * r.flaeche * dT * 0.5; // gegen Erdreich (Temperatur-Korrektur 0,5)
    if (E.oben === 'dach') qT += U.dach * r.flaeche * dT;
    const qV = 0.34 * E.n * r.flaeche * H * dT, q = Math.round((qT + qV) / 10) * 10;
    return { r, ti, q, fA, wA };
  });
  const summe = zeilen.reduce((s, z) => s + z.q, 0), flaeche = G.raeume.reduce((s, r) => s + r.flaeche, 0), ww = E.personen * 250, ges = summe + ww;
  const wp = HL_WP.find((x) => x * 1000 >= ges) || Math.ceil(ges / 1000);
  return { zeilen, summe, flaeche, ww, ges, wp, E, U, wqm: flaeche ? summe / flaeche : 0 };
}
function heizlastHtml(p, kompakt) {
  const h = heizlast(p), E = h.E, d = s3Daten(p), kw = (x) => zahl(Math.round(x / 100) / 10);
  const chips = (opts, key, wert) => `<div class="s3-kats" style="flex-wrap:wrap">${opts.map(([k, n]) => `<button class="chip ${String(wert) === String(k) ? 'an' : ''}" data-akt="hlSetz" data-k="${key}" data-v="${k}">${n}</button>`).join('')}</div>`;
  return `${kompakt ? '' : `<p class="klein grau s3-lbl">Baujahr / Zustand</p>${chips(HL_ALTER.map((x) => [x[0], x[1]]), 'alter', E.alter)}
    <p class="klein grau s3-lbl">Norm-Außentemperatur (Region)</p>${chips([[-10, '−10 °C (mild)'], [-12, '−12 °C'], [-14, '−14 °C'], [-16, '−16 °C (kalt)']], 'ta', E.ta)}
    <p class="klein grau s3-lbl">Darüber</p>${chips([['dach', 'Dach / unbeheizt'], ['geschoss', 'beheiztes Geschoss']], 'oben', E.oben)}
    <p class="klein grau s3-lbl">Personen (Warmwasser)</p>${chips([[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], 'personen', E.personen)}`}
    <div class="hl-gross"><span>Heizlast (Überschlag)</span><b>${kw(h.summe)} kW</b><em>${zahl(Math.round(h.flaeche * 10) / 10)} m² · ${zahl(Math.round(h.wqm))} W/m²</em></div>
    <table class="pm-tab hl-tab"><tr><th>Raum</th><th>Fläche</th><th>θ innen</th><th>Heizlast</th></tr>${h.zeilen.map((z) => `<tr><td>${esc(z.r.name)}</td><td>${zahl(Math.round(z.r.flaeche * 10) / 10)} m²</td><td>${z.ti} °C</td><td><b>${zahl(z.q)} W</b></td></tr>`).join('')}</table>
    <p class="klein">Mit Warmwasser (${E.personen} Pers. ≈ ${zahl(h.ww)} W): <b>${kw(h.ges)} kW</b> → Wärmepumpe etwa <b>${h.wp} kW</b>.${h.wqm > 120 ? ' Hoher Wert – Dämmung oder neue Fenster lohnen sich vor dem Wärmepumpen-Kauf.' : h.wqm < 50 ? ' Guter Wert – ideal für Wärmepumpe mit Fußbodenheizung.' : ''}</p>
    <p class="klein grau">Überschlag nach vereinfachtem Verfahren (angelehnt an DIN EN 12831) mit typischen U-Werten für das Baujahr. Für Förderung und Auslegung braucht es die normgerechte, raumweise Berechnung durch einen Fachbetrieb.</p>
    ${kompakt ? '' : `<div class="zeile wrap"><button class="btn" data-akt="hlProfi">Heizungsbauer fragen</button><a class="btn hell" href="https://www.umweltbundesamt.de/gebaeudecheck-waermepumpe" target="_blank" rel="noopener">Gebäudecheck Wärmepumpe (UBA, kostenlos)</a></div>`}`;
}
AKT.s3Heizlast = () => { S3.blatt = { art: 'heizlast' }; s3BlattZeigen(); };
AKT.hlSetz = (dd) => { const p = projekt(S3.pid) || projekt(dd.id); if (!p) return; const d = s3Daten(p), E = hlEinst(d); E[dd.k] = ['ta', 'personen'].includes(dd.k) ? +dd.v : dd.v; speichern(); s3BlattZeigen(); };
AKT.hlProfi = () => { const p = projekt(S3.pid); if (!p) return; const h = heizlast(p); if (typeof FN !== 'undefined') { FN.fach = 'energie'; FN.text = `Heizlast-Überschlag aus Joum 4D: ${zahl(Math.round(h.summe / 100) / 10)} kW (${zahl(Math.round(h.flaeche))} m², Baujahr ${(HL_ALTER.find((x) => x[0] === h.E.alter) || [])[1]}). Bitte normgerechte Heizlast nach DIN EN 12831 und Angebot Wärmepumpe ca. ${h.wp} kW.`; } geh('#/frage-neu'); };
const s3BlattZeigenH = s3BlattZeigen;
s3BlattZeigen = function () { const B = S3.blatt, el = document.getElementById('s3-blatt'); if (!B || !el || B.art !== 'heizlast') return s3BlattZeigenH();
  el.innerHTML = `<div class="s3-griff"></div><div class="s3-kopf"><b>Heizlast & Wärmepumpe</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>` + heizlastHtml(projekt(S3.pid)); el.classList.add('an'); };
