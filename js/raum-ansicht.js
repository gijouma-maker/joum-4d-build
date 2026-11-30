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
