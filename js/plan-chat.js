/* Joum 4D Build – Planungs-Chat im 3D: Sprachnachricht (gedrückt halten) oder Text → App versteht und setzt um.
   Läuft im Handy (Spracherkennung des Browsers, kostenlos). Beispiele: „Raum 3 ist die Küche“, „Küche und Wohnzimmer offen“,
   „Boden Fischgrät“, „Wände salbeigrün“, „Stil Japandi“, „Das Haus ist 10 Meter breit“, „Einrichten“, „Zeig das Bad“. */
const PC_RAUM = [[/küche|kueche/, 'küche'], [/wohn/, 'wohn'], [/ess/, 'ess'], [/flur|diele|gang|eingang/, 'flur'], [/gäste-?wc|\bwc\b|toilette/, 'wc'], [/bad|dusche/, 'bad'], [/schlaf|eltern/, 'schlaf'],
  [/kind/, 'kind'], [/arbeit|büro|buero/, 'arbeit'], [/hwr|hauswirt|wasch/, 'hauswirt'], [/abstell/, 'abstell'], [/wintergarten/, 'wintergarten'], [/geräte|geraete/, 'geräte'], [/ankleide/, 'ankleide']];
const PC_NAME = { küche: 'Küche', wohn: 'Wohnzimmer', ess: 'Esszimmer', flur: 'Flur', wc: 'Gäste-WC', bad: 'Bad', schlaf: 'Schlafzimmer', kind: 'Kinderzimmer', arbeit: 'Arbeitszimmer', hauswirt: 'Hauswirtschaft', abstell: 'Abstellraum', wintergarten: 'Wintergarten', geräte: 'Geräteraum', ankleide: 'Ankleide' };
const PC_FARBE = [[/salbei/, '#a9b9a2', 'Salbeigrün'], [/oliv/, '#8a8f6a', 'Olivgrün'], [/grün/, '#8fa98a', 'Grün'], [/terrakotta|terracotta/, '#c4704f', 'Terrakotta'], [/beige|sand/, '#e3d5bf', 'Beige'], [/greige/, '#cfc6b8', 'Greige'],
  [/hellgrau/, '#d9d9d6', 'Hellgrau'], [/dunkelgrau|anthrazit/, '#4a4c50', 'Anthrazit'], [/grau/, '#a7a7a3', 'Grau'], [/dunkelblau|navy/, '#2f3e57', 'Dunkelblau'], [/blau/, '#9fb6cc', 'Blau'], [/rosa|rose|altrosa/, '#d9b3ad', 'Altrosa'],
  [/gelb|ocker/, '#d9b45a', 'Ocker'], [/schwarz/, '#2a2a2a', 'Schwarz'], [/warmweiß|warm weiß|creme/, '#f4efe4', 'Warmweiß'], [/weiß|weiss/, '#f6f5f2', 'Weiß']];
const PC_BODEN = [[/fischgr/, 'fischgraet'], [/chevron/, 'chevron'], [/versailles|tafel/, 'tafel'], [/landhaus/, 'landhaus'], [/parkett|dielen|holz|eiche|vinyl|laminat/, 'dielen'], [/terrazzo/, 'terrazzo'],
  [/mikrozement|beton|estrich/, 'mikroboden'], [/großformat|grossformat|120/, 'f12060'], [/fliese/, 'f6060'], [/marmor/, 'marmor'], [/sechseck|hexagon/, 'sechseck'], [/schachbrett/, 'schach'], [/zement/, 'zement'],
  [/travertin/, 'travertin'], [/cotto|terrakotta/, 'cotto'], [/kork/, 'kork'], [/linoleum/, 'linoleum'], [/teppich|sisal/, 'teppich'], [/epoxid|gieß/, 'epoxid']];
