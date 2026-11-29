/* Joum 4D Build – Reel-Video wie bei Interior-Accounts (kostenlos, im Handy):
   Hochformat 9:16, harter Schnitt Raum für Raum mit kurzer Blende, langsamer Schwenk,
   Titelbalken („WOHNZIMMER · 35 M²“) + Stilname, Anfangs- und Endkarte. Aufnahme mit MediaRecorder. */
const REEL = { W: 1080, H: 1920 };
function reelBalken(x, text, unter, alpha) {
  const W = REEL.W, H = REEL.H; x.save(); x.globalAlpha = alpha;
  x.font = '900 70px "Arial Narrow", "Roboto Condensed", system-ui, sans-serif'; const tw = Math.min(W - 120, x.measureText(text).width + 90), bx = (W - tw) / 2, by = H * 0.70;
  x.fillStyle = 'rgba(214,214,214,.92)'; x.beginPath(); x.roundRect ? x.roundRect(bx, by, tw, 100, 16) : x.rect(bx, by, tw, 100); x.fill();
  x.fillStyle = '#111'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, by + 53, W - 160);
  if (unter) { x.font = '600 38px system-ui, sans-serif'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 12; x.fillText(unter, W / 2, by + 160, W - 160); }
  x.restore();
}
function reelKarte(x, oben, gross, unten) {
  const W = REEL.W, H = REEL.H; x.fillStyle = '#0f0f10'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#f28c28'; x.font = '700 40px system-ui, sans-serif'; x.fillText(oben, W / 2, H * 0.42);
  x.fillStyle = '#fff'; x.font = '900 92px "Arial Narrow", system-ui, sans-serif'; x.fillText(gross, W / 2, H * 0.5, W - 120);
  x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '500 40px system-ui, sans-serif'; x.fillText(unten, W / 2, H * 0.58, W - 120);
}
AKT.s3Aufnahme = () => { const v = S3.v; if (!v) return;
  if (S3.aufnahme) { try { S3.aufnahme.stop(); } catch (e) {} return; }
  const quelle = v.r.domElement, ziel = document.createElement('canvas'); ziel.width = REEL.W; ziel.height = REEL.H;
  if (!window.MediaRecorder || !ziel.captureStream) return info('Video-Aufnahme geht in diesem Browser nicht – bitte Chrome verwenden.');
  if (S3.modus !== 'laufen') { S3.modus = 'laufen'; S3.aufnahmeNachStart = true; render(); return; }
  const x = ziel.getContext('2d'), d = v.d, p = v.p || projekt(S3.pid), G = v.G;
  const stil = (S3STILE.find((s) => s.id === d.stilId) || {}).n || ({ minimal: 'Minimal Space', japandi: 'Japandi', industrial: 'Industrial Loft', landhaus: 'Landhaus', skandi: 'Skandinavisch', hell: 'Modern Hell', luxus: 'Luxus' })[d.stil] || 'Interior';
  const typ = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '';
  let rec; try { rec = new MediaRecorder(ziel.captureStream(30), typ ? { mimeType: typ, videoBitsPerSecond: 8000000 } : {}); } catch (e) { return info('Video-Aufnahme konnte nicht starten.'); }
  const teile = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) teile.push(e.data); };
  // Zustand für jedes Bild
  const Z = { phase: 'start', t0: performance.now(), titel: '', unter: '' };
  const zeichne = () => { const jetzt = performance.now(), dt = jetzt - Z.t0;
    if (Z.phase === 'start') { reelKarte(x, 'JOUM 4D BUILD', (p && p.name || 'Mein Zuhause').toUpperCase(), stil + ' · ' + G.raeume.length + (G.raeume.length === 1 ? ' Raum' : ' Räume')); return; }
    if (Z.phase === 'ende') { reelKarte(x, 'PLAN. BAU. FERTIG.', 'JOUM 4D BUILD', 'Geplant in 3D – kostenlos'); return; }
    // 3D-Bild füllend (cover) ins Hochformat
    const sw = quelle.width, sh = quelle.height, sk = Math.max(REEL.W / sw, REEL.H / sh), w = sw * sk, h = sh * sk;
    try { x.drawImage(quelle, (REEL.W - w) / 2, (REEL.H - h) / 2, w, h); } catch (e) {}
    const ein = Math.min(1, dt / 350); if (ein < 1) { x.fillStyle = `rgba(0,0,0,${1 - ein})`; x.fillRect(0, 0, REEL.W, REEL.H); }
    if (dt > 250) reelBalken(x, Z.titel, Z.unter, Math.min(1, (dt - 250) / 300));
    x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '600 30px system-ui, sans-serif'; x.textAlign = 'right'; x.fillText('Joum 4D Build', REEL.W - 40, 80); };
  v.nachBild = zeichne; zeichne();
  rec.onstop = () => { v.nachBild = null; S3.aufnahme = null; S3.tour = null; const b = document.querySelector('[data-akt="s3Aufnahme"]'); if (b) { b.classList.remove('rec'); b.textContent = '● Video'; }
    const blob = new Blob(teile, { type: (typ || 'video/webm').split(';')[0] }); if (!blob.size) return toast('Kein Video aufgenommen');
    if (S3.video && S3.video.url) URL.revokeObjectURL(S3.video.url); S3.video = { url: URL.createObjectURL(blob), blob, endung: /mp4/.test(typ) ? 'mp4' : 'webm' }; S3.blatt = { art: 'video' }; s3BlattZeigen(); };
  S3.aufnahme = rec; S3.tour = { aktiv: true }; rec.start(500); const b = document.querySelector('[data-akt="s3Aufnahme"]'); if (b) { b.classList.add('rec'); b.textContent = '■ Stopp'; }
  toast('Reel wird aufgenommen – Raum für Raum');
  const liste = G.raeume.slice(); let i = 0;
  const naechster = () => { if (!S3.aufnahme || S3.v !== v) return;
    if (i >= liste.length) { Z.phase = 'ende'; Z.t0 = performance.now(); setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, 2000); return; }
    const r = liste[i++]; S3.raum = r.key; s3Leiste();
    const [px, pz, yaw] = s3Startpunkt(d, r.poly);
    v.fahre(px, pz, yaw + 0.5, 1, () => { Z.phase = 'raum'; Z.t0 = performance.now(); Z.titel = (r.name || 'Raum').toUpperCase() + (r.flaeche ? ' · ' + zahl(Math.round(r.flaeche * 10) / 10) + ' M²' : ''); Z.unter = stil; v.drehe(-1.0, 3800, naechster); });
  };
  setTimeout(() => { Z.phase = 'raum'; naechster(); }, 1800);
};
HILFE.s3Aufnahme = 'Nimmt ein Reel im Hochformat auf: Raum für Raum mit Titelbalken, Anfangs- und Endkarte. Läuft komplett im Handy, kostenlos.';
