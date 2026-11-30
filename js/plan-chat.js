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
    const keys = rr.map((r) => r.key), ws = G.waende.filter((w) => !w.aussen && keys.includes(w.raumA) && keys.includes(w.raumB));
    if (!ws.length) return `${rr.map((r) => r.name).join(' und ')} haben keine gemeinsame Wand. Nimm den Raum dazwischen mit (z. B. den Flur).`;
    const inf = ws.map((w) => umbWandInfo(p, d, G, w)); ws.forEach((w) => umbOeffnen(p, d, G, w)); if (d.bodenR) keys.forEach((k) => { delete d.bodenR[k]; }); neu('Räume verbunden');
    const tr = inf.filter((x) => x.art !== 'leicht').length, kmin = inf.reduce((a, x) => a + x.kosten[0], 0), kmax = inf.reduce((a, x) => a + x.kosten[1], 0);
    return `${rr.map((r) => r.name).join(', ')} sind jetzt offen (${ws.length} ${ws.length === 1 ? 'Wand' : 'Wände'}, grob ${pcEuro(kmin)}–${pcEuro(kmax)}).${tr ? ` ${tr} davon vermutlich tragend – mit Unterzug dargestellt, bitte Statiker fragen.` : ''}`; }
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
    <div class="pc-eingabe"><input id="pc-text" placeholder="z. B. Küche und Wohnzimmer offen" enterkeyhint="send"><button class="pc-mikro" id="pc-mikro" aria-label="Gedrückt halten und sprechen">${sym('mikrofon')}</button><button class="btn" data-akt="pcTextSenden">Senden</button></div>
    <p class="klein grau" style="margin:4px 0 0">Mikrofon gedrückt halten wie bei einer Sprachnachricht · loslassen = senden</p>`;
  el.classList.add('an'); const v = document.getElementById('pc-verlauf'); if (v) v.scrollTop = v.scrollHeight;
  const inp = document.getElementById('pc-text'); if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); AKT.pcTextSenden(); } });
  pcMikroBinden(document.getElementById('pc-mikro'));
};
AKT.pcSchnell = (dd) => pcSenden(dd.q);
AKT.pcTextSenden = () => { const i = document.getElementById('pc-text'); if (i && i.value.trim()) pcSenden(i.value); };
// Sprachnachricht: gedrückt halten → zuhören, loslassen → senden
function pcMikroBinden(b) { if (!b) return; const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null, text = '', aus = false;
  const start = (e) => { e.preventDefault(); if (!SR) { info('Dieser Browser kann keine Sprache erkennen. Bitte die App in Chrome öffnen (joum-4d-build.pages.dev) – oder unten tippen.'); return; }
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (er) {} text = ''; aus = false; rec = new SR(); rec.lang = typeof sprBcp === 'function' ? sprBcp() : 'de-DE'; rec.interimResults = true; rec.continuous = true;
    rec.onresult = (ev) => { let s = ''; for (let i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; text = s; const inp = document.getElementById('pc-text'); if (inp) inp.value = s; };
    rec.onerror = (ev) => { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') info('Das Mikrofon ist gesperrt. In der Adresszeile aufs Schloss → Berechtigungen → Mikrofon erlauben. In der Claude-Vorschau geht es nie – bitte joum-4d-build.pages.dev öffnen.'); };
    rec.onend = () => { b.classList.remove('an'); if (aus) return; aus = true; if (text.trim()) pcSenden(text, true); };
    try { rec.start(); b.classList.add('an'); if (navigator.vibrate) navigator.vibrate(20); } catch (er) {} };
  const stopp = () => { if (rec) try { rec.stop(); } catch (er) {} };
  b.addEventListener('pointerdown', start); ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => b.addEventListener(t, stopp)); b.addEventListener('contextmenu', (e) => e.preventDefault()); }

function pcEuro(n) { return (Math.round(n / 100) * 100).toLocaleString('de-DE') + ' €'; }