function pcFehlt(t, G) { const typ = PC_RAUM.filter(([re]) => re.test(t)).map(([, x]) => x).find((x) => !G.raeume.some((r) => PC_RAUM.find(([, y]) => y === x)[0].test((r.name || '').toLowerCase()))); return typ ? `Ich finde keinen Raum „${PC_NAME[typ]}“. Benenne ihn zuerst, z. B. „Raum 2 ist die ${PC_NAME[typ]}“ – die Nummern siehst du im Schnitt.` : ''; }
function pcKontext() { const p = projekt(S3.pid); if (!p) return null; const d = s3Daten(p), G = s3Geo(d); return { p, d, G }; }
// Räume im Satz finden: „Raum 3“ / „Zimmer 2“ / Raumtypen; „hier“/„dieser Raum“ = aktueller Raum
function pcRaeume(t, G) {
  const treffer = []; const nr = [...t.matchAll(/(?:raum|zimmer|nummer|nr\.?)\s*(\d{1,2})/g)].map((m) => +m[1]);
  nr.forEach((n) => { const r = G.raeume.find((x) => x.nr === n); if (r && !treffer.includes(r)) treffer.push(r); });
  PC_RAUM.forEach(([re, typ]) => { if (!re.test(t)) return; G.raeume.filter((r) => re.test((r.name || '').toLowerCase())).forEach((r) => { if (!treffer.includes(r)) treffer.push(r); }); });
  if (!treffer.length && /\b(hier|dieser|diesen|diese|aktuell)/.test(t) && S3.raum) { const r = G.raeume.find((x) => x.key === S3.raum); if (r) treffer.push(r); }
  return treffer;
}
function pcVerstehen(roh) {
  const t = roh.toLowerCase().replace(/[!?.]+$/, '').trim(), K = pcKontext(); if (!K) return 'Öffne zuerst ein Projekt im 3D.';
  const { p, d, G } = K, neu = (was) => { speichern(was); s3Neu(was); };
  // 1) Raum benennen: „Raum 3 ist die Küche“, „das hier ist das Bad“
  let m = t.match(/(?:raum|zimmer|nummer)\s*(\d{1,2})\s*(?:ist|wird|heißt|soll|als)\s*(?:die|das|der|ein|eine|mein|unser)?\s*(.+)$/) || (S3.raum && t.match(/^(?:das|dies|hier)\s*(?:hier)?\s*(?:ist|wird)\s*(?:die|das|der|ein|eine|mein|unser)?\s*(.+)$/) ? [null, null, t.match(/^(?:das|dies|hier)\s*(?:hier)?\s*(?:ist|wird)\s*(?:die|das|der|ein|eine|mein|unser)?\s*(.+)$/)[1]] : null);
  if (m) { const r = m[1] ? G.raeume.find((x) => x.nr === +m[1]) : G.raeume.find((x) => x.key === S3.raum); if (!r) return 'Diesen Raum finde ich nicht. Die Nummern stehen im Schnitt über den Räumen.';
    const typ = PC_RAUM.find(([re]) => re.test(m[2])), name = typ ? PC_NAME[typ[1]] : m[2].replace(/^\w/, (c) => c.toUpperCase()).slice(0, 30);
    d.raumNamen = d.raumNamen || {}; d.raumNamen[r.key] = name; neu('Raum benannt'); return `Raum ${r.nr} heißt jetzt „${name}“.`; }
  // 2) Maßstab: „das Haus ist 10 Meter breit“, „die Küche ist 4,2 m lang“
  m = t.match(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:m|meter)\b/);
  if (m && /(breit|lang|tief|groß)/.test(t)) { const ziel = parseFloat(m[1].replace(',', '.')), rr = pcRaeume(t, G); let ist;
    if (rr.length && !/(haus|gebäude|wohnung|grundriss|plan)/.test(t)) { let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9; rr[0].poly.forEach(([x, z]) => { x1 = Math.min(x1, x); x2 = Math.max(x2, x); z1 = Math.min(z1, z); z2 = Math.max(z2, z); }); ist = /breit/.test(t) ? Math.min(x2 - x1, z2 - z1) : Math.max(x2 - x1, z2 - z1); }
    else ist = /(breit)/.test(t) ? G.B : /(tief)/.test(t) ? G.T : Math.max(G.B, G.T);
    if (!ist || ziel < 0.5 || ziel > 80) return 'Das Maß kann ich nicht zuordnen.';
    const f = ziel / ist; (p.skizzeLinien || []).forEach((l) => { if (l[4]) l[4] = Math.round(l[4] * f); }); if (!(p.skizzeLinien || []).some((l) => l[4])) { const l = p.skizzeLinien[0]; l[4] = Math.round(Math.hypot(l[2] - l[0], l[3] - l[1]) * d.cmPx * f); }
    d.quelle = null; neu('Maßstab'); const G2 = s3Geo(s3Daten(p)); return `Maßstab angepasst (×${zahl(Math.round(f * 100) / 100)}). Grundriss jetzt ${zahl(Math.round(G2.B * 10) / 10)} × ${zahl(Math.round(G2.T * 10) / 10)} m.`; }
  // 3) Wände schließen / rückgängig
  if (/(schließ|schliess|zu ?mach|rückgängig|wieder zu|wand zurück|wände zurück)/.test(t)) { const rr = pcRaeume(t, G); let n = 0; G.waende.forEach((w) => { if (!umbIstOffen(d, w.i)) return; if (rr.length >= 2 && !(rr.some((r) => r.key === w.raumA) && rr.some((r) => r.key === w.raumB))) return; umbSchliessen(d, w.i); n++; }); neu('Wände geschlossen'); return n ? `${n} ${n === 1 ? 'Wand' : 'Wände'} wieder geschlossen.` : 'Es war keine Wand geöffnet.'; }
  // 4) Öffnen / verbinden
  if (/(offen|öffn|oeffn|auf ?mach|wand weg|wand raus|wände raus|durchbruch|verbind|zusammen|abreißen|abreissen)/.test(t)) {
    if (/(alles|loft|komplett)/.test(t)) { AKT.umbIdee({ i: 'loft' }); return 'Loft: alles offen außer Bad, WC, Schlafzimmern und Nebenräumen.'; }
    const rr = pcRaeume(t, G);
    if (rr.length === 1 && /küche|kueche/.test(rr[0].name.toLowerCase())) { const n = umbPassendeWaende(p, d, G, UMB_IDEEN[0]).length; if (n) { AKT.umbIdee({ i: 'kueche' }); return `Küche geöffnet (${n} ${n === 1 ? 'Wand' : 'Wände'}) – Einschätzung tragend/nicht tragend steht im Umbau-Blatt.`; } return 'Die Küche grenzt an keinen Wohn- oder Essraum. Sag z. B. „Küche und Flur offen“.'; }
    const fehlt = PC_RAUM.filter(([re]) => re.test(t)).map(([, typ]) => typ).filter((typ) => !G.raeume.some((r) => PC_RAUM.find(([, x]) => x === typ)[0].test((r.name || '').toLowerCase())));
    if (fehlt.length) return `Ich finde keinen Raum „${PC_NAME[fehlt[0]]}“. Benenne ihn zuerst, z. B. „Raum 2 ist die ${PC_NAME[fehlt[0]]}“.`;
    if (rr.length < 2) return 'Welche Räume sollen offen werden? Zum Beispiel: „Küche und Wohnzimmer offen“ oder „Raum 5 und Raum 6 verbinden“.';
    // gleicher Name mehrfach (z. B. drei „Flur“): nur den Raum nehmen, der an die anderen genannten Räume grenzt
    const nachbar = (a, b) => G.waende.some((w) => !w.aussen && ((w.raumA === a.key && w.raumB === b.key) || (w.raumA === b.key && w.raumB === a.key)));
    const gruppen = {}; rr.forEach((r) => { (gruppen[r.name] = gruppen[r.name] || []).push(r); });
    const mitte = (r) => { let x = 0, z = 0; r.poly.forEach(([a, b]) => { x += a; z += b; }); return [x / r.poly.length, z / r.poly.length]; };
    Object.keys(gruppen).forEach((n) => { const g = gruppen[n]; if (g.length < 2 || /\balle\b/.test(t)) return; const andere = rr.filter((r) => r.name !== n); if (!andere.length) return; const wert = (r) => { const [x, z] = mitte(r); return andere.filter((o) => nachbar(r, o)).length * 100 - andere.reduce((sum, o) => { const [ox, oz] = mitte(o); return sum + Math.hypot(ox - x, oz - z); }, 0) / andere.length; }; gruppen[n] = [g.slice().sort((a, b) => wert(b) - wert(a))[0]]; });
    rr.length = 0; Object.values(gruppen).forEach((g) => g.forEach((r) => rr.push(r)));
    const keys = rr.map((r) => r.key), ws = G.waende.filter((w) => !w.aussen && keys.includes(w.raumA) && keys.includes(w.raumB));
    if (!ws.length) return `${rr.map((r) => r.name).join(' und ')} haben keine gemeinsame Wand. Nimm den Raum dazwischen mit (z. B. den Flur).`;
    const inf = ws.map((w) => umbWandInfo(p, d, G, w)); ws.forEach((w) => umbOeffnen(p, d, G, w)); if (d.bodenR) keys.forEach((k) => { delete d.bodenR[k]; }); neu('Räume verbunden');
    const tr = inf.filter((x) => x.art !== 'leicht').length, kmin = inf.reduce((a, x) => a + x.kosten[0], 0), kmax = inf.reduce((a, x) => a + x.kosten[1], 0);
    return `${[...new Set(rr.map((r) => r.name))].join(', ')} sind jetzt offen (${ws.length} ${ws.length === 1 ? 'Wand' : 'Wände'}, grob ${pcEuro(kmin)}–${pcEuro(kmax)}).${tr ? ` ${tr} davon vermutlich tragend – mit Unterzug dargestellt, bitte Statiker fragen.` : ''}`; }
  // 5a) Hingehen zuerst: „zeig das Bad“, „geh in die Küche“
  { const ziel0 = pcRaeume(t, G); if (ziel0.length && /(zeig|geh |lauf|bring|wo ist|öffne das|nimm mich)/.test(t)) { const r = ziel0[0]; const chip = [...document.querySelectorAll('[data-akt="s3RaumChip"]')].find((c) => c.dataset.k === r.key); if (chip) chip.dispatchEvent(new MouseEvent('click', { bubbles: true })); return `${r.name}.`; } }
  // 5) Stil
  const stilWort = { japandi: 'japandi', skandinav: 'skandi', skandi: 'skandi', industrial: 'loft', loft: 'loft', landhaus: 'english', englisch: 'english', altbau: 'paris', pariser: 'paris', mediterran: 'medi', 'modern dunkel': 'dunkel', dunkel: 'dunkel', natur: 'natur', retro: 'retro', minimal: 'minimal', 'spa': 'bad', wellness: 'bad' };
  const sw = Object.keys(stilWort).find((k) => t.includes(k)), stil = sw ? S3STILE.find((s) => s.id === stilWort[sw]) : (/modern|hell/.test(t) && /stil/.test(t) ? S3STILE.find((s) => s.id === 'skandi') : null);
  if (stil && (/stil|look|design|wie|mach|gestalt/.test(t) || t.split(' ').length <= 3) && !(sw === 'natur' && /boden|wand/.test(t))) { AKT.s3Stil({ s: stil.id }); return `Stil „${stil.n}“: ${stil.info}`; }
  // 6) Boden
  const bo = PC_BODEN.find(([re]) => re.test(t));
  if (bo && (/boden|belag|verleg/.test(t) || !/wand|wände/.test(t))) { const M = S3M[bo[1]]; const rr = pcRaeume(t, G); const fe = pcFehlt(t, G); if (fe) return fe;
    if (rr.length) { d.bodenR = d.bodenR || {}; rr.forEach((r) => { d.bodenR[r.key] = { m: bo[1], f: M.f, f2: M.f2 }; }); } else { d.boden = { m: bo[1], f: M.f, f2: M.f2 }; d.bodenR = {}; }
    neu('Boden'); return `Boden: ${M.n}${rr.length ? ' in ' + rr.map((r) => r.name).join(', ') : ' in allen Räumen'}.`; }
  // 7) Wandfarbe
  const fa = PC_FARBE.find(([re]) => re.test(t));
  if (fa && /(wand|wände|streich|farbe|anmal)/.test(t)) { const fe = pcFehlt(t, G); if (fe) return fe; const rr = pcRaeume(t, G), keys = rr.map((r) => r.key); let n = 0;
    G.waende.forEach((w) => { const seiten = w.aussen ? [w.innen] : ['a', 'b']; seiten.forEach((sd) => { if (keys.length) { const raum = sd === 'a' ? w.raumA : w.raumB; if (!keys.includes(w.aussen ? (w.raumA || w.raumB) : raum)) return; } const z = s3Seite(d, w.i, sd); z.m = 'farbe'; z.f = fa[1]; n++; }); });
    neu('Wandfarbe'); return `Wände in ${fa[2]}${rr.length ? ' (' + rr.map((r) => r.name).join(', ') + ')' : ''} gestrichen.`; }
  // 8) Einrichten / Ideen
  if (/(einricht|möblier|moeblier|möbel rein|mach.*schön)/.test(t)) { try { nuAllesEinrichten(p); } catch (e) {} neu('Eingerichtet'); return 'Alle Räume nach Raumtyp eingerichtet. Sag „Ideen“ für andere Varianten.'; }
  if (/(idee|vorschl|variante)/.test(t)) { if (!S3.ideen) AKT.s3Ideen(); return 'Ideen-Karten sind offen – wischen und antippen.'; }
  // 9) Hingehen: „zeig das Bad“, „geh in die Küche“
  const ziel = pcRaeume(t, G);
  if (ziel.length && /(zeig|geh|lauf|bring|wo ist|öffne|zur|zum|in die|ins)/.test(t)) { const r = ziel[0]; const chip = [...document.querySelectorAll('[data-akt="s3RaumChip"]')].find((c) => c.dataset.k === r.key || c.textContent.trim().startsWith(r.name)); if (chip) chip.click(); return `${r.name}.`; }
  // 10) alles andere: bekannte Sprachbefehle (Tour, Video, Abend, Kosten …)
  if (typeof absicht === 'function') { const a = absicht(t); if (a && a.aktion) { a.aktion(); return a.sag || 'Erledigt.'; } }
  return 'Das habe ich noch nicht verstanden. Versuch z. B.: „Raum 3 ist die Küche“, „Küche und Wohnzimmer offen“, „Boden Fischgrät“, „Wände salbeigrün“, „Stil Japandi“, „Das Haus ist 10 Meter breit“ oder „Einrichten“.';
}
/* ---------- Chat-Blatt ---------- */
S3.chat = S3.chat || [];
function pcSenden(text, perStimme) { text = (text || '').trim(); if (!text) return; S3.chat.push({ wer: 'du', txt: text, stimme: !!perStimme }); let a; try { a = pcVerstehen(text); } catch (e) { console.warn(e); a = 'Da ist etwas schiefgegangen – versuch es bitte anders.'; } S3.chat.push({ wer: 'app', txt: a }); if (perStimme && typeof sprich === 'function') try { sprich(a, true, 'de-DE'); } catch (e) {} S3.blatt = { art: 'chat' }; s3BlattZeigen(); }
AKT.s3Chat = () => { if (!S3.chat.length) pcBegruessung(); S3.blatt = { art: 'chat' }; s3BlattZeigen(); };
function pcBegruessung(info) { const K = pcKontext(); const n = K ? K.G.raeume.length : 0; info = info || {};
  S3.chat.push({ wer: 'app', txt: `${n} ${n === 1 ? 'Raum' : 'Räume'} ${info.ergaenzt ? 'angelegt (Außenwände ergänzt)' : 'erkannt'}.${info.geschaetzt ? ' Den Maßstab habe ich geschätzt – sag z. B. „Das Haus ist 10 Meter breit“.' : ''} Was möchtest du machen? Halte das Mikrofon gedrückt und sprich – oder tippe unten.` }); }
const PC_SCHNELL = ['Alles einrichten', 'Küche öffnen', 'Wohnen, Essen und Küche offen', 'Raum 1 ist das Wohnzimmer', 'Boden Eiche Fischgrät', 'Wände warmweiß', 'Stil Japandi', 'Was kostet das?'];
const s3BlattZeigenC = s3BlattZeigen;
s3BlattZeigen = function () { const B = S3.blatt, el = document.getElementById('s3-blatt'); if (!B || !el || B.art !== 'chat') return s3BlattZeigenC();
  el.innerHTML = `<div class="s3-griff"></div><div class="s3-kopf"><b>Sag, was du willst</b><button class="x" data-akt="s3Zu" aria-label="Schließen">×</button></div>
    <div class="pc-verlauf" id="pc-verlauf">${S3.chat.slice(-12).map((c) => `<div class="pc-blase pc-${c.wer}">${c.stimme ? sym('mikrofon') + ' ' : ''}${esc(c.txt)}</div>`).join('')}</div>
    <div class="s3-kats pc-schnell">${PC_SCHNELL.map((q) => `<button class="chip" data-akt="pcSchnell" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    ${pcLeisteHtml('Sag oder schreib, was du ändern willst …', true)}`;
  el.classList.add('an'); const v = document.getElementById('pc-verlauf'); if (v) v.scrollTop = v.scrollHeight;
};
AKT.pcSchnell = (dd) => pcSenden(dd.q);

/* ---------- Eingabeleiste wie in der Claude-App: immer sichtbar (Vorschau nach dem Hochladen + 3D) ---------- */
function pcLeisteHtml(platz, imBlatt) {
  return `<div class="pc-leiste ${imBlatt ? 'im-blatt' : ''}"><input class="pc-feld" data-pc-feld placeholder="${esc(platz || 'Sag oder schreib, was du ändern willst …')}" enterkeyhint="send" autocomplete="off">
    <button class="pc-mikro" aria-label="Gedrückt halten und sprechen – loslassen sendet">${sym('mikrofon')}</button>
    <button class="pc-senden" aria-label="Senden">${sym('senden')}</button>
    <button class="pc-gespraech ${S3.pcGespraech ? 'an' : ''}" data-akt="pcGespraech" aria-label="Gesprächsmodus: zuhören und antworten">${sym('welle')}</button></div>`;
}
// Eingang: im 3D sofort ausführen; auf der Vorschau-Seite merken, ins 3D wechseln und dort ausführen
function pcEingang(text, stimme) { text = (text || '').trim(); if (!text) return;
  if (/^#\/skizze3d\//.test(location.hash) && S3.pid) { pcSenden(text, stimme); return; }
  if (/^#\/grundriss/.test(location.hash) && GR.bild) { S3.chatWarte = (S3.chatWarte || []).concat([{ text, stimme }]); toast('Verstanden – ich öffne den Plan im 3D'); AKT.grFertig({ w: '3d' }); return; }
  toast('Öffne zuerst einen Plan im 3D'); }
// Feld: Enter oder Pfeil sendet
document.addEventListener('keydown', (e) => { const f = e.target.closest && e.target.closest('[data-pc-feld]'); if (!f || e.key !== 'Enter') return; e.preventDefault(); const t = f.value; f.value = ''; pcEingang(t); });
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.pc-senden'); if (!b) return; const f = b.parentElement.querySelector('[data-pc-feld]'); if (f && f.value.trim()) { const t = f.value; f.value = ''; pcEingang(t); } else if (f) f.focus(); });
// Mikrofon: gedrückt halten → zuhören, loslassen → senden (wie Sprachnachricht)
const PC_SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
const PC_MIK = { rec: null, text: '', knopf: null };
function pcMikroFehler(ev) { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') info('Das Mikrofon ist gesperrt. In der Adresszeile aufs Schloss → Berechtigungen → Mikrofon erlauben. In der Claude-Vorschau geht es nie – bitte joum-4d-build.pages.dev öffnen.'); }
document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('.pc-mikro'); if (!b) return; e.preventDefault(); const SR = PC_SR();
  if (!SR) { info('Dieser Browser kann keine Sprache erkennen. Bitte die App in Chrome öffnen (joum-4d-build.pages.dev) – oder tippen.'); return; }
  if (S3.pcGespraech) AKT.pcGespraech(); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (er) {}
  const r = new SR(); PC_MIK.rec = r; PC_MIK.text = ''; PC_MIK.knopf = b; let fertig = false; r.lang = typeof sprBcp === 'function' ? sprBcp() : 'de-DE'; r.interimResults = true; r.continuous = true;
  const feld = b.parentElement.querySelector('[data-pc-feld]');
  r.onresult = (ev) => { let s = ''; for (let i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; PC_MIK.text = s; if (feld) feld.value = s; };
  r.onerror = pcMikroFehler;
  r.onend = () => { b.classList.remove('an'); if (fertig) return; fertig = true; const t = PC_MIK.text; if (feld) feld.value = ''; if (t.trim()) pcEingang(t, true); };
  try { r.start(); b.classList.add('an'); if (navigator.vibrate) navigator.vibrate(20); } catch (er) {} });
['pointerup', 'pointercancel'].forEach((ty) => document.addEventListener(ty, () => { if (PC_MIK.rec) { try { PC_MIK.rec.stop(); } catch (er) {} PC_MIK.rec = null; } }));
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.pc-mikro')) e.preventDefault(); });
// Gesprächsmodus: einmal antippen → hört zu, antwortet (Stimme), hört wieder zu … bis erneut antippen oder „Stopp“
AKT.pcGespraech = () => { const SR = PC_SR(); if (!SR) { info('Dieser Browser kann keine Sprache erkennen. Bitte die App in Chrome öffnen (joum-4d-build.pages.dev).'); return; }
  S3.pcGespraech = !S3.pcGespraech; document.querySelectorAll('.pc-gespraech').forEach((b) => b.classList.toggle('an', S3.pcGespraech));
  if (S3.pcGespraech) { toast('Ich höre zu – sprich einfach. Zum Beenden nochmal antippen.'); pcZuhoeren(); } else { try { PC_MIK.dauer && PC_MIK.dauer.stop(); } catch (e) {} } };
function pcZuhoeren() { if (!S3.pcGespraech) return; if (window.speechSynthesis && speechSynthesis.speaking) { setTimeout(pcZuhoeren, 400); return; }
  const SR = PC_SR(), r = new SR(); PC_MIK.dauer = r; r.lang = typeof sprBcp === 'function' ? sprBcp() : 'de-DE'; r.interimResults = false; r.continuous = false;
  r.onresult = (ev) => { const t = ev.results[ev.results.length - 1][0].transcript.trim(); if (/^(stopp?|stop|ende|fertig|danke|tschüss)\b/i.test(t)) { S3.pcGespraech = false; document.querySelectorAll('.pc-gespraech').forEach((b) => b.classList.remove('an')); if (typeof sprich === 'function') sprich('Okay.', true, 'de-DE'); return; } pcEingang(t, true); };
  r.onerror = (ev) => { pcMikroFehler(ev); if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { S3.pcGespraech = false; document.querySelectorAll('.pc-gespraech').forEach((b) => b.classList.remove('an')); } };
  r.onend = () => { if (S3.pcGespraech) setTimeout(pcZuhoeren, 300); };
  try { r.start(); } catch (e) { setTimeout(pcZuhoeren, 600); } }
function pcEuro(n) { return (Math.round(n / 100) * 100).toLocaleString('de-DE') + ' €'; }
